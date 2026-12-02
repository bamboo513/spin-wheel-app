import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import ts from 'typescript';
import { wheelLogic } from './load-wheel.mjs';

// Exercise the real component handlers with controlled hooks and animation frames.
// UI primitives stay inert so these tests need no browser or extra dependencies.
function mount({ storage = new Map(), storageError = false, writeError = false, hitItemId = null } = {}) {
    const slots = [];
    const cleanups = [];
    const frames = new Map();
    let cursor = 0;
    let frameId = 0;
    let dirty = false;
    let effects = [];
    const react = {
        useState(initial) {
            const index = cursor++;
            if (!(index in slots)) slots[index] = initial;
            return [slots[index], value => {
                const next = typeof value === 'function' ? value(slots[index]) : value;
                if (next !== slots[index]) dirty = true;
                slots[index] = next;
            }];
        },
        useRef(initial) {
            const index = cursor++;
            return slots[index] ??= { current: initial };
        },
        useCallback(fn, deps) {
            const index = cursor++;
            if (!slots[index] || deps.some((value, i) => value !== slots[index].deps[i])) {
                slots[index] = { fn, deps };
            }
            return slots[index].fn;
        },
        useEffect(effect, deps) {
            const index = cursor++;
            if (!slots[index] || deps.some((value, i) => value !== slots[index][i])) {
                slots[index] = deps;
                effects.push(effect);
            }
        },
        useSyncExternalStore: () => 'light',
    };
    const jsx = (type, props) => typeof type === 'function' ? type(props) : ({ type, props });
    const primitives = new Proxy({}, { get: (_, key) => key });
    const modules = new Map();
    const environment = {
        performance: { now: () => 0 },
        crypto: { randomUUID: () => `test-${++frameId}` },
        localStorage: {
            getItem(key) { if (storageError) throw new Error('Storage disabled'); return storage.get(key) ?? null; },
            setItem(key, value) { if (storageError || writeError) throw new Error('Storage full'); storage.set(key, value); },
        },
        document: { documentElement: { classList: { add() {}, remove() {}, toggle() {} } }, elementFromPoint: () => hitItemId ? { closest: () => ({ getAttribute: () => hitItemId }) } : null },
        Math: Object.assign(Object.create(Math), { random: () => 0.123 }),
        requestAnimationFrame(fn) { frames.set(++frameId, fn); return frameId; },
        cancelAnimationFrame(id) { frames.delete(id); },
    };
    // Render the real extracted view components; only UI-library primitives are inert.
    function loadComponent(file) {
        if (modules.has(file)) return modules.get(file);
        const exports = {};
        modules.set(file, exports);
        const output = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
        }).outputText;
        vm.runInNewContext(output, {
            ...environment,
            exports,
            require(id) {
                if (id === 'react') return react;
                if (id === 'react/jsx-runtime') return { jsx, jsxs: jsx };
                if (id === 'canvas-confetti') return { default: () => {} };
                if (id.endsWith('/WinnerDialog')) return { default: 'WinnerDialog' };
                if (id.endsWith('/utils')) return { cn: () => '' };
                if (id === '@/lib/wheel') return wheelLogic;
                if (id.startsWith('@/components/wheel/') || id === '@/lib/wheel-data' || id === '@/lib/draw-wheel' || id.startsWith('./')) {
                    const base = id.startsWith('@/') ? id.slice(2) : path.join(path.dirname(file), id);
                    const resolved = ['.tsx', '.ts'].map(ext => base + ext).find(candidate => fs.existsSync(candidate));
                    assert.ok(resolved, `Real module exists: ${id}`);
                    return loadComponent(resolved);
                }
                return primitives;
            },
        }, { filename: file });
        return exports;
    }
    const exports = loadComponent('components/WheelApp.tsx');
    let tree;
    function render() {
        for (let attempts = 0; attempts < 20; attempts++) {
            dirty = false;
            cursor = 0;
            tree = exports.default();
            const pending = effects;
            effects = [];
            pending.forEach(effect => cleanups.push(effect()));
            if (!dirty) return;
        }
        throw new Error('Render did not settle');
    }
    function nodes(node) {
        if (!node || typeof node !== 'object') return [];
        if (Array.isArray(node)) return node.flatMap(nodes);
        return [node, ...nodes(node.props?.children)];
    }
    function find(predicate) {
        const result = nodes(tree).find(predicate);
        assert.ok(result, 'Expected UI element exists');
        return result.props;
    }
    function text(node) {
        if (Array.isArray(node)) return node.map(text).join('');
        if (node?.type === 'Input') return node.props.value ?? '';
        return typeof node === 'object' && node ? text(node.props?.children) : String(node ?? '');
    }
    function button(label) { return find(n => n.type === 'Button' && text(n.props.children).includes(label)); }
    function confirmDelete() { find(n => n.type === 'AlertDialogAction').onClick(); render(); }
    function spinButton() { return find(n => n.type === 'button' && n.props['aria-label'] === 'คลิกที่วงล้อเพื่อเริ่มหมุน'); }
    let selectedName;
    function select(name) {
        selectedName = name;
        find(n => n.type === 'button' && n.props['aria-label'] === `เปิดหมวดหมู่ ${name}`).onClick();
        render();
    }
    function edit() { home(); find(n => n.props?.['aria-label'] === `แก้ไขหมวดหมู่ ${selectedName}`).onClick(); render(); }
    function wheel() { const dialog = nodes(tree).find(n => n.type === 'Dialog'); if (dialog) dialog.props.onOpenChange(false); render(); }
    function home() { find(n => n.type === 'a' && n.props['aria-label'] === 'Kanta กลับหน้าหมวดหมู่').onClick({ preventDefault() {} }); render(); }
    function create() { find(n => n.type === 'button' && text(n).includes('เพิ่มหมวดหมู่ใหม่')).onClick(); render(); }
    function finish() {
        const callbacks = [...frames.values()];
        frames.clear();
        callbacks.forEach(fn => fn(4000));
        render();
    }
    render();
    return { render, find, button, confirmDelete, has: predicate => nodes(tree).some(predicate), spinButton, select, edit, wheel, home, create, finish, frames, text: () => text(tree),
        unmount: () => cleanups.forEach(fn => fn?.()) };
}

test('new collection immediately gets its own two initial choices', () => {
    const app = mount();
    app.select('มื้อนี้กินอะไรดี?');
    app.home();
    app.create();
    app.find(n => n.type === 'Input' && n.props.id === 'collection-name').onChange({ target: { value: 'New collection' } });
    app.render();
    app.find(n => n.type === 'form').onSubmit({ preventDefault() {} });
    app.render();
    assert.match(app.text(), /New collection/);
    assert.match(app.text(), /ตัวเลือกที่ 1/);
    assert.match(app.text(), /ตัวเลือกที่ 2/);
    assert.doesNotMatch(app.text(), /ส้มตำปูปลาร้า/);
    app.wheel();
    assert.equal(app.spinButton().disabled, false);
});

test('new category saves the selected icon and cancel resets its selection', () => {
    const storage = new Map();
    const app = mount({ storage });
    const dropdown = () => app.find(n => n.type === 'Select' && n.props.name === 'create-icon');
    const pick = (value) => dropdown().onValueChange(value);
    app.create();
    pick('movies');
    app.render();
    app.button('ยกเลิก').onClick();
    app.render();
    app.create();
    assert.equal(dropdown().value, 'general');
    pick('movies');
    app.render();
    app.find(n => n.type === 'Input' && n.props.id === 'collection-name').onChange({ target: { value: 'หนังคืนนี้' } });
    app.render();
    app.find(n => n.type === 'form' && n.props.id === 'create-collection').onSubmit({ preventDefault() {} });
    app.render();
    assert.equal(JSON.parse(storage.get('wheel-collections-v1')).at(-1).icon, 'movies');
    app.home();
    assert.equal(app.find(n => n.props?.['aria-label'] === 'ไอคอนหนัง').role, 'img');
    const reload = mount({ storage });
    assert.equal(reload.find(n => n.props?.['aria-label'] === 'ไอคอนหนัง').role, 'img');
});

test('legacy category icons stay stable after deletion and icon edits autosave through undo and reload', () => {
    const data = [
        { id: 'old-1', name: 'หมวดแรก', items: savedData[0].items },
        { id: 'old-2', name: 'หมวดสอง', icon: 'unknown', items: savedData[0].items },
    ];
    const storage = new Map([[storageKey, JSON.stringify(data)]]);
    const app = mount({ storage });
    assert.deepEqual(JSON.parse(storage.get(storageKey)).map(c => c.icon), ['food', 'travel']);
    app.find(n => n.props?.['aria-label'] === 'ลบหมวดหมู่ หมวดแรก').onClick();
    app.render();
    app.confirmDelete();
    assert.equal(app.find(n => n.props?.['aria-label'] === 'ไอคอนท่องเที่ยว').role, 'img');
    app.find(n => n.props?.['aria-label'] === 'แก้ไขหมวดหมู่ หมวดสอง').onClick();
    app.render();
    app.find(n => n.type === 'Select' && n.props.name === 'edit-icon').onValueChange('games');
    app.render();
    assert.equal(JSON.parse(storage.get(storageKey))[0].icon, 'games');
    assert.match(app.text(), /หมวดหมู่ของคุณ/);
    app.wheel();
    app.button('เลิกทำ').onClick();
    app.render();
    assert.deepEqual(JSON.parse(storage.get(storageKey)).map(c => c.icon), ['food', 'games']);
    const reload = mount({ storage });
    assert.equal(reload.find(n => n.props?.['aria-label'] === 'ไอคอนเกม').role, 'img');
});

test('spin reports the sector under the top pointer and supports immediate replay', () => {
    const app = mount();
    app.select('มื้อนี้กินอะไรดี?');
    app.spinButton().onClick();
    app.render();
    assert.equal(app.find(n => n.type === 'Input' && n.props.id === 'item-text').disabled, true);
    app.finish();
    const dialog = app.find(n => n.type === 'WinnerDialog');
    assert.equal(dialog.isResultDialogOpen, true);
    // random=.123 => 5.738 turns; sector 0 is under the top pointer.
    // The old right-pointer calculation incorrectly returned sector 1.
    assert.equal(dialog.winner, 'ส้มตำปูปลาร้า');
    dialog.spinWheel();
    dialog.spinWheel();
    assert.equal(app.frames.size, 1, 'Only one animation may run');
    app.finish();
    assert.equal(app.find(n => n.type === 'WinnerDialog').isResultDialogOpen, true);
});

test('leaving mid-spin cancels old frames before selecting another collection', () => {
    const app = mount();
    app.select('มื้อนี้กินอะไรดี?');
    app.spinButton().onClick();
    app.render();
    assert.equal(app.frames.size, 1);
    app.home();
    assert.equal(app.frames.size, 0);
    app.select('กิจกรรมวันหยุด');
    app.finish();
    assert.match(app.text(), /อ่านหนังสือสไตล์มินิมอล/);
    assert.equal(app.spinButton().disabled, false);
    app.spinButton().onClick();
    app.unmount();
    assert.equal(app.frames.size, 0, 'Unmount also cancels pending animation');
});

const storageKey = 'wheel-collections-v1';
const savedData = [{ id: 'saved', name: 'หมวดหมู่ที่บันทึก', items: [
    { id: 'a', text: 'ตัวเลือก A', color: '#abcdef' },
    { id: 'b', text: 'ตัวเลือก B', color: '#123456' },
    { id: 'c', text: 'ตัวเลือก C', color: '#ff0000' },
] }];

test('category deletion requires confirmation and reports success with a shadcn Alert', () => {
    const storage = new Map();
    const app = mount({ storage });
    const before = storage.get(storageKey);
    const requestDelete = () => {
        app.find(n => n.props?.['aria-label'] === 'ลบหมวดหมู่ มื้อนี้กินอะไรดี?').onClick();
        app.render();
    };
    requestDelete();
    assert.equal(app.find(n => n.type === 'AlertDialog').open, true);
    assert.match(app.text(), /ยืนยันการลบหมวดหมู่/);
    assert.equal(storage.get(storageKey), before);
    assert.equal(app.has(n => n.type === 'Alert'), false);
    app.find(n => n.type === 'AlertDialogCancel').onClick();
    app.render();
    assert.equal(app.has(n => n.type === 'AlertDialog'), false);
    assert.equal(storage.get(storageKey), before);
    requestDelete();
    app.confirmDelete();
    assert.equal(JSON.parse(storage.get(storageKey)).length, 1);
    assert.equal(app.find(n => n.type === 'Alert').role, 'status');
    assert.match(app.text(), /ลบเรียบร้อยแล้ว/);
    assert.equal(app.has(n => n.type === 'AlertDialog'), false);
    app.button('เลิกทำ').onClick();
    app.render();
    assert.equal(JSON.parse(storage.get(storageKey)).length, 2);
    assert.equal(app.has(n => n.type === 'Alert'), false);
});

test('item deletion can be canceled, blocks spinning during confirmation and preserves the minimum choices', () => {
    const storage = new Map([[storageKey, JSON.stringify(savedData)]]);
    const app = mount({ storage });
    app.select('หมวดหมู่ที่บันทึก');
    const requestDelete = () => {
        app.find(n => n.props?.['aria-label'] === 'ลบตัวเลือก ตัวเลือก A').onClick();
        app.render();
    };
    const before = storage.get(storageKey);
    requestDelete();
    assert.match(app.text(), /ยืนยันการลบรายการ/);
    app.spinButton().onClick();
    assert.equal(app.frames.size, 0);
    assert.equal(storage.get(storageKey), before);
    app.find(n => n.type === 'AlertDialog').onOpenChange(false);
    app.render();
    assert.equal(storage.get(storageKey), before);
    requestDelete();
    app.confirmDelete();
    assert.equal(JSON.parse(storage.get(storageKey))[0].items.length, 2);
    assert.equal(app.find(n => n.type === 'Alert').role, 'status');
    const blockedDelete = app.find(n => n.props?.['aria-label'] === 'ลบตัวเลือก ตัวเลือก B');
    assert.equal(blockedDelete.disabled, true);
    blockedDelete.onClick();
    app.render();
    assert.equal(app.has(n => n.type === 'AlertDialog'), false);
    const reload = mount({ storage });
    reload.select('หมวดหมู่ที่บันทึก');
    assert.doesNotMatch(reload.text(), /ตัวเลือก A/);
    app.button('เลิกทำ').onClick();
    app.render();
    assert.equal(JSON.parse(storage.get(storageKey))[0].items.length, 3);
});

test('reload restores saved data and persists additions, deletion and undo', () => {
    const storage = new Map([[storageKey, JSON.stringify(savedData)]]);
    const app = mount({ storage });
    assert.doesNotMatch(app.text(), /มื้อนี้กินอะไรดี/);
    app.select('หมวดหมู่ที่บันทึก');
    assert.match(app.text(), /ตัวเลือก A/);
    app.find(n => n.type === 'Input' && n.props.id === 'item-text').onChange({ target: { value: 'ตัวเลือก D' } });
    app.render();
    app.find(n => n.type === 'form').onSubmit({ preventDefault() {} });
    app.render();
    assert.equal(JSON.parse(storage.get(storageKey))[0].items.length, 4);
    const beforeDelete = JSON.parse(storage.get(storageKey));
    app.find(n => n.props?.['aria-label'] === 'ลบตัวเลือก ตัวเลือก B').onClick();
    app.render();
    app.confirmDelete();
    assert.equal(JSON.parse(storage.get(storageKey))[0].items.length, 3);
    app.button('เลิกทำ').onClick();
    app.render();
    assert.deepEqual(JSON.parse(storage.get(storageKey)), beforeDelete);
    assert.doesNotMatch(app.text(), /บันทึกในเครื่องนี้แล้ว/);
    const reloaded = mount({ storage });
    reloaded.select('หมวดหมู่ที่บันทึก');
    assert.match(reloaded.text(), /ตัวเลือก D/);
    assert.match(reloaded.text(), /ตัวเลือก B/);
});

test('collection deletion can be undone without losing other edits or order', () => {
    const storage = new Map();
    const app = mount({ storage });
    app.find(n => n.props?.['aria-label'] === 'ลบหมวดหมู่ มื้อนี้กินอะไรดี?').onClick();
    app.render();
    app.confirmDelete();
    assert.equal(JSON.parse(storage.get(storageKey)).length, 1);
    app.select('กิจกรรมวันหยุด');
    app.find(n => n.type === 'Input' && n.props.id === 'item-text').onChange({ target: { value: 'กิจกรรมใหม่' } });
    app.render();
    app.find(n => n.type === 'form').onSubmit({ preventDefault() {} });
    app.render();
    app.button('เลิกทำ').onClick();
    app.render();
    const restored = JSON.parse(storage.get(storageKey));
    assert.deepEqual(restored.map(col => col.id), ['1', '2']);
    assert.equal(restored[0].items.length, 5);
    assert.equal(restored[1].items.at(-1).text, 'กิจกรรมใหม่');
});

test('multiple item deletions undo in reverse order and are locked while spinning', () => {
    const storage = new Map();
    const app = mount({ storage });
    app.select('มื้อนี้กินอะไรดี?');
    for (const name of ['ข้าวมันไก่', 'ก๋วยเตี๋ยวเรือ']) {
        app.find(n => n.props?.['aria-label'] === `ลบตัวเลือก ${name}`).onClick();
        app.render();
    app.confirmDelete();
    }
    app.wheel();
    app.spinButton().onClick();
    app.render();
    assert.equal(app.button('เลิกทำ').disabled, true);
    app.button('เลิกทำ').onClick();
    app.render();
    assert.equal(JSON.parse(storage.get(storageKey))[0].items.length, 3);
    app.finish();
    for (let i = 0; i < 2; i++) {
        app.button('เลิกทำ').onClick();
        app.render();
    }
    assert.deepEqual(JSON.parse(storage.get(storageKey))[0].items.map(item => item.id), ['i1', 'i2', 'i3', 'i4', 'i5']);
});

test('corrupt saved data is preserved until the next edit and app remains usable', () => {
    for (const invalid of ['{broken', '[]', JSON.stringify([{ id: 'bad', items: null }]),
        JSON.stringify([{ ...savedData[0], items: [null, null] }])]) {
        const storage = new Map([[storageKey, invalid]]);
        const app = mount({ storage });
        assert.match(app.text(), /อ่านข้อมูลเดิมไม่ได้/);
        assert.equal(storage.get(storageKey), invalid);
        app.select('มื้อนี้กินอะไรดี?');
            app.find(n => n.props?.['aria-label'] === 'เปิดใช้งาน ส้มตำปูปลาร้า').onClick();
        app.render();
        assert.equal(JSON.parse(storage.get(storageKey)).length, 2);
        assert.doesNotMatch(app.text(), /บันทึกในเครื่องนี้แล้ว/);
    }
});

test('unavailable or full storage shows a warning without breaking the wheel', () => {
    for (const options of [{ storageError: true }, { writeError: true }]) {
        const app = mount(options);
        app.select('มื้อนี้กินอะไรดี?');
            app.find(n => n.props?.['aria-label'] === 'เปิดใช้งาน ส้มตำปูปลาร้า').onClick();
        app.render();
        assert.match(app.text(), /บันทึกไม่สำเร็จ/);
        app.wheel();
        app.spinButton().onClick();
        app.finish();
        assert.equal(app.find(n => n.type === 'WinnerDialog').isResultDialogOpen, true);
    }
});

test('collection opening and wheel use native buttons with separate named delete controls', () => {
    const app = mount();
    const open = app.find(n => n.type === 'button' && n.props['aria-label'] === 'เปิดหมวดหมู่ มื้อนี้กินอะไรดี?');
    assert.equal(open.type, 'button');
    assert.equal(typeof open.onClick, 'function');
    const remove = app.find(n => n.props?.['aria-label'] === 'ลบหมวดหมู่ มื้อนี้กินอะไรดี?');
    assert.doesNotMatch(remove.className, /opacity-0/);
    app.select('มื้อนี้กินอะไรดี?');
    const wheel = app.find(n => n.type === 'button' && n.props['aria-label'] === 'คลิกที่วงล้อเพื่อเริ่มหมุน');
    assert.equal(wheel.disabled, false);
    wheel.onClick();
    app.render();
    assert.equal(app.find(n => n.type === 'button' && n.props['aria-label'] === 'คลิกที่วงล้อเพื่อเริ่มหมุน').disabled, true);
});

test('folder search matches both collection names and items and recovers from no results', () => {
    const app = mount();
    const search = value => {
        app.find(n => n.type === 'Input' && n.props.id === 'folder-search').onChange({ target: { value } });
        app.render();
    };
    search('ก๋วยเตี๋ยว');
    assert.match(app.text(), /พบ 1 หมวดหมู่/);
    assert.match(app.text(), /มื้อนี้กินอะไรดี/);
    assert.doesNotMatch(app.text(), /กิจกรรมวันหยุด/);
    search('ไม่มีหมวดหมู่นี้');
    assert.match(app.text(), /พบ 0 หมวดหมู่/);
    assert.match(app.text(), /ไม่พบหมวดหมู่/);
    app.find(n => n.type === 'button' && n.props['aria-label'] === 'ล้างคำค้น').onClick();
    app.render();
    assert.equal(app.find(n => n.type === 'Input' && n.props.id === 'folder-search').value, '');
    assert.match(app.text(), /หมวดหมู่ของคุณ/);
    assert.match(app.text(), /มื้อนี้กินอะไรดี/);
    assert.match(app.text(), /กิจกรรมวันหยุด/);
    assert.doesNotMatch(app.text(), /พบ 0 หมวดหมู่/);
    search('   ');
    assert.match(app.text(), /หมวดหมู่ของคุณ/);
    assert.doesNotMatch(app.text(), /ไม่พบหมวดหมู่/);
    app.find(n => n.type === 'button' && n.props['aria-label'] === 'ล้างคำค้น').onClick();
    app.render();
    app.select('กิจกรรมวันหยุด');
    assert.equal(app.spinButton().disabled, false);
});

test('inline editor updates options before spinning', () => {
    const app = mount();
    app.select('มื้อนี้กินอะไรดี?');
    app.find(n => n.type === 'Input' && n.props.id === 'item-text').onChange({ target: { value: 'ตัวเลือกใหม่จาก editor' } });
    app.render();
    app.find(n => n.type === 'form').onSubmit({ preventDefault() {} });
    app.render();
    app.wheel();
    assert.match(app.text(), /ตัวเลือกใหม่จาก editor/);
    app.spinButton().onClick();
    app.finish();
    assert.equal(app.find(n => n.type === 'WinnerDialog').isResultDialogOpen, true);
});

test('all choices may be paused; spin is blocked until at least one is re-enabled', () => {
    const app = mount({ storage: new Map([[storageKey, JSON.stringify(savedData)]]) });
    app.select('หมวดหมู่ที่บันทึก');
    for (const name of ['ตัวเลือก A', 'ตัวเลือก B', 'ตัวเลือก C']) {
        app.find(n => n.props?.['aria-label'] === `เปิดใช้งาน ${name}`).onClick();
        app.render();
    }
    app.wheel();
    assert.equal(app.spinButton().disabled, true);
    app.spinButton().onClick();
    assert.equal(app.frames.size, 0);
    assert.match(app.text(), /เปิดอย่างน้อย 1 ตัวเลือก/);
    app.find(n => n.props?.['aria-label'] === 'เปิดใช้งาน ตัวเลือก B').onClick();
    app.render();
    app.wheel();
    app.spinButton().onClick();
    app.finish();
    assert.equal(app.find(n => n.type === 'WinnerDialog').winner, 'ตัวเลือก B');
});

test('simple list saves switches and ignores previously saved weights after reload', () => {
    const data = [{ ...savedData[0], useWeights: true, items: savedData[0].items.map((item, i) => ({ ...item, weight: i === 0 ? 1000 : 1 })) }];
    const storage = new Map([[storageKey, JSON.stringify(data)]]);
    const app = mount({ storage });
    app.select('หมวดหมู่ที่บันทึก');
    assert.doesNotMatch(app.text(), /%/);
    assert.doesNotMatch(app.text(), /น้ำหนัก/);
    app.find(n => n.props?.['aria-label'] === 'เปิดใช้งาน ตัวเลือก A').onClick();
    app.render();
    const reload = mount({ storage });
    reload.select('หมวดหมู่ที่บันทึก');
    assert.equal(reload.find(n => n.props?.['aria-label'] === 'เปิดใช้งาน ตัวเลือก A')['aria-checked'], false);
    assert.doesNotMatch(reload.text(), /%/);
    assert.equal(reload.find(n => n.props?.role === 'list').role, 'list');
});

test('renaming and keyboard reordering autosave and survive reload', () => {
    const storage = new Map([[storageKey, JSON.stringify(savedData)]]);
    const app = mount({ storage });
    app.select('หมวดหมู่ที่บันทึก');
    app.find(n => n.type === 'Input' && n.props['aria-label'] === 'แก้ไขชื่อรายการ 1').onChange({ target: { value: 'ชื่อใหม่' } });
    app.render();
    assert.equal(JSON.parse(storage.get(storageKey))[0].items[0].text, 'ชื่อใหม่');
    app.find(n => n.props?.['aria-label'] === 'เรียงลำดับ ชื่อใหม่').onKeyDown({ key: 'ArrowDown', preventDefault() {} });
    app.render();
    assert.deepEqual(JSON.parse(storage.get(storageKey))[0].items.map(item => item.id), ['b', 'a', 'c']);
    const input = () => app.find(n => n.type === 'Input' && n.props['aria-label'] === 'แก้ไขชื่อรายการ 2');
    input().onChange({ target: { value: '   ' } });
    app.render();
    assert.equal(input()['aria-invalid'], true);
    input().onBlur();
    app.render();
    assert.equal(input().value, 'ชื่อใหม่');
    const reload = mount({ storage });
    reload.select('หมวดหมู่ที่บันทึก');
    assert.equal(reload.find(n => n.type === 'Input' && n.props['aria-label'] === 'แก้ไขชื่อรายการ 2').value, 'ชื่อใหม่');
    assert.doesNotMatch(reload.text(), /%/);
});

test('pointer drag reorders on release and cancellation preserves the list', () => {
    const storage = new Map([[storageKey, JSON.stringify(savedData)]]);
    const app = mount({ storage, hitItemId: 'c' });
    app.select('หมวดหมู่ที่บันทึก');
    const target = { focus() {}, setPointerCapture() {}, closest: () => ({ contains: () => true }) };
    const handle = () => app.find(n => n.props?.['aria-label'] === 'เรียงลำดับ ตัวเลือก A');
    handle().onPointerDown({ button: 0, pointerId: 1, preventDefault() {}, currentTarget: target });
    app.render();
    handle().onPointerMove({ clientX: 20, clientY: 200, currentTarget: target });
    handle().onPointerCancel();
    app.render();
    assert.deepEqual(JSON.parse(storage.get(storageKey))[0].items.map(item => item.id), ['a', 'b', 'c']);
    handle().onPointerDown({ button: 0, pointerId: 1, preventDefault() {}, currentTarget: target });
    app.render();
    handle().onPointerMove({ clientX: 20, clientY: 200, currentTarget: target });
    handle().onPointerUp();
    app.render();
    assert.deepEqual(JSON.parse(storage.get(storageKey))[0].items.map(item => item.id), ['b', 'c', 'a']);
});

test('collection rename autosaves, rejects blank names and survives reload', () => {
    const storage = new Map([[storageKey, JSON.stringify(savedData)]]);
    const app = mount({ storage });
    app.select('หมวดหมู่ที่บันทึก');
    app.edit();
    const dialog = app.find(n => n.type === 'DialogContent');
    assert.equal(dialog.className, 'kanta-app create-dialog');
    assert.match(app.text(), /หมวดหมู่ของคุณ/);
    assert.doesNotMatch(app.text(), /แตะที่วงล้อ/);
    const descendants = (node) => Array.isArray(node) ? node.flatMap(descendants) : node && typeof node === 'object' ? [node, ...descendants(node.props?.children)] : [];
    const dialogFields = descendants(dialog.children).filter(n => n.type === 'Input');
    assert.equal(dialogFields.length, 1);
    assert.equal(dialogFields[0].props.id, 'edit-collection-name');
    const input = () => app.find(n => n.type === 'Input' && n.props.id === 'edit-collection-name');
    input().onChange({ target: { value: '  ชื่อหมวดหมู่ใหม่  ' } });
    app.render();
    assert.equal(JSON.parse(storage.get(storageKey))[0].name, 'ชื่อหมวดหมู่ใหม่');
    input().onChange({ target: { value: '   ' } });
    app.render();
    assert.equal(input()['aria-invalid'], true);
    assert.equal(JSON.parse(storage.get(storageKey))[0].name, 'ชื่อหมวดหมู่ใหม่');
    input().onBlur();
    app.render();
    assert.equal(input().value, 'ชื่อหมวดหมู่ใหม่');
    app.wheel();
    assert.match(app.text(), /หมวดหมู่ของคุณ/);
    assert.doesNotMatch(app.text(), /แตะที่วงล้อ/);
    assert.equal(app.find(n => n.type === 'button' && n.props['aria-label'] === 'เปิดหมวดหมู่ ชื่อหมวดหมู่ใหม่').type, 'button');
    const reload = mount({ storage });
    reload.select('ชื่อหมวดหมู่ใหม่');
    reload.edit();
    assert.equal(reload.find(n => n.type === 'Input' && n.props.id === 'edit-collection-name').value, 'ชื่อหมวดหมู่ใหม่');
    assert.equal(JSON.parse(storage.get(storageKey))[0].items.length, 3);
});

test('wheel page edits items inline without opening a dialog and locks inputs during a spin', () => {
    const storage = new Map([[storageKey, JSON.stringify(savedData)]]);
    const app = mount({ storage });
    app.select('หมวดหมู่ที่บันทึก');
    assert.equal(app.find(n => n.type === 'section' && n.props['aria-label'] === 'แก้ไขรายการใต้วงล้อ')['aria-label'], 'แก้ไขรายการใต้วงล้อ');
    app.find(n => n.type === 'Input' && n.props['aria-label'] === 'แก้ไขชื่อรายการ 1').onChange({ target: { value: 'แก้ไขจากใต้วงล้อ' } });
    app.render();
    app.find(n => n.type === 'Input' && n.props.id === 'item-text').onChange({ target: { value: 'เพิ่มจากใต้วงล้อ' } });
    app.render();
    app.find(n => n.type === 'form').onSubmit({ preventDefault() {} });
    app.render();
    assert.equal(JSON.parse(storage.get(storageKey))[0].items[0].text, 'แก้ไขจากใต้วงล้อ');
    assert.equal(JSON.parse(storage.get(storageKey))[0].items.at(-1).text, 'เพิ่มจากใต้วงล้อ');
    app.spinButton().onClick();
    app.render();
    assert.equal(app.find(n => n.type === 'Input' && n.props.id === 'item-text').disabled, true);
    assert.equal(app.find(n => n.type === 'Input' && n.props['aria-label'] === 'แก้ไขชื่อรายการ 1').disabled, true);
    app.finish();
    assert.equal(app.find(n => n.type === 'Input' && n.props.id === 'item-text').disabled, false);
});


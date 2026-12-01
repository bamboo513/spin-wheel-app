import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wheelLogic } from './load-wheel.mjs';
const { getWheelSegments, getWinnerAtRotation } = wheelLogic;
test('enabled choices have equal odds and legacy weights are ignored', () => {
    const items = [{ id: 'a', weight: 1 }, { id: 'b', weight: 999 }, { id: 'c', enabled: false }];
    const segments = getWheelSegments(items);
    assert.equal(segments.length, 2);
    assert.equal(segments[0].probability, .5);
    assert.equal(segments[1].probability, .5);
    for (let i = 0; i < 1000; i++) {
        const angle = (i + .5) / 1000 * 2 * Math.PI;
        assert.equal(getWinnerAtRotation(items, 3 * Math.PI / 2 - angle).id, i < 500 ? 'a' : 'b');
    }
});
test('all-off and single enabled choice are safe', () => {
    assert.equal(getWheelSegments([{ enabled: false }]).length, 0);
    assert.equal(getWinnerAtRotation([], 0), undefined);
    assert.equal(getWinnerAtRotation([{ id: 'a' }, { id: 'b', enabled: false }], 10).id, 'a');
});

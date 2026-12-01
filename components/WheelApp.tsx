"use client";

import { useState, useEffect, useRef, useCallback, useSyncExternalStore } from "react";
import { WheelCollection, WheelItem } from "@/types/wheel";
import {
    Plus,
    Trash2,
    RotateCw,
    FolderPlus,
    Sparkles,
    Shuffle,
    Palette,
    ArrowLeft,
    ChevronRight,
    Search,
    FolderOpen,
    PencilLine,
    Check,
    Sun,
    Moon,
    Utensils,
    Compass,
    Gamepad2,
    Film,
    Dumbbell,
    GripVertical,
    MoreVertical,
} from "lucide-react";
import confetti from "canvas-confetti";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Menu } from "@base-ui/react/menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import WinnerDialog from "@/components/WinnerDialog";
import KantaMascot from "@/components/KantaMascot";
import { cn } from "@/lib/utils";
import { getWheelSegments, getWinnerAtRotation } from "@/lib/wheel";

// Kanta's blue palette; saved custom item colors are preserved.
export const PASTEL_RAINBOW_COLORS = [
    "#70C2FF", "#DCEAFF", "#9BD5FF", "#EAF2FF",
    "#62B8FA", "#C7E4FF", "#88CBFF", "#DFEAFF",
    "#73BFFF", "#BDDFFF", "#A9D9FF", "#E4EEFF",
];

const DEFAULT_COLLECTIONS: WheelCollection[] = [
    {
        id: "1",
        name: "มื้อนี้กินอะไรดี?",
        items: [
            { id: "i1", text: "ส้มตำปูปลาร้า", color: "#70C2FF" },
            { id: "i2", text: "ข้าวมันไก่", color: "#DCEAFF" },
            { id: "i3", text: "ก๋วยเตี๋ยวเรือ", color: "#9BD5FF" },
            { id: "i4", text: "สเต็กหมู", color: "#EAF2FF" },
            { id: "i5", text: "ชาบู/หมูกระทะ", color: "#62B8FA" },
        ],
    },
    {
        id: "2",
        name: "กิจกรรมวันหยุด",
        items: [
            { id: "j1", text: "อ่านหนังสือสไตล์มินิมอล", color: "#70C2FF" },
            { id: "j2", text: "เขียนโค้ดโปรเจกต์เล่น", color: "#DCEAFF" },
            { id: "j3", text: "ไปคาเฟ่ถ่ายรูป", color: "#62B8FA" },
            { id: "j4", text: "นอนดูซีรีส์ยาวๆ", color: "#C7E4FF" },
        ],
    },
];

const STORAGE_KEY = "wheel-collections-v1";

function isCollections(value: unknown): value is WheelCollection[] {
    if (!Array.isArray(value) || value.length === 0) return false;
    const ids = new Set<string>();
    return value.every((collection) => {
        if (!collection || typeof collection.id !== "string" || !collection.id || ids.has(collection.id) ||
            typeof collection.name !== "string" || !collection.name.trim() || !Array.isArray(collection.items) ||
            collection.items.length < 2) return false;
        ids.add(collection.id);
        const itemIds = new Set<string>();
        return collection.items.every((item: WheelItem) => {
            if (!item || typeof item.id !== "string" || !item.id || itemIds.has(item.id) ||
                typeof item.text !== "string" || !item.text.trim() ||
                (item.color !== undefined && (typeof item.color !== "string" || !/^#[0-9a-f]{6}$/i.test(item.color))) ||
                (item.enabled !== undefined && typeof item.enabled !== "boolean")) return false;
            itemIds.add(item.id);
            return true;
        });
    });
}

type DeletedEntry =
    | { type: "collection"; value: WheelCollection; index: number }
    | { type: "item"; value: WheelItem; collectionId: string; index: number };

// Theme External Store ป้องกัน Hydration Mismatch
const themeListeners = new Set<() => void>();

function subscribeTheme(callback: () => void) {
    themeListeners.add(callback);
    if (typeof window !== "undefined") {
        window.addEventListener("storage", callback);
        const mql = window.matchMedia("(prefers-color-scheme: dark)");
        mql.addEventListener("change", callback);
    }
    return () => {
        themeListeners.delete(callback);
        if (typeof window !== "undefined") {
            window.removeEventListener("storage", callback);
            const mql = window.matchMedia("(prefers-color-scheme: dark)");
            mql.removeEventListener("change", callback);
        }
    };
}

function getThemeSnapshot(): "light" | "dark" {
    if (typeof window === "undefined") return "light";
    let saved: string | null = null;
    try { saved = localStorage.getItem("wheel-theme"); } catch { /* Storage may be unavailable. */ }
    if (saved === "light" || saved === "dark") return saved;
    return "light";
}

function getThemeServerSnapshot(): "light" | "dark" {
    return "light";
}

export default function WheelApp() {
    const [collections, setCollections] = useState<WheelCollection[]>(DEFAULT_COLLECTIONS);
    const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
    const [currentItems, setCurrentItems] = useState<WheelItem[]>([]);
    const [newCollectionName, setNewCollectionName] = useState<string>("");
    const [newItemText, setNewItemText] = useState<string>("");
    const [isEditing, setIsEditing] = useState(false);
    const [searchText, setSearchText] = useState("");
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [nameDrafts, setNameDrafts] = useState<Record<string, string>>({});
    const [collectionNameDraft, setCollectionNameDraft] = useState<string | null>(null);
    const dragRef = useRef<{ id: string; target: string } | null>(null);
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const editorHeadingRef = useRef<HTMLHeadingElement | null>(null);
    const [isLoaded, setIsLoaded] = useState(false);
    const [storageMessage, setStorageMessage] = useState("กำลังโหลดข้อมูลที่บันทึกไว้…");
    const [deletedEntries, setDeletedEntries] = useState<DeletedEntry[]>([]);
    const homeInputRef = useRef<HTMLInputElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const wheelButtonRef = useRef<HTMLButtonElement | null>(null);
    const editButtonRef = useRef<HTMLButtonElement | null>(null);
    const undoButtonRef = useRef<HTMLButtonElement | null>(null);
    const lastDeletedEntry = deletedEntries.at(-1);

    useEffect(() => {
        // Load browser-only data after hydration; never overwrite it with server defaults.
        /* eslint-disable react-hooks/set-state-in-effect */
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved !== null) {
                const parsed: unknown = JSON.parse(saved);
                if (!isCollections(parsed)) throw new Error("Invalid saved collections");
                setCollections(parsed);
            }
            setStorageMessage("บันทึกอัตโนมัติในเบราว์เซอร์นี้");
        } catch {
            setStorageMessage("อ่านข้อมูลเดิมไม่ได้ กำลังใช้รายการเริ่มต้น การแก้ไขครั้งถัดไปจะบันทึกแทนข้อมูลเดิม");
        }
        setIsLoaded(true);
        /* eslint-enable react-hooks/set-state-in-effect */
    }, []);

    const lastSavedCollectionsRef = useRef(collections);
    useEffect(() => {
        if (!isLoaded || lastSavedCollectionsRef.current === collections) return;
        lastSavedCollectionsRef.current = collections;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(collections));
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setStorageMessage("บันทึกในเครื่องนี้แล้ว");
        } catch {
            setStorageMessage("บันทึกไม่สำเร็จ ข้อมูลอยู่ในหน้านี้ชั่วคราว กรุณาอย่ารีเฟรช");
        }
    }, [collections, isLoaded]);

    const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeServerSnapshot);
    const [isResultDialogOpen, setIsResultDialogOpen] = useState(false);
    const [isSpinning, setIsSpinning] = useState(false);
    const [winner, setWinner] = useState<string | null>(null);
    const [winnerItem, setWinnerItem] = useState<WheelItem | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const currentRotationRef = useRef(0);
    const animationFrameRef = useRef<number | null>(null);
    const activeCollection = collections.find((col) => col.id === activeCollectionId);
    const segments = getWheelSegments(currentItems);
    const enabledCount = segments.length;

    const cancelSpin = useCallback(() => {
        if (animationFrameRef.current !== null) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }
    }, []);
    useEffect(() => cancelSpin, [cancelSpin]);
    useEffect(() => {
        document.documentElement.classList.toggle("dark", theme === "dark");
    }, [theme]);
    useEffect(() => {
        if (!isLoaded) return;
        if (activeCollectionId && isEditing) editorHeadingRef.current?.focus({ preventScroll: true });
        else if (activeCollectionId) {
            const target = wheelButtonRef.current?.disabled ? editButtonRef.current : wheelButtonRef.current;
            target?.focus({ preventScroll: true });
        }
        else if (showCreateForm) homeInputRef.current?.focus();
        else searchInputRef.current?.focus({ preventScroll: true });
        if (!showCreateForm && typeof window !== "undefined") window.scrollTo(0, 0);
    }, [activeCollectionId, isLoaded, isEditing, showCreateForm]);
    useEffect(() => {
        if (lastDeletedEntry) undoButtonRef.current?.focus();
    }, [lastDeletedEntry]);

    const handleSelectCollection = (collection: WheelCollection) => {
        cancelSpin();
        setIsSpinning(false);
        setIsResultDialogOpen(false);
        setActiveCollectionId(collection.id);
        setCollectionNameDraft(null);
        setIsEditing(false);
        setCurrentItems([...collection.items]);
        setNewItemText("");
        setNameDrafts({});
        setWinner(null);
        setWinnerItem(null);
        currentRotationRef.current = 0;
    };
    const handleBackToHome = () => {
        cancelSpin();
        setIsSpinning(false);
        setIsResultDialogOpen(false);
        setActiveCollectionId(null);
        setIsEditing(false);
        setWinner(null);
        setWinnerItem(null);
    };
    const handleDeleteCollection = (id: string) => {
        if (collections.length <= 1) return;
        const index = collections.findIndex((col) => col.id === id);
        if (index < 0) return;
        setDeletedEntries((entries) => [...entries, { type: "collection", value: collections[index], index }]);
        setCollections((previous) => previous.filter((col) => col.id !== id));
    };
    const handleUndoDelete = () => {
        if (!lastDeletedEntry || animationFrameRef.current !== null) return;
        const entry = lastDeletedEntry;
        if (entry.type === "collection") {
            setCollections((previous) => {
                const restored = [...previous];
                restored.splice(entry.index, 0, entry.value);
                return restored;
            });
        } else {
            const collection = collections.find((col) => col.id === entry.collectionId);
            if (!collection) return;
            const restored = [...collection.items];
            restored.splice(entry.index, 0, entry.value);
            setCollections((previous) => previous.map((col) => col.id === entry.collectionId ? { ...col, items: restored } : col));
            if (activeCollectionId === entry.collectionId) setCurrentItems(restored);
        }
        setDeletedEntries((entries) => entries.slice(0, -1));
        if (isEditing) editorHeadingRef.current?.focus();
        else if (activeCollectionId) wheelButtonRef.current?.focus();
        else searchInputRef.current?.focus();
    };
    const getItemColor = (item: WheelItem, index: number) => item.color || PASTEL_RAINBOW_COLORS[index % PASTEL_RAINBOW_COLORS.length];
    const updateItems = (items: WheelItem[]) => {
        setCurrentItems(items);
        setCollections((previous) => previous.map((col) => col.id === activeCollectionId ? { ...col, items } : col));
    };
    const handleToggleItem = (id: string) => {
        if (animationFrameRef.current !== null || !activeCollectionId) return;
        updateItems(currentItems.map((item) => item.id === id ? { ...item, enabled: item.enabled === false } : item));
        setWinner(null);
        setWinnerItem(null);
    };
    const handleRenameItem = (id: string, text: string) => {
        if (animationFrameRef.current !== null) return;
        setNameDrafts((previous) => ({ ...previous, [id]: text }));
        if (!text.trim()) return;
        updateItems(currentItems.map((item) => item.id === id ? { ...item, text: text.trim() } : item));
        setWinner(null);
        setWinnerItem(null);
    };
    const handleRenameCollection = (name: string) => {
        if (!activeCollectionId || animationFrameRef.current !== null) return;
        setCollectionNameDraft(name);
        if (!name.trim()) return;
        setCollections((previous) => previous.map((col) => col.id === activeCollectionId ? { ...col, name: name.trim() } : col));
    };
    const handleMoveItem = (id: string, targetId: string) => {
        if (animationFrameRef.current !== null || id === targetId) return;
        const from = currentItems.findIndex((item) => item.id === id);
        const to = currentItems.findIndex((item) => item.id === targetId);
        if (from < 0 || to < 0) return;
        const reordered = [...currentItems];
        const [item] = reordered.splice(from, 1);
        reordered.splice(to, 0, item);
        updateItems(reordered);
    };
    const handleRandomizeColors = () => {
        if (animationFrameRef.current !== null || !activeCollectionId) return;
        const colors: string[] = [];
        const items = currentItems.map((item, index) => {
            const available = PASTEL_RAINBOW_COLORS.filter((color) => color !== colors[index - 1] && (index !== currentItems.length - 1 || color !== colors[0]));
            const color = available[Math.floor(Math.random() * available.length)];
            colors.push(color);
            return { ...item, color };
        });
        updateItems(items);
    };
    const handleResetRainbowOrder = () => {
        if (animationFrameRef.current !== null || !activeCollectionId) return;
        updateItems(currentItems.map((item, index) => ({ ...item, color: PASTEL_RAINBOW_COLORS[index % PASTEL_RAINBOW_COLORS.length] })));
    };

    const drawWheel = useCallback((rotation = 0, isDark = false) => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        const fontFamily = getComputedStyle(canvas).fontFamily;
        const center = canvas.width / 2;
        const radius = center - 12;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const wheelSegments = getWheelSegments(currentItems);
        if (wheelSegments.length === 0) {
            ctx.fillStyle = isDark ? "#a3c4e2" : "#5e7793";
            ctx.font = `16px ${fontFamily}`;
            ctx.textAlign = "center";
            ctx.fillText("เปิดอย่างน้อย 1 ตัวเลือกเพื่อหมุน", center, center);
            return;
        }
        wheelSegments.forEach(({ item, startAngle, endAngle }, index) => {
            const angle = rotation + startAngle;
            const arcSize = endAngle - startAngle;
            ctx.beginPath();
            ctx.moveTo(center, center);
            ctx.arc(center, center, radius, angle, angle + arcSize);
            ctx.closePath();
            ctx.fillStyle = item.color || PASTEL_RAINBOW_COLORS[index % PASTEL_RAINBOW_COLORS.length];
            ctx.fill();
            ctx.strokeStyle = isDark ? "#283d54" : "#ffffff";
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.save();
            ctx.translate(center, center);
            ctx.rotate(angle + arcSize / 2);
            ctx.textAlign = "right";
            ctx.textBaseline = "middle";
            ctx.fillStyle = "#173e62";
            ctx.font = `bold 14px ${fontFamily}`;
            const label = item.text.length > 16 ? item.text.slice(0, 14) + "…" : item.text;
            if (arcSize > 0.08) ctx.fillText(label, radius - 22, 0, radius - 85);
            ctx.restore();
        });
        ctx.beginPath();
        ctx.arc(center, center, radius, 0, 2 * Math.PI);
        ctx.strokeStyle = isDark ? "#324c68" : "#ffffff";
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(center, center, 52, 0, 2 * Math.PI);
        ctx.fillStyle = "#0079c8";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";
        ctx.font = `bold 14px ${fontFamily}`;
        ctx.fillText("หมุน!", center, center + 22);
        ctx.font = `10px ${fontFamily}`;
        ctx.fillText("SPIN", center, center + 36);
    }, [currentItems]);
    useEffect(() => {
        if (activeCollectionId) drawWheel(currentRotationRef.current, theme === "dark");
        let cancelled = false;
        document.fonts?.ready.then(() => {
            if (!cancelled && activeCollectionId && animationFrameRef.current === null) {
                drawWheel(currentRotationRef.current, theme === "dark");
            }
        });
        return () => { cancelled = true; };
    }, [drawWheel, theme, activeCollectionId, isEditing]);

    const spinWheel = useCallback(() => {
        if (animationFrameRef.current !== null || !activeCollectionId || !currentItems.some((item) => item.enabled !== false) || isEditing) return;
        setIsSpinning(true);
        setIsResultDialogOpen(false);
        setWinner(null);
        setWinnerItem(null);
        const startAngle = currentRotationRef.current;
        const totalRotation = startAngle + (5 + Math.random() * 5) * 2 * Math.PI + Math.random() * 2 * Math.PI;
        const startTime = performance.now();
        const animateSpin = (time: number) => {
            const progress = Math.min((time - startTime) / 4000, 1);
            const angle = startAngle + (totalRotation - startAngle) * (1 - Math.pow(1 - progress, 3));
            drawWheel(angle, theme === "dark");
            if (progress < 1) {
                animationFrameRef.current = requestAnimationFrame(animateSpin);
            } else {
                animationFrameRef.current = null;
                currentRotationRef.current = totalRotation % (2 * Math.PI);
                setIsSpinning(false);
                const selected = getWinnerAtRotation(currentItems, currentRotationRef.current);
                if (!selected) return;
                setWinner(selected.text);
                setWinnerItem(selected);
                setIsResultDialogOpen(true);
                confetti({ particleCount: 75, spread: 80, origin: { y: 0.5 }, colors: PASTEL_RAINBOW_COLORS });
            }
        };
        animationFrameRef.current = requestAnimationFrame(animateSpin);
    }, [activeCollectionId, currentItems, drawWheel, theme, isEditing]);

    const handleAddItem = (e: React.FormEvent) => {
        e.preventDefault();
        if (animationFrameRef.current !== null || !newItemText.trim() || !activeCollectionId) return;
        const colors = PASTEL_RAINBOW_COLORS.filter((color) => color !== currentItems.at(-1)?.color);
        updateItems([...currentItems, { id: crypto.randomUUID(), text: newItemText.trim(), color: colors[Math.floor(Math.random() * colors.length)], enabled: true }]);
        setNewItemText("");
    };
    const handleDeleteItem = (id: string) => {
        if (animationFrameRef.current !== null || !activeCollectionId || currentItems.length <= 2) return;
        const index = currentItems.findIndex((item) => item.id === id);
        if (index < 0) return;
        setDeletedEntries((entries) => [...entries, { type: "item", value: currentItems[index], collectionId: activeCollectionId, index }]);
        updateItems(currentItems.filter((item) => item.id !== id));
    };
    const handleCreateCollection = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCollectionName.trim()) return;
        const collection: WheelCollection = {
            id: crypto.randomUUID(), name: newCollectionName.trim(),
            items: [
                { id: crypto.randomUUID(), text: "ตัวเลือกที่ 1", color: PASTEL_RAINBOW_COLORS[0] },
                { id: crypto.randomUUID(), text: "ตัวเลือกที่ 2", color: PASTEL_RAINBOW_COLORS[1] },
            ],
        };
        setCollections((previous) => [...previous, collection]);
        setNewCollectionName("");
        handleSelectCollection(collection);
        setShowCreateForm(false);
        setIsEditing(true);
    };
    const handleOpenEditor = () => {
        cancelSpin();
        setIsSpinning(false);
        setIsResultDialogOpen(false);
        setIsEditing(true);
    };
const handleToggleTheme = () => {
        try {
            localStorage.setItem("wheel-theme", theme === "light" ? "dark" : "light");
            themeListeners.forEach((listener) => listener());
        } catch { /* Theme storage may be unavailable. */ }
    };

    const filteredCollections = collections.filter((col) =>
        `${col.name} ${col.items.map((item) => item.text).join(" ")}`.toLocaleLowerCase().includes(searchText.trim().toLocaleLowerCase())
    );
    const collectionIcons = [Utensils, Compass, Gamepad2, Film, Dumbbell];

    const undoNotice = (lastDeletedEntry && (
                        <div className="undo-notice">
                            <div><p role="status">ลบ{lastDeletedEntry.type === "collection" ? `หมวดหมู่ “${lastDeletedEntry.value.name}”` : `ตัวเลือก “${lastDeletedEntry.value.text}”`} แล้ว</p><small>เลิกทำได้จนกว่าจะรีเฟรชหรือปิดหน้านี้</small></div>
                            <Button ref={undoButtonRef} variant="outline" onClick={handleUndoDelete} disabled={isSpinning}>เลิกทำ</Button>
                        </div>
                    ));

    if (!isLoaded) {
        return <main className="kanta-loading" aria-busy="true"><KantaMascot className="size-20" /><p role="status">กำลังโหลดหมวดหมู่…</p></main>;
    }

    return (
        <main className="kanta-app">
            <div className="app-shell">
                <header className="app-header">
                    <a className="brand" href="#" onClick={(e) => { e.preventDefault(); handleBackToHome(); }} aria-label="Kanta กลับหน้าหมวดหมู่">
                        <KantaMascot className="brand-mascot" />
                        <span>Kanta<Sparkles className="size-3.5 text-amber-400" /></span>
                    </a>
                    <div className="header-actions">
                        <Button variant="ghost" size="icon" className="theme-button" onClick={handleToggleTheme} aria-label={theme === "light" ? "ใช้ธีมมืด" : "ใช้ธีมสว่าง"}>
                            {theme === "light" ? <Sun className="size-5" /> : <Moon className="size-5" />}
                        </Button>
                    </div>
                </header>

                <div className={cn("app-content", activeCollectionId && "workspace-content")}>
                    {!isEditing && undoNotice}

                    {!activeCollectionId ? (
                        <section className="folder-page">
                            <div className="welcome-banner">
                                <div className="welcome-copy"><KantaMascot className="welcome-mascot" /><div><p className="eyebrow">YOUR LITTLE DECISION HELPER</p><h1>วันนี้เลือกอะไรดี? <span>✨</span></h1><p>เรื่องเลือกยาก… ให้คันตะช่วยหมุน</p></div></div>
                                <Button className="primary-pill" onClick={() => setShowCreateForm(!showCreateForm)} aria-expanded={showCreateForm} aria-controls="create-collection"><Plus className="size-4" /> สร้างหมวดหมู่</Button>
                            </div>

                            {showCreateForm && (
                                <form id="create-collection" onSubmit={handleCreateCollection} className="create-form surface-panel">
                                    <label htmlFor="collection-name">ตั้งชื่อหมวดหมู่ใหม่</label>
                                    <div className="input-row"><Input ref={homeInputRef} id="collection-name" placeholder="เช่น กินอะไรดี?, ที่เที่ยววันหยุด" value={newCollectionName} onChange={(e) => setNewCollectionName(e.target.value)} required /><Button type="submit" className="primary-pill"><FolderPlus className="size-4" /> สร้างหมวดหมู่</Button></div>
                                </form>
                            )}

                            <div className="folder-toolbar">
                                <div className="search-field"><Search className="size-4" /><label htmlFor="folder-search" className="sr-only">ค้นหาหมวดหมู่</label><Input ref={searchInputRef} id="folder-search" placeholder="ค้นหาหมวดหมู่หรือตัวเลือก…" value={searchText} onChange={(e) => setSearchText(e.target.value)} /></div>
                                <span className="folder-count"><FolderOpen className="size-4" /> ทั้งหมด <b>{collections.length}</b></span>
                            </div>
                            <h2 className="section-label">หมวดหมู่ของคุณ <span>{filteredCollections.length} หมวดหมู่</span></h2>
                            <div className="folder-grid">
                                {filteredCollections.map((col) => {
                                    const iconIndex = collections.findIndex((entry) => entry.id === col.id) % collectionIcons.length;
                                    const Icon = collectionIcons[iconIndex];
                                    return (
                                        <article key={col.id} className={`folder-card card-tone-${iconIndex}`}>
                                            <div className="folder-card-top"><span className="folder-icon"><Icon className="size-5" /></span><span className="count-badge">{col.items.length} รายการ</span></div>
                                            <h3 title={col.name}>{col.name}</h3>
                                            <div className="item-preview">{col.items.slice(0, 3).map((item) => <span key={item.id}>{item.text}</span>)}</div>
                                            <div className="folder-card-actions">
                                                <button type="button" onClick={() => handleSelectCollection(col)} aria-label={`เปิดหมวดหมู่ ${col.name}`} className="open-folder">หมุนเลย <ChevronRight className="size-4" /></button>
                                                <Menu.Root>
                                                    <Menu.Trigger aria-label={`เมนูหมวดหมู่ ${col.name}`} className="folder-menu-trigger"><MoreVertical className="size-5" /></Menu.Trigger>
                                                    <Menu.Portal>
                                                        <Menu.Positioner side="bottom" align="end" sideOffset={6} className="folder-menu-positioner">
                                                            <Menu.Popup className="folder-menu-popup">
                                                                <Menu.Item className="folder-menu-item" onClick={() => { handleSelectCollection(col); setIsEditing(true); }}><PencilLine className="size-4" /> แก้ไข</Menu.Item>
                                                                <Menu.Item className="folder-menu-item folder-menu-delete" disabled={collections.length <= 1} aria-label={`ลบหมวดหมู่ ${col.name}`} onClick={() => handleDeleteCollection(col.id)}><Trash2 className="size-4" /> ลบ</Menu.Item>
                                                            </Menu.Popup>
                                                        </Menu.Positioner>
                                                    </Menu.Portal>
                                                </Menu.Root>
                                            </div>
                                        </article>
                                    );
                                })}
                                <button type="button" className="add-folder-card" onClick={() => setShowCreateForm(true)}><span><Plus className="size-6" /></span><strong>เพิ่มหมวดหมู่ใหม่</strong><small>สร้างตัวเลือกในแบบของคุณ</small></button>
                            </div>
                            {filteredCollections.length === 0 && <p role="status" className="empty-search">ไม่พบหมวดหมู่ ลองค้นหาด้วยคำอื่น หรือสร้างหมวดหมู่ใหม่</p>}
                            <aside className="kanta-tip"><KantaMascot className="tip-mascot" /><div><strong>เลือกไม่ถูกใช่ไหม? คันตะช่วยได้! ✨</strong><p>รวมตัวเลือกที่ชอบไว้ในหมวดหมู่ แล้วให้วงล้อช่วยตัดสินใจในวันที่คิดไม่ออก</p></div></aside>
                        </section>
                    ) : (
                        <section className="wheel-page">
                            <div className="wheel-page-heading"><Button variant="secondary" size="icon" onClick={handleBackToHome} aria-label="กลับหน้าหมวดหมู่"><ArrowLeft className="size-4" /></Button><div><h1>{activeCollection?.name} <Sparkles className="size-4 text-amber-400" /></h1><p>เปิด {enabledCount} จาก {currentItems.length} รายการ · โอกาสเท่ากัน</p></div><Button variant="ghost" className="change-folder" onClick={handleBackToHome}>เปลี่ยน <ChevronRight className="size-3.5" /></Button></div>
                            <div className="wheel-stage">
                                <div className="wheel-pointer" aria-hidden="true"><span /></div>
                                <button ref={wheelButtonRef} type="button" disabled={isSpinning || enabledCount === 0} aria-label="คลิกที่วงล้อเพื่อเริ่มหมุน" onClick={spinWheel} className={cn("wheel-canvas-button", isSpinning && "is-spinning")}>
                                    <canvas ref={canvasRef} width={440} height={440} aria-hidden="true" />
                                    {enabledCount > 0 && <KantaMascot className="wheel-center-mascot" />}
                                </button>
                            </div>
                            <p role="status" className="wheel-hint">{enabledCount === 0 ? "เปิดอย่างน้อย 1 ตัวเลือกในหน้าแก้ไขเพื่อเริ่มหมุน" : isSpinning ? "คันตะกำลังเลือกให้… รอลุ้นได้เลย!" : "แตะที่วงล้อ หรือกดปุ่มด้านล่างเพื่อเริ่มหมุน"}</p>
                            <div className="result-card"><KantaMascot className="result-mascot" /><div><span className="soft-badge"><Sparkles className="size-3" /> {winner ? "ผลการสุ่มล่าสุด" : "ให้คันตะช่วยเลือก"}</span><h2>{winner || "คำตอบดี ๆ รออยู่!"}</h2><p>{winner ? "ลองตัวเลือกนี้ดู แล้วค่อยกลับมาหมุนด้วยกันใหม่นะ" : "ไม่ว่าจะเรื่องกิน เรื่องเที่ยว หรือเรื่องเล็ก ๆ ในทุกวัน"}</p></div></div>
                            <div className="wheel-controls"><Button ref={editButtonRef} variant="secondary" onClick={handleOpenEditor} disabled={isSpinning}><PencilLine className="size-4" /> แก้ไขรายการ</Button><Button className="primary-pill" onClick={spinWheel} disabled={isSpinning || enabledCount === 0}><RotateCw className={cn("size-4", isSpinning && "animate-spin")} />{isSpinning ? "กำลังหมุน..." : winner ? "หมุนอีกครั้ง" : "หมุนวงล้อ"}</Button></div>
                            <details className="wheel-options"><summary>ดูตัวเลือกทั้งหมด ({currentItems.length})</summary><div>{currentItems.map((item, index) => <span key={item.id}><i style={{ backgroundColor: getItemColor(item, index) }} />{item.text}{item.enabled === false ? " · พักไว้" : ""}</span>)}</div></details>
                        </section>
                    )}
                    {storageMessage !== "บันทึกในเครื่องนี้แล้ว" && storageMessage !== "บันทึกอัตโนมัติในเบราว์เซอร์นี้" && (
                        <p role="status" className="storage-status">{storageMessage}</p>
                    )}
                </div>

            </div>
            {isEditing && activeCollection && (
                <Dialog open={isEditing} onOpenChange={setIsEditing}>
                    <DialogContent className="kanta-app editor-dialog" finalFocus={editButtonRef}>
                        <section className="editor-page">
                            {undoNotice}
                            <DialogHeader className="pr-8"><DialogTitle ref={editorHeadingRef} tabIndex={-1}>แก้ไขหมวดหมู่และรายการ</DialogTitle><DialogDescription>แก้ชื่อ เพิ่มรายการ เปิด–ปิด หรือลากเรียงลำดับ บันทึกอัตโนมัติ</DialogDescription></DialogHeader>
                            <div className="surface-panel editor-settings">
                                <label htmlFor="edit-collection-name" className="section-label">ชื่อหมวดหมู่</label>
                                <Input id="edit-collection-name" value={collectionNameDraft ?? activeCollection?.name ?? ""} onChange={(e) => handleRenameCollection(e.target.value)} onBlur={() => setCollectionNameDraft(null)} disabled={isSpinning} aria-invalid={collectionNameDraft !== null && !collectionNameDraft.trim()} aria-describedby="collection-name-help" />
                                <p id="collection-name-help" className="helper-text mt-2" role={collectionNameDraft !== null && !collectionNameDraft.trim() ? "alert" : undefined}>{collectionNameDraft !== null && !collectionNameDraft.trim() ? "ชื่อต้องไม่ว่าง ระบบจะใช้ชื่อที่บันทึกไว้ล่าสุด" : "แก้ชื่อได้ทันที บันทึกอัตโนมัติ"}</p>
                                <div className="editor-color-actions"><Button variant="secondary" onClick={handleRandomizeColors} disabled={isSpinning}><Shuffle className="size-4" /> สุ่มสี</Button><Button variant="secondary" onClick={handleResetRainbowOrder} disabled={isSpinning}><Palette className="size-4" /> ใช้โทนฟ้า</Button></div>
                            </div>
                            <div className="editor-list-heading"><h2>รายการในวงล้อ <span className="count-badge">{currentItems.length} รายการ</span></h2></div>
                            <p id="item-help" className="helper-text">เปิดใช้งาน {enabledCount} จาก {currentItems.length} ตัวเลือก · ปิดตัวเลือกเพื่อพักไว้โดยไม่ต้องลบ</p>
                            <p id="reorder-help" className="helper-text">แก้ชื่อได้ในช่องข้อความ · ลากที่จุดจับเพื่อเรียงลำดับ หรือโฟกัสจุดจับแล้วกดลูกศรขึ้น–ลง</p>
                            {enabledCount === 0 && <p role="status" className="selection-warning">เปิดอย่างน้อย 1 ตัวเลือกเพื่อหมุนวงล้อ</p>}
                            <div className="editor-item-list" role="list" aria-describedby="item-help">
                                {currentItems.map((item, idx) => {
                                    const enabled = item.enabled !== false;
                                    return (
                                        <div key={item.id} data-item-id={item.id} role="listitem" className={cn("editor-item option-row", !enabled && "option-disabled", draggingId === item.id && "option-dragging")}>
                                            <div className="option-main">
                                                <button type="button" className="reorder-handle" aria-label={`เรียงลำดับ ${item.text}`} aria-describedby="reorder-help" disabled={isSpinning}
                                                    onPointerDown={(e) => { if (e.button !== 0) return; e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId); dragRef.current = { id: item.id, target: item.id }; setDraggingId(item.id); }}
                                                    onPointerMove={(e) => { const drag = dragRef.current; if (!drag) return; const row = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-item-id]'); if (row && e.currentTarget.closest('[role="list"]')?.contains(row)) drag.target = row.getAttribute('data-item-id') || drag.id; }}
                                                    onPointerUp={() => { const drag = dragRef.current; dragRef.current = null; setDraggingId(null); if (drag) handleMoveItem(drag.id, drag.target); }}
                                                    onPointerCancel={() => { dragRef.current = null; setDraggingId(null); }}
                                                    onKeyDown={(e) => { if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return; e.preventDefault(); const target = currentItems[idx + (e.key === "ArrowUp" ? -1 : 1)]; if (target) handleMoveItem(item.id, target.id); }}
                                                ><GripVertical className="size-4" /></button>
                                                <span className="item-number" style={{ backgroundColor: getItemColor(item, idx) }}>{idx + 1}</span><div className="item-text"><Input aria-label={`แก้ไขชื่อรายการ ${idx + 1}`} value={nameDrafts[item.id] ?? item.text} onChange={(e) => handleRenameItem(item.id, e.target.value)} onBlur={() => setNameDrafts((previous) => { const next = { ...previous }; delete next[item.id]; return next; })} disabled={isSpinning} aria-invalid={nameDrafts[item.id] !== undefined && !nameDrafts[item.id].trim()} />{nameDrafts[item.id] !== undefined && !nameDrafts[item.id].trim() && <small role="alert">ชื่อต้องไม่ว่าง ระบบจะใช้ชื่อเดิม</small>}{!enabled && <small>พักไว้ · ไม่ร่วมสุ่ม</small>}</div>
                                                <button type="button" role="switch" aria-label={`เปิดใช้งาน ${item.text}`} aria-checked={enabled} onClick={() => handleToggleItem(item.id)} disabled={isSpinning} className="switch-control"><span className="switch-track"><span /></span></button>
                                                <Button variant="ghost" size="icon" onClick={() => handleDeleteItem(item.id)} aria-label={`ลบตัวเลือก ${item.text}`} disabled={isSpinning || currentItems.length <= 2} className="delete-item"><Trash2 className="size-4" /></Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            <form onSubmit={handleAddItem} className="surface-panel add-item-form"><label htmlFor="item-text">เพิ่มตัวเลือกใหม่</label><div className="input-row"><Input id="item-text" placeholder="พิมพ์ชื่อรายการใหม่…" value={newItemText} onChange={(e) => setNewItemText(e.target.value)} required /><Button type="submit" aria-label="เพิ่มตัวเลือก" className="add-item-button"><Plus className="size-5" /><span className="sr-only">เพิ่ม</span></Button></div></form>
                            <Button className="primary-pill editor-done" onClick={() => setIsEditing(false)}><Check className="size-5" /> เสร็จสิ้น</Button>
                        </section>
                    </DialogContent>
                </Dialog>
            )}
            {winner && activeCollection && <WinnerDialog isResultDialogOpen={isResultDialogOpen} setIsResultDialogOpen={setIsResultDialogOpen} winner={winner} winnerItem={winnerItem} activeCollection={activeCollection} spinWheel={spinWheel} returnFocusRef={wheelButtonRef} />}
        </main>
    );
}

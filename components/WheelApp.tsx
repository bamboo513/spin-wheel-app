"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useSyncExternalStore,
} from "react";
import { CollectionIcon, WheelCollection, WheelItem } from "@/types/wheel";
import confetti from "canvas-confetti";
import AppHeader from "@/components/wheel/AppHeader";
import CategoryDialog from "@/components/wheel/CategoryDialog";
import CategoryPage from "@/components/wheel/CategoryPage";
import WheelPage from "@/components/wheel/WheelPage";
import WheelStage from "@/components/wheel/WheelStage";
import WheelItemEditor from "@/components/wheel/WheelItemEditor";
import UndoNotice from "@/components/wheel/UndoNotice";
import DeleteConfirmationDialog from "@/components/wheel/DeleteConfirmationDialog";
import { COLLECTION_ICONS } from "@/components/wheel/category-icons";
import {
  DEFAULT_COLLECTIONS,
  PASTEL_RAINBOW_COLORS,
  STORAGE_KEY,
  isCollections,
} from "@/lib/wheel-data";
import { drawWheelCanvas } from "@/lib/draw-wheel";
import WinnerDialog from "@/components/WinnerDialog";
import KantaMascot from "@/components/KantaMascot";
import { cn } from "@/lib/utils";
import { getWheelSegments, getWinnerAtRotation } from "@/lib/wheel";

type DeletedEntry =
  | { type: "collection"; value: WheelCollection; index: number }
  | { type: "item"; value: WheelItem; collectionId: string; index: number };

type PendingDelete =
  | { type: "collection"; id: string; name: string }
  | { type: "item"; id: string; name: string; collectionId: string };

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
  try {
    saved = localStorage.getItem("wheel-theme");
  } catch {
    /* Storage may be unavailable. */
  }
  if (saved === "light" || saved === "dark") return saved;
  return "light";
}

function getThemeServerSnapshot(): "light" | "dark" {
  return "light";
}

export default function WheelApp() {
  const [collections, setCollections] =
    useState<WheelCollection[]>(DEFAULT_COLLECTIONS);
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(
    null,
  );
  const [currentItems, setCurrentItems] = useState<WheelItem[]>([]);
  const [newCollectionName, setNewCollectionName] = useState<string>("");
  const [newCollectionIcon, setNewCollectionIcon] =
    useState<CollectionIcon>("general");
  const [newItemText, setNewItemText] = useState<string>("");
  const [isEditing, setIsEditing] = useState(false);
  const [editingCollectionId, setEditingCollectionId] = useState<string | null>(
    null,
  );
  const editTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [searchText, setSearchText] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [nameDrafts, setNameDrafts] = useState<Record<string, string>>({});
  const [collectionNameDraft, setCollectionNameDraft] = useState<string | null>(
    null,
  );
  const dragRef = useRef<{ id: string; target: string } | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const editorHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [storageMessage, setStorageMessage] = useState(
    "กำลังโหลดข้อมูลที่บันทึกไว้…",
  );
  const [deletedEntries, setDeletedEntries] = useState<DeletedEntry[]>([]);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(
    null,
  );
  const deleteCancelRef = useRef<HTMLButtonElement | null>(null);
  const createHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const createButtonRef = useRef<HTMLButtonElement | null>(null);
  const categoryHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const wheelButtonRef = useRef<HTMLButtonElement | null>(null);
  const inlineHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const undoButtonRef = useRef<HTMLButtonElement | null>(null);
  const lastDeletedEntry = deletedEntries.at(-1);

  useEffect(() => {
    // Load browser-only data after hydration; never overwrite it with server defaults.
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) {
        const parsed: unknown = JSON.parse(saved);
        if (!isCollections(parsed))
          throw new Error("Invalid saved collections");
        // Preserve legacy card icons once, so deleting another card cannot change them.
        setCollections(
          parsed.map((collection, index) => ({
            ...collection,
            icon:
              COLLECTION_ICONS.find((entry) => entry.key === collection.icon)
                ?.key ?? COLLECTION_ICONS[index % 5].key,
          })),
        );
      }
      setStorageMessage("บันทึกอัตโนมัติในเบราว์เซอร์นี้");
    } catch {
      setStorageMessage(
        "อ่านข้อมูลเดิมไม่ได้ กำลังใช้รายการเริ่มต้น การแก้ไขครั้งถัดไปจะบันทึกแทนข้อมูลเดิม",
      );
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
      setStorageMessage(
        "บันทึกไม่สำเร็จ ข้อมูลอยู่ในหน้านี้ชั่วคราว กรุณาอย่ารีเฟรช",
      );
    }
  }, [collections, isLoaded]);

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot,
  );
  const [isResultDialogOpen, setIsResultDialogOpen] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [winnerItem, setWinnerItem] = useState<WheelItem | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentRotationRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);
  const activeCollection = collections.find(
    (col) => col.id === activeCollectionId,
  );
  const editingCollection = collections.find(
    (col) => col.id === editingCollectionId,
  );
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
    if (activeCollectionId) {
      const target = wheelButtonRef.current?.disabled
        ? inlineHeadingRef.current
        : wheelButtonRef.current;
      target?.focus({ preventScroll: true });
    } else categoryHeadingRef.current?.focus({ preventScroll: true });
    if (typeof window !== "undefined") window.scrollTo(0, 0);
  }, [activeCollectionId, isLoaded]);
  useEffect(() => {
    if (lastDeletedEntry) undoButtonRef.current?.focus();
  }, [lastDeletedEntry]);

  const handleSelectCollection = (collection: WheelCollection) => {
    setPendingDelete(null);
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
    setPendingDelete(null);
    cancelSpin();
    setIsSpinning(false);
    setIsResultDialogOpen(false);
    setActiveCollectionId(null);
    setIsEditing(false);
    setWinner(null);
    setWinnerItem(null);
  };
  const handleDeleteCollection = (id: string) => {
    if (collections.length <= 1 || animationFrameRef.current !== null) return;
    const index = collections.findIndex((col) => col.id === id);
    if (index < 0) return;
    setDeletedEntries((entries) => [
      ...entries,
      { type: "collection", value: collections[index], index },
    ]);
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
      const collection = collections.find(
        (col) => col.id === entry.collectionId,
      );
      if (!collection) return;
      const restored = [...collection.items];
      restored.splice(entry.index, 0, entry.value);
      setCollections((previous) =>
        previous.map((col) =>
          col.id === entry.collectionId ? { ...col, items: restored } : col,
        ),
      );
      if (activeCollectionId === entry.collectionId) setCurrentItems(restored);
    }
    setDeletedEntries((entries) => entries.slice(0, -1));
    if (isEditing) editorHeadingRef.current?.focus();
    else if (activeCollectionId) wheelButtonRef.current?.focus();
    else categoryHeadingRef.current?.focus();
  };
  const getItemColor = (item: WheelItem, index: number) =>
    item.color || PASTEL_RAINBOW_COLORS[index % PASTEL_RAINBOW_COLORS.length];
  const updateItems = (items: WheelItem[]) => {
    setCurrentItems(items);
    setCollections((previous) =>
      previous.map((col) =>
        col.id === activeCollectionId ? { ...col, items } : col,
      ),
    );
  };
  const handleToggleItem = (id: string) => {
    if (animationFrameRef.current !== null || !activeCollectionId) return;
    updateItems(
      currentItems.map((item) =>
        item.id === id ? { ...item, enabled: item.enabled === false } : item,
      ),
    );
    setWinner(null);
    setWinnerItem(null);
  };
  const handleRenameItem = (id: string, text: string) => {
    if (animationFrameRef.current !== null) return;
    setNameDrafts((previous) => ({ ...previous, [id]: text }));
    if (!text.trim()) return;
    updateItems(
      currentItems.map((item) =>
        item.id === id ? { ...item, text: text.trim() } : item,
      ),
    );
    setWinner(null);
    setWinnerItem(null);
  };
  const handleRenameCollection = (name: string) => {
    if (!editingCollectionId || animationFrameRef.current !== null) return;
    setCollectionNameDraft(name);
    if (!name.trim()) return;
    setCollections((previous) =>
      previous.map((col) =>
        col.id === editingCollectionId ? { ...col, name: name.trim() } : col,
      ),
    );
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
  const drawWheel = useCallback(
    (rotation = 0, isDark = false) => {
      drawWheelCanvas(canvasRef.current, currentItems, rotation, isDark);
    },
    [currentItems],
  );
  useEffect(() => {
    if (activeCollectionId)
      drawWheel(currentRotationRef.current, theme === "dark");
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (
        !cancelled &&
        activeCollectionId &&
        animationFrameRef.current === null
      ) {
        drawWheel(currentRotationRef.current, theme === "dark");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [drawWheel, theme, activeCollectionId, isEditing]);

  const spinWheel = useCallback(() => {
    if (
      animationFrameRef.current !== null ||
      !activeCollectionId ||
      !currentItems.some((item) => item.enabled !== false) ||
      isEditing ||
      pendingDelete !== null
    )
      return;
    setIsSpinning(true);
    setIsResultDialogOpen(false);
    setWinner(null);
    setWinnerItem(null);
    const startAngle = currentRotationRef.current;
    const totalRotation =
      startAngle +
      (5 + Math.random() * 5) * 2 * Math.PI +
      Math.random() * 2 * Math.PI;
    const startTime = performance.now();
    const animateSpin = (time: number) => {
      const progress = Math.min((time - startTime) / 4000, 1);
      const angle =
        startAngle +
        (totalRotation - startAngle) * (1 - Math.pow(1 - progress, 3));
      drawWheel(angle, theme === "dark");
      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animateSpin);
      } else {
        animationFrameRef.current = null;
        currentRotationRef.current = totalRotation % (2 * Math.PI);
        setIsSpinning(false);
        const selected = getWinnerAtRotation(
          currentItems,
          currentRotationRef.current,
        );
        if (!selected) return;
        setWinner(selected.text);
        setWinnerItem(selected);
        setIsResultDialogOpen(true);
        confetti({
          particleCount: 75,
          spread: 80,
          origin: { y: 0.5 },
          colors: PASTEL_RAINBOW_COLORS,
        });
      }
    };
    animationFrameRef.current = requestAnimationFrame(animateSpin);
  }, [
    activeCollectionId,
    currentItems,
    drawWheel,
    theme,
    isEditing,
    pendingDelete,
  ]);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      animationFrameRef.current !== null ||
      !newItemText.trim() ||
      !activeCollectionId
    )
      return;
    const colors = PASTEL_RAINBOW_COLORS.filter(
      (color) => color !== currentItems.at(-1)?.color,
    );
    updateItems([
      ...currentItems,
      {
        id: crypto.randomUUID(),
        text: newItemText.trim(),
        color: colors[Math.floor(Math.random() * colors.length)],
        enabled: true,
      },
    ]);
    setNewItemText("");
  };
  const handleDeleteItem = (id: string) => {
    if (
      animationFrameRef.current !== null ||
      !activeCollectionId ||
      currentItems.length <= 2
    )
      return;
    const index = currentItems.findIndex((item) => item.id === id);
    if (index < 0) return;
    setDeletedEntries((entries) => [
      ...entries,
      {
        type: "item",
        value: currentItems[index],
        collectionId: activeCollectionId,
        index,
      },
    ]);
    updateItems(currentItems.filter((item) => item.id !== id));
  };
  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;
    const collection: WheelCollection = {
      id: crypto.randomUUID(),
      name: newCollectionName.trim(),
      icon: newCollectionIcon,
      items: [
        {
          id: crypto.randomUUID(),
          text: "ตัวเลือกที่ 1",
          color: PASTEL_RAINBOW_COLORS[0],
        },
        {
          id: crypto.randomUUID(),
          text: "ตัวเลือกที่ 2",
          color: PASTEL_RAINBOW_COLORS[1],
        },
      ],
    };
    setCollections((previous) => [...previous, collection]);
    setNewCollectionName("");
    setNewCollectionIcon("general");
    handleSelectCollection(collection);
    setShowCreateForm(false);
  };
  const requestDeleteCollection = (id: string) => {
    if (collections.length <= 1 || animationFrameRef.current !== null) return;
    const collection = collections.find((entry) => entry.id === id);
    if (collection)
      setPendingDelete({ type: "collection", id, name: collection.name });
  };
  const requestDeleteItem = (id: string) => {
    if (
      !activeCollectionId ||
      currentItems.length <= 2 ||
      animationFrameRef.current !== null
    )
      return;
    const item = currentItems.find((entry) => entry.id === id);
    if (item)
      setPendingDelete({
        type: "item",
        id,
        name: item.text,
        collectionId: activeCollectionId,
      });
  };
  const confirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.type === "collection")
      handleDeleteCollection(pendingDelete.id);
    else if (pendingDelete.collectionId === activeCollectionId)
      handleDeleteItem(pendingDelete.id);
    setPendingDelete(null);
  };
  const handleToggleTheme = () => {
    try {
      localStorage.setItem("wheel-theme", theme === "light" ? "dark" : "light");
      themeListeners.forEach((listener) => listener());
    } catch {
      /* Theme storage may be unavailable. */
    }
  };

  const filteredCollections = collections.filter((col) =>
    `${col.name} ${col.items.map((item) => item.text).join(" ")}`
      .toLocaleLowerCase()
      .includes(searchText.trim().toLocaleLowerCase()),
  );
  const undoNotice = lastDeletedEntry ? (
    <UndoNotice
      message={`ลบ${lastDeletedEntry.type === "collection" ? `หมวดหมู่ “${lastDeletedEntry.value.name}”` : `ตัวเลือก “${lastDeletedEntry.value.text}”`} แล้ว`}
      disabled={isSpinning}
      buttonRef={undoButtonRef}
      onUndo={handleUndoDelete}
    />
  ) : null;

  if (!isLoaded) {
    return (
      <main className="kanta-loading" aria-busy="true">
        <KantaMascot className="size-20" />
        <p role="status">กำลังโหลด…</p>
      </main>
    );
  }

  return (
    <main className="kanta-app">
      <div className="app-shell">
        <AppHeader
          theme={theme}
          onHome={handleBackToHome}
          onToggleTheme={handleToggleTheme}
        />
        <div
          className={cn(
            "app-content",
            activeCollectionId && "workspace-content",
          )}
        >
          {!isEditing && undoNotice}
          {!activeCollectionId ? (
            <CategoryPage
              collections={filteredCollections}
              canDelete={collections.length > 1}
              search={searchText}
              editingId={editingCollectionId}
              headingRef={categoryHeadingRef}
              createButtonRef={createButtonRef}
              editTriggerRef={editTriggerRef}
              onSearch={setSearchText}
              onClearSearch={() => {
                setSearchText("");
                categoryHeadingRef.current?.focus({ preventScroll: true });
              }}
              onCreate={() => setShowCreateForm(true)}
              onOpen={handleSelectCollection}
              onDelete={requestDeleteCollection}
              onEdit={(collection) => {
                setEditingCollectionId(collection.id);
                setCollectionNameDraft(null);
                setIsEditing(true);
              }}
            />
          ) : (
            <WheelPage
              name={activeCollection?.name ?? ""}
              onBack={handleBackToHome}
            >
              <WheelStage
                canvasRef={canvasRef}
                buttonRef={wheelButtonRef}
                enabledCount={enabledCount}
                isSpinning={isSpinning}
                onSpin={spinWheel}
              />
              <section
                className="inline-item-editor"
                aria-label="แก้ไขรายการใต้วงล้อ"
              >
                <WheelItemEditor
                  currentItems={currentItems}
                  isSpinning={isSpinning}
                  draggingId={draggingId}
                  dragRef={dragRef}
                  setDraggingId={setDraggingId}
                  nameDrafts={nameDrafts}
                  setNameDrafts={setNameDrafts}
                  getItemColor={getItemColor}
                  handleRenameItem={handleRenameItem}
                  handleMoveItem={handleMoveItem}
                  handleToggleItem={handleToggleItem}
                  handleDeleteItem={requestDeleteItem}
                  inlineHeadingRef={inlineHeadingRef}
                  isEditing={isEditing}
                  enabledCount={enabledCount}
                  newItemText={newItemText}
                  setNewItemText={setNewItemText}
                  handleAddItem={handleAddItem}
                />
              </section>
            </WheelPage>
          )}
          {storageMessage !== "บันทึกในเครื่องนี้แล้ว" &&
            storageMessage !== "บันทึกอัตโนมัติในเบราว์เซอร์นี้" && (
              <p role="status" className="storage-status">
                {storageMessage}
              </p>
            )}
        </div>
      </div>
      {showCreateForm && (
        <CategoryDialog
          mode="create"
          open={showCreateForm}
          name={newCollectionName}
          icon={newCollectionIcon}
          headingRef={createHeadingRef}
          returnFocusRef={createButtonRef}
          onNameChange={setNewCollectionName}
          onIconChange={setNewCollectionIcon}
          onClose={() => {
            setShowCreateForm(false);
            setNewCollectionName("");
            setNewCollectionIcon("general");
          }}
          onSubmit={handleCreateCollection}
        />
      )}
      {isEditing && editingCollection && (
        <CategoryDialog
          mode="edit"
          open={isEditing}
          name={collectionNameDraft ?? editingCollection.name}
          icon={editingCollection.icon ?? "general"}
          headingRef={editorHeadingRef}
          returnFocusRef={editTriggerRef}
          disabled={isSpinning}
          invalid={collectionNameDraft !== null && !collectionNameDraft.trim()}
          onNameChange={handleRenameCollection}
          onNameBlur={() => setCollectionNameDraft(null)}
          onClose={() => setIsEditing(false)}
          onIconChange={(icon) =>
            setCollections((previous) =>
              previous.map((collection) =>
                collection.id === editingCollectionId
                  ? { ...collection, icon }
                  : collection,
              ),
            )
          }
          onSubmit={(event) => {
            event.preventDefault();
            setIsEditing(false);
          }}
        />
      )}
      {pendingDelete && (
        <DeleteConfirmationDialog
          kind={pendingDelete.type}
          name={pendingDelete.name}
          cancelRef={deleteCancelRef}
          returnFocusRef={
            activeCollectionId ? inlineHeadingRef : categoryHeadingRef
          }
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
      {winner && activeCollection && (
        <WinnerDialog
          isResultDialogOpen={isResultDialogOpen}
          setIsResultDialogOpen={setIsResultDialogOpen}
          winner={winner}
          winnerItem={winnerItem}
          activeCollection={activeCollection}
          spinWheel={spinWheel}
          returnFocusRef={wheelButtonRef}
        />
      )}
    </main>
  );
}

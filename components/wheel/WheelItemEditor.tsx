import type { Dispatch, FormEvent, RefObject, SetStateAction } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WheelItemRow, type ItemRowProps } from "./WheelItemRow";

interface ItemEditorProps extends Omit<ItemRowProps, "item" | "idx"> {
  inlineHeadingRef: RefObject<HTMLHeadingElement | null>;
  isEditing: boolean;
  enabledCount: number;
  newItemText: string;
  setNewItemText: Dispatch<SetStateAction<string>>;
  handleAddItem: (event: FormEvent) => void;
}

export default function WheelItemEditor({
  inlineHeadingRef,
  isEditing,
  enabledCount,
  newItemText,
  setNewItemText,
  handleAddItem,
  currentItems,
  isSpinning,
  draggingId,
  dragRef,
  setDraggingId,
  nameDrafts,
  setNameDrafts,
  getItemColor,
  handleRenameItem,
  handleMoveItem,
  handleToggleItem,
  handleDeleteItem,
}: ItemEditorProps) {
  return (
    <>
      <div className="editor-list-heading">
        <h2 ref={!isEditing ? inlineHeadingRef : undefined} tabIndex={-1}>
          รายการในวงล้อ{" "}
          <span className="count-badge">{currentItems.length} รายการ</span>
        </h2>
      </div>
      <p id="item-help" className="sr-only">
        เปิดใช้งาน {enabledCount} จาก {currentItems.length} ตัวเลือก ·
        ปิดตัวเลือกเพื่อพักไว้โดยไม่ต้องลบ
      </p>
      <p id="reorder-help" className="sr-only">
        แก้ชื่อได้ในช่องข้อความ · ลากที่จุดจับเพื่อเรียงลำดับ
        หรือโฟกัสจุดจับแล้วกดลูกศรขึ้น–ลง
      </p>
      {enabledCount === 0 && (
        <p role="status" className="selection-warning">
          เปิดอย่างน้อย 1 ตัวเลือกเพื่อหมุนวงล้อ
        </p>
      )}
      <div
        className="editor-item-list"
        role="list"
        aria-describedby="item-help"
      >
        {currentItems.map((item, idx) => (
          <WheelItemRow
            key={item.id}
            item={item}
            idx={idx}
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
            handleDeleteItem={handleDeleteItem}
          />
        ))}
      </div>
      <form onSubmit={handleAddItem} className="surface-panel add-item-form">
        <label htmlFor="item-text">เพิ่มตัวเลือกใหม่</label>
        <div className="input-row">
          <Input
            disabled={isSpinning}
            id="item-text"
            placeholder="พิมพ์ชื่อรายการใหม่…"
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            required
          />
          <Button
            type="submit"
            disabled={isSpinning}
            aria-label="เพิ่มตัวเลือก"
            className="add-item-button"
          >
            <Plus className="size-5" />
            <span className="sr-only">เพิ่ม</span>
          </Button>
        </div>
      </form>
    </>
  );
}

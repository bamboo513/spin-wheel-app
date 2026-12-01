import type { Dispatch, RefObject, SetStateAction } from "react";
import { GripVertical, Trash2 } from "lucide-react";
import type { WheelItem } from "@/types/wheel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface ItemRowProps {
  item: WheelItem;
  idx: number;
  currentItems: WheelItem[];
  isSpinning: boolean;
  draggingId: string | null;
  dragRef: RefObject<{ id: string; target: string } | null>;
  setDraggingId: Dispatch<SetStateAction<string | null>>;
  nameDrafts: Record<string, string>;
  setNameDrafts: Dispatch<SetStateAction<Record<string, string>>>;
  getItemColor: (item: WheelItem, index: number) => string;
  handleRenameItem: (id: string, value: string) => void;
  handleMoveItem: (id: string, target: string) => void;
  handleToggleItem: (id: string) => void;
  handleDeleteItem: (id: string) => void;
}

export function WheelItemRow({
  item,
  idx,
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
}: ItemRowProps) {
  const enabled = item.enabled !== false;
  return (
    <div
      data-item-id={item.id}
      role="listitem"
      className={cn(
        "editor-item option-row",
        !enabled && "option-disabled",
        draggingId === item.id && "option-dragging",
      )}
    >
      <div className="option-main">
        <button
          type="button"
          className="reorder-handle"
          aria-label={`เรียงลำดับ ${item.text}`}
          aria-describedby="reorder-help"
          disabled={isSpinning}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            e.currentTarget.focus();
            e.currentTarget.setPointerCapture(e.pointerId);
            dragRef.current = { id: item.id, target: item.id };
            setDraggingId(item.id);
          }}
          onPointerMove={(e) => {
            const drag = dragRef.current;
            if (!drag) return;
            const row = document
              .elementFromPoint(e.clientX, e.clientY)
              ?.closest("[data-item-id]");
            if (row && e.currentTarget.closest('[role="list"]')?.contains(row))
              drag.target = row.getAttribute("data-item-id") || drag.id;
          }}
          onPointerUp={() => {
            const drag = dragRef.current;
            dragRef.current = null;
            setDraggingId(null);
            if (drag) handleMoveItem(drag.id, drag.target);
          }}
          onPointerCancel={() => {
            dragRef.current = null;
            setDraggingId(null);
          }}
          onKeyDown={(e) => {
            if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
            e.preventDefault();
            const target = currentItems[idx + (e.key === "ArrowUp" ? -1 : 1)];
            if (target) handleMoveItem(item.id, target.id);
          }}
        >
          <GripVertical className="size-4" />
        </button>
        <span
          className="item-number"
          style={{ backgroundColor: getItemColor(item, idx) }}
        >
          {idx + 1}
        </span>
        <div className="item-text">
          <Input
            aria-label={`แก้ไขชื่อรายการ ${idx + 1}`}
            value={nameDrafts[item.id] ?? item.text}
            onChange={(e) => handleRenameItem(item.id, e.target.value)}
            onBlur={() =>
              setNameDrafts((previous) => {
                const next = { ...previous };
                delete next[item.id];
                return next;
              })
            }
            disabled={isSpinning}
            aria-invalid={
              nameDrafts[item.id] !== undefined && !nameDrafts[item.id].trim()
            }
          />
          {nameDrafts[item.id] !== undefined && !nameDrafts[item.id].trim() && (
            <small role="alert">ชื่อต้องไม่ว่าง ระบบจะใช้ชื่อเดิม</small>
          )}
          {!enabled && <small>พักไว้ · ไม่ร่วมสุ่ม</small>}
        </div>
        <button
          type="button"
          role="switch"
          aria-label={`เปิดใช้งาน ${item.text}`}
          aria-checked={enabled}
          onClick={() => handleToggleItem(item.id)}
          disabled={isSpinning}
          className="switch-control"
        >
          <span className="switch-track">
            <span />
          </span>
        </button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => handleDeleteItem(item.id)}
          aria-label={`ลบตัวเลือก ${item.text}`}
          disabled={isSpinning || currentItems.length <= 2}
          className="delete-item"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </div>
  );
}

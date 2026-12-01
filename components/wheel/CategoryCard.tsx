import type { RefObject } from "react";
import { Menu } from "@base-ui/react/menu";
import { ChevronRight, MoreVertical, PencilLine, Trash2 } from "lucide-react";
import type { WheelCollection } from "@/types/wheel";
import { getCategoryIcon } from "./category-icons";

interface CategoryCardProps {
  collection: WheelCollection;
  canDelete: boolean;
  menuRef?: RefObject<HTMLButtonElement | null>;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export default function CategoryCard({
  collection,
  canDelete,
  menuRef,
  onOpen,
  onEdit,
  onDelete,
}: CategoryCardProps) {
  const { Icon, label } = getCategoryIcon(collection.icon);
  return (
    <article className="folder-card">
      <div className="folder-card-top">
        <span className="folder-icon" role="img" aria-label={`ไอคอน${label}`}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <span className="count-badge">{collection.items.length} รายการ</span>
      </div>
      <h3 title={collection.name}>{collection.name}</h3>
      <div className="item-preview">
        {collection.items.slice(0, 3).map((item) => (
          <span key={item.id}>{item.text}</span>
        ))}
      </div>
      <div className="folder-card-actions">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`เปิดหมวดหมู่ ${collection.name}`}
          className="open-folder"
        >
          หมุนเลย <ChevronRight className="size-4" />
        </button>
        <Menu.Root>
          <Menu.Trigger
            ref={menuRef}
            aria-label={`เมนูหมวดหมู่ ${collection.name}`}
            className="folder-menu-trigger"
          >
            <MoreVertical className="size-5" />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner
              side="bottom"
              align="end"
              sideOffset={6}
              className="folder-menu-positioner"
            >
              <Menu.Popup className="folder-menu-popup">
                <Menu.Item
                  aria-label={`แก้ไขหมวดหมู่ ${collection.name}`}
                  className="folder-menu-item"
                  onClick={onEdit}
                >
                  <PencilLine className="size-4" /> แก้ไข
                </Menu.Item>
                <Menu.Item
                  className="folder-menu-item folder-menu-delete"
                  disabled={!canDelete}
                  aria-label={`ลบหมวดหมู่ ${collection.name}`}
                  onClick={onDelete}
                >
                  <Trash2 className="size-4" /> ลบ
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </div>
    </article>
  );
}

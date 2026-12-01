import type { RefObject } from "react";
import { Plus } from "lucide-react";
import type { WheelCollection } from "@/types/wheel";
import CategoryCard from "./CategoryCard";
import CategorySearch from "./CategorySearch";

interface CategoryPageProps {
  collections: WheelCollection[];
  canDelete: boolean;
  search: string;
  editingId: string | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  createButtonRef: RefObject<HTMLButtonElement | null>;
  editTriggerRef: RefObject<HTMLButtonElement | null>;
  onSearch: (value: string) => void;
  onClearSearch: () => void;
  onCreate: () => void;
  onOpen: (collection: WheelCollection) => void;
  onEdit: (collection: WheelCollection) => void;
  onDelete: (id: string) => void;
}

export default function CategoryPage({
  collections,
  canDelete,
  search,
  editingId,
  headingRef,
  createButtonRef,
  editTriggerRef,
  onSearch,
  onClearSearch,
  onCreate,
  onOpen,
  onEdit,
  onDelete,
}: CategoryPageProps) {
  return (
    <section className="folder-page">
      <CategorySearch
        value={search}
        onChange={onSearch}
        onClear={onClearSearch}
      />
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="section-label outline-none"
        aria-live="polite"
        aria-atomic="true"
      >
        {search.trim() ? (
          `พบ ${collections.length} หมวดหมู่`
        ) : (
          <>
            หมวดหมู่ของคุณ <span>{collections.length} หมวดหมู่</span>
          </>
        )}
      </h2>
      <div className="folder-grid">
        {collections.map((collection) => (
          <CategoryCard
            key={collection.id}
            collection={collection}
            canDelete={canDelete}
            menuRef={editingId === collection.id ? editTriggerRef : undefined}
            onOpen={() => onOpen(collection)}
            onEdit={() => onEdit(collection)}
            onDelete={() => onDelete(collection.id)}
          />
        ))}
        <button
          ref={createButtonRef}
          type="button"
          className="add-folder-card"
          onClick={onCreate}
        >
          <span>
            <Plus className="size-6" />
          </span>
          <strong>เพิ่มหมวดหมู่ใหม่</strong>
        </button>
      </div>
      {collections.length === 0 && (
        <p role="status" className="empty-search">
          ไม่พบหมวดหมู่ ลองค้นหาด้วยคำอื่น หรือสร้างหมวดหมู่ใหม่
        </p>
      )}
    </section>
  );
}

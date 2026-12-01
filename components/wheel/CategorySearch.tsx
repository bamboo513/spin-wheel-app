import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";

interface CategorySearchProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
}

export default function CategorySearch({
  value,
  onChange,
  onClear,
}: CategorySearchProps) {
  return (
    <div className="folder-toolbar">
      <div className="search-field">
        <Search className="size-4 shrink-0" aria-hidden="true" />
        <label htmlFor="folder-search" className="sr-only">
          ค้นหาหมวดหมู่
        </label>
        <Input
          id="folder-search"
          placeholder="ค้นหาหมวดหมู่หรือตัวเลือก…"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        {value.length > 0 && (
          <button
            type="button"
            className="clear-search"
            aria-label="ล้างคำค้น"
            onClick={onClear}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

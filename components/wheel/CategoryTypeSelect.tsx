import type { CollectionIcon } from "@/types/wheel";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CATEGORY_OPTIONS,
  COLLECTION_ICONS,
  getCategoryIcon,
} from "./category-icons";

interface CategoryTypeSelectProps {
  id: string;
  value: CollectionIcon;
  onValueChange: (icon: CollectionIcon) => void;
}

export default function CategoryTypeSelect({
  id,
  value,
  onValueChange,
}: CategoryTypeSelectProps) {
  const { Icon } = getCategoryIcon(value);
  return (
    <div className="collection-icon-picker">
      <label htmlFor={id}>ไอคอนหมวดหมู่</label>
      <Select
        items={CATEGORY_OPTIONS}
        name={id}
        value={value}
        onValueChange={(nextValue) => {
          const option = COLLECTION_ICONS.find(
            (entry) => entry.key === nextValue,
          );
          if (option) onValueChange(option.key);
        }}
      >
        <SelectTrigger id={id} className="category-type-trigger">
          <Icon className="size-5 category-type-icon" aria-hidden="true" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          className="category-type-popup"
          alignItemWithTrigger={false}
        >
          {COLLECTION_ICONS.map(({ key, label, Icon: OptionIcon }) => (
            <SelectItem key={key} value={key}>
              <OptionIcon
                className="size-5 category-type-icon"
                aria-hidden="true"
              />
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

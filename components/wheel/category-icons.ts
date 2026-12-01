import {
  Compass,
  Dumbbell,
  Film,
  FolderOpen,
  Gamepad2,
  Utensils,
} from "lucide-react";
import type { CollectionIcon } from "@/types/wheel";

export const COLLECTION_ICONS = [
  { key: "food", label: "อาหาร", Icon: Utensils },
  { key: "travel", label: "ท่องเที่ยว", Icon: Compass },
  { key: "games", label: "เกม", Icon: Gamepad2 },
  { key: "movies", label: "หนัง", Icon: Film },
  { key: "fitness", label: "ออกกำลังกาย", Icon: Dumbbell },
  { key: "general", label: "ทั่วไป", Icon: FolderOpen },
] satisfies { key: CollectionIcon; label: string; Icon: typeof Utensils }[];

export const CATEGORY_OPTIONS = COLLECTION_ICONS.map(({ key, label }) => ({
  value: key,
  label,
}));

export function getCategoryIcon(icon: CollectionIcon = "general") {
  return (
    COLLECTION_ICONS.find((entry) => entry.key === icon) ?? COLLECTION_ICONS[5]
  );
}

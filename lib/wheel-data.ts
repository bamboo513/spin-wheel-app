import type { WheelCollection, WheelItem } from "@/types/wheel";

// Kanta's blue palette; saved custom item colors are preserved.
export const PASTEL_RAINBOW_COLORS = [
  "#70C2FF",
  "#DCEAFF",
  "#9BD5FF",
  "#EAF2FF",
  "#62B8FA",
  "#C7E4FF",
  "#88CBFF",
  "#DFEAFF",
  "#73BFFF",
  "#BDDFFF",
  "#A9D9FF",
  "#E4EEFF",
];

export const DEFAULT_COLLECTIONS: WheelCollection[] = [
  {
    id: "1",
    name: "มื้อนี้กินอะไรดี?",
    icon: "food",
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
    icon: "travel",
    items: [
      { id: "j1", text: "อ่านหนังสือสไตล์มินิมอล", color: "#70C2FF" },
      { id: "j2", text: "เขียนโค้ดโปรเจกต์เล่น", color: "#DCEAFF" },
      { id: "j3", text: "ไปคาเฟ่ถ่ายรูป", color: "#62B8FA" },
      { id: "j4", text: "นอนดูซีรีส์ยาวๆ", color: "#C7E4FF" },
    ],
  },
];

export const STORAGE_KEY = "wheel-collections-v1";

export function isCollections(value: unknown): value is WheelCollection[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  const ids = new Set<string>();
  return value.every((collection) => {
    if (
      !collection ||
      typeof collection.id !== "string" ||
      !collection.id ||
      ids.has(collection.id) ||
      typeof collection.name !== "string" ||
      !collection.name.trim() ||
      !Array.isArray(collection.items) ||
      collection.items.length < 2
    )
      return false;
    ids.add(collection.id);
    const itemIds = new Set<string>();
    return collection.items.every((item: WheelItem) => {
      if (
        !item ||
        typeof item.id !== "string" ||
        !item.id ||
        itemIds.has(item.id) ||
        typeof item.text !== "string" ||
        !item.text.trim() ||
        (item.color !== undefined &&
          (typeof item.color !== "string" ||
            !/^#[0-9a-f]{6}$/i.test(item.color))) ||
        (item.enabled !== undefined && typeof item.enabled !== "boolean")
      )
        return false;
      itemIds.add(item.id);
      return true;
    });
  });
}

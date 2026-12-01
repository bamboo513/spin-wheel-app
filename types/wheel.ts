export interface WheelItem {
    id: string;
    text: string;
    color?: string;
    enabled?: boolean;
}

export type CollectionIcon = "food" | "travel" | "games" | "movies" | "fitness" | "general";

export interface WheelCollection {
    id: string;
    name: string;
    icon?: CollectionIcon;
    items: WheelItem[];
}

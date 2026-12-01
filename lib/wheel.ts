import type { WheelItem } from "@/types/wheel";

export function getWheelSegments(items: WheelItem[]) {
    const enabledItems = items.filter((item) => item.enabled !== false);
    return enabledItems.map((item, index) => ({
        item,
        startAngle: index / enabledItems.length * 2 * Math.PI,
        endAngle: (index + 1) / enabledItems.length * 2 * Math.PI,
        probability: 1 / enabledItems.length,
    }));
}

export function getWinnerAtRotation(items: WheelItem[], rotation: number) {
    if (!Number.isFinite(rotation)) return undefined;
    const turn = 2 * Math.PI;
    const pointerAngle = ((3 * Math.PI / 2 - rotation) % turn + turn) % turn;
    return getWheelSegments(items).find((segment) => pointerAngle < segment.endAngle)?.item;
}

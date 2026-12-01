import type { WheelItem } from "@/types/wheel";
import { getWheelSegments } from "./wheel";
import { PASTEL_RAINBOW_COLORS } from "./wheel-data";

export function drawWheelCanvas(
  canvas: HTMLCanvasElement | null,
  items: WheelItem[],
  rotation = 0,
  isDark = false,
) {
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return;
  const fontFamily = getComputedStyle(canvas).fontFamily;
  const center = canvas.width / 2;
  const radius = center - 12;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const wheelSegments = getWheelSegments(items);
  if (wheelSegments.length === 0) {
    ctx.fillStyle = isDark ? "#a3c4e2" : "#5e7793";
    ctx.font = `16px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.fillText("เปิดอย่างน้อย 1 ตัวเลือกเพื่อหมุน", center, center);
    return;
  }
  wheelSegments.forEach(({ item, startAngle, endAngle }, index) => {
    const angle = rotation + startAngle;
    const arcSize = endAngle - startAngle;
    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.arc(center, center, radius, angle, angle + arcSize);
    ctx.closePath();
    ctx.fillStyle =
      item.color || PASTEL_RAINBOW_COLORS[index % PASTEL_RAINBOW_COLORS.length];
    ctx.fill();
    ctx.strokeStyle = isDark ? "#283d54" : "#ffffff";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(angle + arcSize / 2);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#173e62";
    ctx.font = `bold 14px ${fontFamily}`;
    const label =
      item.text.length > 16 ? item.text.slice(0, 14) + "…" : item.text;
    if (arcSize > 0.08) ctx.fillText(label, radius - 22, 0, radius - 85);
    ctx.restore();
  });
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, 2 * Math.PI);
  ctx.strokeStyle = isDark ? "#324c68" : "#ffffff";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(center, center, 52, 0, 2 * Math.PI);
  ctx.fillStyle = "#0079c8";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 14px ${fontFamily}`;
  ctx.fillText("หมุน!", center, center + 22);
  ctx.font = `10px ${fontFamily}`;
  ctx.fillText("SPIN", center, center + 36);
}

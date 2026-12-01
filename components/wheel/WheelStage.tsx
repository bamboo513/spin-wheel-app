import type { RefObject } from "react";
import KantaMascot from "@/components/KantaMascot";
import { cn } from "@/lib/utils";

interface WheelStageProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  buttonRef: RefObject<HTMLButtonElement | null>;
  enabledCount: number;
  isSpinning: boolean;
  onSpin: () => void;
}

export default function WheelStage({
  canvasRef,
  buttonRef,
  enabledCount,
  isSpinning,
  onSpin,
}: WheelStageProps) {
  return (
    <>
      <div className="wheel-stage">
        <div className="wheel-pointer" aria-hidden="true">
          <span />
        </div>
        <button
          ref={buttonRef}
          type="button"
          disabled={isSpinning || enabledCount === 0}
          aria-label="คลิกที่วงล้อเพื่อเริ่มหมุน"
          onClick={onSpin}
          className={cn("wheel-canvas-button", isSpinning && "is-spinning")}
        >
          <canvas ref={canvasRef} width={440} height={440} aria-hidden="true" />
          {enabledCount > 0 && <KantaMascot className="wheel-center-mascot" />}
        </button>
      </div>
      <p role="status" className="wheel-hint">
        {enabledCount === 0
          ? "เปิดอย่างน้อย 1 ตัวเลือกในรายการด้านล่างเพื่อเริ่มหมุน"
          : isSpinning
            ? "คันตะกำลังเลือกให้… รอลุ้นได้เลย!"
            : "แตะที่วงล้อเพื่อเริ่มหมุน"}
      </p>
    </>
  );
}

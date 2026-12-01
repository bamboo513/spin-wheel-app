import type { RefObject } from "react";
import { Button } from "@/components/ui/button";

interface UndoNoticeProps {
  message: string;
  disabled: boolean;
  buttonRef: RefObject<HTMLButtonElement | null>;
  onUndo: () => void;
}

export default function UndoNotice({
  message,
  disabled,
  buttonRef,
  onUndo,
}: UndoNoticeProps) {
  return (
    <div className="undo-notice">
      <div>
        <p role="status">{message}</p>
        <small>เลิกทำได้จนกว่าจะรีเฟรชหรือปิดหน้านี้</small>
      </div>
      <Button
        ref={buttonRef}
        variant="outline"
        onClick={onUndo}
        disabled={disabled}
      >
        เลิกทำ
      </Button>
    </div>
  );
}

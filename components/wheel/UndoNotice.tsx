import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CircleCheck } from "lucide-react";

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
    <Alert className="delete-success-alert" role="status" aria-atomic="true">
      <CircleCheck className="size-5" aria-hidden="true" />
      <AlertTitle>ลบเรียบร้อยแล้ว</AlertTitle>
      <AlertDescription>
        <p>{message}</p>
        <div className="delete-success-actions">
          <small>เลิกทำได้จนกว่าจะรีเฟรชหรือปิดหน้านี้</small>
          <Button
            ref={buttonRef}
            variant="outline"
            onClick={onUndo}
            disabled={disabled}
          >
            เลิกทำ
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}

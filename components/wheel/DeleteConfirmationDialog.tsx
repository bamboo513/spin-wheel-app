import type { RefObject } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface DeleteConfirmationDialogProps {
  kind: "collection" | "item";
  name: string;
  cancelRef: RefObject<HTMLButtonElement | null>;
  returnFocusRef: RefObject<HTMLHeadingElement | null>;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function DeleteConfirmationDialog({
  kind,
  name,
  cancelRef,
  returnFocusRef,
  onCancel,
  onConfirm,
}: DeleteConfirmationDialogProps) {
  const label = kind === "collection" ? "หมวดหมู่" : "รายการ";
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <AlertDialogContent
        className="delete-confirm-dialog"
        initialFocus={cancelRef}
        finalFocus={returnFocusRef}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>ยืนยันการลบ{label}?</AlertDialogTitle>
          <AlertDialogDescription>
            ต้องการลบ{label} “{name}” หรือไม่?
            {kind === "collection" && " รายการทั้งหมดในหมวดหมู่นี้จะถูกลบด้วย"}
            {" คุณสามารถกดเลิกทำหลังลบได้จนกว่าจะรีเฟรชหรือปิดหน้านี้"}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel ref={cancelRef} onClick={onCancel}>
            ยกเลิก
          </AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            ยืนยันการลบ
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

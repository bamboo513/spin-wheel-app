import type { FormEvent, RefObject } from "react";
import type { CollectionIcon } from "@/types/wheel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import CategoryTypeSelect from "./CategoryTypeSelect";

interface CategoryDialogProps {
  mode: "create" | "edit";
  open: boolean;
  name: string;
  icon: CollectionIcon;
  invalid?: boolean;
  disabled?: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  returnFocusRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onNameChange: (name: string) => void;
  onNameBlur?: () => void;
  onIconChange: (icon: CollectionIcon) => void;
  onSubmit: (event: FormEvent) => void;
}

export default function CategoryDialog({
  mode,
  open,
  name,
  icon,
  invalid,
  disabled,
  headingRef,
  returnFocusRef,
  onClose,
  onNameChange,
  onNameBlur,
  onIconChange,
  onSubmit,
}: CategoryDialogProps) {
  const creating = mode === "create";
  const nameId = creating ? "collection-name" : "edit-collection-name";
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent
        className="kanta-app create-dialog"
        initialFocus={headingRef}
        finalFocus={returnFocusRef}
      >
        <DialogHeader className="create-dialog-header">
          <DialogTitle ref={headingRef} tabIndex={-1}>
            {creating ? "เพิ่มหมวดหมู่ใหม่" : "แก้ไขหมวดหมู่"}
          </DialogTitle>
          <DialogDescription>
            {creating
              ? "ตั้งชื่อหมวดหมู่ แล้วเพิ่มตัวเลือกที่ต้องการสุ่มได้เลย"
              : "แก้ไขชื่อและไอคอนหมวดหมู่ ระบบบันทึกให้อัตโนมัติ"}
          </DialogDescription>
        </DialogHeader>
        <form
          id={creating ? "create-collection" : undefined}
          onSubmit={onSubmit}
          className="create-form"
        >
          <div className="create-dialog-fields">
            <label htmlFor={nameId}>
              {creating ? "ตั้งชื่อหมวดหมู่ใหม่" : "ชื่อหมวดหมู่"}
            </label>
            <Input
              id={nameId}
              placeholder={
                creating ? "เช่น กินอะไรดี?, ที่เที่ยววันหยุด" : undefined
              }
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              onBlur={onNameBlur}
              required={creating}
              disabled={disabled}
              aria-invalid={invalid}
              aria-describedby={creating ? undefined : "collection-name-help"}
            />
            {!creating && (
              <p
                id="collection-name-help"
                className="helper-text mt-2"
                role={invalid ? "alert" : undefined}
              >
                {invalid
                  ? "ชื่อต้องไม่ว่าง ระบบจะใช้ชื่อที่บันทึกไว้ล่าสุด"
                  : "แก้ชื่อได้ทันที บันทึกอัตโนมัติ"}
              </p>
            )}
            <CategoryTypeSelect
              id={`${mode}-icon`}
              value={icon}
              onValueChange={onIconChange}
            />
          </div>
          <div className="create-dialog-actions">
            <Button type="button" variant="outline" onClick={onClose}>
              {creating ? "ยกเลิก" : "ปิด"}
            </Button>
            <Button
              type="submit"
              className="create-dialog-submit"
              disabled={creating && !name.trim()}
            >
              {creating ? "สร้างหมวดหมู่" : "เสร็จสิ้น"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

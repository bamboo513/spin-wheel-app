'use client'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import KantaMascot from "@/components/KantaMascot";
import type { RefObject } from "react";

interface DialogOutputProps {
    isResultDialogOpen: boolean;
    setIsResultDialogOpen: (open: boolean) => void;
    winner: string;
    activeCollection: { name: string } | null;
    winnerItem: { color?: string } | null;
    spinWheel: () => void;
    returnFocusRef: RefObject<HTMLButtonElement | null>;
}
export const PASTEL_RAINBOW_COLORS = [
    "#70C2FF", "#DCEAFF", "#9BD5FF", "#EAF2FF",
];

export default function WinnerDialog({ isResultDialogOpen, setIsResultDialogOpen, winner, activeCollection, winnerItem, spinWheel, returnFocusRef }: DialogOutputProps) {
    return (
        <Dialog open={isResultDialogOpen} onOpenChange={setIsResultDialogOpen}>
            <DialogContent finalFocus={returnFocusRef} className="min-w-0 max-h-[90dvh] overflow-y-auto sm:max-w-md text-center">
                <DialogHeader className="min-w-0 items-center text-center">
                    <div className="mx-auto size-20 rounded-full bg-blue-50 dark:bg-blue-950 flex items-center justify-center mb-1">
                        <KantaMascot className="size-16" />
                    </div>
                    <DialogTitle className="text-xl sm:text-2xl font-bold">
                        ผลการสุ่มวงล้อ!
                    </DialogTitle>
                    <DialogDescription>
                        คันตะหมุนเลือกตัวเลือกนี้ให้คุณแล้ว
                    </DialogDescription>
                </DialogHeader>

                <div className="my-4 min-w-0 p-4 sm:p-6 rounded-2xl bg-muted/40 border border-border flex flex-col items-center justify-center gap-3">
                    <span
                        className="size-5 rounded-full border border-black/10 shadow-xs"
                        style={{
                            backgroundColor: winnerItem?.color || PASTEL_RAINBOW_COLORS[0],
                        }}
                    />
                    <h2 className="w-full min-w-0 text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight [overflow-wrap:anywhere] px-2">
                        {winner}
                    </h2>
                    <Badge variant="outline" className="max-w-full whitespace-normal [overflow-wrap:anywhere] text-xs text-muted-foreground mt-1">
                        {activeCollection?.name}
                    </Badge>
                </div>

                <DialogFooter className="sm:justify-center gap-2">
                    <Button
                        variant="outline"
                        onClick={() => setIsResultDialogOpen(false)}
                        className="min-h-11 cursor-pointer"
                    >
                        ปิดหน้าต่าง
                    </Button>
                    <Button
                        onClick={() => {
                            setIsResultDialogOpen(false);
                            spinWheel();
                        }}
                        className="min-h-11 cursor-pointer"
                    >
                        หมุนอีกครั้ง
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

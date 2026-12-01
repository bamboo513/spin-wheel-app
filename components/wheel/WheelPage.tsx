import type { ReactNode } from "react";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface WheelPageProps {
  name: string;
  onBack: () => void;
  children: ReactNode;
}

export default function WheelPage({ name, onBack, children }: WheelPageProps) {
  return (
    <section className="wheel-page">
      <div className="wheel-page-heading">
        <Button
          variant="secondary"
          size="icon"
          onClick={onBack}
          aria-label="กลับหน้าหมวดหมู่"
        >
          <ArrowLeft className="size-4" />
        </Button>
        <div>
          <h1>
            {name} <Sparkles className="size-4 text-amber-400" />
          </h1>
        </div>
      </div>
      {children}
    </section>
  );
}

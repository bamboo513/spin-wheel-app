import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import KantaMascot from "@/components/KantaMascot";

interface AppHeaderProps {
  theme: "light" | "dark";
  onHome: () => void;
  onToggleTheme: () => void;
}

export default function AppHeader({
  theme,
  onHome,
  onToggleTheme,
}: AppHeaderProps) {
  return (
    <header className="app-header">
      <a
        className="brand"
        href="#"
        onClick={(event) => {
          event.preventDefault();
          onHome();
        }}
        aria-label="Kanta กลับหน้าหมวดหมู่"
      >
        <KantaMascot className="brand-mascot" />
        <span>Kanta</span>
      </a>
      <div className="header-actions">
        <Button
          variant="ghost"
          size="icon"
          className="theme-button"
          onClick={onToggleTheme}
          aria-label={theme === "light" ? "ใช้ธีมมืด" : "ใช้ธีมสว่าง"}
        >
          {theme === "light" ? (
            <Sun className="size-5" />
          ) : (
            <Moon className="size-5" />
          )}
        </Button>
      </div>
    </header>
  );
}

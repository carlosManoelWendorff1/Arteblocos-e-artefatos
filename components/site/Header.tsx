import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { MenuSite } from "./MenuSite";

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-borda bg-superficie/95 backdrop-blur">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 md:h-20">
        <Link href="/" aria-label="arteblocos e artefatos — início">
          <Logo className="[&_svg]:h-7 md:[&_svg]:h-9" />
        </Link>
        <MenuSite />
      </div>
    </header>
  );
}

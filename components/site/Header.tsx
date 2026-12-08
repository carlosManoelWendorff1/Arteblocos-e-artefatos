import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

const links = [
  { href: "/catalogo", rotulo: "Catálogo" },
  { href: "/#sobre", rotulo: "Sobre" },
  { href: "/#contato", rotulo: "Contato" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-borda bg-superficie/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 md:h-20">
        <Link href="/" aria-label="arteblocos e artefatos — início">
          <Logo className="[&_svg]:h-7 md:[&_svg]:h-9" />
        </Link>
        <nav aria-label="Principal" className="flex items-center gap-1 md:gap-2">
          {links.map((l, i) => (
            <Link
              key={l.href}
              href={l.href}
              className={`${i === 0 ? "flex" : "hidden md:flex"} min-h-12 items-center rounded-md px-3 text-[15px] font-medium text-verde hover:bg-verde-claro md:px-4 md:text-base`}
            >
              {l.rotulo}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

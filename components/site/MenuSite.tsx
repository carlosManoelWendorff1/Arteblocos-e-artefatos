"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/catalogo", rotulo: "Catálogo" },
  { href: "/sobre", rotulo: "Sobre" },
  { href: "/contato", rotulo: "Contato" },
];

export function MenuSite() {
  const [aberto, setAberto] = useState(false);
  const pathname = usePathname();
  const ativo = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  return (
    <>
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        aria-controls="menu-principal"
        className="flex min-h-12 items-center gap-2 rounded-md px-3 font-medium text-verde md:hidden"
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          {aberto ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
        Menu
      </button>
      <nav
        id="menu-principal"
        aria-label="Principal"
        className={`${aberto ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col border-b border-borda bg-superficie px-3 py-2 shadow-md md:static md:flex md:flex-row md:gap-2 md:border-0 md:p-0 md:shadow-none`}
      >
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            onClick={() => setAberto(false)}
            aria-current={ativo(l.href) ? "page" : undefined}
            className={`flex min-h-12 items-center rounded-md px-4 text-[17px] font-medium md:text-base ${
              ativo(l.href) ? "bg-verde-claro text-verde-escuro" : "text-verde hover:bg-verde-claro"
            }`}
          >
            {l.rotulo}
          </Link>
        ))}
      </nav>
    </>
  );
}

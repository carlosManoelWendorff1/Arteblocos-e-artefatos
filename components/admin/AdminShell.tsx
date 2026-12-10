import Link from "next/link";
import { sair } from "@/app/entrar/actions";
import { Logo } from "@/components/brand/Logo";
import { IconePlanilha, IconeSair, IconeSite } from "./Icones";
import { MenuInferior, MenuLateral } from "./MenuAdmin";

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 text-[18px] lg:text-base">
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col gap-8 bg-verde px-4 py-6 lg:flex print:!hidden">
        <Link href="/admin" className="px-2">
          <Logo variant="branco" tamanho="pequeno" />
        </Link>
        <MenuLateral />
        <div className="mt-auto flex flex-col gap-1">
          <a href="/" target="_blank" rel="noopener" className="flex min-h-12 items-center gap-3 rounded-md px-4 text-verde-claro hover:bg-white/10">
            <IconeSite className="h-5 w-5" /> Ver o site
          </a>
          <a href="/admin/exportar" download className="flex min-h-12 items-center gap-3 rounded-md px-4 text-verde-claro hover:bg-white/10">
            <IconePlanilha className="h-5 w-5" /> Exportar planilha
          </a>
          <form action={sair}>
            <button type="submit" className="flex min-h-12 w-full items-center gap-3 rounded-md px-4 text-verde-claro hover:bg-white/10">
              <IconeSair className="h-5 w-5" /> Sair
            </button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">{children}</div>
      <MenuInferior />
    </div>
  );
}

/** Topo verde no celular; título simples no computador. */
export function CabecalhoPagina({ titulo, subtitulo, acao }: { titulo: string; subtitulo?: string; acao?: React.ReactNode }) {
  return (
    <header className="bg-verde px-5 pt-6 pb-5 text-superficie lg:bg-transparent lg:px-10 lg:pt-10 lg:pb-2 lg:text-verde">
      <div className="mx-auto flex max-w-5xl items-end justify-between gap-4">
        <div>
          {subtitulo && <p className="text-[15px] text-verde-claro lg:text-texto-suave">{subtitulo}</p>}
          <h1 className="font-display text-[40px] leading-none font-semibold">{titulo}</h1>
        </div>
        {acao}
      </div>
    </header>
  );
}

export function ConteudoAdmin({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 py-6 lg:px-10">{children}</div>;
}

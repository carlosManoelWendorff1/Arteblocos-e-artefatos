"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconeClientes, IconeConfig, IconeCustos, IconeEstoque, IconeInicio, IconeMais, IconeProdutos, IconePropostas, IconeRelatorio, IconeVendas } from "./Icones";

const lateral = [
  { href: "/admin", rotulo: "Início", Icone: IconeInicio },
  { href: "/admin/vendas", rotulo: "Vendas", Icone: IconeVendas },
  { href: "/admin/propostas", rotulo: "Propostas", Icone: IconePropostas },
  { href: "/admin/estoque", rotulo: "Estoque", Icone: IconeEstoque },
  { href: "/admin/produtos", rotulo: "Produtos", Icone: IconeProdutos },
  { href: "/admin/clientes", rotulo: "Clientes", Icone: IconeClientes },
  { href: "/admin/custos", rotulo: "Insumos e traços", Icone: IconeCustos },
  { href: "/admin/relatorio", rotulo: "Relatório do mês", Icone: IconeRelatorio },
  { href: "/admin/configuracoes", rotulo: "Configurações", Icone: IconeConfig },
];
const inferior = [
  { href: "/admin", rotulo: "Início", Icone: IconeInicio },
  { href: "/admin/vendas", rotulo: "Vendas", Icone: IconeVendas },
  { href: "/admin/estoque", rotulo: "Estoque", Icone: IconeEstoque },
  { href: "/admin/produtos", rotulo: "Produtos", Icone: IconeProdutos },
  { href: "/admin/mais", rotulo: "Mais", Icone: IconeMais, tambem: ["/admin/configuracoes", "/admin/clientes", "/admin/cadastros", "/admin/custos", "/admin/propostas", "/admin/relatorio"] },
];

function ativo(pathname: string, href: string, tambem: string[] = []) {
  if (href === "/admin") return pathname === "/admin";
  return [href, ...tambem].some((h) => pathname === h || pathname.startsWith(`${h}/`));
}

export function MenuLateral() {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu lateral" className="flex flex-col gap-1">
      {lateral.map(({ href, rotulo, Icone }) => {
        const atual = ativo(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={atual ? "page" : undefined}
            className={`flex min-h-12 items-center gap-3 rounded-md px-4 text-[16px] font-medium transition ${
              atual ? "bg-verde-escuro text-superficie" : "text-verde-claro hover:bg-white/10"
            }`}
          >
            <Icone className="h-5 w-5" />
            {rotulo}
          </Link>
        );
      })}
    </nav>
  );
}

export function MenuInferior() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Menu inferior"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-borda bg-superficie pb-[env(safe-area-inset-bottom)] lg:hidden print:!hidden"
    >
      {inferior.map(({ href, rotulo, Icone, tambem }) => {
        const atual = ativo(pathname, href, tambem);
        return (
          <Link
            key={href}
            href={href}
            aria-current={atual ? "page" : undefined}
            className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-[13px] font-medium ${
              atual ? "text-terracota-escuro" : "text-texto-suave"
            }`}
          >
            <Icone className="h-6 w-6" />
            {rotulo}
          </Link>
        );
      })}
    </nav>
  );
}

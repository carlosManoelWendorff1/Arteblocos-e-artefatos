import { linkWhatsApp } from "@/lib/whatsapp";
import type { EmpresaConfig } from "@/lib/types";
import { IconeWhatsApp } from "./IconeWhatsApp";

/** Botão redondo flutuante. Na página de produto fica só no computador (no celular há a barra fixa). */
export function WhatsAppFab({ empresa, soComputador = false }: { empresa: EmpresaConfig; soComputador?: boolean }) {
  const href = linkWhatsApp({ telefone: empresa.whatsapp, mensagemBase: empresa.mensagem_base });
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar no WhatsApp"
      className={`${soComputador ? "hidden md:flex" : "flex"} fixed right-4 bottom-4 z-30 h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-verde-escuro shadow-lg shadow-black/20 transition hover:scale-105 md:right-8 md:bottom-8`}
    >
      <IconeWhatsApp className="h-7 w-7" />
    </a>
  );
}

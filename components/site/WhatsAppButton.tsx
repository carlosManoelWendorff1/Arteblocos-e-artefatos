import { linkWhatsApp } from "@/lib/whatsapp";
import type { EmpresaConfig } from "@/lib/types";
import { IconeWhatsApp } from "./IconeWhatsApp";

type Props = { empresa: EmpresaConfig; produto?: string; rotulo?: string; className?: string };

export function WhatsAppButton({ empresa, produto, rotulo, className = "" }: Props) {
  const href = linkWhatsApp({ telefone: empresa.whatsapp, mensagemBase: empresa.mensagem_base, produto });
  if (!href) return null;
  const texto = rotulo ?? (produto ? `Pedir o ${produto} no WhatsApp` : "Pedir no WhatsApp");
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-md bg-whatsapp px-6 text-[17px] font-semibold text-verde-escuro transition hover:brightness-95 ${className}`}
    >
      <IconeWhatsApp />
      <span>{texto}</span>
    </a>
  );
}

import { ROTULO_STATUS, type StatusProposta } from "@/lib/propostas/calculo";

const COR: Record<StatusProposta, string> = {
  rascunho: "bg-fundo text-texto-suave",
  enviada: "bg-terracota/15 text-terracota-escuro",
  aceita: "bg-sucesso/10 text-sucesso",
  recusada: "bg-alerta/10 text-alerta",
};

export function SeloStatus({ status }: { status: StatusProposta }) {
  return <span className={`rounded-full px-3 py-1 text-[14px] font-semibold ${COR[status]}`}>{ROTULO_STATUS[status]}</span>;
}

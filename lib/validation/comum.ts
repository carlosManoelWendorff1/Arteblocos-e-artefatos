export type Resultado<T> = { ok: true; data: T } | { ok: false; erros: Record<string, string> };

export function texto(fd: FormData, campo: string): string {
  const v = fd.get(campo);
  return typeof v === "string" ? v.trim() : "";
}

export function textoOuNull(fd: FormData, campo: string): string | null {
  return texto(fd, campo) || null;
}

export function marcado(fd: FormData, campo: string): boolean {
  return fd.get(campo) === "on" || fd.get(campo) === "true";
}

/**
 * Converte número digitado no padrão brasileiro ("1.250,50", "24,5", "10").
 * Sem vírgula, ponto seguido de grupos de 3 dígitos é milhar ("1.200" = 1200);
 * qualquer outro ponto é decimal ("24.5", "0.250"), como no teclado do celular.
 */
export function numeroBR(bruto: string): number | null | "invalido" {
  if (bruto === "") return null;
  const milhar = /^-?[1-9]\d{0,2}(\.\d{3})+$/.test(bruto);
  const limpo = bruto.includes(",") ? bruto.replace(/\./g, "").replace(",", ".") : milhar ? bruto.replace(/\./g, "") : bruto;
  if (!/^-?\d+(\.\d+)?$/.test(limpo)) return "invalido";
  return Number(limpo);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Código único do formulário (gerado no navegador) para o mesmo envio não gravar duas vezes. */
export function chaveEnvio(fd: FormData): string | null {
  const v = texto(fd, "chave_envio");
  return UUID.test(v) ? v : null;
}

/** "AAAA-MM-DD" que existe no calendário (recusa 2026-02-31 e 2026-13-01). */
export function dataValida(data: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const d = new Date(`${data}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === data;
}

export const ehUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

/** Arquivo enviado fica em "<id do dono>/<nome>.<ext>"; nada de outra pasta ou subpasta. */
export function caminhoDoDono(dono: string, caminho: string, extensoes: string[]): boolean {
  if (!ehUuid(dono) || !caminho.startsWith(`${dono}/`)) return false;
  const nome = caminho.slice(dono.length + 1);
  const m = /^[\w-]+\.([a-z0-9]+)$/.exec(nome);
  return m !== null && extensoes.includes(m[1]);
}

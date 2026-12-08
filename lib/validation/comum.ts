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

/** Converte número digitado no padrão brasileiro ("1.250,50", "24,5", "10"). */
export function numeroBR(bruto: string): number | null | "invalido" {
  if (bruto === "") return null;
  const limpo = bruto.includes(",") ? bruto.replace(/\./g, "").replace(",", ".") : bruto;
  if (!/^-?\d+(\.\d+)?$/.test(limpo)) return "invalido";
  return Number(limpo);
}

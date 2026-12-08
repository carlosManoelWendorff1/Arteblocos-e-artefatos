const diaSP = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Data de hoje em São Paulo, no formato 'aaaa-mm-dd' (o mesmo das colunas date do banco). */
export function hojeSP(agora: Date = new Date()): string {
  return diaSP.format(agora);
}

/** '2026-12-08' → '08/12/2026'. */
export function formatarData(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

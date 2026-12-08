/** Mostra CPF (11) ou CNPJ (14) com máscara; outro tamanho volta como veio. */
export function formatarCpfCnpj(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  return raw;
}

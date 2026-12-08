/** Normaliza um telefone brasileiro para o formato do wa.me: 55 + DDD + número. */
export function normalizarTelefoneBR(raw: string): string | null {
  let digitos = raw.replace(/\D/g, "");
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith("55")) {
    digitos = digitos.slice(2);
  }
  if (digitos.length !== 10 && digitos.length !== 11) return null;
  return `55${digitos}`;
}

type LinkOpts = { telefone: string; mensagemBase: string; produto?: string };

export function linkWhatsApp({ telefone, mensagemBase, produto }: LinkOpts): string | null {
  const numero = normalizarTelefoneBR(telefone);
  if (!numero) return null;
  const base = mensagemBase.trim();
  const terminaComPontuacao = /[.!?]$/.test(base);
  const texto = produto
    ? `${base.replace(/[.!?]$/, "")} no *${produto}*.`
    : terminaComPontuacao
      ? base
      : `${base}.`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}

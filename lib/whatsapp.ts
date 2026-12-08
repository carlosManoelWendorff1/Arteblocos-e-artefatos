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
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagemWhatsApp(mensagemBase, produto))}`;
}

/** O texto que o cliente vai enviar: "Olá! Vi no site e tenho interesse no *Pisante 40×40*." */
export function mensagemWhatsApp(mensagemBase: string, produto?: string): string {
  const base = mensagemBase.trim();
  if (produto) return `${base.replace(/[.!?]$/, "")} no *${produto}*.`;
  return /[.!?]$/.test(base) ? base : `${base}.`;
}

/** "(47) 99926-6767" para mostrar na tela. Se não for um telefone válido, devolve o texto original. */
export function formatarTelefone(raw: string): string {
  const numero = normalizarTelefoneBR(raw);
  if (!numero) return raw;
  const d = numero.slice(2);
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  const corte = resto.length - 4;
  return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

type DadosContato = {
  whatsapp: string;
  whatsapp_nome: string | null;
  whatsapp_2: string | null;
  whatsapp_2_nome: string | null;
  mensagem_base: string;
};

export type ContatoWhatsApp = { nome: string | null; telefone: string; href: string };

/** Os números da empresa para mostrar no Contato e no rodapé (o principal primeiro). */
export function contatosWhatsApp(e: DadosContato): ContatoWhatsApp[] {
  const lista: ContatoWhatsApp[] = [];
  for (const [numero, nome] of [
    [e.whatsapp, e.whatsapp_nome],
    [e.whatsapp_2, e.whatsapp_2_nome],
  ] as const) {
    if (!numero) continue;
    const href = linkWhatsApp({ telefone: numero, mensagemBase: e.mensagem_base });
    if (href) lista.push({ nome: nome || null, telefone: formatarTelefone(numero), href });
  }
  return lista;
}

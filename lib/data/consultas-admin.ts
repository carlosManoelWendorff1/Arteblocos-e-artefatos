import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cliente, EstoqueProduto, FotoProduto, MovimentoEstoque } from "@/lib/types";
import { escolherFotoPrincipal } from "./consultas-catalogo";

const COLUNAS_CLIENTE = "id, nome, telefone, cpf_cnpj, endereco, observacao, criado_em, atualizado_em";

export type VendaResumo = { id: string; data: string; total: number; cancelada: boolean };
export type ClienteDetalhe = Cliente & { vendas: VendaResumo[] };

function falhou(error: { message: string } | null, oQue: string): void {
  if (error) throw new Error(`Não foi possível ler ${oQue}: ${error.message}`);
}

/** Termo seguro para ilike/or do PostgREST (tira curingas e separadores). */
export function termoBusca(busca?: string): string {
  return (busca ?? "").trim().replace(/[%_,()*]/g, " ").trim();
}

export async function buscarClientes(db: SupabaseClient, busca?: string): Promise<Cliente[]> {
  let q = db.from("clientes").select(COLUNAS_CLIENTE).order("nome").order("id");
  const termo = termoBusca(busca);
  if (termo) {
    const digitos = termo.replace(/\D/g, "");
    q = digitos.length >= 3
      ? q.or(`nome.ilike.%${termo}%,telefone.ilike.%${digitos}%,cpf_cnpj.ilike.%${digitos}%`)
      : q.ilike("nome", `%${termo}%`);
  }
  const { data, error } = await q;
  falhou(error, "os clientes");
  return (data ?? []) as Cliente[];
}

export async function buscarCliente(db: SupabaseClient, id: string): Promise<ClienteDetalhe | null> {
  const { data, error } = await db.from("clientes").select(COLUNAS_CLIENTE).eq("id", id).maybeSingle();
  // id que não é uuid vira "não encontrado", não erro.
  if (error?.code === "22P02") return null;
  falhou(error, "o cliente");
  if (!data) return null;
  const { data: vendas, error: e2 } = await db
    .from("vendas")
    .select("id, data, total, cancelada")
    .eq("cliente_id", id)
    .order("data", { ascending: false })
    .order("criado_em", { ascending: false });
  falhou(e2, "as vendas do cliente");
  return {
    ...(data as Cliente),
    vendas: ((vendas ?? []) as VendaResumo[]).map((v) => ({ ...v, total: Number(v.total) })),
  };
}

export type EstoqueComFoto = EstoqueProduto & { fotoPrincipal: FotoProduto | null };

const COLUNAS_FOTO = "id, produto_id, caminho, tipo, ordem, largura, altura";

/** Abaixo do mínimo, ou negativo (vendeu mais do que tinha registrado). */
export function estoqueBaixo(p: Pick<EstoqueProduto, "quantidade" | "estoque_minimo">): boolean {
  return p.quantidade < 0 || p.quantidade < p.estoque_minimo;
}

export async function buscarEstoque(db: SupabaseClient, { soBaixo = false }: { soBaixo?: boolean } = {}): Promise<EstoqueComFoto[]> {
  const { data, error } = await db
    .from("estoque_atual")
    .select("produto_id, nome, slug, estoque_minimo, visivel_site, quantidade")
    .order("nome")
    .order("produto_id");
  falhou(error, "o estoque");
  let linhas = ((data ?? []) as EstoqueProduto[]).map((l) => ({ ...l, quantidade: Number(l.quantidade) }));
  if (soBaixo) linhas = linhas.filter(estoqueBaixo);
  if (linhas.length === 0) return [];
  const { data: fotos, error: e2 } = await db.from("produto_fotos").select(COLUNAS_FOTO).in("produto_id", linhas.map((l) => l.produto_id));
  falhou(e2, "as fotos");
  return linhas.map((l) => ({
    ...l,
    fotoPrincipal: escolherFotoPrincipal(((fotos ?? []) as FotoProduto[]).filter((f) => f.produto_id === l.produto_id)),
  }));
}

export async function buscarEstoqueProduto(db: SupabaseClient, produtoId: string): Promise<EstoqueProduto | null> {
  const { data, error } = await db
    .from("estoque_atual")
    .select("produto_id, nome, slug, estoque_minimo, visivel_site, quantidade")
    .eq("produto_id", produtoId)
    .maybeSingle();
  if (error?.code === "22P02") return null;
  falhou(error, "o estoque do produto");
  return data ? { ...(data as EstoqueProduto), quantidade: Number(data.quantidade) } : null;
}

export async function buscarMovimentos(db: SupabaseClient, produtoId: string, limite = 50): Promise<MovimentoEstoque[]> {
  const { data, error } = await db
    .from("movimentos_estoque")
    .select("id, produto_id, tipo, quantidade, producao_id, venda_id, motivo, data, criado_em")
    .eq("produto_id", produtoId)
    .order("criado_em", { ascending: false })
    .order("id")
    .limit(limite);
  falhou(error, "o histórico do estoque");
  return (data ?? []) as MovimentoEstoque[];
}

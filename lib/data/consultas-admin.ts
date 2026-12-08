import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cliente } from "@/lib/types";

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

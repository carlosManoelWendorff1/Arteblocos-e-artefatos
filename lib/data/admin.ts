import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import { buscarInfoTraco, buscarInsumo, buscarInsumos, buscarItensPorPeca, buscarMargens, buscarProdutosMassa, buscarTraco, buscarTracos, buscarUnidades } from "./custos";
import { buscarDadosRelatorio } from "./relatorio";
import { buscarPadroesProposta, buscarProposta, buscarPropostas } from "./propostas";
import { buscarCliente, buscarClientes, buscarEstoque, buscarEstoqueProduto, buscarMovimentos, buscarOpcoesVenda, buscarVenda, buscarVendas, contarPendencias, type FiltroVendas } from "./consultas-admin";

export async function listarClientes(busca?: string) {
  return buscarClientes(await createServerSupabase(), busca);
}

export async function obterCliente(id: string) {
  return buscarCliente(await createServerSupabase(), id);
}

export async function listarEstoque(opcoes: { soBaixo?: boolean } = {}) {
  return buscarEstoque(await createServerSupabase(), opcoes);
}

export async function obterEstoqueProduto(produtoId: string) {
  const db = await createServerSupabase();
  const [estoque, movimentos] = await Promise.all([buscarEstoqueProduto(db, produtoId), buscarMovimentos(db, produtoId)]);
  return estoque ? { estoque, movimentos } : null;
}

export async function obterVenda(id: string) {
  return buscarVenda(await createServerSupabase(), id);
}

export async function opcoesVenda() {
  const db = await createServerSupabase();
  const [opcoes, clientes] = await Promise.all([buscarOpcoesVenda(db), buscarClientes(db)]);
  return { ...opcoes, clientes };
}

export async function listarVendas(opcoes: { mes?: string; clienteId?: string; filtro?: FiltroVendas; canceladas?: boolean }) {
  return buscarVendas(await createServerSupabase(), opcoes);
}

export async function pendencias() {
  return contarPendencias(await createServerSupabase());
}

export async function listarUnidades(opcoes: { ativas?: boolean } = {}) {
  return buscarUnidades(await createServerSupabase(), opcoes);
}

export async function listarInsumos(opcoes: { ativos?: boolean } = {}) {
  return buscarInsumos(await createServerSupabase(), opcoes);
}

export async function obterInsumo(id: string) {
  return buscarInsumo(await createServerSupabase(), id);
}

export async function listarTracos() {
  return buscarTracos(await createServerSupabase());
}

export async function obterTraco(id: string) {
  return buscarTraco(await createServerSupabase(), id);
}

export async function listarProdutosMassa() {
  return buscarProdutosMassa(await createServerSupabase());
}

export async function listarItensPorPeca(produtoId: string) {
  return buscarItensPorPeca(await createServerSupabase(), produtoId);
}

export async function listarMargens() {
  return buscarMargens(await createServerSupabase());
}

export async function listarInfoTraco() {
  return buscarInfoTraco(await createServerSupabase());
}

export async function listarPropostas(opcoes: { clienteId?: string } = {}) {
  return buscarPropostas(await createServerSupabase(), opcoes);
}

export async function obterProposta(id: string) {
  return buscarProposta(await createServerSupabase(), id);
}

export async function padroesProposta() {
  return buscarPadroesProposta(await createServerSupabase());
}

export async function dadosRelatorio(mes: string) {
  return buscarDadosRelatorio(await createServerSupabase(), mes);
}

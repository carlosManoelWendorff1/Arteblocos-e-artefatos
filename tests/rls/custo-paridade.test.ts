// M21: a conta de custo existe no banco (views custo_tracos e custo_produtos, que valem para
// margens e vendas) e em TypeScript (lib/custos/calculo.ts, o resumo ao vivo dos formulários).
// Este teste grava casos com números "quebrados" e confere que as duas contas dão o mesmo valor.
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { custoBetonada, custoPorKg, custoPorPeca, custoPorUnidadeUso, massaAproveitada } from "@/lib/custos/calculo";
import { semErro } from "../sem-erro";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const MARCA = "teste-rls-paridade";
const logado = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

type Insumo = { id: string; preco: number; fator: number };
const insumos: Record<string, Insumo> = {};
const tracos: Record<string, { id: string; rendimento: number; perda: number; outros: number; itens: { insumo: string; qtd: number }[] }> = {};

async function criarInsumo(nome: string, preco: number, fator: number, unidadeId: string) {
  const { data, error } = await logado
    .from("insumos")
    .insert({ nome: `${MARCA} ${nome}`, unidade_compra: "saco", preco_compra: preco, unidade_uso_id: unidadeId, fator_conversao: fator })
    .select("id, preco_compra, fator_conversao")
    .single();
  if (error) throw error;
  // Usa o valor que o banco guardou (com as casas decimais da coluna), como a tela faz ao ler.
  insumos[nome] = { id: data.id, preco: Number(data.preco_compra), fator: Number(data.fator_conversao) };
}

async function criarTraco(nome: string, t: { rendimento: number; perda: number; outros: number; itens: { insumo: string; qtd: number }[] }) {
  const { data, error } = await logado.rpc("salvar_traco", {
    p_id: null,
    p_traco: { nome: `${MARCA} ${nome}`, rendimento_kg: t.rendimento, perda_percentual: t.perda, outros_custos: t.outros },
    p_itens: t.itens.map((i) => ({ insumo_id: insumos[i.insumo].id, quantidade: i.qtd })),
  });
  if (error) throw error;
  tracos[nome] = { id: data as string, ...t };
}

const custoUso = (nome: string) => custoPorUnidadeUso(insumos[nome].preco, insumos[nome].fator) ?? 0;

/** A conta em TypeScript, montada como os formulários montam. */
function custoKgTs(nome: string) {
  const t = tracos[nome];
  const betonada = custoBetonada(t.itens.map((i) => ({ quantidade: i.qtd, custoUso: custoUso(i.insumo) })), t.outros);
  return { betonada, porKg: custoPorKg(betonada, massaAproveitada(t.rendimento, t.perda)) };
}

beforeAll(async () => {
  const { error } = await logado.auth.signInWithPassword({ email: process.env.E2E_EMAIL!, password: process.env.E2E_SENHA! });
  if (error) throw error;
  const { data: u } = await logado.from("unidades_uso").select("id").eq("nome", "Saco").single();
  await criarInsumo("cimento", 37.9, 3, u!.id);
  await criarInsumo("pigmento", 9.99, 7, u!.id);
  await criarInsumo("areia", 113.47, 13, u!.id);
  await criarTraco("cheio", { rendimento: 777, perda: 7.5, outros: 13.37, itens: [{ insumo: "cimento", qtd: 2.5 }, { insumo: "areia", qtd: 4.3 }] });
  await criarTraco("so-outros", { rendimento: 333, perda: 0, outros: 21.11, itens: [] });
  await criarTraco("vazio", { rendimento: 100, perda: 3, outros: 0, itens: [] });
});

afterAll(async () => {
  const { data: ps } = await admin.from("produtos").select("id").like("slug", `${MARCA}%`);
  const pids = (ps ?? []).map((p) => p.id);
  if (pids.length) {
    await semErro(admin.from("produto_itens_por_peca").delete().in("produto_id", pids));
    await semErro(admin.from("produtos").delete().in("id", pids));
  }
  await semErro(admin.from("tracos").delete().like("nome", `${MARCA}%`));
  await semErro(admin.from("insumos").delete().like("nome", `${MARCA}%`));
});

describe("custo do traço: banco e tela dão o mesmo valor", () => {
  for (const nome of ["cheio", "so-outros", "vazio"]) {
    it(`traço ${nome}`, async () => {
      const { data, error } = await logado
        .from("custo_tracos")
        .select("custo_betonada, custo_por_kg")
        .eq("traco_id", tracos[nome].id)
        .single();
      expect(error).toBeNull();
      const ts = custoKgTs(nome);
      const banco = { betonada: data!.custo_betonada === null ? null : Number(data!.custo_betonada), porKg: data!.custo_por_kg === null ? null : Number(data!.custo_por_kg) };
      if (ts.betonada === null) expect(banco.betonada).toBeNull();
      else expect(banco.betonada).toBeCloseTo(ts.betonada, 8);
      if (ts.porKg === null) expect(banco.porKg).toBeNull();
      else expect(banco.porKg).toBeCloseTo(ts.porKg, 8);
    });
  }
});

describe("custo por peça: banco e tela dão o mesmo valor", () => {
  const casos: { nome: string; traco: string | null; kgMassa: number | null; peso: number | null; manual: number | null; itens: { insumo: string; qtd: number }[] }[] = [
    { nome: "traco-massa", traco: "cheio", kgMassa: 23.3, peso: 25, manual: null, itens: [] },
    { nome: "traco-so-peso", traco: "cheio", kgMassa: null, peso: 17.7, manual: null, itens: [{ insumo: "pigmento", qtd: 0.7 }] },
    { nome: "traco-outros", traco: "so-outros", kgMassa: 11.1, peso: null, manual: null, itens: [] },
    { nome: "traco-vazio", traco: "vazio", kgMassa: 10, peso: null, manual: null, itens: [] },
    { nome: "traco-sem-kg", traco: "cheio", kgMassa: null, peso: null, manual: null, itens: [] },
    { nome: "manual", traco: null, kgMassa: null, peso: null, manual: 12.34, itens: [{ insumo: "pigmento", qtd: 1.3 }] },
    { nome: "manual-vazio", traco: null, kgMassa: null, peso: null, manual: null, itens: [] },
  ];

  for (const c of casos) {
    it(`produto ${c.nome}`, async () => {
      const { data: id, error } = await logado.rpc("salvar_produto", {
        p_id: null,
        p_produto: {
          nome: `${MARCA} ${c.nome}`,
          slug: `${MARCA}-${c.nome}`,
          descricao: "",
          preco_sugerido: 50,
          estoque_minimo: 0,
          visivel_site: false,
          destaque: false,
          traco_id: c.traco ? tracos[c.traco].id : null,
          kg_massa_por_peca: c.kgMassa,
          peso_kg: c.peso,
          custo_manual: c.manual,
        },
        p_itens: c.itens.map((i) => ({ insumo_id: insumos[i.insumo].id, quantidade: i.qtd })),
      });
      expect(error).toBeNull();
      const { data } = await logado.from("custo_produtos").select("custo_por_peca").eq("produto_id", id).single();
      const banco = data!.custo_por_peca === null ? null : Number(data!.custo_por_peca);

      const ts = custoPorPeca({
        custoPorKg: c.traco ? custoKgTs(c.traco).porKg : null,
        kgPorPeca: c.kgMassa ?? c.peso ?? null,
        custoManual: c.manual,
        temTraco: c.traco !== null,
        itensPorPeca: c.itens.reduce((s, i) => s + i.qtd * custoUso(i.insumo), 0),
      });
      if (ts === null) expect(banco).toBeNull();
      else expect(banco).toBeCloseTo(ts, 8);
    });
  }
});

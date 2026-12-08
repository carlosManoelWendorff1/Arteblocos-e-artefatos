"use client";

import { useActionState, useState, useTransition } from "react";
import { criarCategoria, type EstadoProduto, salvarProduto } from "@/app/admin/produtos/actions";
import type { Categoria, ProdutoAdmin } from "@/lib/types";
import { Field } from "./Field";

const campo = (v: number | null | undefined) => (v == null ? "" : String(v).replace(".", ","));
const dinheiro = (v: number | null | undefined) => (v == null ? "" : v.toFixed(2).replace(".", ","));

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
      <legend className="float-left mb-1 font-display text-[24px] leading-none font-semibold text-verde">{titulo}</legend>
      {children}
    </fieldset>
  );
}

function Marcador({ name, label, dica, defaultChecked }: { name: string; label: string; dica: string; defaultChecked: boolean }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-start gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-1 h-6 w-6 shrink-0 accent-verde" />
      <span className="flex flex-col">
        <span className="font-medium">{label}</span>
        <span className="text-[14px] text-texto-suave">{dica}</span>
      </span>
    </label>
  );
}

type Props = { produto: ProdutoAdmin | null; categorias: Categoria[]; salvo?: boolean };

export function ProductForm({ produto, categorias: iniciais, salvo = false }: Props) {
  const [estado, acao, salvando] = useActionState<EstadoProduto, FormData>(
    salvarProduto.bind(null, produto?.id ?? null),
    salvo ? { ok: true } : {},
  );
  const [categorias, setCategorias] = useState(iniciais);
  const [categoriaId, setCategoriaId] = useState(produto?.categoria_id ?? "");
  const [novaAberta, setNovaAberta] = useState(false);
  const [novaNome, setNovaNome] = useState("");
  const [erroNova, setErroNova] = useState<string | null>(null);
  const [criando, iniciarCriacao] = useTransition();
  const e = estado.erros ?? {};

  function criar() {
    iniciarCriacao(async () => {
      const r = await criarCategoria(novaNome);
      if ("erro" in r) return setErroNova(r.erro);
      setCategorias((c) => [...c, r]);
      setCategoriaId(r.id);
      setNovaNome("");
      setNovaAberta(false);
      setErroNova(null);
    });
  }

  return (
    <form action={acao} className="flex flex-col gap-5" noValidate>
      <Bloco titulo="Informações">
        <Field label="Nome do produto" name="nome" defaultValue={produto?.nome} error={e.nome} placeholder="Ex.: Capa de muro 21" />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="categoria" className="text-[14px] font-medium text-texto-suave">Categoria</label>
          <select
            id="categoria"
            name="categoria_id"
            value={categoriaId}
            onChange={(ev) => setCategoriaId(ev.target.value)}
            className="h-12 rounded-md border-[1.5px] border-borda bg-superficie px-3 text-[17px] outline-none focus:border-verde"
          >
            <option value="">Sem categoria</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
          {novaAberta ? (
            <div className="flex flex-wrap items-center gap-2">
              <input
                aria-label="Nome da nova categoria"
                value={novaNome}
                onChange={(ev) => setNovaNome(ev.target.value)}
                className="h-12 flex-1 rounded-md border-[1.5px] border-borda px-3"
              />
              <button type="button" onClick={criar} disabled={criando} className="h-12 rounded-md bg-verde px-4 font-semibold text-superficie">
                {criando ? "Criando…" : "Criar"}
              </button>
              <button type="button" onClick={() => setNovaAberta(false)} className="h-12 px-3 text-texto-suave">Cancelar</button>
              {erroNova && <p className="w-full text-[14px] text-alerta">{erroNova}</p>}
            </div>
          ) : (
            <button type="button" onClick={() => setNovaAberta(true)} className="self-start py-2 text-[15px] font-medium text-terracota-escuro">
              + Nova categoria
            </button>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="descricao" className="text-[14px] font-medium text-texto-suave">Descrição (aparece no site)</label>
          <textarea
            id="descricao"
            name="descricao"
            rows={4}
            defaultValue={produto?.descricao ?? ""}
            className="rounded-md border-[1.5px] border-borda bg-superficie px-4 py-3 text-[17px] outline-none focus:border-verde"
          />
        </div>
      </Bloco>

      <Bloco titulo="Medidas">
        <div className="grid grid-cols-3 gap-3">
          <Field label="Comprimento" name="comprimento_cm" inputMode="decimal" suffix="cm" defaultValue={campo(produto?.comprimento_cm)} error={e.comprimento_cm} />
          <Field label="Largura" name="largura_cm" inputMode="decimal" suffix="cm" defaultValue={campo(produto?.largura_cm)} error={e.largura_cm} />
          <Field label="Altura" name="altura_cm" inputMode="decimal" suffix="cm" defaultValue={campo(produto?.altura_cm)} error={e.altura_cm} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Peso" name="peso_kg" inputMode="decimal" suffix="kg" defaultValue={campo(produto?.peso_kg)} error={e.peso_kg} />
          <Field label="Tamanho (opcional)" name="tamanho" defaultValue={produto?.tamanho} placeholder="Ex.: Grande" />
        </div>
      </Bloco>

      <Bloco titulo="Venda">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Preço sugerido"
            name="preco_sugerido"
            inputMode="decimal"
            defaultValue={dinheiro(produto?.preco_sugerido)}
            error={e.preco_sugerido}
            placeholder="0,00"
            dica="Só para vocês — não aparece no site."
          />
          <Field
            label="Estoque mínimo"
            name="estoque_minimo"
            inputMode="numeric"
            suffix="pç"
            defaultValue={produto ? String(produto.estoque_minimo) : ""}
            error={e.estoque_minimo}
            dica="Avisar quando tiver menos que isso."
          />
        </div>
      </Bloco>

      <Bloco titulo="No site">
        <Marcador name="visivel_site" label="Mostrar no site" dica="Desmarque para esconder do catálogo." defaultChecked={produto?.visivel_site ?? true} />
        <Marcador name="destaque" label="Destaque" dica="Aparece primeiro, em “Mais procurados”." defaultChecked={produto?.destaque ?? false} />
      </Bloco>

      <div className="sticky bottom-20 z-10 flex flex-col gap-2 rounded-lg bg-fundo/95 py-2 backdrop-blur lg:bottom-0">
        {estado.ok && !salvando && <p role="status" className="rounded-md bg-sucesso/10 px-4 py-3 font-medium text-sucesso">Produto salvo</p>}
        {estado.aviso && <p role="alert" className="rounded-md bg-alerta/10 px-4 py-3 text-alerta">{estado.aviso}</p>}
        {Object.keys(e).length > 0 && <p role="alert" className="px-1 text-alerta">Confira os campos marcados.</p>}
        <button type="submit" disabled={salvando} className="h-14 rounded-md bg-terracota text-[17px] font-semibold text-superficie disabled:opacity-60">
          {salvando ? "Salvando…" : "Salvar produto"}
        </button>
      </div>
    </form>
  );
}

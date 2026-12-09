"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { registrarFoto, removerFoto, reordenarFotos } from "@/app/admin/produtos/actions";
import { FotoOuPlaceholder } from "@/components/site/FotoOuPlaceholder";
import { ACCEPT, comprimirNoNavegador, extensao, tipoAceito } from "@/lib/images";
import { createBrowserSupabase } from "@/lib/supabase/client";
import type { FotoProduto, TipoFoto } from "@/lib/types";
import { IconeAdicionar } from "./Icones";

const GRUPOS: { tipo: TipoFoto; titulo: string; nome: string; dica: string }[] = [
  { tipo: "estudio", titulo: "Estúdio (principal)", nome: "de estúdio", dica: "Fundo liso ou transparente. É a foto do catálogo." },
  { tipo: "ambiente", titulo: "Instalada", nome: "instalada", dica: "A peça no jardim, no muro, na calçada…" },
  { tipo: "medidas", titulo: "Medidas", nome: "de medidas", dica: "Foto ou desenho com as medidas." },
];

export function PhotoManager({ produtoId, fotos }: { produtoId: string; fotos: FotoProduto[] }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState<TipoFoto | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();

  async function enviar(tipo: TipoFoto, arquivo: File) {
    setErro(null);
    if (!tipoAceito(arquivo.type)) return setErro("Envie uma imagem (JPG, PNG ou WebP)");
    setEnviando(tipo);
    try {
      const { blob, w, h } = await comprimirNoNavegador(arquivo);
      const caminho = `${produtoId}/${crypto.randomUUID()}.${extensao(blob.type)}`;
      const { error } = await createBrowserSupabase()
        .storage.from("fotos-produtos")
        .upload(caminho, blob, { contentType: blob.type, cacheControl: "31536000" });
      if (error) throw new Error("Não foi possível enviar a foto. Confira a internet e tente de novo.");
      let r: { erro?: string };
      try {
        r = await registrarFoto(produtoId, { caminho, tipo, w, h });
      } catch {
        // O registro nem chegou ao servidor: apaga o arquivo para não ficar foto pública sem dono.
        await createBrowserSupabase().storage.from("fotos-produtos").remove([caminho]);
        throw new Error("Não foi possível salvar a foto. Confira a internet e tente de novo.");
      }
      if (r.erro) throw new Error(r.erro);
      router.refresh();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível enviar a foto.");
    } finally {
      setEnviando(null);
    }
  }

  function mover(grupo: FotoProduto[], de: number, para: number) {
    const ids = grupo.map((f) => f.id);
    [ids[de], ids[para]] = [ids[para], ids[de]];
    iniciar(async () => {
      const r = await reordenarFotos(produtoId, ids);
      if (r.erro) setErro(r.erro);
      router.refresh();
    });
  }

  function remover(id: string) {
    iniciar(async () => {
      const r = await removerFoto(id);
      if (r.erro) setErro(r.erro);
      setConfirmar(null);
      router.refresh();
    });
  }

  return (
    <section className="flex flex-col gap-5 rounded-lg border border-borda bg-superficie p-5" aria-busy={ocupado || enviando !== null}>
      <h2 className="font-display text-[24px] leading-none font-semibold text-verde">Fotos</h2>
      {fotos.length === 0 && <p className="text-texto-suave">Nenhuma foto ainda. Comece pela de estúdio.</p>}
      {erro && <p role="alert" className="rounded-md bg-alerta/10 px-4 py-3 text-alerta">{erro}</p>}

      {GRUPOS.map(({ tipo, titulo, nome, dica }) => {
        const grupo = fotos.filter((f) => f.tipo === tipo);
        return (
          <div key={tipo} className="flex flex-col gap-2">
            <div>
              <h3 className="font-semibold">{titulo}</h3>
              <p className="text-[14px] text-texto-suave">{dica}</p>
            </div>
            <ul className="flex flex-wrap gap-3">
              {grupo.map((f, i) => {
                const rotulo = `Foto ${nome} ${i + 1}`;
                return (
                  <li key={f.id} className="flex w-32 flex-col gap-1">
                    <div role="img" aria-label={rotulo} className="relative aspect-square overflow-hidden rounded-md border border-borda">
                      <FotoOuPlaceholder foto={f} alt="" sizes="128px" />
                    </div>
                    {confirmar === f.id ? (
                      <div className="flex flex-col gap-1">
                        <button type="button" onClick={() => remover(f.id)} disabled={ocupado} className="min-h-11 rounded-md bg-alerta text-[14px] font-semibold text-superficie">
                          Sim, remover
                        </button>
                        <button type="button" onClick={() => setConfirmar(null)} className="min-h-11 text-[14px] text-texto-suave">Cancelar</button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <button type="button" aria-label={`Mover ${rotulo.toLowerCase()} para antes`} disabled={i === 0 || ocupado} onClick={() => mover(grupo, i, i - 1)} className="h-11 w-11 rounded-md text-xl disabled:opacity-30">↑</button>
                        <button type="button" aria-label={`Mover ${rotulo.toLowerCase()} para depois`} disabled={i === grupo.length - 1 || ocupado} onClick={() => mover(grupo, i, i + 1)} className="h-11 w-11 rounded-md text-xl disabled:opacity-30">↓</button>
                        <button type="button" aria-label={`Remover ${rotulo.toLowerCase()}`} onClick={() => setConfirmar(f.id)} className="h-11 w-11 rounded-md text-alerta">✕</button>
                      </div>
                    )}
                  </li>
                );
              })}
              <li>
                <label className="flex aspect-square w-32 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-borda text-[15px] font-medium text-terracota-escuro hover:border-terracota">
                  {enviando === tipo ? (
                    <span>Enviando…</span>
                  ) : (
                    <>
                      <IconeAdicionar className="h-7 w-7" />
                      <span>Foto</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept={ACCEPT}
                    aria-label={`Adicionar foto ${nome}`}
                    className="sr-only"
                    disabled={enviando !== null}
                    onChange={(e) => {
                      const arquivo = e.target.files?.[0];
                      e.target.value = "";
                      if (arquivo) void enviar(tipo, arquivo);
                    }}
                  />
                </label>
              </li>
            </ul>
          </div>
        );
      })}
    </section>
  );
}

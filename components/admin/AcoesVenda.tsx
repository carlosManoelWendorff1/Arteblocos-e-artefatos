"use client";

import { useRef, useState, useTransition } from "react";
import { cancelarVenda, registrarNotaPdf, removerNotaPdf } from "@/app/admin/vendas/actions";
import { createBrowserSupabase } from "@/lib/supabase/client";

const botao = "inline-flex min-h-12 items-center justify-center gap-2 rounded-md border-[1.5px] px-4 font-semibold disabled:opacity-60";

/** Nota fiscal: copiar os dados para o emissor e guardar o PDF emitido. */
export function NotaVenda({ vendaId, texto, temPdf }: { vendaId: string; texto: string; temPdf: boolean }) {
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [enviando, iniciar] = useTransition();
  const arquivo = useRef<HTMLInputElement>(null);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso({ tipo: "ok", texto: "Dados copiados" });
    } catch {
      setAviso({ tipo: "erro", texto: "Não foi possível copiar. Segure o dedo no texto para copiar." });
    }
  }

  function enviar(file: File | undefined) {
    if (!file) return;
    if (file.type !== "application/pdf") {
      setAviso({ tipo: "erro", texto: "Envie o PDF da nota" });
      return;
    }
    iniciar(async () => {
      const caminho = `${vendaId}/${crypto.randomUUID()}.pdf`;
      const { error } = await createBrowserSupabase().storage.from("notas").upload(caminho, file, { contentType: "application/pdf" });
      if (error) return setAviso({ tipo: "erro", texto: "Não foi possível enviar o PDF. Tente de novo." });
      const r = await registrarNotaPdf(vendaId, caminho);
      setAviso(r.erro ? { tipo: "erro", texto: r.erro } : { tipo: "ok", texto: "Nota guardada" });
    });
    if (arquivo.current) arquivo.current.value = "";
  }

  function remover() {
    iniciar(async () => {
      const r = await removerNotaPdf(vendaId);
      setAviso(r.erro ? { tipo: "erro", texto: r.erro } : { tipo: "ok", texto: "PDF removido" });
    });
  }

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie p-5">
      <h2 className="font-display text-[24px] leading-none font-semibold text-verde">Nota fiscal</h2>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copiar} className={`${botao} border-verde bg-verde text-superficie`}>
          Copiar dados para nota
        </button>
        {temPdf && (
          <a href={`/admin/vendas/${vendaId}/nota`} target="_blank" rel="noopener" className={`${botao} border-verde text-verde`}>
            Ver nota (PDF)
          </a>
        )}
        <label className={`${botao} relative cursor-pointer border-borda bg-superficie text-texto has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-verde`}>
          {enviando ? "Enviando…" : temPdf ? "Trocar PDF" : "Anexar PDF da nota"}
          <input
            ref={arquivo}
            type="file"
            accept="application/pdf"
            aria-label="Anexar PDF da nota"
            disabled={enviando}
            onChange={(e) => enviar(e.target.files?.[0])}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
        {temPdf && (
          <button type="button" onClick={remover} disabled={enviando} className={`${botao} border-transparent text-alerta`}>
            Remover PDF
          </button>
        )}
      </div>
      {aviso && (
        <p role={aviso.tipo === "erro" ? "alert" : "status"} className={`rounded-md px-4 py-3 font-medium ${aviso.tipo === "erro" ? "bg-alerta/10 text-alerta" : "bg-sucesso/10 text-sucesso"}`}>
          {aviso.texto}
        </p>
      )}
    </section>
  );
}

/** Cancelar a venda, com confirmação. */
export function CancelarVenda({ vendaId }: { vendaId: string }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [cancelando, iniciar] = useTransition();

  function confirmar() {
    iniciar(async () => {
      const r = await cancelarVenda(vendaId);
      if (r.erro) return setErro(r.erro);
      dialogo.current?.close();
    });
  }

  return (
    <>
      <button type="button" onClick={() => dialogo.current?.showModal()} className={`${botao} self-start border-alerta text-alerta`}>
        Cancelar venda
      </button>
      <dialog ref={dialogo} aria-labelledby="titulo-cancelar" className="m-auto w-[min(92vw,26rem)] rounded-lg p-0 backdrop:bg-black/50">
        <div className="flex flex-col gap-4 p-6">
          <h2 id="titulo-cancelar" className="font-display text-[26px] leading-tight font-semibold text-texto">
            Cancelar esta venda? O estoque volta.
          </h2>
          <p className="text-texto-suave">As peças voltam para o estoque e a venda fica marcada como cancelada. Não dá para desfazer.</p>
          {erro && <p role="alert" className="font-medium text-alerta">{erro}</p>}
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <button type="button" onClick={confirmar} disabled={cancelando} className={`${botao} flex-1 border-alerta bg-alerta text-superficie`}>
              {cancelando ? "Cancelando…" : "Sim, cancelar"}
            </button>
            <button type="button" onClick={() => dialogo.current?.close()} className={`${botao} flex-1 border-borda`}>
              Não, voltar
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

"use client";

import { useRef, useState, useTransition } from "react";
import { excluirProposta, mudarStatusProposta, transformarEmVenda } from "@/app/admin/propostas/actions";
import { ROTULO_STATUS, STATUS_PROPOSTA, type StatusProposta } from "@/lib/propostas/calculo";
import { normalizarTelefoneBR } from "@/lib/whatsapp";

const botao = "inline-flex min-h-12 items-center justify-center gap-2 rounded-md border-[1.5px] px-4 font-semibold disabled:opacity-60";

type Props = { id: string; numero: string; status: StatusProposta; telefone: string | null; mensagem: string };

/** O celular consegue mandar o arquivo pelo "Compartilhar" (WhatsApp, e-mail…). */
function compartilhaArquivo(): boolean {
  if (typeof navigator === "undefined" || !navigator.canShare) return false;
  return navigator.canShare({ files: [new File([""], "teste.pdf", { type: "application/pdf" })] });
}

export function AcoesProposta({ id, numero, status, telefone, mensagem }: Props) {
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [ocupado, iniciar] = useTransition();
  const urlPdf = `/admin/propostas/${id}/pdf`;
  const nomeArquivo = `proposta-${numero}.pdf`;

  function marcarEnviada() {
    if (status === "rascunho") iniciar(async () => void (await mudarStatusProposta(id, "enviada")));
  }

  function mudar(novo: StatusProposta) {
    iniciar(async () => {
      const r = await mudarStatusProposta(id, novo);
      setAviso(r.erro ? { tipo: "erro", texto: r.erro } : { tipo: "ok", texto: `Marcada como ${ROTULO_STATUS[novo].toLowerCase()}` });
    });
  }

  // Celular: primeiro prepara o PDF, depois o toque em "Compartilhar" abre a lista de apps
  // (o navegador só deixa compartilhar logo depois de um toque).
  function prepararNoCelular() {
    iniciar(async () => {
      const resp = await fetch(urlPdf);
      if (!resp.ok) return setAviso({ tipo: "erro", texto: "Não foi possível gerar o PDF. Tente de novo." });
      setArquivo(new File([await resp.blob()], nomeArquivo, { type: "application/pdf" }));
    });
  }

  async function compartilhar() {
    if (!arquivo) return;
    try {
      await navigator.share({ files: [arquivo], text: mensagem });
      setArquivo(null);
      marcarEnviada();
    } catch {
      // A pessoa fechou a lista sem escolher: nada a fazer.
    }
  }

  // Computador: baixa o PDF e abre o WhatsApp do cliente com a mensagem; é só anexar o arquivo.
  function enviarNoComputador() {
    const numeroWa = telefone ? normalizarTelefoneBR(telefone) : null;
    window.open(`https://wa.me/${numeroWa ?? ""}?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener");
    const a = document.createElement("a");
    a.href = urlPdf;
    a.download = nomeArquivo;
    a.click();
    setAviso({ tipo: "ok", texto: "PDF baixado. No WhatsApp, anexe o arquivo na conversa." });
    marcarEnviada();
  }

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
      <div className="flex flex-wrap gap-2">
        <a href={urlPdf} download={nomeArquivo} className={`${botao} border-verde text-verde`}>
          Baixar PDF
        </a>
        {arquivo ? (
          <button type="button" onClick={compartilhar} className={`${botao} border-whatsapp bg-whatsapp text-texto`}>
            Compartilhar PDF
          </button>
        ) : (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => (compartilhaArquivo() ? prepararNoCelular() : enviarNoComputador())}
            className={`${botao} border-whatsapp bg-whatsapp text-texto`}
          >
            {ocupado ? "Preparando…" : "Enviar no WhatsApp"}
          </button>
        )}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[14px] font-medium text-texto-suave">Situação</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STATUS_PROPOSTA.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={status === s}
              disabled={ocupado}
              onClick={() => status !== s && mudar(s)}
              className={`${botao} ${status === s ? "border-verde bg-verde text-superficie" : "border-borda text-texto"}`}
            >
              {ROTULO_STATUS[s]}
            </button>
          ))}
        </div>
      </fieldset>

      {aviso && (
        <p role={aviso.tipo === "erro" ? "alert" : "status"} className={`rounded-md px-4 py-3 font-medium ${aviso.tipo === "erro" ? "bg-alerta/10 text-alerta" : "bg-sucesso/10 text-sucesso"}`}>
          {aviso.texto}
        </p>
      )}

      <div className="flex flex-wrap gap-2 border-t border-borda pt-4">
        <Confirmar
          rotulo="Transformar em venda"
          titulo="Transformar em venda?"
          texto="Cria a venda com os mesmos produtos, cliente e frete, e as peças saem do estoque. Depois é só conferir o pagamento na venda."
          sim="Sim, criar a venda"
          estilo="border-terracota bg-terracota text-superficie"
          acao={() => transformarEmVenda(id)}
        />
        <Confirmar
          rotulo="Excluir proposta"
          titulo="Excluir esta proposta?"
          texto="A proposta some da lista. Não dá para desfazer."
          sim="Sim, excluir"
          estilo="border-transparent text-alerta"
          perigo
          acao={() => excluirProposta(id)}
        />
      </div>
    </section>
  );
}

function Confirmar({ rotulo, titulo, texto, sim, estilo, perigo = false, acao }: { rotulo: string; titulo: string; texto: string; sim: string; estilo: string; perigo?: boolean; acao: () => Promise<{ erro?: string }> }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [indo, iniciar] = useTransition();
  return (
    <>
      <button type="button" onClick={() => dialogo.current?.showModal()} className={`${botao} ${estilo}`}>
        {rotulo}
      </button>
      <dialog ref={dialogo} aria-label={titulo} className="m-auto w-[min(92vw,26rem)] rounded-lg p-0 backdrop:bg-black/50">
        <div className="flex flex-col gap-4 p-6">
          <h2 className="font-display text-[26px] leading-tight font-semibold text-texto">{titulo}</h2>
          <p className="text-texto-suave">{texto}</p>
          {erro && <p role="alert" className="font-medium text-alerta">{erro}</p>}
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <button
              type="button"
              disabled={indo}
              onClick={() =>
                iniciar(async () => {
                  const r = await acao();
                  if (r?.erro) setErro(r.erro);
                })
              }
              className={`${botao} flex-1 ${perigo ? "border-alerta bg-alerta" : "border-terracota bg-terracota"} text-superficie`}
            >
              {indo ? "Aguarde…" : sim}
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

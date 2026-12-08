"use client";

import { useActionState, useState } from "react";
import { type EstadoEstoque, registrarAjuste } from "@/app/admin/estoque/actions";
import { Quantidade } from "./Quantidade";

const MOTIVOS = ["Quebra", "Contagem", "Uso próprio", "Doação", "Outro"];

function Opcao({ name, value, rotulo, checked, onChange }: { name: string; value: string; rotulo: string; checked: boolean; onChange: () => void }) {
  return (
    <label
      className={`relative flex min-h-12 cursor-pointer items-center justify-center rounded-md border-[1.5px] px-4 font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-verde ${
        checked ? "border-verde bg-verde text-superficie" : "border-borda bg-superficie text-texto"
      }`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
      {rotulo}
    </label>
  );
}

export function AjusteForm({ produtoId }: { produtoId: string }) {
  const [estado, acao, salvando] = useActionState<EstadoEstoque, FormData>(registrarAjuste.bind(null, produtoId), {});
  const [aberto, setAberto] = useState(false);
  const [direcao, setDirecao] = useState("");
  const [qtd, setQtd] = useState(1);
  const [motivo, setMotivo] = useState("");
  const e = estado.erros ?? {};

  return (
    <section className="flex flex-col gap-3">
      {estado.ok && !salvando && <p role="status" className="rounded-md bg-sucesso/10 px-4 py-3 font-medium text-sucesso">Estoque ajustado</p>}
      {!aberto ? (
        <button
          type="button"
          onClick={() => setAberto(true)}
          className="min-h-12 self-start rounded-md border-[1.5px] border-verde bg-superficie px-5 font-semibold text-verde"
        >
          Ajustar estoque
        </button>
      ) : (
        <form action={acao} className="flex flex-col gap-5 rounded-lg border border-borda bg-superficie p-5" noValidate>
          <h2 className="font-display text-[24px] font-semibold text-verde">Ajustar estoque</h2>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[14px] font-medium text-texto-suave">As peças entraram ou saíram?</legend>
            <div className="grid grid-cols-2 gap-2">
              <Opcao name="direcao" value="entrada" rotulo="Entrada" checked={direcao === "entrada"} onChange={() => setDirecao("entrada")} />
              <Opcao name="direcao" value="saida" rotulo="Saída" checked={direcao === "saida"} onChange={() => setDirecao("saida")} />
            </div>
            {e.direcao && <p className="text-[14px] font-medium text-alerta">{e.direcao}</p>}
          </fieldset>

          <div className="flex flex-col gap-2">
            <span className="text-[14px] font-medium text-texto-suave">Quantas peças?</span>
            <Quantidade name="quantidade" valor={qtd} onChange={setQtd} />
            {e.quantidade && <p className="text-[14px] font-medium text-alerta">{e.quantidade}</p>}
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[14px] font-medium text-texto-suave">Motivo</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {MOTIVOS.map((m) => (
                <Opcao key={m} name="motivo" value={m} rotulo={m} checked={motivo === m} onChange={() => setMotivo(m)} />
              ))}
            </div>
            {motivo === "Outro" && (
              <input
                name="motivo_outro"
                aria-label="Qual o motivo?"
                placeholder="Qual o motivo?"
                className="h-12 rounded-md border-[1.5px] border-borda bg-superficie px-4 text-[17px] outline-none focus:border-verde"
              />
            )}
            {e.motivo && <p className="text-[14px] font-medium text-alerta">{e.motivo}</p>}
          </fieldset>

          {estado.aviso && <p role="alert" className="rounded-md bg-alerta/10 px-4 py-3 text-alerta">{estado.aviso}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={salvando} className="h-14 flex-1 rounded-md bg-terracota text-[17px] font-semibold text-superficie disabled:opacity-60">
              {salvando ? "Salvando…" : "Salvar ajuste"}
            </button>
            <button type="button" onClick={() => setAberto(false)} className="h-14 rounded-md border-[1.5px] border-borda px-5 font-semibold">
              Fechar
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

"use client";

import { useId } from "react";
import { aplicarMascara, type Mascara, normalizarDecimal } from "@/lib/mascaras";

type Props = {
  label: string;
  name: string;
  defaultValue?: string | number | null;
  error?: string;
  type?: "text" | "email" | "tel" | "url";
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  suffix?: string;
  placeholder?: string;
  required?: boolean;
  dica?: string;
  className?: string;
  /** Só deixa digitar o que o campo aceita (números, telefone, CPF…). */
  mascara?: Mascara;
  /** Modo controlado: valor atual e aviso a cada mudança (já com a máscara). */
  valor?: string;
  onValor?: (v: string) => void;
};

const TECLADO: Record<Mascara, React.HTMLAttributes<HTMLInputElement>["inputMode"]> = {
  inteiro: "numeric",
  decimal: "decimal",
  dinheiro: "decimal",
  telefone: "tel",
  "cpf-cnpj": "numeric",
  cnpj: "numeric",
  cep: "numeric",
};

export function Field({ label, name, defaultValue, error, type = "text", inputMode, suffix, placeholder, required, dica, className = "", mascara, valor, onValor }: Props) {
  const id = useId();
  const idErro = `${id}-erro`;
  const idDica = `${id}-dica`;
  const descritores = [error ? idErro : null, dica ? idDica : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[14px] font-medium text-texto-suave">{label}</label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={type}
          inputMode={inputMode ?? (mascara ? TECLADO[mascara] : undefined)}
          {...(valor !== undefined ? { value: valor } : { defaultValue: defaultValue ?? "" })}
          placeholder={placeholder}
          required={required}
          onChange={(ev) => {
            const v = mascara ? aplicarMascara(mascara, ev.target.value) : ev.target.value;
            if (valor === undefined) ev.target.value = v;
            onValor?.(v);
          }}
          onBlur={(ev) => {
            // Mostra como o número foi entendido: "1.200" → "1200", "24.5" → "24,5".
            if (mascara !== "decimal" && mascara !== "dinheiro") return;
            const v = normalizarDecimal(ev.target.value, mascara === "decimal" ? 3 : 2);
            if (v === ev.target.value) return;
            if (valor === undefined) ev.target.value = v;
            onValor?.(v);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={descritores}
          className={`h-12 w-full rounded-md border-[1.5px] bg-superficie px-4 text-[17px] outline-none focus:border-verde ${
            error ? "border-alerta" : "border-borda"
          } ${suffix ? "pr-14" : ""}`}
        />
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-texto-suave">{suffix}</span>}
      </div>
      {dica && !error && <p id={idDica} className="text-[14px] text-texto-suave">{dica}</p>}
      {error && <p id={idErro} className="text-[14px] font-medium text-alerta">{error}</p>}
    </div>
  );
}

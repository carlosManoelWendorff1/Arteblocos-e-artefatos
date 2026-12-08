import { useId } from "react";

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
};

export function Field({ label, name, defaultValue, error, type = "text", inputMode, suffix, placeholder, required, dica, className = "" }: Props) {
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
          inputMode={inputMode}
          defaultValue={defaultValue ?? ""}
          placeholder={placeholder}
          required={required}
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

/** Enquanto a tela do admin carrega (internet lenta), mostra que algo está acontecendo. */
export default function CarregandoAdmin() {
  return (
    <div role="status" aria-live="polite" className="flex flex-1 items-center justify-center px-5 py-16 text-texto-suave">
      Carregando…
    </div>
  );
}

import type { Metadata } from "next";
import { BlocoContato } from "@/components/site/BlocoContato";
import { WhatsAppFab } from "@/components/site/WhatsAppFab";
import { obterEmpresa } from "@/lib/data/catalogo";

export const metadata: Metadata = {
  title: "Contato",
  description: "Fale com a arteblocos e artefatos pelo WhatsApp, e-mail ou Instagram, ou venha até a fábrica em Jaraguá do Sul/SC.",
};

export default async function Contato() {
  const empresa = await obterEmpresa();
  return (
    <>
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-10">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-[56px] leading-none font-semibold text-verde">Fale com a gente</h1>
          <p className="max-w-2xl text-lg text-texto-suave">
            Preço e frete sob consulta. Mande uma mensagem com o produto e a quantidade que a gente responde com o orçamento.
          </p>
        </div>
        <BlocoContato empresa={empresa} />
      </section>
      <WhatsAppFab empresa={empresa} />
    </>
  );
}

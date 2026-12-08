import type { Metadata } from "next";
import { BlocoContato } from "@/components/site/BlocoContato";
import { JsonLd } from "@/components/site/JsonLd";
import { WhatsAppFab } from "@/components/site/WhatsAppFab";
import { listarPerguntas, obterEmpresa } from "@/lib/data/catalogo";
import { jsonLdPerguntas } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Contato e orçamento",
  description: "Fale com a arteblocos e artefatos pelo WhatsApp, e-mail ou Instagram, ou venha até a fábrica em Jaraguá do Sul/SC.",
  alternates: { canonical: "/contato" },
};

export default async function Contato() {
  const [empresa, perguntas] = await Promise.all([obterEmpresa(), listarPerguntas()]);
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

      {perguntas.length > 0 && (
        <section aria-labelledby="perguntas" className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 pb-12">
          <h2 id="perguntas" className="font-display text-[40px] leading-none font-semibold text-verde">Perguntas frequentes</h2>
          <div className="flex max-w-3xl flex-col divide-y divide-borda overflow-hidden rounded-lg border border-borda bg-superficie">
            {perguntas.map((p) => (
              <details key={p.id} className="group px-5 py-1" open>
                <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-4 py-2 text-lg font-semibold text-verde">
                  {p.pergunta}
                  <span aria-hidden className="text-2xl leading-none text-terracota transition group-open:rotate-45">+</span>
                </summary>
                <p className="pb-4 whitespace-pre-line">{p.resposta}</p>
              </details>
            ))}
          </div>
          <JsonLd dados={jsonLdPerguntas(perguntas)} />
        </section>
      )}
      <WhatsAppFab empresa={empresa} />
    </>
  );
}

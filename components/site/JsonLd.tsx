import { jsonLdSeguro } from "@/lib/seo";

/** Dados estruturados para o Google (não aparecem na tela). */
export function JsonLd({ dados }: { dados: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSeguro(dados) }} />;
}

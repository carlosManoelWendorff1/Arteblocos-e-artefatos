import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { JsonLd } from "@/components/site/JsonLd";
import { obterEmpresa } from "@/lib/data/catalogo";
import { jsonLdEmpresa, urlDoSite } from "@/lib/seo";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const empresa = await obterEmpresa();
  return (
    <>
      <JsonLd dados={jsonLdEmpresa(empresa, urlDoSite())} />
      <Header />
      <main className="flex flex-1 flex-col">{children}</main>
      <Footer empresa={empresa} />
    </>
  );
}

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { obterEmpresa } from "@/lib/data/catalogo";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const empresa = await obterEmpresa();
  return (
    <>
      <Header />
      <main className="flex flex-1 flex-col">{children}</main>
      <Footer empresa={empresa} />
    </>
  );
}

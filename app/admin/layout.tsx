import type { Metadata } from "next";
import { sair } from "@/app/entrar/actions";

export const instant = false;
export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1 flex-col">
      {children}
      <form action={sair} className="p-5">
        <button type="submit" className="h-12 rounded-md border border-borda px-5 text-texto-suave">
          Sair
        </button>
      </form>
    </div>
  );
}

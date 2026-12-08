import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";

export const instant = false;
export const metadata: Metadata = { title: "Admin", robots: { index: false }, manifest: "/manifest-admin.webmanifest" };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AdminShell>{children}</AdminShell>;
}

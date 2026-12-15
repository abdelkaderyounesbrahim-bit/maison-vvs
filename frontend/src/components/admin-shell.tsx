"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  async function logout() {
    await supabaseBrowser().auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  }
  if (pathname === "/admin/login") return <>{children}</>;
  return (
    <div className="min-h-[60vh] bg-[#f5f3ee]">
      <header className="bg-[#171717] py-4 text-white">
        <div className="container flex flex-wrap items-center justify-between gap-4">
          <Link href="/admin" className="text-xl text-[#c5a873]">Maison VVS · الإدارة</Link>
          <nav className="flex flex-wrap gap-5 text-sm" aria-label="إدارة المتجر">
            <Link href="/admin/orders">الطلبات</Link>
            <Link href="/admin/products">المنتجات</Link>
            <Link href="/admin/categories">التصنيفات</Link>
            <button onClick={logout} className="text-[#d8c49e]">تسجيل الخروج</button>
          </nav>
        </div>
      </header>
      <main className="container py-10">{children}</main>
    </div>
  );
}

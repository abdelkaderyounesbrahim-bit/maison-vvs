"use client";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { CartProvider } from "@/components/cart-provider";
import { StoreFooter } from "@/components/store-footer";
import { StoreHeader } from "@/components/store-header";

export function ApplicationChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  return (
    <CartProvider>
      {!isAdminRoute && <StoreHeader />}
      {children}
      {!isAdminRoute && <StoreFooter />}
    </CartProvider>
  );
}

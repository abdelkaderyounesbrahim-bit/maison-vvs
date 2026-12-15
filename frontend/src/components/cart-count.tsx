"use client";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart-provider";
export function CartCount() {
  const { count } = useCart();
  return <Link href="/cart" aria-label="سلة التسوق" className="relative"><ShoppingBag size={21}/>{count > 0 && <span className="absolute -left-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#b99a62] px-1 text-[10px] font-bold text-black"><bdi className="num">{count}</bdi></span>}</Link>;
}

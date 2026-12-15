import Link from "next/link";
import Image from "next/image";
import { Search } from "lucide-react";
import { CartCount } from "@/components/cart-count";

export function StoreHeader() {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#e8e2d7] bg-[#fbfaf7]/95 backdrop-blur">
        <div className="container flex h-[74px] items-center justify-between">
          <Link href="/" aria-label="Maison VVS - الرئيسية" className="flex items-center gap-2">
            <span className="relative block h-12 w-[112px] overflow-hidden rounded-sm bg-black">
              <Image src="/logo/maison-vvs-logo.webp" alt="Maison VVS" fill sizes="112px" className="object-contain"/>
            </span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm md:flex">
            <Link href="/">الرئيسية</Link><Link href="/products">المنتجات</Link><Link href="/categories">التصنيفات</Link><Link href="/contact">اتصل بنا</Link>
          </nav>
          <div className="flex items-center gap-5">
            <Link href="/products" aria-label="البحث"><Search size={20}/></Link>
            <CartCount/>
          </div>
        </div>
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t bg-[#fbfaf7] py-3 text-xs md:hidden" aria-label="التنقل الرئيسي">
        <Link href="/">الرئيسية</Link><Link href="/products">المنتجات</Link><Link href="/categories">التصنيفات</Link><CartCount/>
      </nav>
    </>
  );
}

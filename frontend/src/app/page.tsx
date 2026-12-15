import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { supabaseServer } from "@/lib/supabase/server";
import type { Product } from "@/types/store";

async function featured(): Promise<Product[]> {
  try {
    const db = await supabaseServer();
    const { data } = await db.from("products")
      .select("id,name,slug,description,price,compare_at_price,image_url,is_featured,is_active,category_id")
      .eq("is_active", true).eq("is_featured", true).limit(8);
    return (data ?? []) as Product[];
  } catch {
    return [];
  }
}

export default async function Home() {
  const products = await featured();
  return (
    <main>
      <section className="bg-[#eee9df]">
        <div className="container grid min-h-[480px] items-center gap-8 py-16 md:grid-cols-2">
          <div>
            <p className="mb-5 text-xs tracking-[.25em] text-[#9b7b43]">MAISON VVS · MEN'S FASHION</p>
            <h1 className="text-4xl font-semibold leading-tight md:text-6xl">أناقة تليق بك،<br/><span className="text-[#a98950]">في كل تفاصيلك.</span></h1>
            <p className="mt-6 leading-8 text-neutral-600">اكتشف تشكيلتنا المختارة من الألبسة الرجالية.</p>
            <Link href="/products" className="gold-button mt-8">تسوق الآن</Link>
          </div>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[390px] overflow-hidden bg-[#ded7ca]">
            <Image src="/images/hero-placeholder.svg" alt="Maison VVS" fill priority/>
          </div>
        </div>
      </section>
      <section className="container py-16">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="text-3xl font-semibold">منتجات مختارة</h2>
          <Link href="/products" className="text-sm underline">عرض جميع المنتجات</Link>
        </div>
        {products.length ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {products.map(product => <ProductCard key={product.id} product={product}/>)}
          </div>
        ) : (
          <p className="border border-dashed p-10 text-center text-neutral-500">ستظهر المنتجات هنا بعد إضافتها من لوحة الإدارة.</p>
        )}
      </section>
    </main>
  );
}

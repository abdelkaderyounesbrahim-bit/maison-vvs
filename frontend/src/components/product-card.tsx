import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types/store";
export function ProductCard({ product }: { product: Product }) {
  return <article className="group overflow-hidden bg-white">
    <Link href={`/products/${product.slug}`} className="block">
      <div className="relative aspect-[3/4] overflow-hidden bg-[#eeeae2]">
        {product.image_url ? <Image src={product.image_url} alt={product.name} fill sizes="(max-width:640px) 50vw,25vw" className="object-cover transition duration-500 group-hover:scale-105"/> : <div className="flex h-full items-center justify-center text-sm text-neutral-400">صورة المنتج</div>}
        {product.compare_at_price && product.compare_at_price > product.price && <span className="absolute right-2 top-2 bg-[#171717] px-2 py-1 text-xs text-white">تخفيض</span>}
      </div>
      <div className="space-y-2 p-3"><h3 className="font-medium">{product.name}</h3><p className="font-semibold text-[#9b7b43]"><bdi className="num">{product.price.toLocaleString("en-US")}</bdi> DA {product.compare_at_price && product.compare_at_price > product.price && <del className="mr-2 text-xs text-neutral-400"><bdi className="num">{product.compare_at_price.toLocaleString("en-US")}</bdi></del>}</p></div>
    </Link>
  </article>;
}

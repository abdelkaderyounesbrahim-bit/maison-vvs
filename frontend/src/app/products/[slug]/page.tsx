import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { ProductPurchase } from "@/components/product-purchase";
import { ProductGallery } from "@/components/product-gallery";
import type { Product } from "@/types/store";
export const dynamic = "force-dynamic";
export default async function ProductPage({params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params;const db=await supabaseServer();
 const {data}=await db.from("products").select("id,name,slug,description,price,compare_at_price,image_url,is_featured,is_active,category_id").eq("slug",slug).eq("is_active",true).maybeSingle();
 if(!data)notFound();const product=data as Product;
 const [{data:variants},{data:gallery}]=await Promise.all([db.from("product_variants").select("size,color").eq("product_id",product.id).eq("is_available",true),db.from("product_images").select("image_url,sort_order").eq("product_id",product.id).order("sort_order")]);
 const images=[...new Set([product.image_url,...(gallery??[]).map(item=>item.image_url)].filter((value):value is string=>Boolean(value)))];
 return <main className="container grid gap-10 py-10 md:grid-cols-2"><ProductGallery name={product.name} images={images}/><section className="py-4"><p className="text-xs tracking-[.2em] text-[#9b7b43]">MAISON VVS COLLECTION</p><h1 className="mt-3 text-3xl font-semibold">{product.name}</h1><p className="mt-5 text-2xl font-bold text-[#9b7b43]"><bdi className="num">{product.price.toLocaleString("en-US")}</bdi> DA</p>{product.description&&<p className="my-7 whitespace-pre-line leading-8 text-neutral-600">{product.description}</p>}<div className="mt-8"><ProductPurchase product={product} variants={(variants??[]).map(item=>({size:item.size,color:item.color}))}/></div><p className="mt-6 text-xs leading-6 text-neutral-500">سيتم التواصل معك هاتفياً لتأكيد الطلب وتكلفة التوصيل.</p></section></main>;
}

import { supabaseServer } from "@/lib/supabase/server";
import { ProductBrowser } from "@/components/product-browser";
import type { Product } from "@/types/store";
export const dynamic="force-dynamic";
export default async function Products({searchParams}:{searchParams:Promise<{category?:string|string[]}>}){
 const params=await searchParams;const initialCategory=typeof params.category === "string" && params.category.trim() ? params.category.trim() : "all";let products:Product[]=[];let categories:{id:string;name:string}[]=[];
 try{const db=await supabaseServer();const [{data:productRows},{data:categoryRows}]=await Promise.all([db.from("products").select("id,name,slug,description,price,compare_at_price,image_url,is_featured,is_active,category_id").eq("is_active",true).order("created_at",{ascending:false}),db.from("categories").select("id,name").eq("is_active",true).order("sort_order")]);products=(productRows??[]) as Product[];categories=categoryRows??[];}catch{}
 return <main className="container py-12"><h1 className="mb-3 text-3xl font-semibold">جميع المنتجات</h1><p className="mb-8 text-neutral-500">اكتشف تشكيلتنا الرجالية واختر ما يناسب إطلالتك.</p><ProductBrowser products={products} categories={categories} initialCategory={initialCategory}/></main>;
}

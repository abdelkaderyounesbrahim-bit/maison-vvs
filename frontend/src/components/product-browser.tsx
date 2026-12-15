"use client";
import { useMemo, useState } from "react";
import { ProductCard } from "@/components/product-card";
import type { Product } from "@/types/store";

export function ProductBrowser({ products, categories, initialCategory }: { products: Product[]; categories: {id:string;name:string}[]; initialCategory?:string }) {
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState(initialCategory??"all");
  const [sort,setSort]=useState("newest");
  const filtered=useMemo(()=>{
    const normalized=query.trim().toLocaleLowerCase("ar");
    return products.filter(product=>(!normalized||product.name.toLocaleLowerCase("ar").includes(normalized)||product.description?.toLocaleLowerCase("ar").includes(normalized))&&(category==="all"||product.category_id===category)).sort((a,b)=>sort==="low"?a.price-b.price:sort==="high"?b.price-a.price:sort==="name"?a.name.localeCompare(b.name,"ar"):0);
  },[products,query,category,sort]);
  return <>
    <div className="mb-7 grid gap-3 rounded border border-[#e8e2d7] bg-white p-4 md:grid-cols-[1fr_220px_180px]">
      <label className="text-sm">ابحث عن منتج<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="مثال: قميص، سروال، حذاء..." className="mt-2 w-full border p-3"/></label>
      <label className="text-sm">التصنيف<select value={category} onChange={e=>setCategory(e.target.value)} className="mt-2 w-full border bg-white p-3"><option value="all">كل التصنيفات</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label className="text-sm">ترتيب حسب<select value={sort} onChange={e=>setSort(e.target.value)} className="mt-2 w-full border bg-white p-3"><option value="newest">الأحدث</option><option value="low">السعر: الأقل</option><option value="high">السعر: الأعلى</option><option value="name">الاسم</option></select></label>
    </div>
    <p className="mb-4 text-sm text-neutral-500">عدد المنتجات: <bdi className="num">{filtered.length}</bdi></p>
    {filtered.length?<div className="grid grid-cols-2 gap-4 md:grid-cols-4">{filtered.map(product=><ProductCard key={product.id} product={product}/>)}</div>:<p className="border border-dashed p-10 text-center text-neutral-500">لا توجد منتجات تطابق البحث.</p>}
  </>;
}

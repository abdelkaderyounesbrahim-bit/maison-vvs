"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
type Category={id:string;name:string;slug:string;is_active:boolean};
export function AdminCategories(){
 const [rows,setRows]=useState<Category[]>([]);const [message,setMessage]=useState("");
 async function load(){const {data}=await supabaseBrowser().from("categories").select("id,name,slug,is_active").order("sort_order");setRows(data??[]);}
 useEffect(()=>{load();},[]);
 async function add(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget;const data=new FormData(form);const {error}=await supabaseBrowser().from("categories").insert({name:String(data.get("name")).trim(),slug:String(data.get("slug")).trim()});if(error)setMessage("تعذر إضافة التصنيف. تحقق من عدم تكرار الرابط.");else{form.reset();setMessage("تمت إضافة التصنيف.");load();}}
 async function rename(row:Category){const name=window.prompt("اسم التصنيف الجديد",row.name);if(!name?.trim())return;const {error}=await supabaseBrowser().from("categories").update({name:name.trim()}).eq("id",row.id);if(error)setMessage("تعذر تعديل التصنيف.");else load();}
 async function remove(row:Category){if(!window.confirm(`حذف التصنيف ${row.name}؟`))return;const {error}=await supabaseBrowser().from("categories").delete().eq("id",row.id);if(error)setMessage("تعذر حذف التصنيف.");else load();}
 return <div className="grid gap-8 md:grid-cols-[340px_1fr]"><form onSubmit={add} className="h-fit space-y-4 border bg-white p-5"><h2 className="text-xl font-semibold">إضافة تصنيف</h2><label className="block text-sm">اسم التصنيف<input name="name" required className="mt-1 w-full border p-3"/></label><label className="block text-sm">الرابط<input name="slug" required pattern="[a-z0-9-]+" dir="ltr" className="mt-1 w-full border p-3 text-left"/></label><button className="w-full bg-[#171717] p-3 text-white">إضافة</button>{message&&<p className="text-sm text-neutral-600">{message}</p>}</form><section><h2 className="mb-4 text-xl font-semibold">التصنيفات ({rows.length})</h2><div className="space-y-3">{rows.map(row=><article key={row.id} className="flex items-center justify-between gap-3 border bg-white p-4"><div><p className="font-semibold">{row.name}</p><p className="text-xs text-neutral-500" dir="ltr">{row.slug}</p></div><div className="flex gap-2"><button onClick={()=>rename(row)} className="border px-3 py-2 text-xs">تعديل</button><button onClick={()=>remove(row)} className="border border-red-200 px-3 py-2 text-xs text-red-600">حذف</button></div></article>)}</div></section></div>;
}

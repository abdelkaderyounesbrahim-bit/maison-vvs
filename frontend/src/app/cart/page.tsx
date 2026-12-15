"use client";
import Image from "next/image";
import Link from "next/link";
import { useCart, itemKey } from "@/components/cart-provider";
export default function CartPage() {
  const {items,subtotal,remove,changeQuantity}=useCart();
  return <main className="container min-h-[50vh] py-12"><h1 className="mb-8 text-3xl font-semibold">سلة التسوق</h1>
    {!items.length?<div className="border border-dashed p-12 text-center"><p className="text-neutral-500">سلتك فارغة حالياً.</p><Link href="/products" className="gold-button mt-6">اكتشف المنتجات</Link></div>:
    <div className="grid gap-8 md:grid-cols-[1fr_340px]"><div className="space-y-4">{items.map(item=><article key={itemKey(item)} className="flex gap-4 border-b pb-4"><div className="relative h-28 w-24 shrink-0 bg-[#eeeae2]">{item.image_url&&<Image src={item.image_url} alt={item.name} fill sizes="96px" className="object-cover"/>}</div><div className="flex-1"><Link href={`/products/${item.slug}`} className="font-semibold">{item.name}</Link><p className="mt-1 text-sm text-neutral-500">{item.size&&`المقاس: ${item.size}`} {item.color&&` · اللون: ${item.color}`}</p><p className="mt-2 font-semibold text-[#9b7b43]"><bdi className="num">{(item.price*item.quantity).toLocaleString("en-US")}</bdi> DA</p><div className="mt-2 flex items-center gap-3"><button onClick={()=>changeQuantity(itemKey(item),item.quantity-1)} className="border px-3 py-1">−</button><bdi className="num">{item.quantity}</bdi><button onClick={()=>changeQuantity(itemKey(item),item.quantity+1)} className="border px-3 py-1">+</button><button onClick={()=>remove(itemKey(item))} className="mr-2 text-xs text-red-600">حذف</button></div></div></article>)}</div>
    <aside className="h-fit border bg-white p-5"><h2 className="text-xl font-semibold">ملخص الطلب</h2><div className="mt-5 flex justify-between"><span>المجموع</span><b><bdi className="num">{subtotal.toLocaleString("en-US")}</bdi> DA</b></div><p className="mt-4 text-xs leading-6 text-neutral-500">التوصيل غير محسوب هنا، وسيتم تأكيد سعره هاتفياً.</p><Link href="/checkout" className="gold-button mt-6 w-full">متابعة الطلب</Link></aside></div>}
  </main>;
}

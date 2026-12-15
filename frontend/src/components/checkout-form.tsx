"use client";
import { useState } from "react";
import { useCart } from "@/components/cart-provider";
import { useRouter } from "next/navigation";
export function CheckoutForm() {
  const { items, subtotal, clear } = useCart();
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const router = useRouter();
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!items.length) { setMessage("السلة فارغة. أضف المنتجات أولاً."); return; }
    setBusy(true); setMessage("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      const response = await fetch("/api/orders", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...payload,items:items.map(item=>({product_id:item.product_id,quantity:item.quantity,size:item.size,color:item.color}))})
      });
      const result = await response.json();
      if (!response.ok) { setMessage(result.error ?? "تعذر إرسال الطلب."); return; }
      clear();
      router.push(`/order-success?number=${encodeURIComponent(String(result.order_number))}`);
    } catch {
      setMessage("تعذر الاتصال بالخادم. تحقق من الإنترنت ثم حاول مجدداً.");
    } finally {
      setBusy(false);
    }
  }
  return <form onSubmit={submit} className="space-y-5 rounded border border-[#e8e2d7] bg-white p-5">
    <div className="mb-2 border-b pb-4"><p className="text-sm text-neutral-500">قيمة المنتجات</p><p className="mt-1 text-xl font-bold text-[#9b7b43]"><bdi className="num">{subtotal.toLocaleString("en-US")}</bdi> DA</p><p className="mt-2 text-xs text-neutral-500">تكلفة التوصيل يتم تأكيدها هاتفياً.</p></div>
    <label className="block text-sm">الاسم الكامل<input required name="customer_name" minLength={3} maxLength={120} autoComplete="name" className="mt-2 w-full border p-3"/></label>
    <label className="block text-sm">رقم الهاتف<input required name="phone" inputMode="tel" pattern="[0-9+() -]{8,20}" maxLength={20} dir="ltr" className="num mt-2 w-full border p-3 text-left"/></label>
    <label className="block text-sm">الولاية<input required name="wilaya" maxLength={80} className="mt-2 w-full border p-3"/></label>
    <label className="block text-sm">البلدية<input required name="commune" maxLength={100} className="mt-2 w-full border p-3"/></label>
    <label className="block text-sm">عنوان المنزل بالتفصيل<input required name="address" maxLength={300} className="mt-2 w-full border p-3"/></label>
    <button disabled={busy || !items.length} className="gold-button w-full disabled:opacity-50">{busy?"جارٍ إرسال الطلب...":"تأكيد الطلب"}</button>
    {message && <p role="alert" className="text-sm text-red-600">{message}</p>}
  </form>;
}

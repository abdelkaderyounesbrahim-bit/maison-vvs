"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { OrderStatus } from "@/components/order-status";

type Item = { id: string; product_name: string; unit_price: number; quantity: number; size: string | null; color: string | null };
type Order = { id: string; order_number: number; customer_name: string; phone: string; wilaya: string; commune: string; address: string; subtotal: number; delivery_fee: number | null; total_amount: number; admin_note: string | null; status: string; created_at: string; order_items: Item[] };
const money = (value: number) => value.toLocaleString("en-US");
const statusLabels: Record<string, string> = { new: "جديد", confirmed: "مؤكد", cancelled: "ملغى" };
function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("213")) return digits;
  if (digits.startsWith("0")) return `213${digits.slice(1)}`;
  return digits.length === 9 ? `213${digits}` : digits;
}

function OrderAdminFields({ order, onSaved }: { order: Order; onSaved: () => void }) {
  const [fee, setFee] = useState(order.delivery_fee === null ? "" : String(order.delivery_fee));
  const [note, setNote] = useState(order.admin_note ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function save() {
    if (fee.trim() && (!/^\d+$/.test(fee.trim()) || Number(fee) > 2000000)) {
      setMessage("أدخل تكلفة توصيل صحيحة بالدينار أو اتركها فارغة.");
      return;
    }
    setBusy(true); setMessage("");
    const deliveryFee = fee.trim() ? Number(fee) : null;
    try {
      const { error } = await supabaseBrowser().from("orders").update({
        delivery_fee: deliveryFee,
        total_amount: order.subtotal + (deliveryFee ?? 0),
        admin_note: note.trim() || null
      }).eq("id", order.id);
      if (error) throw error;
      setMessage("تم حفظ بيانات الطلب.");
      onSaved();
    } catch {
      setMessage("تعذر حفظ بيانات الطلب. تحقق من اتصالك وصلاحيات المدير.");
    } finally { setBusy(false); }
  }
  return <div className="mt-4 grid gap-3 border-t pt-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end print:hidden">
    <label className="text-sm">تكلفة التوصيل (DA)<input inputMode="numeric" dir="ltr" value={fee} onChange={e => setFee(e.target.value)} placeholder="تُترك فارغة حتى التأكيد" className="num mt-1 w-full border p-2 text-left" /></label>
    <label className="text-sm">ملاحظة داخلية<input value={note} onChange={e => setNote(e.target.value)} maxLength={500} placeholder="ملاحظة للمدير فقط" className="mt-1 w-full border p-2" /></label>
    <button disabled={busy} onClick={save} className="bg-neutral-900 px-4 py-2 text-sm text-white disabled:opacity-50">{busy ? "جارٍ الحفظ..." : "حفظ"}</button>
    {message && <p role="status" className="text-xs text-neutral-600 sm:col-span-3">{message}</p>}
  </div>;
}

export function AdminOrderList({ orders }: { orders: Order[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [printTarget, setPrintTarget] = useState<string | null>(null);
  useEffect(() => {
    if (!printTarget) return;
    document.body.classList.add("printing-order");
    const finish = () => {
      document.body.classList.remove("printing-order");
      setPrintTarget(null);
    };
    window.addEventListener("afterprint", finish, { once: true });
    window.print();
    return () => {
      window.removeEventListener("afterprint", finish);
      document.body.classList.remove("printing-order");
    };
  }, [printTarget]);

  const counts = useMemo(() => ({
    all: orders.length,
    new: orders.filter(order => order.status === "new").length,
    confirmed: orders.filter(order => order.status === "confirmed").length,
    cancelled: orders.filter(order => order.status === "cancelled").length
  }), [orders]);
  const filtered = useMemo(() => orders.filter(order => {
    const q = query.trim().toLocaleLowerCase("ar");
    const values = [order.customer_name, order.phone, order.wilaya, order.commune, order.address, String(order.order_number)];
    return (!q || values.some(value => value.toLocaleLowerCase("ar").includes(q))) && (status === "all" || order.status === status);
  }), [orders, query, status]);

  return <>
    <div className="my-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[{ key: "all", label: "كل الطلبات", value: counts.all }, { key: "new", label: "جديدة", value: counts.new }, { key: "confirmed", label: "مؤكدة", value: counts.confirmed }, { key: "cancelled", label: "ملغاة", value: counts.cancelled }].map(item => <button key={item.key} onClick={() => setStatus(item.key)} className={`border bg-white p-4 text-right ${status === item.key ? "border-[#b99a62] ring-1 ring-[#b99a62]" : "border-neutral-200"}`}><span className="block text-xs text-neutral-500">{item.label}</span><strong className="num mt-1 block text-2xl">{item.value}</strong></button>)}
    </div>
    <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_220px]"><input value={query} onChange={event => setQuery(event.target.value)} placeholder="ابحث بالاسم أو الهاتف أو رقم الطلب أو العنوان" className="border bg-white p-3" /><select value={status} onChange={event => setStatus(event.target.value)} className="border bg-white p-3"><option value="all">كل الحالات</option><option value="new">جديد</option><option value="confirmed">مؤكد</option><option value="cancelled">ملغى</option></select></div>
    <p className="mb-4 text-sm text-neutral-500">الطلبات المعروضة: <bdi className="num">{filtered.length}</bdi></p>
    <div className="space-y-4">{filtered.map(order => <article key={order.id} data-order-id={order.id} className={`order-card border bg-white p-5 ${printTarget === order.id ? "print-target" : ""}`}>
      <div className="mb-5 hidden border-b pb-4 print:block">
        <div className="flex items-center justify-between gap-4"><div><h1 className="text-2xl font-bold">Maison VVS</h1><p className="mt-1 text-sm">ملابس رجالية · الجزائر</p><p className="mt-1 text-sm">الهاتف: <bdi className="num">0774 01 18 10</bdi></p></div><div className="text-left"><h2 className="text-xl font-bold">فاتورة طلب</h2><p className="mt-2 text-sm">رقم الطلب: <bdi className="num">{order.order_number}</bdi></p><p className="mt-1 text-sm">الحالة: {statusLabels[order.status] ?? order.status}</p></div></div>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm text-neutral-500">طلب رقم <bdi className="num">{order.order_number}</bdi></p><h2 className="mt-1 text-xl font-semibold">{order.customer_name}</h2><p className="mt-1 text-sm"><a href={`tel:${order.phone}`} dir="ltr" className="num underline print:no-underline">{order.phone}</a></p><p className="mt-1 text-xs text-neutral-500">{statusLabels[order.status] ?? order.status}</p></div><div className="flex flex-wrap items-center gap-2 print:hidden"><OrderStatus orderId={order.id} status={order.status} /><a href={`https://wa.me/${whatsappNumber(order.phone)}`} target="_blank" rel="noreferrer" className="border px-3 py-2 text-sm">واتساب</a><button onClick={() => setPrintTarget(order.id)} className="border px-3 py-2 text-sm">طباعة الفاتورة</button></div></div>
      <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2"><p>الولاية: {order.wilaya}</p><p>البلدية: {order.commune}</p><p className="sm:col-span-2">العنوان: {order.address}</p></div>
      <div className="mt-4 border-t pt-4"><h3 className="font-semibold">المنتجات المطلوبة</h3><div className="mt-2 overflow-x-auto"><table className="w-full min-w-[420px] text-right text-sm"><thead><tr className="border-b text-neutral-500"><th className="py-2">المنتج</th><th className="py-2">الخيارات</th><th className="py-2">الكمية</th><th className="py-2">السعر</th><th className="py-2">المجموع</th></tr></thead><tbody>{(order.order_items ?? []).map(item => <tr key={item.id} className="border-b last:border-0"><td className="py-2">{item.product_name}</td><td className="py-2">{[item.size, item.color].filter(Boolean).join(" · ") || "—"}</td><td className="py-2"><bdi className="num">{item.quantity}</bdi></td><td className="py-2"><bdi className="num">{money(item.unit_price)}</bdi> DA</td><td className="py-2 font-semibold"><bdi className="num">{money(item.unit_price * item.quantity)}</bdi> DA</td></tr>)}</tbody></table></div></div>
      <div className="mt-4 flex flex-wrap justify-between gap-3 border-t pt-4 text-sm"><span>المنتجات: <b><bdi className="num">{money(order.subtotal)}</bdi> DA</b></span><span>التوصيل: {order.delivery_fee === null ? "يؤكد هاتفياً" : <><bdi className="num">{money(order.delivery_fee)}</bdi> DA</>}</span><span>الإجمالي: <b><bdi className="num">{money(order.total_amount)}</bdi> DA</b></span><span>التاريخ: <bdi className="num">{new Date(order.created_at).toLocaleString("en-GB", { timeZone: "Africa/Algiers" })}</bdi></span></div>
      {order.admin_note && <p className="mt-3 bg-neutral-50 p-3 text-sm print:hidden">ملاحظة المدير: {order.admin_note}</p>}
      <OrderAdminFields order={order} onSaved={() => router.refresh()} />
      <p className="mt-5 hidden border-t pt-3 text-center text-xs text-neutral-500 print:block">شكراً لثقتكم بـ Maison VVS</p>
    </article>)}</div>
    {!filtered.length && <p className="border border-dashed p-10 text-center text-neutral-500">لا توجد طلبات مطابقة.</p>}
  </>;
}

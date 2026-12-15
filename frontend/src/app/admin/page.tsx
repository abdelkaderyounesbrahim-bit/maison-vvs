import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const currency = (value: number) => `${value.toLocaleString("en-US")} DA`;
const algDateKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Algiers", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
const monthKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Algiers", year: "numeric", month: "2-digit" }).format(date);
const dayLabel = (date: Date) => new Intl.DateTimeFormat("ar-DZ", { timeZone: "Africa/Algiers", weekday: "short", day: "numeric" }).format(date);
const monthLabel = (date: Date) => new Intl.DateTimeFormat("ar-DZ", { timeZone: "Africa/Algiers", month: "short" }).format(date);

function Stat({ label, value, detail }: { label: string; value: string | number; detail?: string }) {
  return <section className="border border-neutral-200 bg-white p-5"><p className="text-sm text-neutral-500">{label}</p><p className="num mt-3 text-2xl font-bold" dir="auto">{value}</p>{detail && <p className="mt-2 text-xs text-neutral-500">{detail}</p>}</section>;
}

export default async function AdminHome() {
  const db = await supabaseServer();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5, 1);
  sixMonthsAgo.setHours(0, 0, 0, 0);
  const since = sixMonthsAgo.toISOString();
  const [allOrders, newOrders, confirmedOrders, cancelledOrders, products, salesResult] = await Promise.all([
    db.from("orders").select("*", { count: "exact", head: true }),
    db.from("orders").select("*", { count: "exact", head: true }).eq("status", "new"),
    db.from("orders").select("*", { count: "exact", head: true }).eq("status", "confirmed"),
    db.from("orders").select("*", { count: "exact", head: true }).eq("status", "cancelled"),
    db.from("products").select("*", { count: "exact", head: true }).eq("is_active", true),
    db.from("orders").select("id,total_amount,created_at,status").gte("created_at", since).order("created_at", { ascending: true }).limit(10000)
  ]);
  const salesOrders = salesResult.data ?? [];
  const confirmed = salesOrders.filter(order => order.status === "confirmed");
  const confirmedRevenue = confirmed.reduce((sum, order) => sum + Number(order.total_amount || 0), 0);
  const todayKey = algDateKey(new Date());
  const todayOrders = salesOrders.filter(order => algDateKey(new Date(order.created_at)) === todayKey);
  const todayConfirmed = confirmed.filter(order => algDateKey(new Date(order.created_at)) === todayKey);
  const daily = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setDate(date.getDate() - (6 - index));
    const key = algDateKey(date);
    const amount = confirmed.filter(order => algDateKey(new Date(order.created_at)) === key).reduce((sum, order) => sum + Number(order.total_amount || 0), 0);
    return { key, label: dayLabel(date), amount };
  });
  const monthly = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - (5 - index));
    const key = monthKey(date);
    const amount = confirmed.filter(order => monthKey(new Date(order.created_at)) === key).reduce((sum, order) => sum + Number(order.total_amount || 0), 0);
    return { key, label: monthLabel(date), amount };
  });
  const maxDaily = Math.max(1, ...daily.map(item => item.amount));
  const maxMonthly = Math.max(1, ...monthly.map(item => item.amount));
  let topProducts: { name: string; quantity: number; revenue: number }[] = [];
  let itemsError = false;
  if (confirmed.length) {
    const { data, error } = await db.from("order_items").select("product_name,quantity,unit_price,order_id").in("order_id", confirmed.map(order => order.id)).limit(10000);
    if (error) itemsError = true;
    else {
      const totals = new Map<string, { name: string; quantity: number; revenue: number }>();
      for (const item of data ?? []) {
        const current = totals.get(item.product_name) ?? { name: item.product_name, quantity: 0, revenue: 0 };
        current.quantity += Number(item.quantity || 0);
        current.revenue += Number(item.unit_price || 0) * Number(item.quantity || 0);
        totals.set(item.product_name, current);
      }
      topProducts = [...totals.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5);
    }
  }
  const queryFailed = Boolean(salesResult.error);
  return <>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-semibold">لوحة التحكم</h1><p className="mt-2 text-sm text-neutral-500">ملخص النشاط والأداء اعتماداً على الطلبات المسجلة.</p></div><p className="text-xs text-neutral-500">الأوقات حسب توقيت الجزائر</p></div>
    <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="إجمالي الطلبات" value={allOrders.count ?? "—"} /><Stat label="طلبات جديدة" value={newOrders.count ?? "—"} /><Stat label="طلبات مؤكدة" value={confirmedOrders.count ?? "—"} /><Stat label="طلبات ملغاة" value={cancelledOrders.count ?? "—"} />
      <Stat label="مبيعات الطلبات المؤكدة · 6 أشهر" value={queryFailed ? "تعذر التحميل" : currency(confirmedRevenue)} detail="تشمل تكلفة التوصيل إذا كانت محددة في الطلب." /><Stat label="طلبات اليوم" value={todayOrders.length} /><Stat label="طلبات مؤكدة اليوم" value={todayConfirmed.length} /><Stat label="المنتجات النشطة" value={products.count ?? "—"} />
    </div>
    {queryFailed && <p role="alert" className="mt-5 border border-red-200 bg-red-50 p-4 text-sm text-red-800">تعذر تحميل تحليل المبيعات. تحقق من اتصال Supabase وصلاحيات قراءة الطلبات.</p>}
    <div className="mt-8 grid gap-6 xl:grid-cols-2">
      <section className="border border-neutral-200 bg-white p-5"><h2 className="text-lg font-semibold">المبيعات المؤكدة · آخر 7 أيام</h2><p className="mt-1 text-xs text-neutral-500">قيمة الطلبات التي حالتها «مؤكد» فقط.</p><div className="mt-6 flex h-48 items-end gap-2" aria-label="مخطط المبيعات اليومية">{daily.map(item => <div key={item.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><span className="num max-w-full truncate text-[10px] text-neutral-500">{item.amount ? item.amount.toLocaleString("en-US") : "—"}</span><div className="flex h-32 w-full items-end"><div title={`${item.label}: ${currency(item.amount)}`} className="w-full bg-[#b99a62]" style={{ height: `${item.amount ? Math.max(5, item.amount / maxDaily * 100) : 2}%` }} /></div><span className="text-[10px] text-neutral-500">{item.label}</span></div>)}</div></section>
      <section className="border border-neutral-200 bg-white p-5"><h2 className="text-lg font-semibold">المبيعات حسب الشهر · آخر 6 أشهر</h2><p className="mt-1 text-xs text-neutral-500">الإجمالي الشهري للطلبات المؤكدة.</p><div className="mt-6 flex h-48 items-end gap-3" aria-label="مخطط المبيعات الشهرية">{monthly.map(item => <div key={item.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><span className="num max-w-full truncate text-[10px] text-neutral-500">{item.amount ? item.amount.toLocaleString("en-US") : "—"}</span><div className="flex h-32 w-full items-end"><div title={`${item.label}: ${currency(item.amount)}`} className="w-full bg-neutral-800" style={{ height: `${item.amount ? Math.max(5, item.amount / maxMonthly * 100) : 2}%` }} /></div><span className="text-xs text-neutral-500">{item.label}</span></div>)}</div></section>
    </div>
    <section className="mt-6 border border-neutral-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">أكثر المنتجات طلباً</h2><p className="mt-1 text-xs text-neutral-500">حسب الكمية ضمن الطلبات المؤكدة خلال آخر 6 أشهر.</p></div><Link href="/admin/orders" className="text-sm underline">عرض الطلبات</Link></div>{itemsError ? <p role="alert" className="mt-4 text-sm text-red-700">تعذر تحميل تفاصيل المنتجات من الطلبات.</p> : topProducts.length ? <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[420px] text-right text-sm"><thead><tr className="border-b text-neutral-500"><th className="py-3">المنتج</th><th className="py-3">الكمية</th><th className="py-3">قيمة المبيعات</th></tr></thead><tbody>{topProducts.map(item => <tr key={item.name} className="border-b last:border-0"><td className="py-3 font-medium">{item.name}</td><td className="num py-3">{item.quantity}</td><td className="num py-3">{currency(item.revenue)}</td></tr>)}</tbody></table></div> : <p className="mt-4 text-sm text-neutral-500">لا توجد مبيعات مؤكدة كافية لعرض المنتجات الأكثر طلباً.</p>}</section>
    <div className="mt-8 grid gap-4 sm:grid-cols-3"><Link className="border bg-white p-6 font-semibold" href="/admin/orders">عرض الطلبات ←</Link><Link className="border bg-white p-6 font-semibold" href="/admin/products">إدارة المنتجات ←</Link><Link className="border bg-white p-6 font-semibold" href="/admin/categories">إدارة التصنيفات ←</Link></div>
  </>;
}

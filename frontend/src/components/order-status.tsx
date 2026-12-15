"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";

const labels: Record<string, string> = { new: "جديد", confirmed: "مؤكد", cancelled: "ملغى" };

export function OrderStatus({ orderId, status }: { orderId: string; status: string }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function update(next: string) {
    if (next === value || !Object.hasOwn(labels, next)) return;
    const previous = value;
    setValue(next); setBusy(true); setError("");
    try {
      const { error: result } = await supabaseBrowser().from("orders").update({ status: next }).eq("id", orderId);
      if (result) throw result;
      router.refresh();
    } catch {
      setValue(previous);
      setError("تعذر تحديث الحالة. تحقق من اتصالك وصلاحيات المدير.");
    } finally { setBusy(false); }
  }
  return <div className="min-w-[140px]">
    <label className="sr-only" htmlFor={`order-status-${orderId}`}>حالة الطلب</label>
    <select id={`order-status-${orderId}`} disabled={busy} value={value} onChange={event => update(event.target.value)} className="w-full border bg-white p-2 text-sm disabled:opacity-60">
      <option value="new">جديد</option><option value="confirmed">مؤكد</option><option value="cancelled">ملغى</option>
    </select>
    {busy && <p className="mt-1 text-xs text-neutral-500" role="status">جارٍ التحديث...</p>}
    {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
  </div>;
}

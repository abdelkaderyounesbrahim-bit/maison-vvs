import { supabaseServer } from "@/lib/supabase/server";
import { AdminOrderList } from "@/components/admin-order-list";
export const dynamic="force-dynamic";
export default async function AdminOrders(){
 const db=await supabaseServer();const {data:orders,error}=await db.from("orders").select("id,order_number,customer_name,phone,wilaya,commune,address,subtotal,delivery_fee,total_amount,admin_note,status,created_at,order_items(id,product_name,unit_price,quantity,size,color)").order("created_at",{ascending:false}).limit(300);
 if(error)return <p className="text-red-600">تعذر تحميل الطلبات.</p>;
 return <><h1 className="text-3xl font-semibold">طلبات الزبائن</h1><p className="mt-2 text-sm text-neutral-500">تعرض هذه الصفحة أحدث 300 طلب. استخدم البحث والتصفية للوصول إلى الطلب المطلوب.</p><AdminOrderList orders={(orders??[]) as never[]}/></>;
}

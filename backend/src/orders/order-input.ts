export type OrderItemInput = {
  product_id: string;
  quantity: number;
  size: string | null;
  color: string | null;
};

export type CreateOrderInput = {
  customer_name: string;
  phone: string;
  wilaya: string;
  commune: string;
  address: string;
  items: OrderItemInput[];
};

export type ValidationResult =
  | { success: true; data: CreateOrderInput }
  | { success: false; message: string };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PHONE_PATTERN = /^[0-9+() -]{8,20}$/;

function readText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return normalized.length > 0 && normalized.length <= maxLength ? normalized : null;
}

export function validateCreateOrder(value: unknown): ValidationResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { success: false, message: "بيانات الطلب غير صالحة." };
  }
  const body = value as Record<string, unknown>;
  const customer_name = readText(body.customer_name, 120);
  const phone = readText(body.phone, 20);
  const wilaya = readText(body.wilaya, 120);
  const commune = readText(body.commune, 120);
  const address = readText(body.address, 300);

  if (!customer_name || customer_name.length < 3 || !phone || !wilaya || !commune || !address) {
    return { success: false, message: "يرجى ملء جميع المعلومات المطلوبة بشكل صحيح." };
  }
  if (!PHONE_PATTERN.test(phone)) {
    return { success: false, message: "رقم الهاتف غير صالح." };
  }
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30) {
    return { success: false, message: "السلة فارغة أو تحتوي على عدد غير صالح من المنتجات." };
  }

  const items: OrderItemInput[] = [];
  for (const rawItem of body.items) {
    if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) {
      return { success: false, message: "تفاصيل المنتجات غير صالحة." };
    }
    const item = rawItem as Record<string, unknown>;
    const quantity = item.quantity;
    if (typeof item.product_id !== "string" || !UUID_PATTERN.test(item.product_id)) {
      return { success: false, message: "أحد المنتجات غير صالح." };
    }
    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return { success: false, message: "كمية أحد المنتجات غير صالحة." };
    }
    if (item.size !== undefined && item.size !== null && typeof item.size !== "string") {
      return { success: false, message: "مقاس أحد المنتجات غير صالح." };
    }
    if (item.color !== undefined && item.color !== null && typeof item.color !== "string") {
      return { success: false, message: "لون أحد المنتجات غير صالح." };
    }
    const size = typeof item.size === "string" ? item.size.trim() : "";
    const color = typeof item.color === "string" ? item.color.trim() : "";
    if (size.length > 40 || color.length > 60) {
      return { success: false, message: "خيارات أحد المنتجات تتجاوز الطول المسموح." };
    }
    items.push({ product_id: item.product_id, quantity, size: size || null, color: color || null });
  }
  return { success: true, data: { customer_name, phone, wilaya, commune, address, items } };
}

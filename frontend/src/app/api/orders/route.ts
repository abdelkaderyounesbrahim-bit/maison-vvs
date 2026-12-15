import { NextResponse } from "next/server";
import { createCustomerOrder } from "@backend/orders/create-order";
import { validateCreateOrder } from "@backend/orders/order-input";
import { getClientAddress } from "@backend/shared/http";
import { supabaseService } from "@/lib/supabase/server";

export const runtime = "nodejs";
const MAX_ORDER_BODY_BYTES = 64 * 1024;

type BodyReadResult =
  | { success: true; text: string }
  | { success: false; reason: "too_large" | "invalid" };

async function readLimitedBody(request: Request): Promise<BodyReadResult> {
  if (!request.body) return { success: false, reason: "invalid" };
  const declaredLength = request.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > MAX_ORDER_BODY_BYTES) {
    return { success: false, reason: "too_large" };
  }
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytesRead = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytesRead += value.byteLength;
      if (bytesRead > MAX_ORDER_BODY_BYTES) {
        await reader.cancel();
        return { success: false, reason: "too_large" };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return { success: true, text };
  } catch {
    return { success: false, reason: "invalid" };
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  const bodyResult = await readLimitedBody(request);
  if (!bodyResult.success) {
    const tooLarge = bodyResult.reason === "too_large";
    return NextResponse.json(
      { error: tooLarge ? "حجم بيانات الطلب أكبر من المسموح." : "بيانات الطلب غير صالحة." },
      { status: tooLarge ? 413 : 400 },
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(bodyResult.text);
  } catch {
    return NextResponse.json({ error: "بيانات الطلب غير صالحة." }, { status: 400 });
  }

  const validation = validateCreateOrder(body);
  if (!validation.success) {
    return NextResponse.json({ error: validation.message }, { status: 400 });
  }

  const serviceRoleSecret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleSecret) {
    return NextResponse.json(
      { error: "الخدمة غير مهيأة حالياً. يرجى المحاولة لاحقاً." },
      { status: 503 },
    );
  }

  try {
    const result = await createCustomerOrder(
      supabaseService(),
      validation.data,
      getClientAddress(request.headers),
      serviceRoleSecret,
    );
    if (!result.success) {
      return NextResponse.json(
        { error: "وصلت إلى الحد المؤقت للطلبات. حاول بعد قليل أو اتصل بالمحل." },
        { status: 429 },
      );
    }
    return NextResponse.json({ order_number: result.orderNumber }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "تعذر تسجيل الطلب حالياً. حاول مرة أخرى أو اتصل بالمحل." },
      { status: 500 },
    );
  }
}

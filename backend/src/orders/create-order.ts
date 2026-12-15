import "server-only";
import { createHmac } from "node:crypto";
import type { CreateOrderInput } from "./order-input";

export type OrderDatabase = {
  rpc(functionName: string, parameters: Record<string, unknown>): PromiseLike<{
    data: unknown;
    error: { message?: string } | null;
  }>;
};

export type CreateOrderResult =
  | { success: true; orderNumber: number | string }
  | { success: false; reason: "rate_limit" | "database" };

export async function createCustomerOrder(
  database: OrderDatabase,
  input: CreateOrderInput,
  clientAddress: string,
  serviceRoleSecret: string,
): Promise<CreateOrderResult> {
  const fingerprint = createHmac("sha256", serviceRoleSecret)
    .update(clientAddress || "unknown")
    .digest("hex");

  const { data: allowed, error: rateLimitError } = await database.rpc(
    "check_order_rate_limit",
    { p_fingerprint: fingerprint },
  );
  if (rateLimitError) throw new Error("Order rate limit could not be checked.");
  if (!allowed) return { success: false, reason: "rate_limit" };

  const { data, error } = await database.rpc("create_customer_order", {
    p_customer_name: input.customer_name,
    p_phone: input.phone,
    p_wilaya: input.wilaya,
    p_commune: input.commune,
    p_address: input.address,
    p_items: input.items,
  });
  if (error) throw new Error("Customer order could not be created.");
  if (typeof data !== "number" && typeof data !== "string") {
    throw new Error("Order creation returned an invalid order number.");
  }
  return { success: true, orderNumber: data };
}

"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { CartItem, Product } from "@/types/store";

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  add: (product: Product, quantity: number, size: string, color: string) => boolean;
  remove: (key: string) => void;
  changeQuantity: (key: string, quantity: number) => void;
  clear: () => void;
};
const CartContext = createContext<CartContextValue | null>(null);
const storageKey = "maison-vvs-cart";
const itemKey = (item: Pick<CartItem,"product_id"|"size"|"color">) => `${item.product_id}::${item.size}::${item.color}`;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeCart(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];
  const normalized: CartItem[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    if (
      typeof item.product_id !== "string" || !UUID_PATTERN.test(item.product_id) ||
      typeof item.name !== "string" || !item.name.trim() || item.name.length > 180 ||
      typeof item.slug !== "string" || !/^[a-z0-9-]{1,180}$/.test(item.slug) ||
      typeof item.price !== "number" || !Number.isSafeInteger(item.price) || item.price < 0 ||
      typeof item.quantity !== "number" || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20 ||
      (item.image_url !== null && typeof item.image_url !== "string") ||
      typeof item.size !== "string" || item.size.length > 40 ||
      typeof item.color !== "string" || item.color.length > 60
    ) continue;
    normalized.push({
      product_id: item.product_id, name: item.name.trim(), slug: item.slug,
      price: item.price, image_url: item.image_url as string | null,
      quantity: item.quantity, size: item.size, color: item.color,
    });
    if (normalized.length === 30) break;
  }
  return normalized;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setItems(normalizeCart(JSON.parse(saved)));
    } catch {
      try { localStorage.removeItem(storageKey); } catch { /* Storage may be unavailable. */ }
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(storageKey, JSON.stringify(items)); } catch { /* The cart remains available for this session. */ }
  }, [items, ready]);

  const value = useMemo<CartContextValue>(() => ({
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    add(product, quantity, size, color) {
      const candidate: CartItem = { product_id: product.id, name: product.name, slug: product.slug, price: product.price, image_url: product.image_url, quantity, size, color };
      const key = itemKey(candidate);
      const existing = items.some(item => itemKey(item) === key);
      if (!existing && items.length >= 30) return false;
      setItems(current => {
        const currentMatch = current.find(item => itemKey(item) === key);
        if (currentMatch) {
          return current.map(item => itemKey(item) === key ? { ...item, quantity: Math.min(20, item.quantity + quantity) } : item);
        }
        return current.length < 30 ? [...current, candidate] : current;
      });
      return true;
    },
    remove(key) { setItems(current => current.filter(item => itemKey(item) !== key)); },
    changeQuantity(key, quantity) { setItems(current => current.map(item => itemKey(item) === key ? { ...item, quantity: Math.max(1, Math.min(20, quantity)) } : item)); },
    clear() { setItems([]); }
  }), [items]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider.");
  return value;
}
export { itemKey };

"use client";
import { useMemo, useState } from "react";
import { useCart } from "@/components/cart-provider";
import type { Product } from "@/types/store";
import { ShoppingBag, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
type ProductVariant = { size: string | null; color: string | null };
type ProductPurchaseProps = { product: Product; variants: ProductVariant[] };

export function ProductPurchase({ product, variants }: ProductPurchaseProps) {
  const availableVariants = useMemo(() => variants.filter((variant) => variant.size || variant.color), [variants]);
  const sizes = useMemo(() => [...new Set(availableVariants.map((variant) => variant.size).filter((value): value is string => Boolean(value)))], [availableVariants]);
  const [selectedSize, setSelectedSize] = useState(sizes[0] ?? "");
  const colorsForSize = useMemo(() => {
    const matching = availableVariants.filter((variant) => !variant.size || variant.size === selectedSize);
    return [...new Set(matching.map((variant) => variant.color).filter((value): value is string => Boolean(value)))];
  }, [availableVariants, selectedSize]);
  const [selectedColor, setSelectedColor] = useState(() => colorsForSize[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [cartError, setCartError] = useState("");
  const { add } = useCart();
  const router = useRouter();
  const selectedCombinationExists = availableVariants.length === 0 || availableVariants.some(
    (variant) => (variant.size ?? "") === selectedSize && (variant.color ?? "") === selectedColor,
  );
  function changeSize(nextSize: string) {
    setSelectedSize(nextSize);
    const nextColors = [...new Set(availableVariants.filter((variant) => !variant.size || variant.size === nextSize).map((variant) => variant.color).filter((value): value is string => Boolean(value)))];
    setSelectedColor(nextColors[0] ?? "");
  }
  function addToCart(goCheckout: boolean) {
    if (!selectedCombinationExists) return;
    const added = add(product, quantity, selectedSize, selectedColor);
    if (!added) { setCartError("السلة تحتوي على الحد الأقصى من المنتجات المختلفة. أكمل طلبك أو احذف أحد الأصناف أولاً."); return; }
    setCartError("");
    router.push(goCheckout ? "/checkout" : "/cart");
  }
  return <div className="space-y-5">
    {sizes.length > 0 && <label className="block text-sm font-semibold">المقاس<select value={selectedSize} onChange={(event) => changeSize(event.target.value)} className="mt-2 w-full border border-[#ded8cc] bg-white p-3">{sizes.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>}
    {colorsForSize.length > 0 && <label className="block text-sm font-semibold">اللون<select value={selectedColor} onChange={(event) => setSelectedColor(event.target.value)} className="mt-2 w-full border border-[#ded8cc] bg-white p-3">{colorsForSize.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>}
    <div className="flex items-center gap-4"><span className="text-sm font-semibold">الكمية</span><div className="flex items-center border"><button type="button" aria-label="تقليل الكمية" className="px-4 py-2" onClick={() => setQuantity((value) => Math.max(1, value - 1))}>−</button><bdi className="num min-w-8 text-center">{quantity}</bdi><button type="button" aria-label="زيادة الكمية" className="px-4 py-2" onClick={() => setQuantity((value) => Math.min(20, value + 1))}>+</button></div></div>
    {!selectedCombinationExists && <p role="alert" className="text-sm text-red-600">هذه التركيبة غير متوفرة حالياً.</p>}
    <button disabled={!selectedCombinationExists} onClick={() => addToCart(false)} className="flex w-full items-center justify-center gap-2 bg-[#171717] p-4 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"><ShoppingBag size={18}/> أضف إلى السلة</button>
    <button disabled={!selectedCombinationExists} onClick={() => addToCart(true)} className="gold-button w-full items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"><Zap size={18}/> اطلب الآن</button>
    {cartError && <p role="alert" className="text-sm text-red-600">{cartError}</p>}
  </div>;
}

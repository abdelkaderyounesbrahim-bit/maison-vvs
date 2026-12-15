"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_at_price: number | null;
  is_active: boolean;
  is_featured: boolean;
  image_url: string | null;
  description: string | null;
  category_id: string | null;
};
type Category = { id: string; name: string };
type Variant = { size: string | null; color: string | null };
type ImageItem = { id: string; url: string; file?: File };

const MAX_IMAGES = 8;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

function splitOptions(value: string, maxLength: number): string[] {
  return [...new Set(value.split(",").map((item) => item.trim()).filter((item) => item.length > 0 && item.length <= maxLength))];
}

function makeVariants(sizesText: string, colorsText: string): Variant[] | null {
  if (!sizesText.split(",").every((item) => item.trim().length <= 40) ||
      !colorsText.split(",").every((item) => item.trim().length <= 60)) return null;
  const sizes = splitOptions(sizesText, 40);
  const colors = splitOptions(colorsText, 60);
  if ((sizes.length || 1) * (colors.length || 1) > 100) return null;
  if (!sizes.length && !colors.length) return [];
  return (sizes.length ? sizes : [""]).flatMap((size) =>
    (colors.length ? colors : [""]).map((color) => ({ size: size || null, color: color || null })),
  );
}

function storagePath(url: string): string | null {
  try {
    const parsed = new URL(url);
    const marker = "/storage/v1/object/public/product-images/";
    const index = parsed.pathname.indexOf(marker);
    return index >= 0 ? decodeURIComponent(parsed.pathname.slice(index + marker.length)) : null;
  } catch {
    return null;
  }
}

function slugIsValid(slug: string): boolean {
  return slug.length <= 160 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export function AdminProducts() {
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [price, setPrice] = useState("");
  const [comparePrice, setComparePrice] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sizes, setSizes] = useState("");
  const [colors, setColors] = useState("");
  const [featured, setFeatured] = useState(false);
  const [images, setImages] = useState<ImageItem[]>([]);

  async function load() {
    const db = supabaseBrowser();
    const [{ data, error }, { data: categoryRows }] = await Promise.all([
      db.from("products").select("id,name,slug,price,compare_at_price,is_active,is_featured,image_url,description,category_id").order("created_at", { ascending: false }),
      db.from("categories").select("id,name").order("name"),
    ]);
    if (error) setMessage("تعذر تحميل المنتجات. تحقق من الاتصال وصلاحيات المدير.");
    setRows((data ?? []) as ProductRow[]);
    setCategories(categoryRows ?? []);
  }

  useEffect(() => { void load(); }, []);

  function validateFiles(files: File[]) {
    return files.length <= MAX_IMAGES && files.every((file) =>
      IMAGE_TYPES.has(file.type) && file.size <= MAX_IMAGE_SIZE,
    );
  }

  async function uploadFiles(files: File[]): Promise<{ urls: string[]; paths: string[] } | null> {
    const db = supabaseBrowser();
    const urls: string[] = [];
    const paths: string[] = [];
    for (const file of files) {
      const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "-")}`;
      const { error } = await db.storage.from("product-images").upload(path, file, { upsert: false });
      if (error) {
        if (paths.length) await db.storage.from("product-images").remove(paths);
        return null;
      }
      paths.push(path);
      urls.push(db.storage.from("product-images").getPublicUrl(path).data.publicUrl);
    }
    return { urls, paths };
  }

  async function createProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const nextName = String(form.get("name") ?? "").trim();
    const nextSlug = String(form.get("slug") ?? "").trim();
    const nextPrice = Number(form.get("price"));
    const compareText = String(form.get("compare_at_price") ?? "").trim();
    const nextCompare = compareText ? Number(compareText) : null;
    const files = Array.from(form.getAll("images")).filter((file): file is File => file instanceof File && file.size > 0);
    const variants = makeVariants(String(form.get("sizes") ?? ""), String(form.get("colors") ?? ""));

    if (nextName.length < 2 || nextName.length > 140 || !slugIsValid(nextSlug) ||
        !Number.isSafeInteger(nextPrice) || nextPrice < 0 ||
        (nextCompare !== null && (!Number.isSafeInteger(nextCompare) || nextCompare <= nextPrice))) {
      setMessage("تحقق من الاسم والرابط والأسعار.");
      setBusy(false);
      return;
    }
    if (!variants || !validateFiles(files)) {
      setMessage("تحقق من المقاسات والألوان، ومن عدد الصور وصيغها وحجمها.");
      setBusy(false);
      return;
    }

    const uploaded = await uploadFiles(files);
    if (!uploaded) {
      setMessage("تعذر رفع صور المنتج. تحقق من صلاحيات التخزين وحجم الصور.");
      setBusy(false);
      return;
    }

    const db = supabaseBrowser();
    const { data: created, error } = await db.from("products").insert({
      name: nextName,
      slug: nextSlug,
      price: nextPrice,
      compare_at_price: nextCompare,
      description: String(form.get("description") ?? "").trim() || null,
      category_id: String(form.get("category_id") ?? "") || null,
      image_url: uploaded.urls[0] ?? null,
      is_featured: form.get("is_featured") === "on",
      is_active: true,
    }).select("id").single();

    if (error || !created) {
      if (uploaded.paths.length) await db.storage.from("product-images").remove(uploaded.paths);
      setMessage("تعذر حفظ المنتج. تحقق من عدم تكرار الرابط.");
      setBusy(false);
      return;
    }

    let followupFailed = false;
    if (uploaded.urls.length > 1) {
      const { error: galleryError } = await db.from("product_images").insert(
        uploaded.urls.slice(1).map((url, index) => ({
          product_id: created.id, image_url: url, sort_order: index + 1,
        })),
      );
      followupFailed ||= Boolean(galleryError);
    }
    if (variants.length) {
      const { error: variantError } = await db.from("product_variants").insert(
        variants.map((variant) => ({ product_id: created.id, ...variant })),
      );
      followupFailed ||= Boolean(variantError);
    }
    setMessage(followupFailed
      ? "تم إنشاء المنتج، لكن تعذر حفظ بعض الصور أو الخيارات. افتح المنتج وعدّله."
      : "تمت إضافة المنتج بنجاح.");
    formElement.reset();
    await load();
    setBusy(false);
  }

  async function openEdit(row: ProductRow) {
    setMessage("");
    setBusy(true);
    const db = supabaseBrowser();
    const [{ data: variants, error: variantError }, { data: gallery, error: galleryError }] = await Promise.all([
      db.from("product_variants").select("size,color").eq("product_id", row.id).eq("is_available", true),
      db.from("product_images").select("id,image_url,sort_order").eq("product_id", row.id).order("sort_order"),
    ]);
    if (variantError || galleryError) {
      setMessage("تعذر تحميل خيارات وصور المنتج.");
      setBusy(false);
      return;
    }
    const options = (variants ?? []) as Variant[];
    setEditing(row);
    setName(row.name);
    setSlug(row.slug);
    setPrice(String(row.price));
    setComparePrice(row.compare_at_price === null ? "" : String(row.compare_at_price));
    setDescription(row.description ?? "");
    setCategoryId(row.category_id ?? "");
    setSizes([...new Set(options.map((item) => item.size).filter(Boolean))].join(", "));
    setColors([...new Set(options.map((item) => item.color).filter(Boolean))].join(", "));
    setFeatured(row.is_featured);
    setImages([
      ...(row.image_url ? [{ id: "primary", url: row.image_url }] : []),
      ...(gallery ?? []).map((item) => ({ id: item.id, url: item.image_url })),
    ]);
    setBusy(false);
  }

  function closeEdit() {
    if (busy) return;
    images.forEach((image) => { if (image.file) URL.revokeObjectURL(image.url); });
    setEditing(null);
    setImages([]);
  }

  function addImages(fileList: FileList | null) {
    if (!fileList) return;
    const files = Array.from(fileList);
    if (!validateFiles(files) || images.length + files.length > MAX_IMAGES) {
      setMessage("الحد الأقصى 8 صور، وحجم كل صورة 5MB، والصيغ JPG وPNG وWebP وAVIF.");
      return;
    }
    setImages((current) => [
      ...current,
      ...files.map((file) => ({ id: crypto.randomUUID(), url: URL.createObjectURL(file), file })),
    ]);
  }

  function moveImage(index: number, direction: -1 | 1) {
    setImages((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    setMessage("");
    const nextName = name.trim();
    const nextSlug = slug.trim();
    const nextPrice = Number(price);
    const nextCompare = comparePrice.trim() ? Number(comparePrice) : null;
    const variants = makeVariants(sizes, colors);
    if (nextName.length < 2 || nextName.length > 140 || !slugIsValid(nextSlug) ||
        !Number.isSafeInteger(nextPrice) || nextPrice < 0 ||
        (nextCompare !== null && (!Number.isSafeInteger(nextCompare) || nextCompare <= nextPrice)) ||
        !variants || images.length > MAX_IMAGES) {
      setMessage("تحقق من الاسم والرابط والسعر والمقاسات والألوان والصور.");
      setBusy(false);
      return;
    }

    const db = supabaseBrowser();
    const uploadedPaths: string[] = [];
    const finalUrls: string[] = [];
    for (const image of images) {
      if (!image.file) {
        finalUrls.push(image.url);
        continue;
      }
      const path = `${crypto.randomUUID()}-${image.file.name.replace(/[^a-zA-Z0-9.-]/g, "-")}`;
      const { error } = await db.storage.from("product-images").upload(path, image.file, { upsert: false });
      if (error) {
        if (uploadedPaths.length) await db.storage.from("product-images").remove(uploadedPaths);
        setMessage("تعذر رفع إحدى الصور الجديدة.");
        setBusy(false);
        return;
      }
      uploadedPaths.push(path);
      finalUrls.push(db.storage.from("product-images").getPublicUrl(path).data.publicUrl);
    }

    const { error } = await db.rpc("admin_save_product", {
      p_product_id: editing.id,
      p_name: nextName,
      p_slug: nextSlug,
      p_price: nextPrice,
      p_compare_at_price: nextCompare,
      p_description: description.trim() || null,
      p_category_id: categoryId || null,
      p_is_featured: featured,
      p_variants: variants,
      p_image_urls: finalUrls,
    });
    if (error) {
      if (uploadedPaths.length) await db.storage.from("product-images").remove(uploadedPaths);
      setMessage("تعذر حفظ التعديلات. تحقق من صلاحيات المدير.");
      setBusy(false);
      return;
    }

    const kept = new Set(finalUrls);
    const removed = [editing.image_url, ...(await db.from("product_images").select("image_url").eq("product_id", editing.id)).data?.map((item) => item.image_url) ?? []]
      .filter((url): url is string => Boolean(url) && !kept.has(url as string))
      .map((url) => storagePath(url as string))
      .filter((path): path is string => Boolean(path));
    if (removed.length) {
      const { error: removeError } = await db.storage.from("product-images").remove([...new Set(removed)]);
      if (removeError) setMessage("تم تحديث المنتج، لكن تعذر حذف بعض الصور القديمة من التخزين.");
    }
    images.forEach((image) => { if (image.file) URL.revokeObjectURL(image.url); });
    setEditing(null);
    setImages([]);
    await load();
    setBusy(false);
    if (!message) setMessage("تم تحديث المنتج وصوره وخياراته بنجاح.");
  }

  async function toggle(row: ProductRow) {
    setBusy(true);
    const { error } = await supabaseBrowser().from("products")
      .update({ is_active: !row.is_active }).eq("id", row.id);
    setMessage(error ? "تعذر تغيير حالة المنتج." : "تم تحديث حالة المنتج.");
    await load();
    setBusy(false);
  }

  async function remove(row: ProductRow) {
    if (!window.confirm(`حذف المنتج «${row.name}»؟`)) return;
    setBusy(true);
    const db = supabaseBrowser();
    const { data: gallery } = await db.from("product_images").select("image_url").eq("product_id", row.id);
    const { error } = await db.from("products").delete().eq("id", row.id);
    if (error) {
      setMessage("تعذر حذف المنتج. تحقق من صلاحيات المدير.");
      setBusy(false);
      return;
    }
    const paths = [...new Set([row.image_url, ...(gallery ?? []).map((image) => image.image_url)]
      .filter((url): url is string => Boolean(url))
      .map(storagePath)
      .filter((path): path is string => Boolean(path)))];
    const { error: storageError } = paths.length
      ? await db.storage.from("product-images").remove(paths)
      : { error: null };
    setMessage(storageError ? "حُذف المنتج، لكن تعذر حذف بعض صوره من التخزين." : "تم حذف المنتج وصوره.");
    await load();
    setBusy(false);
  }

  const visibleRows = rows.filter((row) => {
    const search = query.trim().toLocaleLowerCase("ar");
    return !search || row.name.toLocaleLowerCase("ar").includes(search) || row.slug.toLowerCase().includes(search);
  });

  return (
    <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
      <section className="h-fit border bg-white p-5">
        <h2 className="text-xl font-semibold">إضافة منتج</h2>
        <form onSubmit={createProduct} className="mt-5 space-y-4">
          <label className="block text-sm">اسم المنتج<input name="name" required minLength={2} maxLength={140} className="mt-1 w-full border p-2" /></label>
          <label className="block text-sm">رابط المنتج<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={160} dir="ltr" className="mt-1 w-full border p-2 text-left" /></label>
          <label className="block text-sm">السعر (DA)<input name="price" type="number" min="0" step="1" required dir="ltr" className="num mt-1 w-full border p-2 text-left" /></label>
          <label className="block text-sm">السعر السابق (اختياري)<input name="compare_at_price" type="number" min="1" step="1" dir="ltr" className="num mt-1 w-full border p-2 text-left" /></label>
          <label className="block text-sm">التصنيف<select name="category_id" className="mt-1 w-full border p-2"><option value="">بدون تصنيف</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label className="block text-sm">المقاسات<input name="sizes" placeholder="S, M, L, XL, XXL" className="mt-1 w-full border p-2" /></label>
          <label className="block text-sm">الألوان<input name="colors" placeholder="أسود, أبيض, أزرق" className="mt-1 w-full border p-2" /></label>
          <label className="block text-sm">الوصف<textarea name="description" rows={3} maxLength={10000} className="mt-1 w-full border p-2" /></label>
          <label className="block text-sm">صور المنتج<input name="images" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="mt-2 block w-full text-xs" /><span className="mt-1 block text-xs text-neutral-500">حتى 8 صور، 5MB للصورة.</span></label>
          <label className="flex items-center gap-2 text-sm"><input name="is_featured" type="checkbox" /> منتج مميز</label>
          <button disabled={busy} className="w-full bg-[#171717] p-3 font-bold text-white disabled:opacity-50">{busy ? "جارٍ الحفظ..." : "إضافة المنتج"}</button>
          {message && <p role="status" className="text-sm text-neutral-600">{message}</p>}
        </form>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">المنتجات الحالية ({visibleRows.length})</h2>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن منتج..." className="mb-4 w-full border bg-white p-3" />
        <div className="space-y-3">
          {visibleRows.map((row) => (
            <article key={row.id} className="flex flex-wrap items-center justify-between gap-3 border bg-white p-4">
              <div className="flex min-w-0 items-center gap-3">
                {row.image_url ? <img src={row.image_url} alt="" className="h-16 w-16 rounded object-cover" /> : <div className="h-16 w-16 bg-neutral-100" />}
                <div><h3 className="font-semibold">{row.name}</h3><p className="mt-1 text-sm text-neutral-500"><bdi className="num">{row.price.toLocaleString("en-US")}</bdi> DA · {row.is_active ? "منشور" : "مخفي"}</p></div>
              </div>
              <div className="flex flex-wrap gap-2"><button disabled={busy} onClick={() => void openEdit(row)} className="border px-3 py-2 text-xs">تعديل</button><button disabled={busy} onClick={() => void toggle(row)} className="border px-3 py-2 text-xs">{row.is_active ? "إخفاء" : "نشر"}</button><button disabled={busy} onClick={() => void remove(row)} className="border border-red-200 px-3 py-2 text-xs text-red-600">حذف</button></div>
            </article>
          ))}
          {!visibleRows.length && <p className="border border-dashed p-8 text-center text-neutral-500">لا توجد منتجات مطابقة.</p>}
        </div>
      </section>

      {editing && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="edit-product-title">
          <div className="mx-auto my-4 max-w-3xl bg-white p-5 shadow-xl sm:p-7">
            <div className="flex items-center justify-between gap-3"><h2 id="edit-product-title" className="text-xl font-bold">تعديل المنتج</h2><button type="button" onClick={closeEdit} disabled={busy} className="border px-3 py-2 text-sm">إغلاق</button></div>
            <form onSubmit={saveEdit} className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm sm:col-span-2">اسم المنتج<input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={140} className="mt-1 w-full border p-2" /></label>
              <label className="block text-sm">رابط المنتج<input value={slug} onChange={(event) => setSlug(event.target.value)} required dir="ltr" className="mt-1 w-full border p-2 text-left" /></label>
              <label className="block text-sm">التصنيف<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="mt-1 w-full border p-2"><option value="">بدون تصنيف</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
              <label className="block text-sm">السعر (DA)<input value={price} onChange={(event) => setPrice(event.target.value)} type="number" min="0" step="1" required dir="ltr" className="num mt-1 w-full border p-2 text-left" /></label>
              <label className="block text-sm">السعر السابق<input value={comparePrice} onChange={(event) => setComparePrice(event.target.value)} type="number" min="1" step="1" dir="ltr" className="num mt-1 w-full border p-2 text-left" /></label>
              <label className="block text-sm sm:col-span-2">الوصف<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={4} maxLength={10000} className="mt-1 w-full border p-2" /></label>
              <label className="block text-sm">المقاسات<input value={sizes} onChange={(event) => setSizes(event.target.value)} placeholder="S, M, L, XL" className="mt-1 w-full border p-2" /></label>
              <label className="block text-sm">الألوان<input value={colors} onChange={(event) => setColors(event.target.value)} placeholder="أسود, أبيض" className="mt-1 w-full border p-2" /></label>
              <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} /> منتج مميز في الصفحة الرئيسية</label>
              <div className="sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">صور المنتج ({images.length}/{MAX_IMAGES})</h3><label className="cursor-pointer border px-3 py-2 text-xs">إضافة صور<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="hidden" onChange={(event) => { addImages(event.target.files); event.currentTarget.value = ""; }} /></label></div>
                <p className="mt-1 text-xs text-neutral-500">الصورة الأولى هي الصورة الرئيسية. استعمل الأسهم لتغيير ترتيب الصور.</p>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {images.map((image, index) => (
                    <div key={image.id} className="border p-2">
                      <img src={image.url} alt={`صورة المنتج ${index + 1}`} className="aspect-square w-full object-cover" />
                      <p className="mt-2 text-center text-xs">{index === 0 ? "الصورة الرئيسية" : `الصورة ${index + 1}`}</p>
                      <div className="mt-2 flex justify-center gap-2"><button type="button" aria-label="تحريك الصورة للأعلى" disabled={index === 0} onClick={() => moveImage(index, -1)} className="border px-2 py-1 disabled:opacity-30">↑</button><button type="button" aria-label="تحريك الصورة للأسفل" disabled={index === images.length - 1} onClick={() => moveImage(index, 1)} className="border px-2 py-1 disabled:opacity-30">↓</button><button type="button" aria-label="حذف الصورة" onClick={() => { if (image.file) URL.revokeObjectURL(image.url); setImages((current) => current.filter((item) => item.id !== image.id)); }} className="border border-red-200 px-2 py-1 text-red-600">×</button></div>
                    </div>
                  ))}
                  {!images.length && <p className="col-span-full border border-dashed p-6 text-center text-sm text-neutral-500">لا توجد صور.</p>}
                </div>
              </div>
              <div className="flex flex-wrap justify-end gap-2 border-t pt-4 sm:col-span-2"><button type="button" onClick={closeEdit} disabled={busy} className="border px-5 py-3">إلغاء</button><button disabled={busy} className="bg-[#171717] px-6 py-3 font-bold text-white disabled:opacity-50">{busy ? "جارٍ الحفظ..." : "حفظ التعديلات"}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

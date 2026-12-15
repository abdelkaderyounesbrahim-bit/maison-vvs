export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compare_at_price: number | null;
  image_url: string | null;
  is_featured: boolean;
  is_active: boolean;
  category_id?: string | null;
};
export type CartItem = {
  product_id: string;
  name: string;
  slug: string;
  price: number;
  image_url: string | null;
  quantity: number;
  size: string;
  color: string;
};
export type Category = { id: string; name: string; slug: string; is_active: boolean };

export interface Category {
  id: number;
  name: string;
  slug: string | null;
}

export interface ProductCard {
  id: number;
  slug: string | null;
  name: string;
  variantLabel: string | null;
  variantGroup: string | null;
  description: string | null;
  story: string | null;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  unit: string | null;
  imageUrl: string | null;
  images: string | null;
  imageAlt: string | null;
  category: string | null;
  categorySlug: string | null;
  categoryId: number | null;
  rating: number | null;
  reviewCount: number;
  sku: string | null;
  origin: string | null;
  featured: boolean;
  fromPrice: number | null;
  variantCount: number;
}

export interface ProductDetail {
  product: ProductCard;
  variants: ProductCard[];
}

export interface CatalogQuery {
  q?: string;
  category?: string;
  min?: string;
  max?: string;
  rating?: string;
  sort?: string;
  inStock?: boolean;
  featured?: boolean;
  grouped?: boolean;
}

export interface CartLine {
  id?: number;
  productId: number;
  name: string;
  price: number;
  quantity: number;
  stock: number;
  imageUrl: string | null;
  slug: string | null;
  unit: string | null;
}

export interface QuoteLine {
  productId: number;
  name: string;
  quantity: number;
  price: number;
  stock: number;
}

export interface Quote {
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  freeShippingAt: number;
  amountToFreeShipping: number;
  promoCode: string | null;
  lines: QuoteLine[];
}

export interface Address {
  id: number;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  defaultAddress: boolean;
}

export interface AddressBody {
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  defaultAddress?: boolean;
}

export interface OrderLine {
  productId: number;
  name: string;
  quantity: number;
  price: number;
  imageUrl?: string | null;
}

export interface StoreOrder {
  id: number;
  status: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  createdAt: string;
  shipName: string | null;
  shipPhone: string | null;
  shipLine1: string | null;
  shipCity: string | null;
  shipState: string | null;
  shipPincode: string | null;
  promoCode: string | null;
  items: OrderLine[];
}

export interface AdminOrder {
  email: string;
  order: StoreOrder;
}

export interface CheckoutBody {
  idempotencyKey: string;
  promoCode: string | null;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
}

export interface RawProduct {
  id: number;
  name: string;
  description: string | null;
  story: string | null;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  slug: string | null;
  sku: string | null;
  variantGroup: string | null;
  variantLabel: string | null;
  unit: string | null;
  origin: string | null;
  imageUrl: string | null;
  images: string | null;
  imageAlt: string | null;
  rating: number | null;
  reviewCount: number | null;
  featured: boolean | null;
  createdAt: string | null;
  category: Category | null;
}

export const STATES = [
  'Andhra Pradesh', 'Karnataka', 'Kerala', 'Tamil Nadu', 'Telangana',
  'Maharashtra', 'Goa', 'Gujarat', 'Rajasthan', 'Delhi', 'West Bengal',
  'Odisha', 'Punjab', 'Haryana', 'Uttar Pradesh', 'Madhya Pradesh',
  'Bihar', 'Jharkhand', 'Chhattisgarh', 'Assam', 'Uttarakhand',
  'Himachal Pradesh', 'Jammu and Kashmir', 'Puducherry'
];

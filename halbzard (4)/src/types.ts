/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Profile {
  id: string;
  full_name: string;
  phone: string;
  governorate: string;
  city: string;
  district: string;
  detailed_address: string;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
  wishlist?: string[];
  password_hash?: string;
  role?: string;
  status?: 'Active' | 'Disabled';
  notes?: string;
  last_active?: string;
  last_login?: string;
  theme_preference?: any;
}

export interface Category {
  id: string;
  name_en: string;
  name_ku: string;
  slug: string;
  created_at?: string;
}

export type ProductCondition = 'New' | 'Second-Hand';
export type SecondHandGrade = 'A+' | 'A' | 'B' | null;
export type GenderClassification = 'Men' | 'Women' | 'Kids' | 'Unisex';

export interface Product {
  id: string;
  category_id: string;
  name_en: string;
  name_ku: string;
  description_en: string;
  description_ku: string;
  price_usd: number;
  condition: ProductCondition;
  second_hand_grade: SecondHandGrade;
  gender: GenderClassification;
  sizes: string[];
  colors: string[];
  images: string[];
  stock_quantity: number;
  brand?: string;
  is_featured: boolean;
  created_at?: string;
  updated_at?: string;
  discount_info?: {
    coupon_id: string;
    coupon_code: string;
    discount_type: string;
    discount_value: number;
    discounted_price_usd: number;
    discount_percentage: number;
  } | null;
}

export type OrderStatus = 'Pending' | 'Processing' | 'Preparing' | 'Ready for Delivery' | 'Out for Delivery' | 'Shipped' | 'Delivered' | 'Cancelled';
export type PaymentMethod = 'COD' | 'FIB' | 'FastPay' | 'ZainCash';

export interface Order {
  id: string;
  user_id: string;
  total_amount_usd: number;
  shipping_cost_usd: number;
  exchange_rate_at_purchase: number;
  status: OrderStatus;
  payment_method: PaymentMethod;
  delivery_notes?: string;
  applied_coupon_id?: string | null;
  discount_amount_usd?: number;
  created_at: string;
  updated_at: string;
  cancelled_at?: string;
  cancelled_by?: 'customer' | 'admin';
  remaining_minutes_at_cancellation?: number;
  status_history?: { status: string; timestamp: string; note?: string }[];
  // Extra virtual fields for UI presentation
  customer_name?: string;
  customer_phone?: string;
  customer_address?: string;
  customer_governorate?: string;
  customer_city?: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  selected_size: string;
  selected_color: string;
  price_usd_at_purchase: number;
  // Virtual
  product_name_en?: string;
  product_name_ku?: string;
  product_image?: string;
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  user_name: string;
  rating: number; // 1 to 5
  comment: string;
  created_at: string;
  verified_purchase: boolean;
}

export interface CartItem {
  product: Product;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
}

export interface Coupon {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed_amount' | 'free_shipping';
  discount_value: number;
  min_order_amount_usd: number;
  max_uses: number | null;
  used_count: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at?: string;

  // Premium Campaign & Coupon Management Fields
  name?: string;
  description?: string;
  status?: 'Draft' | 'Scheduled' | 'Active' | 'Paused' | 'Expired';
  max_order_amount_usd?: number | null;
  
  // Usage rules
  one_use_per_customer?: boolean;
  
  // Product restrictions
  product_restriction_type?: 'entire_store' | 'categories' | 'brands' | 'products';
  restricted_category_ids?: string[];
  restricted_brands?: string[];
  restricted_product_ids?: string[];
  excluded_category_ids?: string[];
  excluded_brands?: string[];
  excluded_product_ids?: string[];

  // Customer restrictions
  customer_restriction_type?: 'everyone' | 'new_customers' | 'returning_customers' | 'vip_customers' | 'selected_customers';
  restricted_customer_ids?: string[];

  // Direct access & slug
  auto_apply?: boolean;
  campaign_slug?: string;
  banner_image?: string;
  view_count?: number;
  revenue_usd?: number;
}

export interface StoreSetting {
  id: string;
  key: string;
  value: string;
  description?: string;
  updated_at?: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  user_name: string;
  action_type: 'INSERT' | 'UPDATE' | 'DELETE';
  table_name: string;
  old_data: string | null;
  new_data: string | null;
  timestamp: string;
}

export interface Advertisement {
  id: string;
  title: string;
  media_type: 'image' | 'video';
  media_url: string;
  placement: 'top_banner' | 'bottom_banner' | 'sidebar' | 'between_products' | 'homepage_hero' | 'floating_small' | 'popup';
  start_date: string;
  end_date: string;
  is_active: boolean;
  priority: number;
  views: number;
  clicks: number;
  target_url?: string;
  created_at: string;
}

export interface CustomerTheme {
  mode: 'light' | 'dark' | 'auto';
  primary: string;
  secondary: string;
  accent: string;
  button: string;
  background: string;
  text: string;
  gradient?: string;
  hover?: string;
  shadow?: string;
  glow?: string;
  accentHover?: string;
  accentActive?: string;
  bgL1?: string;
  bgL2?: string;
  bgL3?: string;
  surface?: string;
  elevatedSurface?: string;
  cardBg?: string;
  modalBg?: string;
  navbarBg?: string;
  sidebarBg?: string;
  footerBg?: string;
  heroBg?: string;
  glassOverlay?: string;
  border?: string;
  borderSoft?: string;
  divider?: string;
  textPrimary?: string;
  textSecondary?: string;
  textDisabled?: string;
  textPlaceholder?: string;
  icon?: string;
  iconActive?: string;
  success?: string;
  warning?: string;
  error?: string;
  info?: string;
  rating?: string;
  favorite?: string;
  notification?: string;
  badge?: string;
  link?: string;
  linkHover?: string;
  selection?: string;
  scrollbar?: string;
}

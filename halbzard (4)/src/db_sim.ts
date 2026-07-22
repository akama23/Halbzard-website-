/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import { Product, Category, Coupon, StoreSetting, Order, OrderItem, Profile, AuditLog, Advertisement, Review } from './types';

const DB_FILE_PATH = path.join(process.cwd(), 'src', 'db_sim.json');

export interface DatabaseState {
  profiles: Profile[];
  categories: Category[];
  products: Product[];
  orders: Order[];
  order_items: OrderItem[];
  coupons: Coupon[];
  store_settings: StoreSetting[];
  audit_logs: AuditLog[];
  appearance_settings?: any;
  appearance_history?: any[];
  advertisements?: Advertisement[];
  reviews?: Review[];
}

const defaultCategories: Category[] = [
  { id: 'cat-men-tops', name_en: 'Men\'s Tops', name_ku: 'بلوز و تیشێرتی پیاوان', slug: 'mens-tops' },
  { id: 'cat-women-dresses', name_en: 'Women\'s Dresses', name_ku: 'کراس و عەزی ئافرەتان', slug: 'womens-dresses' },
  { id: 'cat-jackets', name_en: 'Jackets & Coats', name_ku: 'چاکەت و قەمسەڵە', slug: 'jackets-coats' },
  { id: 'cat-unisex-street', name_en: 'Streetwear Unisex', name_ku: 'ستایل و مۆدەی گشتی', slug: 'unisex-streetwear' },
  { id: 'cat-accessories', name_en: 'Premium Accessories', name_ku: 'پێداویستی و ئێکسسوارات', slug: 'premium-accessories' },
];

const defaultProducts: Product[] = [
  {
    id: 'prod-1',
    category_id: 'cat-jackets',
    name_en: 'Classic Suede Aviator Jacket',
    name_ku: 'چاکەتی ئەڤیاتۆر مۆدێرن',
    description_en: 'Crafted from premium suede leather with thick sherpa lining. Perfect for winter in Sulaymaniyah and Erbil.',
    description_ku: 'دروستکراوە لە چەرمی سویدی نایاب لەگەڵ ناوپۆشی شێرپای خەست. گونجاوە بۆ زستانی سارد.',
    price_usd: 120.00,
    condition: 'New',
    second_hand_grade: null,
    gender: 'Men',
    sizes: ['M', 'L', 'XL'],
    colors: ['#3E2723', '#212121'], // Brown, dark gray
    images: ['https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&auto=format&fit=crop&q=80'],
    stock_quantity: 12,
    brand: 'Zara Premium',
    is_featured: true,
  },
  {
    id: 'prod-2',
    category_id: 'cat-men-tops',
    name_en: 'Minimalist Heavyweight Cotton Hoodie',
    name_ku: 'هودی لۆکەیی قورس',
    description_en: 'Ultra-soft heavyweight organic cotton French terry hoodie. Pure minimal design.',
    description_ku: 'هودی لۆکەیی کێش قورس و نەرم، ستایلی سادە و لۆکەی سروشتی.',
    price_usd: 55.00,
    condition: 'New',
    second_hand_grade: null,
    gender: 'Unisex',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['#E0E0E0', '#212121', '#4E342E'], // White/gray, charcoal, brown
    images: ['https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800&auto=format&fit=crop&q=80'],
    stock_quantity: 25,
    brand: 'Halbzard Basic',
    is_featured: true,
  },
  {
    id: 'prod-3',
    category_id: 'cat-jackets',
    name_en: 'Vintage Denim Trucker Jacket',
    name_ku: 'چاکەتی کاوی عەنتیقە',
    description_en: 'Gently used premium raw denim jacket. Exquisite fade and worn-in look. Grade A+ condition.',
    description_ku: 'چاکەتی کابۆی بەکارهاتووی دەگمەن. ڕەنگێکی ناوازە و گونجاو. لە دۆخێکی نایاب پلەی A+.',
    price_usd: 42.00,
    condition: 'Second-Hand',
    second_hand_grade: 'A+',
    gender: 'Men',
    sizes: ['M', 'L'],
    colors: ['#1A237E'], // Blue
    images: ['https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&auto=format&fit=crop&q=80'],
    stock_quantity: 1, // Only 1 in stock since second-hand
    brand: 'Levi\'s Vintage',
    is_featured: false,
  },
  {
    id: 'prod-4',
    category_id: 'cat-women-dresses',
    name_en: 'Silk Wrap Evening Dress',
    name_ku: 'کراسی ئاوریشمی ئێواران',
    description_en: 'Flowing pure silk wrap dress with adjustable waist and elegant cuffs. Absolute luxury.',
    description_ku: 'کراسی ئاوریشمی نەرمی ئافرەتان لەگەڵ کەمەربەندی ڕێکخراو و مەچەکی ناوازە.',
    price_usd: 145.00,
    condition: 'New',
    second_hand_grade: null,
    gender: 'Women',
    sizes: ['S', 'M', 'L'],
    colors: ['#880E4F', '#004D40', '#1A237E'], // Crimson, teal, navy
    images: ['https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800&auto=format&fit=crop&q=80'],
    stock_quantity: 8,
    brand: 'Massimo Dutti',
    is_featured: true,
  },
  {
    id: 'prod-5',
    category_id: 'cat-unisex-street',
    name_en: 'Oversized Graffiti Tee',
    name_ku: 'تیشێرتی گەورەکراو ستایلی شەقام',
    description_en: 'Second-hand high-end Japanese street brand graphic t-shirt. Grade A condition.',
    description_ku: 'تیشێرتی گەورەی ناوازە ستایلی شەقامی ژاپۆنی. بەکارهاتووی پلە یەک دۆخی زۆر باش پلەی A.',
    price_usd: 28.00,
    condition: 'Second-Hand',
    second_hand_grade: 'A',
    gender: 'Unisex',
    sizes: ['L', 'XL'],
    colors: ['#000000', '#FFFFFF'], // Black, white
    images: ['https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80'],
    stock_quantity: 1,
    brand: 'Neighborhood Tokyo',
    is_featured: false,
  },
  {
    id: 'prod-6',
    category_id: 'cat-accessories',
    name_en: 'Minimalist Saffiano Leather Wallet',
    name_ku: 'جزدانی چەرمی سافیانۆ',
    description_en: 'Full-grain luxury leather wallet with solid card-holder compartments.',
    description_ku: 'جزدانی چەرمی مۆدێرنی نایاب لەگەڵ شوێنی ڕێکخراوی کارتەکان.',
    price_usd: 35.00,
    condition: 'New',
    second_hand_grade: null,
    gender: 'Unisex',
    sizes: ['One Size'],
    colors: ['#000000', '#3E2723', '#1A237E'],
    images: ['https://images.unsplash.com/photo-1627124718515-47f9931b340a?w=800&auto=format&fit=crop&q=80'],
    stock_quantity: 15,
    brand: 'Halbzard Leather',
    is_featured: false,
  },
  {
    id: 'prod-7',
    category_id: 'cat-women-dresses',
    name_en: 'Pleated Linen Summer Dress',
    name_ku: 'عەزی هاوینەی کەتان',
    description_en: 'Lightweight and highly breathable natural linen dress. Grade B condition (light minor wear).',
    description_ku: 'کراسی هاوینەی کەتانی سووک و هەواگۆڕکێی باش. بەکارهاتووی پلە دوو دۆخی ئاسایی پلەی B.',
    price_usd: 30.00,
    condition: 'Second-Hand',
    second_hand_grade: 'B',
    gender: 'Women',
    sizes: ['S', 'M'],
    colors: ['#F5F5DC', '#004D40'], // Beige, green
    images: ['https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=800&auto=format&fit=crop&q=80'],
    stock_quantity: 2,
    brand: 'Mango',
    is_featured: false,
  },
  {
    id: 'prod-8',
    category_id: 'cat-men-tops',
    name_en: 'Premium Oxford Button-Down Shirt',
    name_ku: 'کراسی ئۆکسفۆرد کلاسیک',
    description_en: 'Woven with 100% fine cotton yarn. Crisp button-down collar and slim-fit tailoring.',
    description_ku: 'کراسی پیاوانەی نایابی لۆکە، لەگەڵ یەخەی مۆدێرن و دوگمەی ڕێکخراو.',
    price_usd: 48.00,
    condition: 'New',
    second_hand_grade: null,
    gender: 'Men',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['#E3F2FD', '#FFFFFF'], // Light blue, white
    images: ['https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&auto=format&fit=crop&q=80'],
    stock_quantity: 18,
    brand: 'Ralph Lauren',
    is_featured: true,
  },
];

const defaultStoreSettings: StoreSetting[] = [
  { id: 'set-1', key: 'shipping_erbil', value: '1.00', description: 'Shipping cost inside Erbil city ($)' },
  { id: 'set-2', key: 'shipping_outside_erbil', value: '2.00', description: 'Shipping cost to other governorates ($)' },
  { id: 'set-3', key: 'usd_to_iqd_rate', value: '1500', description: 'USD to Iraqi Dinar exchange rate' },
];

const defaultCoupons: Coupon[] = [
  {
    id: 'coup-1',
    code: 'EID2026',
    discount_type: 'percentage',
    discount_value: 15.00, // 15% off
    min_order_amount_usd: 50.00,
    max_uses: 200,
    used_count: 32,
    start_date: '2026-01-01T00:00:00Z',
    end_date: '2026-12-31T23:59:59Z',
    is_active: true,
    name: 'Grand Eid Celebrations',
    description: 'Our flagship seasonal sale offering 15% off premium curated brands.',
    status: 'Active',
    one_use_per_customer: true,
    product_restriction_type: 'entire_store',
    customer_restriction_type: 'everyone',
    auto_apply: true,
    campaign_slug: 'eid-celebrations',
    banner_image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1600&auto=format&fit=crop&q=80',
    view_count: 148,
  },
  {
    id: 'coup-2',
    code: 'WELCOME10',
    discount_type: 'fixed_amount',
    discount_value: 10.00, // $10 off
    min_order_amount_usd: 40.00,
    max_uses: null,
    used_count: 58,
    start_date: '2026-01-01T00:00:00Z',
    end_date: '2026-12-31T23:59:59Z',
    is_active: true,
    name: 'New Client Appreciation',
    description: 'A special thank you for choosing luxury pre-owned menswear and womenswear.',
    status: 'Active',
    one_use_per_customer: true,
    product_restriction_type: 'entire_store',
    customer_restriction_type: 'new_customers',
    auto_apply: false,
    campaign_slug: 'welcome-appreciation',
    banner_image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1600&auto=format&fit=crop&q=80',
    view_count: 324,
  },
  {
    id: 'coup-3',
    code: 'HALBZARD5',
    discount_type: 'percentage',
    discount_value: 5.00, // 5% off
    min_order_amount_usd: 0.00,
    max_uses: 1000,
    used_count: 147,
    start_date: '2026-01-01T00:00:00Z',
    end_date: '2026-12-31T23:59:59Z',
    is_active: true,
    name: 'General Community Pass',
    description: 'Consistent high-value saving for our active design community.',
    status: 'Active',
    one_use_per_customer: false,
    product_restriction_type: 'entire_store',
    customer_restriction_type: 'everyone',
    auto_apply: false,
    campaign_slug: 'community-pass',
    banner_image: '',
    view_count: 85,
  },
];

const defaultProfiles: Profile[] = [
  {
    id: 'usr_admin_1',
    full_name: 'Akam Ahmad (Admin)',
    phone: '07511781674',
    governorate: 'Erbil',
    city: 'Erbil',
    district: 'Bakhtiyari',
    detailed_address: 'Opposite Gulan Tower, Street 100',
    is_admin: true,
    created_at: '2026-01-01T12:00:00Z',
    updated_at: '2026-01-01T12:00:00Z',
  }
];

export function getDatabase(): DatabaseState {
  // Ensure folder exists
  const dir = path.dirname(DB_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (!fs.existsSync(DB_FILE_PATH)) {
    const initialState: DatabaseState = {
      profiles: defaultProfiles,
      categories: defaultCategories,
      products: defaultProducts,
      orders: [],
      order_items: [],
      coupons: defaultCoupons,
      store_settings: defaultStoreSettings,
      audit_logs: [],
    };
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(initialState, null, 2), 'utf-8');
    return initialState;
  }

  try {
    const content = fs.readFileSync(DB_FILE_PATH, 'utf-8');
    if (!content.trim()) {
      throw new Error('Database file is empty');
    }
    const parsed = JSON.parse(content);
    if (!parsed.appearance_settings) {
      parsed.appearance_settings = {};
    }
    if (!parsed.appearance_history) {
      parsed.appearance_history = [];
    }
    if (!parsed.advertisements) {
      parsed.advertisements = [];
    }
    if (!parsed.reviews) {
      parsed.reviews = [
        {
          id: 'rev_1',
          product_id: 'prod-1',
          user_id: 'usr_mock_1',
          user_name: 'Daria K.',
          rating: 5,
          comment: 'Exceptional craftsmanship! The suede leather is extremely soft and the sherpa lining kept me warm during cold winter evenings in Erbil. Highly recommended.',
          created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
          verified_purchase: true,
        },
        {
          id: 'rev_2',
          product_id: 'prod-1',
          user_id: 'usr_mock_2',
          user_name: 'Sardar A.',
          rating: 5,
          comment: 'Fits perfectly and feels premium. Halbzard customer service was also super fast in delivering to Sulaymaniyah within 24 hours.',
          created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
          verified_purchase: true,
        },
        {
          id: 'rev_3',
          product_id: 'prod-2',
          user_id: 'usr_mock_3',
          user_name: 'Lanja H.',
          rating: 5,
          comment: 'Best minimal organic cotton hoodie I have purchased. The fabric weight feels luxurious.',
          created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
          verified_purchase: true,
        }
      ];
    }
    return parsed;
  } catch (err) {
    console.error('Error reading JSON DB file, returning defaults and repairing file on disk:', err);
    const initialState: DatabaseState = {
      profiles: defaultProfiles,
      categories: defaultCategories,
      products: defaultProducts,
      orders: [],
      order_items: [],
      coupons: defaultCoupons,
      store_settings: defaultStoreSettings,
      audit_logs: [],
      advertisements: [],
    };
    try {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(initialState, null, 2), 'utf-8');
    } catch (writeErr) {
      console.error('Critical: Failed to rewrite a clean db_sim.json file:', writeErr);
    }
    return initialState;
  }
}

export function saveDatabase(state: DatabaseState) {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save state to file', err);
  }
}

/**
 * Creates an Audit Log entry in our database
 */
export function logAuditEvent(
  userId: string,
  userName: string,
  actionType: 'INSERT' | 'UPDATE' | 'DELETE',
  tableName: string,
  oldData: any | null,
  newData: any | null
) {
  const db = getDatabase();
  const log: AuditLog = {
    id: 'log_' + Math.random().toString(36).substr(2, 9),
    user_id: userId,
    user_name: userName,
    action_type: actionType,
    table_name: tableName,
    old_data: oldData ? JSON.stringify(oldData) : null,
    new_data: newData ? JSON.stringify(newData) : null,
    timestamp: new Date().toISOString(),
  };

  db.audit_logs.unshift(log); // Newest first
  // Keep only last 100 logs to prevent file bloating
  if (db.audit_logs.length > 100) {
    db.audit_logs = db.audit_logs.slice(0, 100);
  }
  saveDatabase(db);
}

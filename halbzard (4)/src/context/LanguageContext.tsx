/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'en' | 'ku';

export interface TranslationDictionary {
  [key: string]: {
    en: string;
    ku: string;
  };
}

export const translations: TranslationDictionary = {
  // Navigation & General
  brand_name: { en: 'Halbzard', ku: 'هەڵبژارد' },
  nav_shop: { en: 'Shop', ku: 'کاڵاکان' },
  nav_admin: { en: 'Admin Portal', ku: 'دەروازەی ئەدمین' },
  nav_cart: { en: 'Cart', ku: 'سەبەتە' },
  nav_wishlist: { en: 'Wishlist', ku: 'دڵخوازەکان' },
  nav_profile: { en: 'My Profile', ku: 'هەژمارەکەم' },
  sign_in: { en: 'Sign In', ku: 'چوونە ژوورەوە' },
  sign_out: { en: 'Sign Out', ku: 'دەرچوون' },
  currency_usd: { en: 'USD', ku: 'دۆلار' },
  currency_iqd: { en: 'IQD', ku: 'د.ع' },
  loading: { en: 'Loading...', ku: 'باردەکرێت...' },
  save: { en: 'Save', ku: 'پاشەکەوتکردن' },
  saving: { en: 'Saving...', ku: 'پاشەکەوت دەکرێت...' },
  delete: { en: 'Delete', ku: 'سڕینەوە' },
  edit: { en: 'Edit', ku: 'دەستکاری' },
  cancel: { en: 'Cancel', ku: 'پاشگەزبوونەوە' },
  add: { en: 'Add', ku: 'زیادکردن' },
  apply: { en: 'Apply', ku: 'جێبەجێکردن' },
  remove: { en: 'Remove', ku: 'لابردن' },
  success: { en: 'Success', ku: 'سەرکەوتوو بوو' },
  error: { en: 'Error', ku: 'هەڵە' },

  // Catalog Filters & Badges
  filters: { en: 'Filters', ku: 'فلتەرەکان' },
  all_categories: { en: 'All Categories', ku: 'هەموو هاوپۆلەکان' },
  condition: { en: 'Condition', ku: 'بارودۆخ' },
  condition_new: { en: 'New', ku: 'نوێ' },
  condition_used: { en: 'Second-Hand', ku: 'بەکارهاتوو' },
  grade: { en: 'Grade', ku: 'پلە' },
  grade_any: { en: 'Any Grade', ku: 'هەموو پلەکان' },
  gender: { en: 'Gender', ku: 'ڕەگەز' },
  gender_men: { en: 'Men', ku: 'پیاوان' },
  gender_women: { en: 'Women', ku: 'ئافرەتان' },
  gender_kids: { en: 'Kids', ku: 'منداڵان' },
  gender_unisex: { en: 'Unisex', ku: 'هاوبەش' },
  size: { en: 'Size', ku: 'قەبارە' },
  price_range: { en: 'Price Range', ku: 'مەودای نرخ' },
  search_placeholder: { en: 'Search clothes, brands...', ku: 'گەڕان بۆ جلوبەرگ، براندەکان...' },
  no_products: { en: 'No products found matching your criteria.', ku: 'هیچ کاڵایەک نەدۆزرایەوە کە لەگەڵ فلتەرەکانت بگونجێت.' },
  featured_products: { en: 'Featured Collection', ku: 'کۆکراوەی ناوازە' },
  view_details: { en: 'View Details', ku: 'بینینی زانیاری' },

  // Product Details
  out_of_stock: { en: 'Out of Stock', ku: 'بڕی پێویست نییە' },
  add_to_cart: { en: 'Add to Cart', ku: 'بخەرە سەبەتەوە' },
  select_size: { en: 'Select Size', ku: 'قەبارە هەڵبژێرە' },
  select_color: { en: 'Select Color', ku: 'ڕەنگ هەڵبژێرە' },
  specifications: { en: 'Specifications', ku: 'تایبەتمەندییەکان' },
  brand: { en: 'Brand', ku: 'براند' },
  grade_badge: { en: 'Second-Hand - Grade', ku: 'بەکارهاتوو - پلەی' },
  added_to_cart_msg: { en: 'Item added to cart successfully!', ku: 'کاڵاکە بە سەرکەوتوویی خرایە سەبەتەوە!' },

  // Shopping Cart & Checkout
  your_cart: { en: 'Your Shopping Cart', ku: 'سەبەتەی کڕینەکەت' },
  empty_cart: { en: 'Your cart is empty.', ku: 'سەبەتەکەت بەتاڵە.' },
  continue_shopping: { en: 'Continue Shopping', ku: 'بەردەوامبە لە کڕین' },
  cart_summary: { en: 'Order Summary', ku: 'کورتەی داواکاری' },
  subtotal: { en: 'Subtotal', ku: 'کۆی گشتی کاڵاکان' },
  shipping: { en: 'Shipping Fee', ku: 'کرێی گەیاندن' },
  discount: { en: 'Discount', ku: 'داشکاندن' },
  total_to_pay: { en: 'Total Amount', ku: 'کۆی کۆتایی بۆ پارەدان' },
  proceed_to_checkout: { en: 'Proceed to Checkout', ku: 'بەرەو کڕینی کۆتایی' },
  sign_in_to_checkout: { en: 'Sign in with Google to Checkout', ku: 'بە گووگڵ بچۆ ژوورەوە بۆ کڕین' },
  exchange_rate_label: { en: 'Live Exchange Rate:', ku: 'نرخی گۆڕینەوەی ڕاستەوخۆ:' },

  // Complete Profile
  complete_profile_title: { en: 'Complete Your Profile', ku: 'پڕۆفایلەکەت تەواو بکە' },
  complete_profile_desc: { en: 'To complete your checkout, please provide your delivery information in Iraq.', ku: 'بۆ تەواوکردنی کڕینەکەت، تکایە زانیارییەکانی گەیاندن لە عێراق بنووسە.' },
  full_name: { en: 'Full Name', ku: 'ناوی سیانی' },
  phone_number: { en: 'Phone Number', ku: 'ژمارەی مۆبایل' },
  phone_hint: { en: 'Format: 0750xxxxxxx or 0770xxxxxxx', ku: 'نموونە: ٠٧٥٠xxxxxxx یان ٠٧٧٠xxxxxxx' },
  governorate: { en: 'Governorate', ku: 'پارێزگا' },
  select_governorate: { en: 'Select Governorate', ku: 'پارێزگا هەڵبژێرە' },
  city: { en: 'City', ku: 'شار / شارۆچکە' },
  district: { en: 'District / Neighborhood', ku: 'گەڕەک / قەزا' },
  detailed_address: { en: 'Detailed Address & Landmarks', ku: 'ناونیشانی تەواو و نیشانەی دیار' },
  saving_profile: { en: 'Saving Delivery Profile...', ku: 'پڕۆفایلی گەیاندن پاشەکەوت دەکرێت...' },

  // Checkout Form
  confirm_order: { en: 'Confirm Order (Cash on Delivery)', ku: 'کۆتاییهێنان بە کڕین (کاش لەکاتی وەرگرتن)' },
  payment_method: { en: 'Payment Method', ku: 'شێوازی پارەدان' },
  cod_description: { en: 'Cash on Delivery (COD) - Pay when your package arrives.', ku: 'کاش لەکاتی وەرگرتن (COD) - پارە بدە کاتێک داواکارییەکەت دەگاتە دەستت.' },
  delivery_notes_label: { en: 'Delivery Notes (Optional)', ku: 'تێبینی گەیاندن (ئارەزوومەندانە)' },
  order_success_title: { en: 'Order Placed Successfully!', ku: 'داواکارییەکەت بە سەرکەوتوویی تۆمارکرا!' },
  order_success_desc: { en: 'Thank you for shopping with Halbzard. Your order code is:', ku: 'سوپاس بۆ کڕینت لە هەڵبژارد. کۆدی داواکارییەکەت بریتییە لە:' },
  order_success_call: { en: 'Our representative will call you shortly on your phone to confirm shipping.', ku: 'نوێنەرمان بەم زووانە پەیوەندیت پێوە دەکات بۆ پشتڕاستکردنەوەی گەیاندن.' },

  // Coupon promo
  promo_code: { en: 'Promo / Coupon Code', ku: 'کۆدی داشکاندن' },
  promo_placeholder: { en: 'ENTER CODE (e.g., EID2026)', ku: 'کۆدەکە بنووسە (بۆ نموونە EID2026)' },
  promo_applied: { en: 'Applied successfully!', ku: 'داشکاندن چالاک کرا!' },
  promo_invalid: { en: 'Invalid or expired coupon code.', ku: 'کۆدەکە هەڵەیە یان بەسەرچووە.' },

  // Admin Dashboard
  admin_overview: { en: 'Overview Dashboard', ku: 'داشبۆردی سەرەکی' },
  admin_total_sales: { en: 'Total Sales', ku: 'کۆی فرۆش' },
  admin_total_orders: { en: 'Total Orders', ku: 'کۆی داواکارییەکان' },
  admin_out_of_stock: { en: 'Out of Stock Items', ku: 'کاڵا بەسەرچووەکان' },
  admin_store_settings: { en: 'Store Settings', ku: 'ڕێکخستنەکانی فرۆشگا' },
  admin_products_tab: { en: 'Manage Products', ku: 'بەڕێوەبردنی کاڵاکان' },
  admin_orders_tab: { en: 'Manage Orders', ku: 'بەڕێوەبردنی داواکارییەکان' },
  admin_coupons_tab: { en: 'Discount Coupons', ku: 'کۆپنەکانی داشکاندن' },
  admin_add_product: { en: 'Create New Product', ku: 'زیادکردنی کاڵای نوێ' },
  admin_order_status: { en: 'Order Status', ku: 'دۆخی داواکاری' },
  admin_update_status: { en: 'Update Status', ku: 'نوێکردنەوەی دۆخ' },
  admin_shipping_erbil: { en: 'Erbil Shipping Cost ($)', ku: 'کرێی گەیاندن لە هەولێر ($)' },
  admin_shipping_outside: { en: 'Outside Erbil Shipping Cost ($)', ku: 'کرێی گەیاندن دەرەوەی هەولێر ($)' },
  admin_rate_setting: { en: 'USD to IQD Exchange Rate', ku: 'نرخی ئاڵوگۆڕی دۆلار بۆ دینار' },
  admin_audit_logs: { en: 'Security Audit Logs', ku: 'تۆماری ئاسایشی گۆڕانکارییەکان' },
  admin_active_visitors: { en: 'Live Active Visitors', ku: 'سەردانیکەرانی ئێستا (ڕاستەوخۆ)' },
  admin_active_visitors_label: { en: 'Currently browsing website', ku: 'کەس ئێستا لەناو وێب سایتەکەیە' },
  admin_live_now: { en: 'LIVE NOW', ku: 'ئێستا لە خەتن' },
  admin_traffic_sources: { en: 'Live Traffic & Analytics', ku: 'ڕەوتی سەردانیکەران & ئاماری ڕاستەوخۆ' },
};

interface LanguageContextType {
  language: Language;
  toggleLanguage: () => void;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('halbzard_lang');
      if (saved === 'en' || saved === 'ku') return saved;
    }
    return 'ku'; // Default to Kurdish as target audience is Kurdistan/Iraq
  });

  useEffect(() => {
    localStorage.setItem('halbzard_lang', language);
    // Apply RTL/LTR HTML properties dynamically
    const html = document.documentElement;
    html.setAttribute('lang', language);
    html.setAttribute('dir', language === 'ku' ? 'rtl' : 'ltr');
    // Set appropriate fonts
    if (language === 'ku') {
      html.style.fontFamily = '"Vazirmatn", system-ui, -apple-system, sans-serif';
    } else {
      html.style.fontFamily = '"Inter", system-ui, -apple-system, sans-serif';
    }
  }, [language]);

  const toggleLanguage = () => {
    setLanguageState((prev) => (prev === 'en' ? 'ku' : 'en'));
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const t = (key: string): string => {
    const entry = translations[key];
    if (!entry) return key;
    return entry[language];
  };

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

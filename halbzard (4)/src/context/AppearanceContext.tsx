import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLanguage } from './LanguageContext';
import { CustomerTheme } from '../types';

// --- TYPES ---
export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  button: string;
  buttonHover: string;
  text: string;
  heading: string;
  border: string;
  success: string;
  warning: string;
  error: string;
  background: string;
}

export interface BackgroundConfig {
  color: string;
  image: string;
  video: string;
  gradient: string;
  position: string;
  repeat: string;
  size: 'cover' | 'contain' | 'auto';
  blur: number; // in pixels
  brightness: number; // percentage (e.g. 100)
  opacity: number; // percentage (0-100)
}

export type PageId =
  | 'home'
  | 'categories'
  | 'productDetail'
  | 'favorites'
  | 'cart'
  | 'checkout'
  | 'login'
  | 'register'
  | 'account'
  | 'adminLogin'
  | 'adminDashboard';

export interface TextTranslations {
  en: string;
  ku: string;
  ar: string;
}

export interface FontConfig {
  fontFamily: string;
  fontSize: string; // text-xs, text-sm, etc.
  fontWeight: string; // font-normal, font-bold, etc.
  letterSpacing: string; // tracking-tight, tracking-widest, etc.
  lineHeight: string; // leading-none, leading-relaxed, etc.
}

export interface Banner {
  id: string;
  title: string;
  imageUrl: string;
  actionUrl: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  autoActivate: boolean;
}

export interface PromoPopup {
  id: string;
  imageUrl: string;
  title: TextTranslations;
  description: TextTranslations;
  buttonText: TextTranslations;
  buttonLink: string;
  displayDelay: number; // seconds
  showCloseButton: boolean;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface AppearanceConfig {
  colors: ThemeColors;
  backgrounds: Record<PageId, BackgroundConfig>;
  texts: Record<string, TextTranslations>;
  fonts: {
    heading: FontConfig;
    body: FontConfig;
    buttons: FontConfig;
    navbar: FontConfig;
    footer: FontConfig;
  };
  banners: Record<string, Banner>;
  animations: {
    enabled: boolean;
    speed: 'slow' | 'normal' | 'fast';
    hoverEffects: boolean;
    buttonEffects: boolean;
    cardEffects: boolean;
    pageTransition: 'fade' | 'slide' | 'zoom' | 'none';
    loadingAnimation: string;
  };
  branding: {
    logo: string;
    darkLogo: string;
    lightLogo: string;
    favicon: string;
    loadingLogo: string;
    footerLogo: string;
    browserTabTitle: string;
    browserTabIcon: string;
  };
  popup: PromoPopup;
  homepageSections: string[]; // Order of section IDs
  security: {
    allowNonOwnerAdminsToView: boolean;
  };
}

export interface AppearanceHistoryItem {
  id: string;
  timestamp: string;
  config: AppearanceConfig;
  description: string;
}

interface AppearanceContextType {
  config: AppearanceConfig;
  loading: boolean;
  error: string | null;
  history: AppearanceHistoryItem[];
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  updateColors: (colors: Partial<ThemeColors>) => void;
  updateBackground: (pageId: PageId, bg: Partial<BackgroundConfig>) => void;
  updateText: (textKey: string, translations: Partial<TextTranslations>) => void;
  updateFont: (section: 'heading' | 'body' | 'buttons' | 'navbar' | 'footer', font: Partial<FontConfig>) => void;
  updateBanner: (bannerKey: string, banner: Partial<Banner>) => void;
  updateAnimations: (animations: Partial<AppearanceConfig['animations']>) => void;
  updateBranding: (branding: Partial<AppearanceConfig['branding']>) => void;
  updatePopup: (popup: Partial<PromoPopup>) => void;
  updateHomepageSections: (sections: string[]) => void;
  updateSecurity: (security: Partial<AppearanceConfig['security']>) => void;
  saveToServer: () => Promise<boolean>;
  resetToDefault: () => void;
  importConfig: (imported: AppearanceConfig) => void;
  createBackup: (desc: string) => Promise<boolean>;
  getTranslation: (textKey: string) => string;
  customerTheme: CustomerTheme | null;
  updateCustomerTheme: (theme: CustomerTheme | null) => void;
  saveCustomerThemeToServer: (userId: string, theme: CustomerTheme) => Promise<boolean>;
}

// --- DEFAULT SETTINGS ---
export const defaultAppearanceConfig: AppearanceConfig = {
  colors: {
    primary: '#16161C', // Dark grey/charcoal container
    secondary: '#8E8E93', // Dim gray text/muted
    accent: '#C8AA65', // Champagne Gold
    button: '#C8AA65', // Champagne Gold buttons
    buttonHover: '#DBC286', // Softer gold on hover
    text: '#8E8E93', // Dim gray body text
    heading: '#F5F5F5', // Pure white headers
    border: '#1C1C24', // Subtle dark border
    success: '#10B981', // Emerald success
    warning: '#F59E0B', // Amber warning
    error: '#D93838', // Red error
    background: '#0D0D11', // Deep matte black body background
  },
  backgrounds: {
    home: { color: '#0D0D11', image: '', video: '', gradient: '', position: 'center', repeat: 'no-repeat', size: 'cover', blur: 0, brightness: 100, opacity: 100 },
    categories: { color: '#0D0D11', image: '', video: '', gradient: '', position: 'center', repeat: 'no-repeat', size: 'cover', blur: 0, brightness: 100, opacity: 100 },
    productDetail: { color: '#0D0D11', image: '', video: '', gradient: '', position: 'center', repeat: 'no-repeat', size: 'cover', blur: 0, brightness: 100, opacity: 100 },
    favorites: { color: '#0D0D11', image: '', video: '', gradient: '', position: 'center', repeat: 'no-repeat', size: 'cover', blur: 0, brightness: 100, opacity: 100 },
    cart: { color: '#0D0D11', image: '', video: '', gradient: '', position: 'center', repeat: 'no-repeat', size: 'cover', blur: 0, brightness: 100, opacity: 100 },
    checkout: { color: '#0D0D11', image: '', video: '', gradient: '', position: 'center', repeat: 'no-repeat', size: 'cover', blur: 0, brightness: 100, opacity: 100 },
    login: { color: '#0D0D11', image: '', video: '', gradient: '', position: 'center', repeat: 'no-repeat', size: 'cover', blur: 0, brightness: 100, opacity: 100 },
    register: { color: '#0D0D11', image: '', video: '', gradient: '', position: 'center', repeat: 'no-repeat', size: 'cover', blur: 0, brightness: 100, opacity: 100 },
    account: { color: '#0D0D11', image: '', video: '', gradient: '', position: 'center', repeat: 'no-repeat', size: 'cover', blur: 0, brightness: 100, opacity: 100 },
    adminLogin: { color: '#0D0D11', image: '', video: '', gradient: '', position: 'center', repeat: 'no-repeat', size: 'cover', blur: 0, brightness: 100, opacity: 100 },
    adminDashboard: { color: '#0D0D11', image: '', video: '', gradient: '', position: 'center', repeat: 'no-repeat', size: 'cover', blur: 0, brightness: 100, opacity: 100 },
  },
  texts: {
    home_title: { en: 'HALBZARD', ku: 'هەڵبژارد', ar: 'النخبة' },
    hero_title: { en: 'CURATED MINIMALISM', ku: 'کۆکراوەی سادەیی', ar: 'بساطة منسقة' },
    hero_desc: { en: 'A premium archive of handpicked clothing and essential items designed to last.', ku: 'ئەرشیفێکی نایابی جلی هەڵبژێردراو و کاڵا سەرەکییەکان کە بۆ مانەوە دروستکراون.', ar: 'أرشيف متميز من الملابس المختارة والقطع الأساسية المصممة لتدوم.' },
    footer_text: { en: '© 2026 HALBZARD. Curated minimal style.', ku: '© ٢٠٢٦ هەڵبژارد. مۆدێلی سادەی هەڵبژێردراو.', ar: '© ٢٠٢٦ النخبة. نمط مبسط ومنسق.' },
    about_us_title: { en: 'Our Heritage', ku: 'کەلەپوورمان', ar: 'تراثنا' },
    about_us_desc: { en: 'HALBZARD represents a relentless pursuit of simplicity, utilizing only premium fabrics and materials.', ku: 'هەڵبژارد نوێنەرایەتی گەڕانی بێوچان دەکات بۆ سادەیی، بە بەکارهێنانی قوماش و کەرەستەی نایاب.', ar: 'تمثل النخبة سعياً حثيثاً وراء البساطة، باستخدام الأقمشة والمواد الممتازة فقط.' },
    contact_us_title: { en: 'Get In Touch', ku: 'پەیوەندیمان پێوە بکە', ar: 'اتصل بنا' },
    contact_us_desc: { en: 'Located in Sulaymaniyah, Iraq. Dedicated premium client care.', ku: 'کەوتووەتە سلێمانی، عێراق. خزمەتگوزاری تایبەتی کڕیاران.', ar: 'مقرنا في السليمانية، العراق. رعاية عملاء متميزة ومخصصة.' },
    btn_shop_now: { en: 'SHOP COLLECTION', ku: 'کڕینی کۆکراوەکان', ar: 'تسوق المجموعة' },
    btn_add_to_cart: { en: 'ADD TO BAG', ku: 'زیادکردن بۆ تورەکه‌', ar: 'أضف إلى السلة' },
    btn_checkout: { en: 'SECURE CHECKOUT', ku: 'پارەدانی پارێزراو', ar: 'الدفع الآمن' },
    loading_text: { en: 'Acquiring premium assets...', ku: 'کۆکردنەوەی کاڵا نایابەکان...', ar: 'جاري تحميل الأصول الفاخرة...' },
    error_occurred: { en: 'An architectural error occurred. Please try again.', ku: 'هەڵەیەکی پێکهاتەیی ڕوویدا. تکایە دووبارە بکەرەوە.', ar: 'حدث خطأ في النظام. يرجى المحاولة مرة أخرى.' }
  },
  fonts: {
    heading: { fontFamily: 'Playfair Display', fontSize: 'text-3xl', fontWeight: 'font-bold', letterSpacing: 'tracking-tight', lineHeight: 'leading-none' },
    body: { fontFamily: 'Inter', fontSize: 'text-sm', fontWeight: 'font-normal', letterSpacing: 'tracking-normal', lineHeight: 'leading-relaxed' },
    buttons: { fontFamily: 'Inter', fontSize: 'text-xs', fontWeight: 'font-semibold', letterSpacing: 'tracking-widest', lineHeight: 'leading-none' },
    navbar: { fontFamily: 'Inter', fontSize: 'text-xs', fontWeight: 'font-bold', letterSpacing: 'tracking-widest', lineHeight: 'leading-none' },
    footer: { fontFamily: 'Inter', fontSize: 'text-xs', fontWeight: 'font-medium', letterSpacing: 'tracking-wider', lineHeight: 'leading-normal' },
  },
  banners: {
    homeBanner: { id: 'b-home', title: 'Homepage Hero Banner', imageUrl: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1600&auto=format&fit=crop&q=80', actionUrl: '', startDate: '', endDate: '', isActive: true, autoActivate: true },
    offerBanner: { id: 'b-offer', title: 'Offer Banner', imageUrl: '', actionUrl: '', startDate: '', endDate: '', isActive: false, autoActivate: false },
    holidayBanner: { id: 'b-holiday', title: 'Holiday Banner', imageUrl: '', actionUrl: '', startDate: '', endDate: '', isActive: false, autoActivate: false },
    ramadanBanner: { id: 'b-ramadan', title: 'Ramadan Special Banner', imageUrl: '', actionUrl: '', startDate: '', endDate: '', isActive: false, autoActivate: false },
    newYearBanner: { id: 'b-newyear', title: 'New Year Celebration Banner', imageUrl: '', actionUrl: '', startDate: '', endDate: '', isActive: false, autoActivate: false },
    blackFridayBanner: { id: 'b-blackfriday', title: 'Black Friday Mega Sale Banner', imageUrl: '', actionUrl: '', startDate: '', endDate: '', isActive: false, autoActivate: false },
    summerBanner: { id: 'b-summer', title: 'Summer Collection Banner', imageUrl: '', actionUrl: '', startDate: '', endDate: '', isActive: false, autoActivate: false },
    winterBanner: { id: 'b-winter', title: 'Winter Collection Banner', imageUrl: '', actionUrl: '', startDate: '', endDate: '', isActive: false, autoActivate: false },
    schoolBanner: { id: 'b-school', title: 'Back To School Banner', imageUrl: '', actionUrl: '', startDate: '', endDate: '', isActive: false, autoActivate: false },
  },
  animations: {
    enabled: true,
    speed: 'normal',
    hoverEffects: true,
    buttonEffects: true,
    cardEffects: true,
    pageTransition: 'fade',
    loadingAnimation: 'spin',
  },
  branding: {
    logo: 'HALBZARD',
    darkLogo: '',
    lightLogo: '',
    favicon: '',
    loadingLogo: '',
    footerLogo: '',
    browserTabTitle: 'HALBZARD | Curated Minimalism',
    browserTabIcon: '',
  },
  popup: {
    id: 'promo-popup-main',
    imageUrl: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&auto=format&fit=crop&q=80',
    title: { en: 'PREMIUM MEMBERSHIP', ku: 'ئەندامێتی نایاب', ar: 'العضوية المميزة' },
    description: { en: 'Register an account today and enjoy free shipping on all orders above $100 across Sulaymaniyah, Erbil & Duhok.', ku: 'ئەکاونت دروست بکە ئەمڕۆ و سودمەند بە لە گەیاندنی خۆڕایی بۆ هەموو کڕینێکی سەروو ١٠٠ دۆلار.', ar: 'سجل حسابًا اليوم واستمتع بشحن مجاني لجميع الطلبات التي تزيد عن ١٠٠ دولار.' },
    buttonText: { en: 'CREATE ACCOUNT', ku: 'دروستکردنی ئەکاونت', ar: 'إنشاء حساب' },
    buttonLink: 'register',
    displayDelay: 3,
    showCloseButton: true,
    startDate: '',
    endDate: '',
    isActive: true,
  },
  homepageSections: ['hero', 'credentials', 'grading_index'],
  security: {
    allowNonOwnerAdminsToView: false,
  },
};

const AppearanceContext = createContext<AppearanceContextType | undefined>(undefined);

export const AppearanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { language } = useLanguage();
  const [config, setConfig] = useState<AppearanceConfig>(defaultAppearanceConfig);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Undo/Redo Stacks
  const [undoStack, setUndoStack] = useState<AppearanceConfig[]>([]);
  const [redoStack, setRedoStack] = useState<AppearanceConfig[]>([]);
  const [history, setHistory] = useState<AppearanceHistoryItem[]>([]);

  // Customer Personalization Theme State
  const [customerTheme, setCustomerTheme] = useState<CustomerTheme | null>(() => {
    const saved = localStorage.getItem('halbzard_customer_theme');
    return saved ? JSON.parse(saved) : null;
  });

  const updateCustomerTheme = React.useCallback((theme: CustomerTheme | null) => {
    setCustomerTheme(theme);
    if (theme) {
      localStorage.setItem('halbzard_customer_theme', JSON.stringify(theme));
    } else {
      localStorage.removeItem('halbzard_customer_theme');
    }
  }, []);

  const saveCustomerThemeToServer = React.useCallback(async (userId: string, theme: CustomerTheme): Promise<boolean> => {
    try {
      const res = await fetch(`/api/profile/${userId}/theme`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme_preference: theme }),
      });
      return res.ok;
    } catch (err) {
      console.error('Failed to save user theme on server:', err);
      return false;
    }
  }, []);

  // Fetch initial configuration on mount
  useEffect(() => {
    const fetchAppearance = async () => {
      try {
        const res = await fetch('/api/appearance');
        if (res.ok) {
          const data = await res.json();
          if (data && data.colors) {
            setConfig(data);
          }
        }
      } catch (err) {
        console.error('Failed to fetch custom appearance, using defaults.', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAppearance();
  }, []);

  // Sync / Apply configurations to DOM dynamically
  useEffect(() => {
    if (!config) return;

    // Apply colors as root CSS custom properties
    const root = document.documentElement;

    let primary = config.colors.primary;
    let secondary = config.colors.secondary;
    let accent = config.colors.accent;
    let button = config.colors.button;
    let buttonHover = config.colors.buttonHover;
    let text = config.colors.text;
    let heading = config.colors.heading;
    let border = config.colors.border;
    let bg = config.colors.background;

    let borderSoft = '#f5f5f4'; // stone-100
    let textSecondary = '#78716c'; // stone-500

    if (customerTheme) {
      primary = customerTheme.primary;
      secondary = customerTheme.secondary;
      accent = customerTheme.accent;
      button = customerTheme.button;
      buttonHover = customerTheme.secondary;
      text = customerTheme.text;
      heading = customerTheme.primary;
      bg = customerTheme.background;

      let isDark = customerTheme.mode === 'dark';
      if (customerTheme.mode === 'auto') {
        isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      }

      if (isDark) {
        border = customerTheme.accent;
        borderSoft = customerTheme.accent + '20';
        textSecondary = '#a8a29e'; // stone-400
        root.classList.add('dark');
      } else {
        border = customerTheme.accent;
        borderSoft = customerTheme.accent + '15';
        textSecondary = '#78716c'; // stone-500
        root.classList.remove('dark');
      }
    } else {
      root.classList.add('dark');
      borderSoft = '#1C1C24';
      textSecondary = '#8E8E93';
    }

    root.style.setProperty('--dynamic-primary-color', primary);
    root.style.setProperty('--dynamic-secondary-color', secondary);
    root.style.setProperty('--dynamic-accent-color', accent);
    root.style.setProperty('--dynamic-button-color', button);
    root.style.setProperty('--dynamic-button-hover-color', buttonHover);
    root.style.setProperty('--dynamic-text-color', text);
    root.style.setProperty('--dynamic-heading-color', heading);
    root.style.setProperty('--dynamic-border-color', border);
    root.style.setProperty('--dynamic-border-color-soft', borderSoft);
    root.style.setProperty('--dynamic-text-secondary', textSecondary);
    root.style.setProperty('--dynamic-success-color', config.colors.success);
    root.style.setProperty('--dynamic-warning-color', config.colors.warning);
    root.style.setProperty('--dynamic-error-color', config.colors.error);
    root.style.setProperty('--dynamic-bg-color', bg);

    // Apply premium styling properties (gradient, hover, shadow, glow)
    const customGradient = customerTheme?.gradient || `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)`;
    const customHover = customerTheme?.hover || secondary;
    const customShadow = customerTheme?.shadow || 'rgba(0, 0, 0, 0.08)';
    const customGlow = customerTheme?.glow || 'rgba(0, 0, 0, 0.15)';

    root.style.setProperty('--dynamic-gradient', customGradient);
    root.style.setProperty('--dynamic-hover-color', customHover);
    root.style.setProperty('--dynamic-shadow-color', customShadow);
    root.style.setProperty('--dynamic-glow-color', customGlow);

    // --- Premium Full Palette Design Language variables ---
    root.style.setProperty('--theme-primary', customerTheme?.primary || primary);
    root.style.setProperty('--theme-secondary', customerTheme?.secondary || secondary);
    root.style.setProperty('--theme-accent', customerTheme?.accent || accent);
    root.style.setProperty('--theme-accent-hover', customerTheme?.accentHover || customHover);
    root.style.setProperty('--theme-accent-active', customerTheme?.accentActive || accent);
    root.style.setProperty('--theme-bg-l1', customerTheme?.bgL1 || '#fafaf9');
    root.style.setProperty('--theme-bg-l2', customerTheme?.bgL2 || '#f5f5f4');
    root.style.setProperty('--theme-bg-l3', customerTheme?.bgL3 || '#eae8e4');
    root.style.setProperty('--theme-surface', customerTheme?.surface || '#ffffff');
    root.style.setProperty('--theme-elevated-surface', customerTheme?.elevatedSurface || '#ffffff');
    root.style.setProperty('--theme-card-bg', customerTheme?.cardBg || '#ffffff');
    root.style.setProperty('--theme-modal-bg', customerTheme?.modalBg || '#ffffff');
    root.style.setProperty('--theme-navbar-bg', customerTheme?.navbarBg || 'rgba(255, 255, 255, 0.85)');
    root.style.setProperty('--theme-sidebar-bg', customerTheme?.sidebarBg || '#ffffff');
    root.style.setProperty('--theme-footer-bg', customerTheme?.footerBg || '#fafaf9');
    root.style.setProperty('--theme-hero-bg', customerTheme?.heroBg || `linear-gradient(135deg, ${primary}0a 0%, ${secondary}14 100%)`);
    root.style.setProperty('--theme-glass-overlay', customerTheme?.glassOverlay || 'rgba(255, 255, 255, 0.75)');
    root.style.setProperty('--theme-border', customerTheme?.border || border);
    root.style.setProperty('--theme-border-soft', customerTheme?.borderSoft || borderSoft);
    root.style.setProperty('--theme-divider', customerTheme?.divider || borderSoft);
    root.style.setProperty('--theme-shadow', customShadow);
    root.style.setProperty('--theme-glow', customGlow);
    root.style.setProperty('--theme-text-primary', customerTheme?.textPrimary || '#2C2C29');
    root.style.setProperty('--theme-text-secondary', customerTheme?.textSecondary || textSecondary);
    root.style.setProperty('--theme-text-disabled', customerTheme?.textDisabled || '#A2A29B');
    root.style.setProperty('--theme-text-placeholder', customerTheme?.textPlaceholder || '#C5C5BF');
    root.style.setProperty('--theme-icon', customerTheme?.icon || accent);
    root.style.setProperty('--theme-icon-active', customerTheme?.iconActive || primary);
    root.style.setProperty('--theme-success', customerTheme?.success || config.colors.success);
    root.style.setProperty('--theme-warning', customerTheme?.warning || config.colors.warning);
    root.style.setProperty('--theme-error', customerTheme?.error || config.colors.error);
    root.style.setProperty('--theme-info', customerTheme?.info || '#3B82F6');
    root.style.setProperty('--theme-rating', customerTheme?.rating || '#F59E0B');
    root.style.setProperty('--theme-favorite', customerTheme?.favorite || '#EF4444');
    root.style.setProperty('--theme-notification', customerTheme?.notification || primary);
    root.style.setProperty('--theme-badge', customerTheme?.badge || secondary);
    root.style.setProperty('--theme-link', customerTheme?.link || accent);
    root.style.setProperty('--theme-link-hover', customerTheme?.linkHover || primary);
    root.style.setProperty('--theme-selection', customerTheme?.selection || 'rgba(0, 0, 0, 0.07)');
    root.style.setProperty('--theme-scrollbar', customerTheme?.scrollbar || primary);

    // Apply font configuration
    root.style.setProperty('--dynamic-font-sans', `"${config.fonts.body.fontFamily}", "Vazirmatn", sans-serif`);
    root.style.setProperty('--dynamic-font-serif', `"${config.fonts.heading.fontFamily}", Georgia, serif`);
    root.style.setProperty('--dynamic-font-mono', `"${config.fonts.buttons.fontFamily}", monospace`);

    // Set document tab details
    if (config.branding.browserTabTitle) {
      document.title = config.branding.browserTabTitle;
    }
    if (config.branding.browserTabIcon || config.branding.favicon) {
      let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = config.branding.browserTabIcon || config.branding.favicon;
    }
  }, [config, customerTheme]);

  const pushStateToUndo = (newState: AppearanceConfig) => {
    setUndoStack((prev) => [...prev, config]);
    setRedoStack([]); // Clear redo on new action
    setConfig(newState);
  };

  const undo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, prev.length - 1));
    setRedoStack((prev) => [...prev, config]);
    setConfig(previous);
  };

  const redo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, prev.length - 1));
    setUndoStack((prev) => [...prev, config]);
    setConfig(next);
  };

  // --- COMPONENT UPDATE DISPATCHERS ---
  const updateColors = (newColors: Partial<ThemeColors>) => {
    const updated = {
      ...config,
      colors: { ...config.colors, ...newColors },
    };
    pushStateToUndo(updated);
  };

  const updateBackground = (pageId: PageId, bg: Partial<BackgroundConfig>) => {
    const updated = {
      ...config,
      backgrounds: {
        ...config.backgrounds,
        [pageId]: { ...config.backgrounds[pageId], ...bg },
      },
    };
    pushStateToUndo(updated);
  };

  const updateText = (textKey: string, translations: Partial<TextTranslations>) => {
    const updated = {
      ...config,
      texts: {
        ...config.texts,
        [textKey]: { ...config.texts[textKey], ...translations },
      },
    };
    pushStateToUndo(updated);
  };

  const updateFont = (section: 'heading' | 'body' | 'buttons' | 'navbar' | 'footer', font: Partial<FontConfig>) => {
    const updated = {
      ...config,
      fonts: {
        ...config.fonts,
        [section]: { ...config.fonts[section], ...font },
      },
    };
    pushStateToUndo(updated);
  };

  const updateBanner = (bannerKey: string, banner: Partial<Banner>) => {
    const updated = {
      ...config,
      banners: {
        ...config.banners,
        [bannerKey]: { ...config.banners[bannerKey], ...banner },
      },
    };
    pushStateToUndo(updated);
  };

  const updateAnimations = (newAnimations: Partial<AppearanceConfig['animations']>) => {
    const updated = {
      ...config,
      animations: { ...config.animations, ...newAnimations },
    };
    pushStateToUndo(updated);
  };

  const updateBranding = (newBranding: Partial<AppearanceConfig['branding']>) => {
    const updated = {
      ...config,
      branding: { ...config.branding, ...newBranding },
    };
    pushStateToUndo(updated);
  };

  const updatePopup = (newPopup: Partial<PromoPopup>) => {
    const updated = {
      ...config,
      popup: { ...config.popup, ...newPopup },
    };
    pushStateToUndo(updated);
  };

  const updateHomepageSections = (newSections: string[]) => {
    const updated = {
      ...config,
      homepageSections: newSections,
    };
    pushStateToUndo(updated);
  };

  const updateSecurity = (newSecurity: Partial<AppearanceConfig['security']>) => {
    const updated = {
      ...config,
      security: { ...config.security, ...newSecurity },
    };
    pushStateToUndo(updated);
  };

  const saveToServer = async (): Promise<boolean> => {
    try {
      setError(null);
      const res = await fetch('/api/appearance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      if (res.ok) {
        // Refresh local history list
        const histRes = await fetch('/api/appearance/history');
        if (histRes.ok) {
          const histData = await histRes.json();
          setHistory(histData || []);
        }
        return true;
      } else {
        const errorData = await res.json();
        setError(errorData.error || 'Failed to save settings to database.');
        return false;
      }
    } catch (err) {
      setError('Network error saving appearance configs.');
      return false;
    }
  };

  const resetToDefault = () => {
    pushStateToUndo(defaultAppearanceConfig);
  };

  const importConfig = (imported: AppearanceConfig) => {
    if (imported && imported.colors && imported.backgrounds) {
      pushStateToUndo(imported);
    }
  };

  const createBackup = async (desc: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/appearance/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config, description: desc }),
      });
      if (res.ok) {
        const histRes = await fetch('/api/appearance/history');
        if (histRes.ok) {
          const histData = await histRes.json();
          setHistory(histData || []);
        }
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const getTranslation = (textKey: string): string => {
    const item = config.texts[textKey];
    if (!item) return textKey;
    const currentLang = language as keyof TextTranslations;
    return item[currentLang] || item['en'] || textKey;
  };

  return (
    <AppearanceContext.Provider
      value={{
        config,
        loading,
        error,
        history,
        canUndo: undoStack.length > 0,
        canRedo: redoStack.length > 0,
        undo,
        redo,
        updateColors,
        updateBackground,
        updateText,
        updateFont,
        updateBanner,
        updateAnimations,
        updateBranding,
        updatePopup,
        updateHomepageSections,
        updateSecurity,
        saveToServer,
        resetToDefault,
        importConfig,
        createBackup,
        getTranslation,
        customerTheme,
        updateCustomerTheme,
        saveCustomerThemeToServer,
      }}
    >
      {children}
    </AppearanceContext.Provider>
  );
};

export const useAppearance = () => {
  const context = useContext(AppearanceContext);
  if (context === undefined) {
    throw new Error('useAppearance must be used within an AppearanceProvider');
  }
  return context;
};

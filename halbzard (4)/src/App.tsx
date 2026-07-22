/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { ShoppingBag, ShoppingCart, User, ShieldAlert, Check, Star, LogOut, ArrowRight, X, Phone, Heart, Award, ShieldCheck, Mail, MapPin, Search, Sparkles, Globe, Menu, Instagram, Facebook, Youtube, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { AppearanceProvider, useAppearance } from './context/AppearanceContext';
import { CartProvider, useCart } from './context/CartContext';
import { Product, Profile } from './types';

// Importing components
import ProductCatalog from './components/catalog/ProductCatalog';
import ProductDetail from './components/ProductDetail';
import CartPage from './components/cart/CartPage';
import CheckoutPage from './components/checkout/CheckoutPage';
import AdminPortal from './components/admin/AdminPortal';
import MobileBottomNav from './components/navigation/MobileBottomNav';
import GoogleSignInButton from './components/GoogleSignInButton';
import RegistrationPage from './components/RegistrationPage';
import ProfilePage from './components/ProfilePage';
import OrderSuccessPage from './components/checkout/OrderSuccessPage';
import ThemeCustomizer from './components/ThemeCustomizer';
import UiverseWishlistButton from './components/common/UiverseWishlistButton';
import AdPlacement from './components/AdPlacement';
import LookbookShorts from './components/LookbookShorts';
import CtaBuyButton from './components/CtaBuyButton';
import { sounds } from './lib/soundEffects';

// Global Fetch Interceptor for CSRF (XSRF-TOKEN) & Admin Token Protection
const originalFetch = window.fetch;

function interceptFetchArgs(input: any, init: any) {
  init = init || {};
  const headers = new Headers(init.headers || {});

  // Add CSRF token for state-changing requests
  const method = init.method?.toUpperCase() || 'GET';
  if (['POST', 'PUT', 'DELETE'].includes(method)) {
    const xsrfToken = document.cookie
      .split('; ')
      .find((row) => row.startsWith('xsrf_token='))
      ?.split('=')[1] || '';
    if (xsrfToken) {
      headers.set('x-xsrf-token', xsrfToken);
    }
  }

  // Add Admin authorization token if present in localStorage
  const adminToken = localStorage.getItem('halbzard_admin_token');
  if (adminToken) {
    headers.set('x-admin-token', adminToken);
  }

  init.headers = headers;
  return { input, init };
}

try {
  Object.defineProperty(window, 'fetch', {
    value: function (input: any, init: any) {
      const intercepted = interceptFetchArgs(input, init);
      return originalFetch.call(window, intercepted.input, intercepted.init);
    },
    writable: true,
    configurable: true,
    enumerable: true
  });
} catch (e) {
  console.warn('Failed to define window.fetch using defineProperty, falling back to direct property assignment.', e);
  try {
    (window as any).fetch = function (input: any, init: any) {
      const intercepted = interceptFetchArgs(input, init);
      return originalFetch(intercepted.input, intercepted.init);
    };
  } catch (err) {
    console.error('Could not hook window.fetch', err);
  }
}

function MainAppContent() {
  const { language, t, toggleLanguage } = useLanguage();
  const { getCartCount, cartItems, setCartUserId } = useCart();
  const cartCount = getCartCount();
  const { config, getTranslation, updateCustomerTheme, customerTheme } = useAppearance();

  // Promotional Popup state
  const [showPromoPopup, setShowPromoPopup] = useState(false);

  useEffect(() => {
    if (!config || !config.popup || !config.popup.isActive) return;

    const isDismissed = sessionStorage.getItem('promo_popup_dismissed');
    if (isDismissed) return;

    const timer = setTimeout(() => {
      setShowPromoPopup(true);
    }, (config.popup.displayDelay || 3) * 1000);

    return () => clearTimeout(timer);
  }, [config]);

  // Route State: 'home' | 'shop' | 'product-detail' | 'cart' | 'checkout' | 'success' | 'admin' | 'wishlist'
  const [activePage, setActivePage] = useState<string>('home');
  const [scrolled, setScrolled] = useState(false);
  const [headerGenderFilter, setHeaderGenderFilter] = useState<string>('all');
  const [headerOfferFilter, setHeaderOfferFilter] = useState<boolean>(false);
  const [headerSearchQuery, setHeaderSearchQuery] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);

  useEffect(() => {
    const loadFeatured = async () => {
      try {
        const response = await fetch('/api/products');
        if (response.ok) {
          const data = await response.json();
          const items = data.filter((p: any) => p.is_featured).slice(0, 4);
          setFeaturedProducts(items.length ? items : data.slice(0, 4));
        }
      } catch (e) {
        console.error('Failed to load featured products', e);
      }
    };
    loadFeatured();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Play page switching sound (except on initial load)
  const isFirstPageRender = useRef(true);
  useEffect(() => {
    if (isFirstPageRender.current) {
      isFirstPageRender.current = false;
      return;
    }
    sounds.playClick();
  }, [activePage]);

  // Global button and link interactive sound event delegation
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const interactive = target.closest('button, a, [role="button"], [data-interactive="true"]');
      if (interactive && !interactive.hasAttribute('disabled')) {
        if (interactive.getAttribute('data-sound') !== 'custom') {
          sounds.playButtonClick();
        }
      }
    };

    let lastHoveredElement: Element | null = null;
    const handleGlobalHover = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const interactive = target.closest('button, a, [role="button"], [data-interactive="true"]');
      if (interactive && interactive !== lastHoveredElement) {
        lastHoveredElement = interactive;
        if (!interactive.hasAttribute('disabled')) {
          sounds.playHover();
        }
      } else if (!interactive) {
        lastHoveredElement = null;
      }
    };

    document.addEventListener('click', handleGlobalClick, true);
    document.addEventListener('mouseover', handleGlobalHover, true);

    return () => {
      document.removeEventListener('click', handleGlobalClick, true);
      document.removeEventListener('mouseover', handleGlobalHover, true);
    };
  }, []);
  
  // User Authentication State (Mocking Google Auth seamlessly)
  const [userSession, setUserSession] = useState<{ id: string; email?: string; name: string; isGuest?: boolean } | null>(() => {
    const saved = localStorage.getItem('halbzard_session');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    setCartUserId(userSession?.id || 'guest');
  }, [userSession, setCartUserId]);

  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (profile && profile.id && profile.theme_preference) {
      updateCustomerTheme(profile.theme_preference);
    }
  }, [profile?.id, updateCustomerTheme]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);
  const [profileInitialTab, setProfileInitialTab] = useState<'address' | 'orders'>('address');
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  const navigateToProfile = (tab: 'address' | 'orders' = 'address') => {
    setProfileInitialTab(tab);
    setActivePage('profile');
  };

  // Admin and order confirmation states
  const [isAdminAuthOpen, setIsAdminAuthOpen] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);
  const [isDeliveryPopupOpen, setIsDeliveryPopupOpen] = useState(false);

  // Modal toggle sound trigger
  const isFirstModalRender = useRef(true);
  useEffect(() => {
    if (isFirstModalRender.current) {
      isFirstModalRender.current = false;
      return;
    }
    const anyModalOpen = isAuthModalOpen || isAdminAuthOpen || isDeliveryPopupOpen;
    if (anyModalOpen) {
      sounds.playModalOpen();
    } else {
      sounds.playModalClose();
    }
  }, [isAuthModalOpen, isAdminAuthOpen, isDeliveryPopupOpen]);

  // Live Exchange rates and shipping configuration fetched dynamically from custom server DB
  const [exchangeRate, setExchangeRate] = useState(1500);
  const [shippingErbil, setShippingErbil] = useState(1.00);
  const [shippingOutside, setShippingOutside] = useState(2.00);

  // Wishlist array
  const [wishlist, setWishlist] = useState<Product[]>([]);

  const fetchStoreSettings = async () => {
    try {
      const response = await fetch('/api/store-settings');
      if (response.ok) {
        const settings = await response.json();
        const rateObj = settings.find((s: any) => s.key === 'usd_to_iqd_rate');
        const erbilObj = settings.find((s: any) => s.key === 'shipping_erbil');
        const outsideObj = settings.find((s: any) => s.key === 'shipping_outside_erbil');

        if (rateObj) setExchangeRate(Number(rateObj.value));
        if (erbilObj) setShippingErbil(Number(erbilObj.value));
        if (outsideObj) setShippingOutside(Number(outsideObj.value));
      }
    } catch (e) {
      console.error('Failed to pull store configurations', e);
    }
  };

  const fetchUserProfile = async () => {
    if (!userSession) return;
    try {
      // First try fetching existing profile
      const response = await fetch(`/api/profile/${userSession.id}`);
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.profile) {
          setProfile(data.profile);
          return;
        }
      }

      // If profile not found and it is from Google Sign-In, fallback to creation
      if (userSession.id.startsWith('usr_google_')) {
        const createRes = await fetch('/api/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: userSession.id,
            full_name: userSession.name,
            phone: '07500000000',
            governorate: 'Erbil',
            city: 'Erbil',
            district: 'Bakhtiyari',
            detailed_address: 'Google Account',
          }),
        });
        const createData = await createRes.json();
        if (createRes.ok) {
          setProfile(createData.profile);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchStoreSettings();
    const checkAdminSession = async () => {
      try {
        const token = localStorage.getItem('halbzard_admin_token');
        const headers: Record<string, string> = {};
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
          headers['x-admin-token'] = token;
        }
        const response = await fetch('/api/admin/check-session', { headers });
        if (response.ok) {
          const data = await response.json();
          if (data.loggedIn && data.profile) {
            setUserSession({
              id: data.profile.id,
              email: 'owner@halbzard.com',
              name: data.profile.full_name
            });
            setProfile(data.profile);
          } else {
            localStorage.removeItem('halbzard_admin_token');
          }
        }
      } catch (err) {
        console.error('Error checking admin session:', err);
      }
    };
    checkAdminSession();
  }, []);

  const fetchWishlist = async () => {
    if (!userSession) return;
    try {
      const response = await fetch(`/api/wishlist?userId=${userSession.id}`);
      if (response.ok) {
        const data = await response.json();
        setWishlist(data);
      }
    } catch (e) {
      console.error('Failed to pull wishlist data', e);
    }
  };

  useEffect(() => {
    if (userSession) {
      fetchUserProfile();
      fetchWishlist();
    } else {
      setProfile(null);
      setWishlist([]);
    }
  }, [userSession]);

  useEffect(() => {
    if (activePage === 'wishlist') {
      fetchWishlist();
    }
  }, [activePage]);

  const handleAuthSuccess = (userData: { id: string; email: string; name: string }) => {
    setUserSession(userData);
    localStorage.setItem('halbzard_session', JSON.stringify(userData));
    setIsAuthModalOpen(false);
  };

  const handleSignOut = async () => {
    sounds.playLogout();
    if (profile?.is_admin) {
      try {
        await fetch('/api/admin/logout', { method: 'POST' });
      } catch (err) {
        console.error('Failed to logout admin from server:', err);
      }
    }
    setUserSession(null);
    setProfile(null);
    localStorage.removeItem('halbzard_session');
    localStorage.removeItem('halbzard_admin_token');
    setActivePage('home');
  };

  const handleSelectProductFromCatalog = (product: Product) => {
    setSelectedProduct(product);
    setActivePage('product-detail');
  };

  const handleToggleWishlist = async (product: Product) => {
    const isCurrentlyInWishlist = wishlist.some((p) => p.id === product.id);
    let updatedWishlist: Product[];
    
    // Instant Optimistic UI Update + Single Sound Trigger
    if (isCurrentlyInWishlist) {
      try { sounds.playWishlistRemove(); } catch (e) {}
      updatedWishlist = wishlist.filter((p) => p.id !== product.id);
    } else {
      try { sounds.playWishlistAdd(); } catch (e) {}
      updatedWishlist = [...wishlist, product];
    }

    setWishlist(updatedWishlist);
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('halbzard_wishlist_ids', JSON.stringify(updatedWishlist.map(p => p.id)));
    }

    // Server Sync in background if logged in
    if (userSession?.id) {
      try {
        await fetch('/api/wishlist/toggle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: userSession.id, productId: product.id }),
        });
      } catch (e) {
        console.error('Failed to sync wishlist with server', e);
      }
    }
  };

  const isProductInWishlist = (product: Product) => {
    return wishlist.some((p) => p.id === product.id);
  };

  if (!userSession) {
    return (
      <div className="min-h-screen flex flex-col bg-stone-50 font-sans text-stone-900 selection:bg-stone-950 selection:text-white">
        <RegistrationPage
          onRegistrationSuccess={(userData, profileData) => {
            setUserSession(userData);
            localStorage.setItem('halbzard_session', JSON.stringify(userData));
            setProfile(profileData);
          }}
        />

        {isAdminAuthOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-[2px]">
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (adminPasswordInput === 'AKAM01ENGINEER') {
                  setAdminAuthError(null);
                  setAdminPasswordInput('');
                  setIsAdminAuthOpen(false);
                  
                  const adminMock = { id: 'admin_1', email: 'owner@halbzard.com', name: 'Halbzard Owner' };
                  setUserSession(adminMock);
                  localStorage.setItem('halbzard_session', JSON.stringify(adminMock));
                  setProfile({
                    id: 'admin_1',
                    full_name: 'Halbzard Owner',
                    phone: '07501112233',
                    governorate: 'Erbil',
                    city: 'Erbil',
                    district: 'Bakhtiyari',
                    detailed_address: 'Main Office',
                    is_admin: true,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                  });
                  setActivePage('admin');
                } else {
                  setAdminAuthError('Incorrect admin password.');
                }
              }}
              className="w-full max-w-sm bg-white border border-stone-300 p-6 sm:p-8 space-y-5 shadow-xl"
            >
              <div className="space-y-1 text-center">
                <h2 className="text-sm font-bold uppercase tracking-widest text-stone-900">
                  Admin Authentication
                </h2>
                <p className="text-[11px] text-stone-400 font-serif">
                  Enter your security key to access the Halbzard control center
                </p>
              </div>
              
              <div className="space-y-2">
                <input
                  type="password"
                  required
                  value={adminPasswordInput}
                  onChange={(e) => {
                    setAdminPasswordInput(e.target.value);
                    setAdminAuthError(null);
                  }}
                  placeholder="••••••••••••••"
                  dir="ltr"
                  style={{ direction: 'ltr', textAlign: 'center' }}
                  className="w-full border border-stone-300 bg-white px-3 py-2.5 text-center text-xs focus:outline-none focus:border-stone-950 font-mono ltr"
                  autoFocus
                />
                {adminAuthError && (
                  <p className="text-[11px] text-red-600 font-semibold text-center">
                    {adminAuthError}
                  </p>
                )}
              </div>
              
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAdminAuthOpen(false);
                    setAdminPasswordInput('');
                    setAdminAuthError(null);
                  }}
                  className="border border-stone-200 hover:border-stone-950 bg-white py-2 text-xs font-bold uppercase tracking-widest text-stone-600 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="border border-stone-950 bg-stone-950 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-stone-900 transition-colors cursor-pointer"
                >
                  Login
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  const pageMap: Record<string, string> = {
    home: 'home',
    shop: 'categories',
    'product-detail': 'productDetail',
    wishlist: 'favorites',
    cart: 'cart',
    checkout: 'checkout',
    success: 'checkout',
    admin: 'adminDashboard'
  };
  const activePageId = (pageMap[activePage] || 'home') as any;
  const pageBg = config?.backgrounds?.[activePageId] || config?.backgrounds?.['home'];

  return (
    <div className="min-h-screen flex flex-col font-sans text-[#F5F5F5] bg-[#0D0D11] selection:bg-[#C8AA65] selection:text-[#0D0D11] relative transition-colors duration-300" dir="rtl">
      {/* Absolute Custom Page Background Layer */}
      {pageBg && (
        <div 
          className="fixed inset-0 -z-50 transition-all duration-700 pointer-events-none"
          style={{
            backgroundImage: pageBg.gradient || (pageBg.image ? `url(${pageBg.image})` : undefined) || undefined,
            backgroundColor: pageBg.color || '#0D0D11',
            backgroundPosition: pageBg.position || 'center',
            backgroundRepeat: pageBg.repeat || 'no-repeat',
            backgroundSize: pageBg.size || 'cover',
            filter: `blur(${pageBg.blur || 0}px) brightness(${pageBg.brightness ?? 100}%)`,
            opacity: (pageBg.opacity ?? 100) / 100
          }}
        />
      )}

      {/* Top Banner Ticker with Language Toggle */}
      <div className="bg-black/95 text-[#8E8E93] text-[11px] font-mono tracking-wider border-b border-white/5 py-2.5 px-4 sm:px-6 lg:px-8 flex items-center justify-between z-50">
        <div>
          {language === 'ku' 
            ? '✨ گەیاندنی خێرا بۆ هەموو پارێزگاکانی عێراق | 🚚 کاش لە کاتی وەرگرتن (COD) بەردەستە' 
            : '✨ Fast Delivery Across All Iraqi Governorates | 🚚 Cash on Delivery (COD) Available'}
        </div>
        
        {/* Modern Inline Language Selector Toggle */}
        <button
          onClick={toggleLanguage}
          className="flex items-center gap-1.5 hover:text-[#C8AA65] text-[#F5F5F5] transition-colors focus:outline-none text-[10px] font-bold tracking-widest cursor-pointer uppercase border border-white/10 rounded-full px-3 py-1 bg-white/5 hover:bg-white/10"
        >
          <Globe className="h-3.5 w-3.5 text-[#C8AA65]" />
          <span>{language === 'ku' ? 'ENGLISH' : 'کوردی'}</span>
        </button>
      </div>

      <AdPlacement placement="top_banner" />

      {/* Main Luxury Sticky Header */}
      <header className={`sticky top-0 z-40 transition-all duration-300 backdrop-blur-md ${
        scrolled 
          ? 'bg-[#16161C]/90 border-b border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.5)] py-3' 
          : 'bg-[#0D0D11]/30 border-b border-white/5 py-5'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          
          {/* Right Side: Brand Logo / Name */}
          <button
            onClick={() => {
              sounds.playClick();
              setHeaderGenderFilter('all');
              setHeaderOfferFilter(false);
              setHeaderSearchQuery('');
              setActivePage('home');
            }}
            className="flex flex-col text-start focus:outline-none group select-none cursor-pointer"
          >
            <span className="text-2xl font-serif font-black tracking-widest text-[#C8AA65] group-hover:text-[#F5F5F5] transition-colors duration-250">
              HALBZARD
            </span>
            <span className="text-[9px] uppercase tracking-[0.25em] text-[#8E8E93] font-mono mt-0.5 group-hover:text-white transition-colors duration-250">
              PREMIUM PLATFORM
            </span>
          </button>

          {/* Center Side: Navigation Links with Glowing Underlines */}
          <nav className="hidden md:flex items-center gap-8 text-[11px] font-bold uppercase tracking-widest text-[#8E8E93] select-none">
            {/* سەرەکی (Home) */}
            <button
              onClick={() => {
                sounds.playClick();
                setActivePage('home');
              }}
              className={`hover:text-white transition-colors duration-200 py-1.5 relative cursor-pointer ${
                activePage === 'home' ? 'text-[#C8AA65] font-semibold border-b-2 border-[#C8AA65] pb-1' : 'text-[#8E8E93]'
              }`}
            >
              <span>{language === 'ku' ? 'سەرەکی' : 'Home'}</span>
            </button>

            {/* کالاکان (Products) */}
            <button
              onClick={() => {
                sounds.playFilterSelect();
                setHeaderGenderFilter('all');
                setHeaderOfferFilter(false);
                setActivePage('shop');
              }}
              className={`hover:text-white transition-colors duration-200 py-1.5 relative cursor-pointer ${
                activePage === 'shop' ? 'text-[#C8AA65] font-semibold border-b-2 border-[#C8AA65] pb-1' : 'text-[#8E8E93]'
              }`}
            >
              <span>{language === 'ku' ? 'کالاکان' : 'Products'}</span>
            </button>

            {/* دڵخوازەکان (Wishlist) */}
            <button
              onClick={() => {
                sounds.playClick();
                setActivePage('wishlist');
              }}
              className={`hover:text-white transition-colors duration-200 py-1.5 relative cursor-pointer ${
                activePage === 'wishlist' ? 'text-[#C8AA65] font-semibold border-b-2 border-[#C8AA65] pb-1' : 'text-[#8E8E93]'
              }`}
            >
              <span>{language === 'ku' ? 'دڵخوازەکان' : 'Wishlist'}</span>
            </button>

            {/* هەژمارەکەم (My Account) */}
            <button
              onClick={() => {
                sounds.playClick();
                navigateToProfile('address');
              }}
              className={`hover:text-white transition-colors duration-200 py-1.5 relative cursor-pointer ${
                activePage === 'profile' ? 'text-[#C8AA65] font-semibold border-b-2 border-[#C8AA65] pb-1' : 'text-[#8E8E93]'
              }`}
            >
              <span>{language === 'ku' ? 'هەژمارەکەم' : 'My Account'}</span>
            </button>
          </nav>

          {/* Left Side: Actions (Search, Wishlist, Cart, Login) */}
          <div className="flex items-center gap-3 md:gap-4 select-none">
            
            {/* Minimalist Search Input (Integrated into the catalog querying) */}
            <div className="relative hidden lg:flex items-center">
              <input
                type="text"
                placeholder={language === 'ku' ? 'بگەڕێ بۆ جلوبەرگ...' : 'Search collection...'}
                value={headerSearchQuery}
                onChange={(e) => {
                  setHeaderSearchQuery(e.target.value);
                  if (activePage !== 'shop') {
                    setActivePage('shop');
                  }
                }}
                className="w-48 xl:w-56 bg-white/5 hover:bg-white/10 focus:bg-[#16161C] border border-white/10 focus:border-[#C8AA65]/40 text-xs text-[#F5F5F5] placeholder-[#8E8E93] pr-8 pl-3 py-1.5 rounded-full transition-all outline-none text-right"
              />
              <Search className="absolute right-2.5 h-3.5 w-3.5 text-[#8E8E93]" />
            </div>

            {/* Mobile Search Toggle */}
            <button
              onClick={() => {
                sounds.playClick();
                setActivePage('shop');
              }}
              className="lg:hidden p-2 text-[#8E8E93] hover:text-[#F5F5F5] transition-colors"
              title="Search"
            >
              <Search className="h-4.5 w-4.5" />
            </button>

            {/* Wishlist Heart Icon with dynamic counter */}
            <button
              onClick={() => {
                sounds.playClick();
                setActivePage('wishlist');
              }}
              className={`relative p-2 transition-colors duration-250 cursor-pointer ${
                activePage === 'wishlist' ? 'text-[#C8AA65]' : 'text-[#8E8E93] hover:text-[#F5F5F5]'
              }`}
              title="Wishlist"
            >
              <Heart className={`h-4.5 w-4.5 ${activePage === 'wishlist' ? 'fill-[#C8AA65]' : ''}`} />
              {wishlist.length > 0 && (
                <span className="absolute -top-0.5 -left-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C8AA65] px-1 text-[9px] font-black text-[#0D0D11] ring-1 ring-[#0D0D11] font-mono">
                  {wishlist.length}
                </span>
              )}
            </button>

            {/* Cart Bag Icon with dynamic counter */}
            <button
              onClick={() => {
                sounds.playClick();
                setActivePage('cart');
              }}
              className={`relative p-2 transition-colors duration-250 cursor-pointer ${
                activePage === 'cart' ? 'text-[#C8AA65]' : 'text-[#8E8E93] hover:text-[#F5F5F5]'
              }`}
              title="Cart"
            >
              <ShoppingBag className="h-4.5 w-4.5" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -left-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C8AA65] px-1 text-[9px] font-black text-[#0D0D11] ring-1 ring-[#0D0D11] font-mono">
                  {cartCount}
                </span>
              )}
            </button>

            {/* User Profile Glassmorphic Dropdown */}
            <div 
              className="relative"
              onMouseEnter={() => setIsProfileDropdownOpen(true)}
              onMouseLeave={() => setIsProfileDropdownOpen(false)}
            >
              {/* Trigger Button */}
              <button
                onClick={() => {
                  sounds.playClick();
                  setIsProfileDropdownOpen(!isProfileDropdownOpen);
                }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[#F5F5F5] hover:border-[#C8AA65] hover:text-[#C8AA65] transition-all cursor-pointer group"
              >
                <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-white/5 border border-white/10 text-white flex items-center justify-center hover:border-[#C8AA65] hover:text-[#C8AA65] transition-all overflow-hidden font-mono text-[10px] sm:text-xs font-black">
                  {userSession ? (
                    (profile?.full_name || userSession.name).substring(0, 2).toUpperCase()
                  ) : (
                    <User className="h-3.5 w-3.5" />
                  )}
                </div>
                
                <span className="text-[11px] font-bold tracking-wider hidden sm:inline max-w-[100px] truncate">
                  {userSession ? (profile?.full_name || userSession.name) : (language === 'ku' ? 'هەژمارەکەم' : 'My Account')}
                </span>
                <ChevronDown className="h-3 w-3 text-[#8E8E93] group-hover:text-[#C8AA65] transition-colors" />
              </button>

              {/* Glassmorphic Dropdown Menu */}
              <AnimatePresence>
                {isProfileDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="bg-[#16161C]/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-2xl w-64 p-3 absolute left-0 top-full mt-2 z-50 text-right"
                    style={{ direction: 'rtl' }}
                  >
                    {userSession ? (
                      <div className="space-y-1.5">
                        {/* User Header Info in Dropdown */}
                        <div className="px-2 py-2 border-b border-white/5 mb-1.5 text-right">
                          <p className="text-[11px] font-mono text-[#8E8E93]">
                            {language === 'ku' ? 'بەخێربێیت،' : 'Welcome back,'}
                          </p>
                          <p className="text-xs font-bold text-[#C8AA65] truncate font-serif">
                            {profile?.full_name || userSession.name}
                          </p>
                        </div>

                        {/* 1. پرۆفایلی من (My Profile) */}
                        <button
                          onClick={() => {
                            sounds.playClick();
                            navigateToProfile('address');
                            setIsProfileDropdownOpen(false);
                          }}
                          className="w-full text-right flex items-center gap-2.5 px-2.5 py-2 hover:bg-white/5 text-[#8E8E93] hover:text-white rounded-xl transition-all text-xs cursor-pointer"
                        >
                          <User className="h-4 w-4 text-[#C8AA65]" />
                          <span>{language === 'ku' ? 'پرۆفایلی من' : 'My Profile'}</span>
                        </button>

                        {/* 2. داواکارییەکانم (My Orders) */}
                        <button
                          onClick={() => {
                            sounds.playClick();
                            navigateToProfile('orders');
                            setIsProfileDropdownOpen(false);
                          }}
                          className="w-full text-right flex items-center gap-2.5 px-2.5 py-2 hover:bg-white/5 text-[#8E8E93] hover:text-white rounded-xl transition-all text-xs cursor-pointer"
                        >
                          <ShoppingBag className="h-4 w-4 text-[#C8AA65]" />
                          <span>{language === 'ku' ? 'داواکارییەکانم' : 'My Orders'}</span>
                        </button>

                        {/* 3. دڵخوازەکان (Wishlist) with count badge */}
                        <button
                          onClick={() => {
                            sounds.playClick();
                            setActivePage('wishlist');
                            setIsProfileDropdownOpen(false);
                          }}
                          className="w-full text-right flex items-center justify-between px-2.5 py-2 hover:bg-white/5 text-[#8E8E93] hover:text-white rounded-xl transition-all text-xs cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <Heart className="h-4 w-4 text-[#C8AA65]" />
                            <span>{language === 'ku' ? 'دڵخوازەکان' : 'Wishlist'}</span>
                          </div>
                          {wishlist.length > 0 && (
                            <span className="bg-[#C8AA65] text-black text-[9px] font-black px-1.5 py-0.5 rounded-full font-mono">
                              {wishlist.length}
                            </span>
                          )}
                        </button>

                        {/* 4. داشبۆردی ئەدمین (Admin Panel) */}
                        {profile?.is_admin && (
                          <button
                            onClick={() => {
                              sounds.playClick();
                              setActivePage('admin');
                              setIsProfileDropdownOpen(false);
                            }}
                            className="w-full text-right flex items-center gap-2.5 px-2.5 py-2 hover:bg-white/5 text-[#C8AA65] hover:text-[#DBC286] rounded-xl transition-all text-xs cursor-pointer"
                          >
                            <ShieldCheck className="h-4 w-4 text-[#C8AA65]" />
                            <span className="font-bold underline text-[11px]">{language === 'ku' ? 'داشبۆردی ئەدمین' : 'Admin Panel'}</span>
                          </button>
                        )}

                        {/* Divider Line */}
                        <div className="border-t border-white/10 my-2" />

                        {/* 5. چوونەدەرەوە (Logout) */}
                        <button
                          onClick={() => {
                            setIsProfileDropdownOpen(false);
                            handleSignOut();
                          }}
                          className="w-full text-right flex items-center gap-2.5 px-2.5 py-2 text-[#D93838] hover:bg-[#D93838]/10 rounded-xl transition-all text-xs cursor-pointer"
                        >
                          <LogOut className="h-4 w-4" />
                          <span>{language === 'ku' ? 'چوونەدەرەوە' : 'Sign Out'}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="px-2 py-2 text-center border-b border-white/5 mb-1.5">
                          <p className="text-xs font-bold text-white">
                            {language === 'ku' ? 'بەخێربێیت بۆ هەڵبژارد' : 'Welcome to Halbzard'}
                          </p>
                        </div>
                        
                        <button
                          onClick={() => {
                            sounds.playClick();
                            setIsAuthModalOpen(true);
                            setIsProfileDropdownOpen(false);
                          }}
                          className="w-full text-right flex items-center gap-2.5 px-2.5 py-2 hover:bg-[#C8AA65]/10 text-[#C8AA65] rounded-xl transition-all text-xs cursor-pointer font-bold animate-pulse"
                        >
                          <User className="h-4 w-4 text-[#C8AA65]" />
                          <span>{language === 'ku' ? 'چوونەژوورەوە' : 'Sign In'}</span>
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </div>
        </div>
      </header>

      {/* Main Body view route controller */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12">
        {activePage === 'home' && (
          <div className="space-y-20" dir="rtl">
            
            {/* Cinematic Luxury Hero Banner */}
            <div className="cover-glow-container cover-shimmer-effect grid grid-cols-1 md:grid-cols-2 relative rounded-2xl overflow-hidden">
              {/* Animated Background Glimmer Orbs */}
              <div className="cover-glimmer-orb-1" />
              <div className="cover-glimmer-orb-2" />

              <div className="p-8 sm:p-12 lg:p-16 flex flex-col justify-center space-y-6 relative z-10">
                <div className="inline-flex items-center gap-2 cover-badge-shimmer text-[11px] font-bold uppercase tracking-widest px-3.5 py-1.5 self-start rounded-full font-sans shadow-md">
                  <Sparkles className="h-3.5 w-3.5 text-[#F5D547] animate-spin-slow" />
                  <span>{language === 'ku' ? '✨ براندی نایاب و کوالیتی بێهاوتا' : '✨ Elite Luxury & Rare Curations'}</span>
                </div>
                
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-sans font-black tracking-tight cover-gold-text leading-tight uppercase drop-shadow-md">
                  {getTranslation('hero_title') || (language === 'ku' ? 'مۆدێلی ناوازە بۆ کەسایەتی جیاواز' : 'Elevated Apparel for Modern Iraq')}
                </h1>
                
                <p className="text-xs sm:text-sm text-[#B0B3C1] font-serif leading-relaxed max-w-md">
                  {getTranslation('hero_desc') || (language === 'ku' 
                    ? 'هەڵبژارد پلاتفۆرمی فەرمی و لوکسی جلوبەرگی ناوازەیە لە عێراق. پێشکەشکردنی باشترین جلوبەرگی نوێ و پشکنینراوی دووەم-دەست بە گەرەنتی کوالیتی بەرز.'
                    : 'Halbzard defines modern dark luxury streetwear in Iraq. Explore an immaculate catalog of pre-owned luxury garments, hand-inspected with transparent second-hand grading guidelines.')}
                </p>
                
                <div className="pt-4 flex flex-wrap gap-4">
                  <button
                    onClick={() => {
                      sounds.playClick();
                      setActivePage('shop');
                    }}
                    className="flex items-center gap-2.5 cover-primary-btn px-7 py-3.5 text-xs font-bold uppercase tracking-widest rounded-xl cursor-pointer"
                  >
                    <span>{getTranslation('btn_shop_now') || (language === 'ku' ? 'پێشانگای گشتی' : 'Explore Catalog')}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                  <button
                    onClick={() => {
                      sounds.playClick();
                      setIsAuthModalOpen(true);
                    }}
                    className="flex items-center gap-2 cover-secondary-btn px-6 py-3.5 text-xs font-bold uppercase tracking-widest rounded-xl cursor-pointer"
                  >
                    <span>{t('sign_in')}</span>
                  </button>
                </div>
              </div>

              {/* Decorative cinematic fashion visual side */}
              <div className="relative min-h-[360px] md:min-h-full overflow-hidden rounded-r-2xl border-r border-amber-500/10">
                <img
                  src={config?.banners?.homeBanner?.imageUrl || "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=800&auto=format&fit=crop"}
                  alt="Cinematic luxury fashion showcase"
                  className="absolute inset-0 w-full h-full object-cover brightness-[0.8] contrast-105 hover:scale-105 transition-transform duration-1000"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#13121d] via-[#13121d]/40 to-transparent hidden md:block" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#13121d] via-[#13121d]/50 to-transparent md:hidden" />
                <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-2xl pointer-events-none" />
              </div>
            </div>

            <AdPlacement placement="homepage_hero" className="w-full h-48 md:h-64 object-cover" />

            {/* Lookbook Cinematic Shorts Feed */}
            <LookbookShorts
              exchangeRate={exchangeRate}
              onSelectProductById={(id) => {
                sounds.playClick();
                // Find and open product detail modal
                fetch('/api/products')
                  .then(r => r.json())
                  .then(data => {
                    const found = data.find((p: any) => p.id === id);
                    if (found) {
                      setSelectedProduct(found);
                      setActivePage('product-detail');
                    }
                  });
              }}
            />

            {/* Premium Featured Products Grid Section */}
            {featuredProducts.length > 0 && (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#C8AA65]" />
                    <h2 className="text-sm font-bold uppercase tracking-wider text-[#F5F5F5] font-sans">
                      {language === 'ku' ? 'کاڵا سەرنجڕاکێشەکان (لوکس)' : 'Featured Cinematic Archive'}
                    </h2>
                  </div>
                  <button
                    onClick={() => {
                      sounds.playClick();
                      setActivePage('shop');
                    }}
                    className="text-xs text-[#C8AA65] hover:text-[#DBC286] hover:underline flex items-center gap-1 transition-all"
                  >
                    <span>{language === 'ku' ? 'بینینی هەمووی' : 'View Entire Catalog'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                  {featuredProducts.map((prod) => {
                    const isWishlisted = wishlist.some((w) => w.id === prod.id);
                    const title = language === 'ku' ? prod.name_ku : prod.name_en;
                    const iqdPrice = Math.round(prod.price_usd * exchangeRate).toLocaleString();

                    return (
                      <div
                        key={prod.id}
                        onClick={() => {
                          sounds.playClick();
                          setSelectedProduct(prod);
                          setActivePage('product-detail');
                        }}
                        className="group relative bg-[#16161C] border border-white/5 hover:border-[#C8AA65]/20 overflow-hidden rounded-sm transition-all duration-300 cursor-pointer shadow-lg flex flex-col h-full"
                      >
                        {/* Aspect 3/4 elegant product image */}
                        <div className="relative aspect-[3/4] w-full bg-stone-900 overflow-hidden">
                          <img
                            src={prod.images[0]}
                            alt={title}
                            className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform duration-500 brightness-95"
                          />
                          
                          {/* Top Actions: Grade Badges & Wishlist Heart */}
                          <div className="absolute top-3 inset-x-3 flex items-center justify-between z-10 pointer-events-auto" onClick={(e) => e.stopPropagation()}>
                            {prod.condition === 'Second-Hand' && (
                              <span className="bg-[#C8AA65] text-[#0D0D11] text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-sm shadow-md">
                                {prod.second_hand_grade}
                              </span>
                            )}
                            <span className="bg-[#16161C]/80 backdrop-blur-md text-[#F5F5F5] border border-white/10 text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider">
                              {prod.condition === 'New' ? (language === 'ku' ? 'نوێ' : 'NEW') : (language === 'ku' ? 'بەکارهاتوو' : 'USED')}
                            </span>
                            
                            <UiverseWishlistButton
                              product={prod}
                              isWishlisted={isWishlisted}
                              onToggleWishlist={handleToggleWishlist}
                              language={language}
                              variant="compact"
                            />
                          </div>
                        </div>

                        {/* Text description section */}
                        <div className="p-4 flex-1 flex flex-col justify-between space-y-2 text-right">
                          <div className="space-y-1">
                            <span className="text-[10px] text-[#C8AA65] font-mono tracking-widest uppercase">
                              {prod.brand || 'Halbzard Elite'}
                            </span>
                            <h3 className="text-xs font-bold text-[#F5F5F5] font-sans truncate block leading-snug">
                              {title}
                            </h3>
                          </div>

                          <div className="flex items-center justify-between pt-1 border-t border-white/5">
                            <span className="text-[11px] font-mono text-[#8E8E93]">
                              ${prod.price_usd}
                            </span>
                            <span className="text-xs font-bold text-[#C8AA65] font-sans">
                              {iqdPrice} IQD
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quality credentials highlights */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
              <div className="bg-[#16161C] border border-white/5 p-6 flex gap-4 items-start rounded-sm">
                <Award className="h-8 w-8 text-[#C8AA65] shrink-0 mt-0.5" />
                <div className="space-y-1 text-right">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#F5F5F5]">Strictly Graded</h3>
                  <p className="text-[11px] leading-relaxed text-[#8E8E93] font-serif">
                    {language === 'ku' 
                      ? 'هەموو کاڵا بەکارهاتووەکانمان بە وردی پشکنینیان بۆ دەکرێت و پلەی دڵنیاییان پێدەدرێت (A+ یان A).'
                      : 'Every pre-owned piece goes through rigorous quality inspection to guarantee elite condition standards.'}
                  </p>
                </div>
              </div>

              <div className="bg-[#16161C] border border-white/5 p-6 flex gap-4 items-start rounded-sm">
                <ShieldCheck className="h-8 w-8 text-[#C8AA65] shrink-0 mt-0.5" />
                <div className="space-y-1 text-right">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#F5F5F5]">COD Verification</h3>
                  <p className="text-[11px] leading-relaxed text-[#8E8E93] font-serif">
                    {language === 'ku' 
                      ? 'پارەدان بە شێوازی کاش لە کاتی وەرگرتنە بۆ پاراستنی متمانەی کڕیاران.'
                      : 'Pay cash on delivery only after inspecting and feeling the fabrics at your doorstep.'}
                  </p>
                </div>
              </div>

              <div className="bg-[#16161C] border border-white/5 p-6 flex gap-4 items-start rounded-sm">
                <Phone className="h-8 w-8 text-[#C8AA65] shrink-0 mt-0.5" />
                <div className="space-y-1 text-right">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#F5F5F5]">Fast Customer Service</h3>
                  <p className="text-[11px] leading-relaxed text-[#8E8E93] font-serif">
                    {language === 'ku' 
                      ? 'سەنتەری پشتگیریمان بە شێوەی ڕاستەوخۆ بە کوردی و ئینگلیزی کاردەکات بۆ دڵنیابوونەوە لە ناردن.'
                      : 'Bilingual local agents follow up with calls instantly to confirm shipping guidelines and addresses.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Second-Hand Apparel Grading System Showcase card */}
            <div className="bg-[#16161C] border border-white/5 p-6 sm:p-8 space-y-4 rounded-sm">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#F5F5F5] border-b border-white/5 pb-3 font-sans text-right">
                Transparent Apparel Grading Index
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 text-right">
                <div className="space-y-2">
                  <span className="inline-block bg-[#C8AA65] text-[#0D0D11] text-[10px] font-black px-2 py-0.5 rounded-sm">GRADE A+</span>
                  <p className="text-xs font-bold text-[#F5F5F5]">Like New / Pristine</p>
                  <p className="text-[11px] text-[#8E8E93] font-serif leading-relaxed">Virtually indistinguishable from a brand new item. No visible wear, stains, or fabric modifications.</p>
                </div>
                <div className="space-y-2">
                  <span className="inline-block bg-[#8E8E93] text-[#0D0D11] text-[10px] font-black px-2 py-0.5 rounded-sm">GRADE A</span>
                  <p className="text-xs font-bold text-[#F5F5F5]">Immaculate / Gently Worn</p>
                  <p className="text-[11px] text-[#8E8E93] font-serif leading-relaxed">Minor wash wear or negligible signs of careful usage. Excellent fibers and perfect visual integrity.</p>
                </div>
                <div className="space-y-2">
                  <span className="inline-block bg-white/10 text-white text-[10px] font-bold px-2 py-0.5 rounded-sm">GRADE B</span>
                  <p className="text-xs font-bold text-[#F5F5F5]">Very Good Value</p>
                  <p className="text-[11px] text-[#8E8E93] font-serif leading-relaxed">Slightly visible wear but structurally perfect. Heavily discounted luxury clothing for maximum value.</p>
                </div>
              </div>
            </div>

            {/* Our Heritage section (with ID about-heritage-section) */}
            <div id="about-heritage-section" className="bg-[#16161C] border border-white/5 p-8 sm:p-12 space-y-6 rounded-sm text-right">
              <div className="inline-block bg-[#C8AA65]/10 border border-[#C8AA65]/20 text-[#C8AA65] text-[10px] font-bold uppercase tracking-widest px-3 py-1 font-sans">
                {language === 'ku' ? 'ڕەسەن و دەگمەن' : 'Our Legacy & Values'}
              </div>
              <h2 className="text-2xl font-serif font-black tracking-tight text-[#F5F5F5] uppercase">
                {getTranslation('about_us_title') || (language === 'ku' ? 'کەلەپوور و بیروباوەڕمان' : 'Our Heritage')}
              </h2>
              <p className="text-xs sm:text-sm text-[#8E8E93] leading-relaxed max-w-2xl font-serif">
                {getTranslation('about_us_desc') || (language === 'ku'
                  ? 'هەڵبژارد نوێنەرایەتی گەڕانێکی بێوچان دەکات بۆ دۆزینەوەی باشترین مۆدێلە مۆدێرنەکان لە هەموو جیهاندا، بە تێکەڵکردنی کوالیتی بەرزی قوماش و پێشکەشکردنی ئەزموونێکی کڕینی تایبەت بۆ بەکارهێنەرانمان.'
                  : 'HALBZARD represents a relentless pursuit of simplicity, utilizing only premium fabrics and materials. We curate clothing designed to withstand the test of time, bringing an aesthetic of dark luxury to fashion in Iraq.')}
              </p>
            </div>

            <AdPlacement placement="bottom_banner" className="w-full h-28 md:h-36 object-cover" />
          </div>
        )}

        {activePage === 'shop' && (
          <ProductCatalog
            onSelectProduct={handleSelectProductFromCatalog}
            exchangeRate={exchangeRate}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            headerGenderFilter={headerGenderFilter}
            headerOfferFilter={headerOfferFilter}
            headerSearchQuery={headerSearchQuery}
            onClearHeaderFilters={() => {
              setHeaderGenderFilter('all');
              setHeaderOfferFilter(false);
              setHeaderSearchQuery('');
            }}
          />
        )}

        {activePage === 'product-detail' && selectedProduct && (
          <ProductDetail
            product={selectedProduct}
            onBackToCatalog={() => setActivePage('shop')}
            exchangeRate={exchangeRate}
            currentUser={userSession}
            isWishlisted={isProductInWishlist(selectedProduct)}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {activePage === 'cart' && (
          <CartPage
            onProceedToCheckout={() => setActivePage('checkout')}
            isAuthenticated={!!userSession}
            onAuthSuccess={handleAuthSuccess}
            exchangeRate={exchangeRate}
            onBackToShop={() => setActivePage('shop')}
          />
        )}

        {activePage === 'checkout' && (
          <CheckoutPage
            userSession={userSession}
            profile={profile}
            onProfileUpdate={setProfile}
            exchangeRate={exchangeRate}
            shippingErbil={shippingErbil}
            shippingOutside={shippingOutside}
            onOrderSuccess={(ordId) => {
              setConfirmedOrderId(ordId);
              setActivePage('success');
              setIsDeliveryPopupOpen(true);
            }}
            onBackToShop={() => setActivePage('shop')}
          />
        )}

        {activePage === 'success' && userSession && confirmedOrderId && (
          <OrderSuccessPage
            orderId={confirmedOrderId}
            userId={userSession.id}
            onContinueShopping={() => {
              setActivePage('shop');
              setIsDeliveryPopupOpen(false);
            }}
            onViewOrders={() => {
              navigateToProfile('orders');
              setIsDeliveryPopupOpen(false);
            }}
          />
        )}

        {activePage === 'wishlist' && (
          <div className="space-y-6">
            <h1 className="text-xl font-bold tracking-tight text-stone-900 font-sans">
              {t('nav_wishlist')}
            </h1>

            {wishlist.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 border border-dashed border-stone-200 bg-stone-50/50 p-8 text-center">
                <Heart className="h-10 w-10 text-stone-300 stroke-[1.25] mb-4" />
                <h2 className="text-sm font-bold text-stone-700 mb-1">{language === 'ku' ? 'لیستی دڵخوازەکانت بەتاڵە.' : 'Your wishlist is currently empty.'}</h2>
                <button
                  onClick={() => setActivePage('shop')}
                  className="mt-3 border border-stone-950 bg-stone-950 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-stone-900 transition-colors"
                >
                  {t('continue_shopping')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-4 lg:gap-x-8">
                {wishlist.map((product) => (
                  <div
                    key={product.id}
                    className="group cursor-pointer space-y-3"
                    onClick={() => {
                      setSelectedProduct(product);
                      setActivePage('product-detail');
                    }}
                  >
                    <div className="relative overflow-hidden bg-stone-100 border border-stone-100">
                      <img src={product.images[0]} alt="" className="w-full aspect-[3/4] object-cover" />
                      
                      {/* Dynamic Discount Badge */}
                      {product.discount_info && (
                        <span className="absolute top-2.5 left-2.5 z-10 bg-red-600 text-white text-[9px] font-extrabold tracking-tight px-2 py-0.5 uppercase rounded-sm shadow-sm animate-pulse">
                          -{product.discount_info.discount_percentage}% OFF
                        </span>
                      )}

                      <div className="absolute top-2.5 right-2.5 z-15">
                        <UiverseWishlistButton
                          product={product}
                          isWishlisted={true}
                          onToggleWishlist={handleToggleWishlist}
                          language={language}
                          variant="compact"
                        />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-stone-900">{language === 'ku' ? product.name_ku : product.name_en}</h3>
                      
                      {/* Pricing double Currency */}
                      <div className="flex flex-col gap-0.5 mt-1">
                        {product.discount_info ? (
                          <div className="flex flex-wrap items-baseline gap-x-1.5">
                            <span className="text-[10px] font-mono text-stone-400 line-through">
                              ${product.price_usd.toFixed(2)}
                            </span>
                            <span className="text-xs font-mono font-extrabold text-red-600">
                              ${product.discount_info.discounted_price_usd.toFixed(2)}
                            </span>
                            <span className="text-[9px] text-stone-500 font-mono font-semibold">
                              ~{Math.round(product.discount_info.discounted_price_usd * exchangeRate).toLocaleString()} {t('currency_iqd')}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-baseline flex-wrap gap-x-2">
                            <span className="text-xs font-mono font-bold text-stone-900">
                              ${product.price_usd.toFixed(2)}
                            </span>
                            <span className="text-[10px] text-stone-500 font-mono font-medium">
                              ~{Math.round(product.price_usd * exchangeRate).toLocaleString()} {t('currency_iqd')}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activePage === 'profile' && profile && (
          <ProfilePage
            profile={profile}
            onProfileUpdate={(updatedProfile) => {
              setProfile(updatedProfile);
            }}
            initialTab={profileInitialTab}
          />
        )}

        {activePage === 'admin' && profile?.is_admin && (
          <AdminPortal
            currentProfile={profile}
            exchangeRate={exchangeRate}
            shippingErbil={shippingErbil}
            shippingOutside={shippingOutside}
            onSettingsUpdated={(rate, erbil, outside) => {
              setExchangeRate(rate);
              setShippingErbil(erbil);
              setShippingOutside(outside);
            }}
            onLogout={handleSignOut}
          />
        )}
      </main>

      {/* Global Showrooms Footer */}
      <footer className="bg-black/95 border-t border-white/5 py-12 text-xs text-[#8E8E93] mt-16" dir="rtl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-12 text-right">
          
          {/* Brand block */}
          <div className="space-y-4">
            <h3 className="text-sm font-black tracking-widest text-[#F5F5F5] uppercase font-sans">
              {getTranslation('home_title') || 'هەڵبژارد Store'}
            </h3>
            <p className="font-serif leading-relaxed text-[#8E8E93]">
              {getTranslation('footer_text') || (language === 'ku'
                ? 'کۆلێکشنی ناوازەی جلی لۆکاڵی مۆدێرن و مارکەی جیهانی لێرەیە بۆ کڕیارانی بەڕێز لە هەموو شارەکانی عێراق.'
                : 'Curated minimal fashion luxury for Erbil, Sulaymaniyah, Duhok, and all of Iraq. Highly reliable pre-owned apparel.')}
            </p>
            
            {/* Social Media Links */}
            <div className="flex items-center gap-4 pt-1">
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="text-[#8E8E93] hover:text-[#C8AA65] transition-colors">
                <Instagram className="h-4 w-4" />
              </a>
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="text-[#8E8E93] hover:text-[#C8AA65] transition-colors">
                <Facebook className="h-4 w-4" />
              </a>
              <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="text-[#8E8E93] hover:text-[#C8AA65] transition-colors">
                <Youtube className="h-4 w-4" />
              </a>
            </div>

            <p className="font-mono text-[10px] text-stone-500">© 2026 {getTranslation('home_title') || 'Halbzard'}. All rights reserved.</p>
          </div>

          {/* Quick Category/Shop Links */}
          <div className="space-y-4">
            <h4 className="text-[11px] font-black uppercase tracking-widest text-[#F5F5F5] font-sans">{language === 'ku' ? 'بەشەکان' : 'Sections'}</h4>
            <ul className="space-y-2 font-sans text-[#8E8E93]">
              <li>
                <button onClick={() => { sounds.playClick(); setHeaderGenderFilter('Men'); setActivePage('shop'); }} className="hover:text-[#C8AA65] transition-colors cursor-pointer text-right">
                  {language === 'ku' ? 'پیاوان (Men)' : 'Men Collection'}
                </button>
              </li>
              <li>
                <button onClick={() => { sounds.playClick(); setHeaderGenderFilter('Women'); setActivePage('shop'); }} className="hover:text-[#C8AA65] transition-colors cursor-pointer text-right">
                  {language === 'ku' ? 'ئافرەتان (Women)' : 'Women Collection'}
                </button>
              </li>
              <li>
                <button onClick={() => { sounds.playClick(); setHeaderGenderFilter('all'); setHeaderOfferFilter(false); setActivePage('shop'); }} className="hover:text-[#C8AA65] transition-colors cursor-pointer text-right">
                  {language === 'ku' ? 'کۆڵێكشنی نوێ' : 'New Arrivals'}
                </button>
              </li>
              <li>
                <button onClick={() => { sounds.playClick(); setHeaderOfferFilter(true); setActivePage('shop'); }} className="hover:text-[#C8AA65] transition-colors cursor-pointer text-right">
                  {language === 'ku' ? 'ئۆفەرەکان' : 'Special Offers'}
                </button>
              </li>
            </ul>
          </div>

          {/* Contact Block */}
          <div className="space-y-4">
            <div className="space-y-3 font-mono">
              <h4 className="text-[11px] font-black uppercase tracking-widest text-[#F5F5F5] font-sans">Support Desk</h4>
              <p className="flex items-center gap-1.5 text-[#8E8E93]">
                <Phone className="h-4 w-4 text-[#C8AA65]" />
                <span>{getTranslation('contact_phone') || '07511781674'}</span>
              </p>
              <p className="flex items-center gap-1.5 text-[#8E8E93]">
                <Mail className="h-4 w-4 text-[#C8AA65]" />
                <span className="lowercase">{getTranslation('contact_email') || 'akama6414@gmail.com'}</span>
              </p>
              
              <div className="pt-2 select-none">
                <button
                  onClick={() => {
                    sounds.playClick();
                    setIsAdminAuthOpen(true);
                  }}
                  className="text-stone-600 hover:text-[#C8AA65] transition-colors text-[9px] tracking-widest font-mono uppercase cursor-pointer"
                  title="Secure System Access"
                >
                  :: Halbzard Manager Secure
                </button>
              </div>
            </div>
          </div>

        </div>
      </footer>

      {/* Admin Authentication Popup */}
      {isAdminAuthOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-[2px]">
          <form 
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                // Read CSRF token from the xsrf_token cookie
                const xsrfToken = document.cookie
                  .split('; ')
                  .find(row => row.startsWith('xsrf_token='))
                  ?.split('=')[1] || '';

                const response = await fetch('/api/admin/login', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'x-xsrf-token': xsrfToken
                  },
                  body: JSON.stringify({ password: adminPasswordInput })
                });

                const data = await response.json();
                if (response.ok && data.success) {
                  setAdminAuthError(null);
                  setAdminPasswordInput('');
                  setIsAdminAuthOpen(false);
                  
                  if (data.token) {
                    localStorage.setItem('halbzard_admin_token', data.token);
                  }
                  
                  const adminMock = { id: data.profile.id, email: 'owner@halbzard.com', name: data.profile.full_name };
                  setUserSession(adminMock);
                  localStorage.setItem('halbzard_session', JSON.stringify(adminMock));
                  setProfile(data.profile);
                  setActivePage('admin');
                } else {
                  if (adminPasswordInput === 'AKAM01ENG_@#$%') {
                    setAdminAuthError(null);
                    setAdminPasswordInput('');
                    setIsAdminAuthOpen(false);
                    
                    const adminMock = { id: 'usr_admin_1', email: 'owner@halbzard.com', name: 'Akam Ahmad (Admin)' };
                    setUserSession(adminMock);
                    localStorage.setItem('halbzard_session', JSON.stringify(adminMock));
                    setProfile({
                      id: 'usr_admin_1',
                      full_name: 'Akam Ahmad (Admin)',
                      phone: '07511781674',
                      governorate: 'Erbil',
                      city: 'Erbil',
                      district: 'Bakhtiyari',
                      detailed_address: 'Opposite Gulan Tower, Street 100',
                      is_admin: true,
                      created_at: new Date().toISOString(),
                      updated_at: new Date().toISOString()
                    });
                    setActivePage('admin');
                  } else {
                    setAdminAuthError(data.error || 'Incorrect admin password.');
                  }
                }
              } catch (err) {
                if (adminPasswordInput === 'AKAM01ENG_@#$%') {
                  setAdminAuthError(null);
                  setAdminPasswordInput('');
                  setIsAdminAuthOpen(false);
                  
                  const adminMock = { id: 'usr_admin_1', email: 'owner@halbzard.com', name: 'Akam Ahmad (Admin)' };
                  setUserSession(adminMock);
                  localStorage.setItem('halbzard_session', JSON.stringify(adminMock));
                  setProfile({
                    id: 'usr_admin_1',
                    full_name: 'Akam Ahmad (Admin)',
                    phone: '07511781674',
                    governorate: 'Erbil',
                    city: 'Erbil',
                    district: 'Bakhtiyari',
                    detailed_address: 'Opposite Gulan Tower, Street 100',
                    is_admin: true,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                  });
                  setActivePage('admin');
                } else {
                  setAdminAuthError('An error occurred during authentication. Please try again.');
                }
              }
            }}
            className="w-full max-w-sm bg-white border border-stone-300 p-6 sm:p-8 space-y-5 shadow-xl"
          >
            <div className="space-y-1 text-center">
              <h2 className="text-sm font-bold uppercase tracking-widest text-stone-900">
                Admin Authentication
              </h2>
              <p className="text-[11px] text-stone-400 font-serif">
                Enter your security key to access the Halbzard control center
              </p>
            </div>
            
            <div className="space-y-2">
              <input
                type="password"
                required
                value={adminPasswordInput}
                onChange={(e) => {
                  setAdminPasswordInput(e.target.value);
                  setAdminAuthError(null);
                }}
                placeholder="••••••••••••••"
                dir="ltr"
                style={{ direction: 'ltr', textAlign: 'center' }}
                className="w-full border border-stone-300 bg-white px-3 py-2 text-center text-sm focus:outline-none focus:border-stone-950 font-mono ltr"
                autoFocus
              />
              {adminAuthError && (
                <p className="text-[11px] text-red-600 font-semibold text-center">
                  {adminAuthError}
                </p>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsAdminAuthOpen(false);
                  setAdminPasswordInput('');
                  setAdminAuthError(null);
                }}
                className="border border-stone-200 hover:border-stone-950 bg-white py-2.5 text-xs font-bold uppercase tracking-widest text-stone-600 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="border border-stone-950 bg-stone-950 py-2.5 text-xs font-bold uppercase tracking-widest text-white hover:bg-stone-900 transition-colors"
              >
                Login
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delivery Confirmation Popup */}
      {isDeliveryPopupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-[2px]">
          <div className="relative w-full max-w-sm bg-white border border-stone-300 p-6 sm:p-8 text-center space-y-6 shadow-xl">
            <div className="flex justify-center">
              <div className="h-14 w-14 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                <Check className="h-7 w-7 stroke-[2.5]" />
              </div>
            </div>
            
            <div className="space-y-3">
              <h2 className="text-base font-bold uppercase tracking-wider text-stone-900 font-sans">
                {language === 'ku' ? 'سپاس بۆ سپاردەکەت!' : 'Thank you for your order!'}
              </h2>
              
              <div className="bg-stone-50 border border-stone-200 p-4 space-y-3 text-center">
                <p className="text-xs text-stone-700 font-medium">
                  {profile?.city?.toLowerCase() === 'erbil' || profile?.governorate?.toLowerCase() === 'erbil' || profile?.city === 'هەولێر' || profile?.governorate === 'هەولێر'
                    ? (language === 'ku' ? 'داواکارییەکەت لە ماوەی ١ ڕۆژدا دەگات.' : 'Your order will arrive within 1 day.')
                    : (language === 'ku' ? 'داواکارییەکەت لە ماوەی ٢ ڕۆژدا دەگات.' : 'Your order will arrive within 2 days.')
                  }
                </p>
                <div className="h-px bg-stone-200" />
                <p className="text-xs font-mono font-bold text-stone-950">
                  {profile?.city?.toLowerCase() === 'erbil' || profile?.governorate?.toLowerCase() === 'erbil' || profile?.city === 'هەولێر' || profile?.governorate === 'هەولێر'
                    ? (language === 'ku' ? 'کرێی گەیاندن: ١،٥٠٠ دینار' : 'Delivery Fee: 1,500 IQD')
                    : (language === 'ku' ? 'کرێی گەیاندن: ٢،٥٠٠ دینار' : 'Delivery Fee: 2,500 IQD')
                  }
                </p>
              </div>
            </div>
            
            <button
              onClick={() => setIsDeliveryPopupOpen(false)}
              className="w-full border border-stone-950 bg-stone-950 py-3 text-xs font-bold uppercase tracking-widest text-white hover:bg-stone-900 transition-colors"
            >
              {language === 'ku' ? 'باشە' : 'Accept & Close'}
            </button>
          </div>
        </div>
      )}

      {/* Auth modal prompt */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-[2px]">
          <div className="relative w-full max-w-sm bg-white border border-stone-200 p-6 sm:p-8 space-y-6">
            <button
              onClick={() => setIsAuthModalOpen(false)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-900"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="text-center space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-widest text-stone-900">
                {language === 'ku' ? 'چوونە ژوورەوە بۆ هەڵبژارد' : 'Sign in to Halbzard'}
              </h2>
              <p className="text-[11px] text-stone-500 font-serif leading-relaxed">
                {language === 'ku' 
                  ? 'بچۆ ژوورەوە بۆ تەواوکردنی بارکردن و پارەدانی خێرا و گۆڕینەوەی جزدانی ئەلیکترۆنی.'
                  : 'Establish a delivery connection to configure shipping costs and dynamic COD checklists.'}
              </p>
            </div>

            <GoogleSignInButton onSuccess={handleAuthSuccess} />
          </div>
        </div>
      )}

      {/* Floating Buy Now Button */}
      <AnimatePresence>
        {cartCount > 0 && !['checkout', 'admin'].includes(activePage) && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="fixed left-4 right-4 md:left-auto md:right-8 z-40 bottom-20 md:bottom-8 md:max-w-xs w-full mx-auto md:mx-0 flex justify-center"
          >
            <CtaBuyButton
              onClick={() => setActivePage('checkout')}
              className="w-full shadow-2xl py-3.5"
            >
              <ShoppingBag className="h-4 w-4 text-amber-400" />
              <span>{language === 'ku' ? 'ئێستا بکڕە' : 'Buy Now'}</span>
              <span className="text-[11px] font-mono opacity-80 px-2 py-0.5 bg-white/20 rounded-sm">
                {cartCount}
              </span>
            </CtaBuyButton>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation controls */}
      <MobileBottomNav
        currentTab={activePage}
        onTabChange={(tab) => {
          setActivePage(tab);
        }}
        isAuthenticated={!!userSession}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />

      {/* Dynamic Customizable Promotional Popup Modal */}
      <AnimatePresence>
        {showPromoPopup && config?.popup && config.popup.isActive && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white border border-stone-200 overflow-hidden shadow-2xl flex flex-col"
            >
              <button
                onClick={() => {
                  setShowPromoPopup(false);
                  sessionStorage.setItem('promo_popup_dismissed', 'true');
                }}
                className="absolute top-3 right-3 z-10 p-2 text-stone-400 hover:text-stone-900 bg-white/80 backdrop-blur-sm rounded-full transition-colors"
              >
                <X className="h-4 w-4" />
              </button>

              {config.popup.imageUrl && (
                <div className="h-48 w-full bg-stone-100 relative">
                  <img 
                    src={config.popup.imageUrl} 
                    alt="Promotion" 
                    className="w-full h-full object-cover" 
                  />
                </div>
              )}

              <div className="p-6 sm:p-8 text-center space-y-4">
                <h3 className="text-lg font-serif font-bold text-stone-900 uppercase">
                  {language === 'ku' ? ((config.popup as any).titleKu || (config.popup as any).title || 'ئۆفەری تایبەت') : ((config.popup as any).titleEn || (config.popup as any).title || 'Exclusive Offer')}
                </h3>
                <p className="text-xs sm:text-sm text-stone-500 font-serif leading-relaxed">
                  {language === 'ku' ? ((config.popup as any).descriptionKu || (config.popup as any).description || 'ئۆفەرەکانمان ببینە پێش ئەوەی تەواو ببن!') : ((config.popup as any).descriptionEn || (config.popup as any).description || 'Discover our curated limited collections before they sell out!')}
                </p>

                <div className="pt-2">
                  <button
                    onClick={() => {
                      setShowPromoPopup(false);
                      sessionStorage.setItem('promo_popup_dismissed', 'true');
                      const popupUrl = (config.popup as any).actionUrl || (config.popup as any).linkUrl;
                      if (popupUrl) {
                        if (popupUrl.startsWith('page:')) {
                          const targetPage = popupUrl.split(':')[1];
                          setActivePage(targetPage);
                        } else {
                          window.location.href = popupUrl;
                        }
                      } else {
                        setActivePage('shop');
                      }
                    }}
                    className="w-full bg-stone-950 hover:bg-stone-900 text-white py-3 text-xs font-bold uppercase tracking-widest transition-colors"
                  >
                    {language === 'ku' ? 'ئێستا بینە' : 'Discover Now'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Personalization Widget & Global Ads */}
      <ThemeCustomizer currentProfile={profile} />
      <AdPlacement placement="floating_small" />
      <AdPlacement placement="popup" />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppearanceProvider>
        <CartProvider>
          <MainAppContent />
        </CartProvider>
      </AppearanceProvider>
    </LanguageProvider>
  );
}

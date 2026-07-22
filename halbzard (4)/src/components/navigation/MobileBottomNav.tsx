/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Home, ShoppingBag, ShoppingCart, Heart, User } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useCart } from '../../context/CartContext';

interface MobileBottomNavProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  isAuthenticated: boolean;
  onOpenAuthModal: () => void;
}

export default function MobileBottomNav({
  currentTab,
  onTabChange,
  isAuthenticated,
  onOpenAuthModal,
}: MobileBottomNavProps) {
  const { t } = useLanguage();
  const { getCartCount } = useCart();
  const cartCount = getCartCount();

  const handleProfileClick = () => {
    if (!isAuthenticated) {
      onOpenAuthModal();
    } else {
      onTabChange('profile');
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-lg backdrop-blur-md md:hidden">
      <div className="flex h-16 items-center justify-around px-2">
        {/* Home */}
        <button
          onClick={() => onTabChange('home')}
          className={`flex flex-col items-center justify-center w-14 h-full transition-colors ${
            currentTab === 'home' ? 'text-stone-900' : 'text-stone-400 hover:text-stone-600'
          }`}
        >
          <Home className="h-5 w-5 stroke-[1.5]" />
          <span className="mt-1 text-[10px] font-medium tracking-tight">
            {t('brand_name')}
          </span>
        </button>

        {/* Shop */}
        <button
          onClick={() => onTabChange('shop')}
          className={`flex flex-col items-center justify-center w-14 h-full transition-colors ${
            currentTab === 'shop' || currentTab === 'product-detail'
              ? 'text-stone-900'
              : 'text-stone-400 hover:text-stone-600'
          }`}
        >
          <ShoppingBag className="h-5 w-5 stroke-[1.5]" />
          <span className="mt-1 text-[10px] font-medium tracking-tight">
            {t('nav_shop')}
          </span>
        </button>

        {/* Cart */}
        <button
          onClick={() => onTabChange('cart')}
          className={`relative flex flex-col items-center justify-center w-14 h-full transition-colors ${
            currentTab === 'cart' ? 'text-stone-900' : 'text-stone-400 hover:text-stone-600'
          }`}
        >
          <ShoppingCart className="h-5 w-5 stroke-[1.5]" />
          {cartCount > 0 && (
            <span className="absolute top-2 right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-stone-900 px-1 text-[9px] font-bold text-white ring-2 ring-white">
              {cartCount}
            </span>
          )}
          <span className="mt-1 text-[10px] font-medium tracking-tight">
            {t('nav_cart')}
          </span>
        </button>

        {/* Wishlist */}
        <button
          onClick={() => onTabChange('wishlist')}
          className={`flex flex-col items-center justify-center w-14 h-full transition-colors ${
            currentTab === 'wishlist' ? 'text-stone-900' : 'text-stone-400 hover:text-stone-600'
          }`}
        >
          <Heart className="h-5 w-5 stroke-[1.5]" />
          <span className="mt-1 text-[10px] font-medium tracking-tight">
            {t('nav_wishlist')}
          </span>
        </button>

        {/* Profile */}
        <button
          onClick={handleProfileClick}
          className={`flex flex-col items-center justify-center w-14 h-full transition-colors ${
            currentTab === 'profile' || currentTab === 'admin'
              ? 'text-stone-900'
              : 'text-stone-400 hover:text-stone-600'
          }`}
        >
          <User className="h-5 w-5 stroke-[1.5]" />
          <span className="mt-1 text-[10px] font-medium tracking-tight">
            {isAuthenticated ? t('nav_profile') : t('sign_in')}
          </span>
        </button>
      </div>
    </div>
  );
}

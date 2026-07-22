/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ArrowLeft, ShoppingCart, Info, Star, ChevronRight, Check } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useCart } from '../context/CartContext';
import { Product } from '../types';
import OptimizedImage from './OptimizedImage';
import ProductReviews from './ProductReviews';
import CtaBuyButton from './CtaBuyButton';

interface ProductDetailProps {
  product: Product;
  onBackToCatalog: () => void;
  exchangeRate: number;
  currentUser?: { id: string; name: string; email?: string; isGuest?: boolean } | null;
}

export default function ProductDetail({ product, onBackToCatalog, exchangeRate, currentUser }: ProductDetailProps) {
  const { language, t } = useLanguage();
  const { addToCart } = useCart();

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [successMsg, setSuccessMsg] = useState(false);

  useEffect(() => {
    // Reset selections on product swap
    setSelectedImageIdx(0);
    setQuantity(1);
    setSuccessMsg(false);
    
    // Auto-select first size/color if available
    if (product.sizes && product.sizes.length > 0) {
      setSelectedSize(product.sizes[0]);
    }
    if (product.colors && product.colors.length > 0) {
      setSelectedColor(product.colors[0]);
    }
  }, [product]);

  const handleAddToCart = () => {
    if (!selectedSize) {
      alert(t('select_size'));
      return;
    }
    if (!selectedColor) {
      alert(t('select_color'));
      return;
    }

    addToCart(product, selectedSize, selectedColor, quantity);
    setSuccessMsg(true);
    
    // Auto clear notification after delay
    setTimeout(() => {
      setSuccessMsg(false);
    }, 3000);
  };

  const calculateIqdPrice = (priceUsd: number) => {
    return Math.round(priceUsd * exchangeRate).toLocaleString();
  };

  return (
    <div className="space-y-8 py-4">
      {/* Back button */}
      <button
        onClick={onBackToCatalog}
        className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500 hover:text-stone-900 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{language === 'ku' ? 'گەڕانەوە بۆ پێشانگا' : 'Back to Shop'}</span>
      </button>

      {/* Product info layout splits */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        {/* Gallery Image display */}
        <div className="space-y-4">
          <OptimizedImage
            src={product.images[selectedImageIdx]}
            alt={product.name_en}
            aspectRatio="aspect-[3/4]"
            className="border border-stone-100 bg-stone-50"
          />

          {/* Image Slider thumbnails */}
          {product.images.length > 1 && (
            <div className="grid grid-cols-5 gap-2">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`aspect-[3/4] border overflow-hidden transition-all bg-stone-50 ${
                    selectedImageIdx === idx ? 'border-stone-950 scale-100 shadow-sm' : 'border-stone-200 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`Thumb ${idx}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product selections and purchase controls */}
        <div className="flex flex-col justify-between py-2 space-y-6">
          <div className="space-y-4">
            {/* Category / Brand metadata breadcrumbs */}
            <div className="flex items-center gap-1 text-[10px] font-mono text-stone-400 uppercase tracking-widest">
              <span>Halbzard</span>
              <ChevronRight className="h-3 w-3" />
              <span>{product.gender}</span>
              {product.brand && (
                <>
                  <ChevronRight className="h-3 w-3" />
                  <span className="text-stone-500 font-bold">{product.brand}</span>
                </>
              )}
            </div>

            {/* Product Title */}
            <h1 className="text-xl font-bold tracking-tight text-stone-900 sm:text-2xl font-sans">
              {language === 'ku' ? product.name_ku : product.name_en}
            </h1>

            {/* Condition badge & grading criteria description */}
            <div className="flex items-center gap-3">
              {product.condition === 'New' ? (
                <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold tracking-wider px-2.5 py-1 uppercase">
                  {t('condition_new')}
                </span>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="bg-stone-900 text-white text-[10px] font-bold tracking-wider px-2.5 py-1">
                    {t('grade_badge')} {product.second_hand_grade || 'A+'}
                  </span>
                  <span className="text-[10px] font-medium text-stone-400 font-mono">
                    ({product.second_hand_grade === 'A+' ? 'Excellent' : product.second_hand_grade === 'A' ? 'Very Good' : 'Good Condition'})
                  </span>
                </div>
              )}

              {/* Stock Indicator */}
              {product.stock_quantity > 0 ? (
                <span className="text-xs text-stone-500 font-mono">
                  {product.stock_quantity <= 3 ? (
                    <span className="text-amber-700 font-bold">
                      {language === 'ku' ? `تەنها ${product.stock_quantity} ماوە!` : `Only ${product.stock_quantity} Left!`}
                    </span>
                  ) : (
                    <span>{language === 'ku' ? 'لە کۆگا بەردەستە' : 'In Stock'}</span>
                  )}
                </span>
              ) : (
                <span className="text-xs text-red-600 font-semibold">{t('out_of_stock')}</span>
              )}
            </div>

            {/* Dual Currency Price */}
            <div className="border-t border-b border-stone-100 py-4 space-y-1">
              {product.discount_info ? (
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-mono text-stone-400 line-through">
                      ${product.price_usd.toFixed(2)}
                    </span>
                    <span className="text-2xl font-mono font-extrabold text-red-600">
                      ${product.discount_info.discounted_price_usd.toFixed(2)}
                    </span>
                    <span className="bg-red-600 text-white text-[10px] font-extrabold tracking-wider px-2 py-0.5 rounded-sm shadow-sm animate-pulse">
                      -{product.discount_info.discount_percentage}% OFF
                    </span>
                  </div>
                  <span className="block text-sm text-stone-500 font-mono font-medium mt-1">
                    ~ {calculateIqdPrice(product.discount_info.discounted_price_usd)} {t('currency_iqd')}
                  </span>
                  <span className="block text-[10px] text-red-600 font-semibold uppercase tracking-wider mt-1.5 font-mono">
                    {language === 'ku' ? `داشکاندنی خۆکار بە کۆدی ${product.discount_info.coupon_code} جێبەجێ کراوە` : `Campaign Discount applied automatically (${product.discount_info.coupon_code})`}
                  </span>
                </div>
              ) : (
                <div>
                  <span className="text-2xl font-mono font-bold text-stone-900">
                    ${product.price_usd.toFixed(2)}
                  </span>
                  <span className="block text-sm text-stone-500 font-mono font-medium">
                    ~ {calculateIqdPrice(product.price_usd)} {t('currency_iqd')}
                  </span>
                </div>
              )}
            </div>

            {/* Description Text */}
            <p className="text-xs leading-relaxed text-stone-600 font-serif">
              {language === 'ku' ? product.description_ku : product.description_en}
            </p>

            {/* Color selection circles */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-2.5">
                {t('select_color')}
              </h3>
              <div className="flex gap-2">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => {
                      setSelectedColor(color);
                      setSuccessMsg(false);
                    }}
                    style={{ backgroundColor: color }}
                    className={`h-7 w-7 rounded-full border shadow-sm transition-all flex items-center justify-center ${
                      selectedColor === color ? 'scale-110 ring-2 ring-stone-950 ring-offset-2' : 'border-stone-300 opacity-80'
                    }`}
                    title={color}
                  >
                    {selectedColor === color && (
                      <Check className={`h-3 w-3 ${color === '#FFFFFF' || color === '#F5F5DC' ? 'text-stone-900' : 'text-white'}`} />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Sizes Box selections */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-2.5">
                {t('select_size')}
              </h3>
              <div className="flex gap-2 flex-wrap">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => {
                      setSelectedSize(size);
                      setSuccessMsg(false);
                    }}
                    className={`h-10 min-w-[40px] border px-3 text-xs font-bold transition-all ${
                      selectedSize === size
                        ? 'border-stone-950 bg-stone-950 text-white font-bold'
                        : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Add to cart button trigger with count limiters */}
          <div className="pt-4 border-t border-stone-100 space-y-3">
            {product.stock_quantity > 0 && (
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-stone-400 uppercase">
                  {language === 'ku' ? 'بڕی کڕین:' : 'Quantity:'}
                </span>
                <div className="flex items-center border border-stone-200 bg-white">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3 py-1 text-sm font-semibold hover:bg-stone-50"
                  >
                    -
                  </button>
                  <span className="px-4 py-1 text-xs font-mono font-bold text-stone-900">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(product.stock_quantity, q + 1))}
                    className="px-3 py-1 text-sm font-semibold hover:bg-stone-50"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <div className="w-full flex justify-center pt-2">
              <CtaBuyButton
                onClick={handleAddToCart}
                disabled={product.stock_quantity === 0}
                className="w-full py-3 text-xs"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>{product.stock_quantity === 0 ? t('out_of_stock') : (language === 'ku' ? 'بخەرە سەبەتەکەوە' : t('add_to_cart'))}</span>
              </CtaBuyButton>
            </div>

            {successMsg && (
              <div className="rounded-none border border-emerald-500 bg-emerald-50 p-3 text-xs font-medium text-emerald-800 text-center">
                {t('added_to_cart_msg')}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <ProductReviews productId={product.id} currentUser={currentUser} />
    </div>
  );
}

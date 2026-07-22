/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Trash2, ShoppingBag, ArrowRight, UserCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useCart } from '../../context/CartContext';
import GoogleSignInButton from '../GoogleSignInButton';
import CtaBuyButton from '../CtaBuyButton';
import DeleteButton from '../DeleteButton';

interface CartPageProps {
  onProceedToCheckout: () => void;
  isAuthenticated: boolean;
  onAuthSuccess: (userData: { id: string; email: string; name: string }) => void;
  exchangeRate: number;
  onBackToShop: () => void;
}

export default function CartPage({
  onProceedToCheckout,
  isAuthenticated,
  onAuthSuccess,
  exchangeRate,
  onBackToShop,
}: CartPageProps) {
  const { language, t } = useLanguage();
  const { cartItems, updateQuantity, removeFromCart, getCartSubtotalUsd } = useCart();

  const subtotalUSD = getCartSubtotalUsd();
  const subtotalIQD = Math.round(subtotalUSD * exchangeRate);

  if (cartItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 border border-dashed border-stone-200 bg-stone-50/50 p-8 text-center">
        <ShoppingBag className="h-10 w-10 text-stone-300 stroke-[1.25] mb-4" />
        <h2 className="text-sm font-bold text-stone-700 mb-1">{t('empty_cart')}</h2>
        <button
          onClick={onBackToShop}
          className="mt-3 border border-stone-950 bg-stone-950 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-stone-900 transition-colors"
        >
          {t('continue_shopping')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-bold tracking-tight text-stone-900 font-sans">
        {t('your_cart')}
      </h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Cart Item list */}
        <div className="lg:col-span-2 space-y-4">
          {cartItems.map((item, idx) => {
            const product = item.product;
            const originalPriceUSD = product.price_usd;
            const itemPriceUSD = product.discount_info ? product.discount_info.discounted_price_usd : product.price_usd;
            const itemPriceIQD = Math.round(itemPriceUSD * exchangeRate);
            const totalItemUsd = itemPriceUSD * item.quantity;

            return (
              <div
                key={`${product.id}-${item.selectedSize}-${item.selectedColor}`}
                className="flex gap-4 border border-stone-200 bg-white p-4"
              >
                {/* Thumb */}
                <div className="h-20 w-15 shrink-0 bg-stone-100 overflow-hidden border border-stone-100 relative">
                  <img src={product.images[0]} alt={product.name_en} className="h-full w-full object-cover" />
                  {product.discount_info && (
                    <span className="absolute top-1 left-1 bg-red-600 text-white text-[8px] font-extrabold tracking-tight px-1.5 py-0.2 rounded-sm uppercase">
                      -{product.discount_info.discount_percentage}%
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold text-stone-900 truncate">
                      {language === 'ku' ? product.name_ku : product.name_en}
                    </h3>
                    <p className="text-[10px] text-stone-500 font-mono">
                      <span>{t('size')}: <strong className="text-stone-800 uppercase">{item.selectedSize}</strong></span>
                      <span className="mx-2">|</span>
                      <span>{language === 'ku' ? 'ڕەنگ' : 'Color'}: </span>
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-full border border-stone-300 align-middle"
                        style={{ backgroundColor: item.selectedColor }}
                        title={item.selectedColor}
                      />
                    </p>
                  </div>

                  {/* Quantity Actions */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-stone-400 uppercase">
                      {language === 'ku' ? 'بڕ:' : 'Qty:'}
                    </span>
                    <div className="flex items-center border border-stone-200 bg-white h-7">
                      <button
                        onClick={() => updateQuantity(product.id, item.selectedSize, item.selectedColor, item.quantity - 1)}
                        className="px-2 text-stone-500 hover:bg-stone-50 text-xs font-bold"
                      >
                        -
                      </button>
                      <span className="px-2 font-mono text-xs font-bold text-stone-900">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(product.id, item.selectedSize, item.selectedColor, item.quantity + 1)}
                        className="px-2 text-stone-500 hover:bg-stone-50 text-xs font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Pricing & delete */}
                <div className="text-right flex flex-col justify-between shrink-0">
                  <div>
                    {product.discount_info ? (
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="text-[10px] text-stone-400 line-through font-mono">
                            ${(originalPriceUSD * item.quantity).toFixed(2)}
                          </span>
                          <span className="text-xs font-bold text-red-600 font-mono">
                            ${totalItemUsd.toFixed(2)}
                          </span>
                        </div>
                        <span className="bg-red-50 text-red-600 text-[8px] font-extrabold tracking-tight px-1 py-0.5 rounded-sm uppercase inline-block">
                          -{product.discount_info.discount_percentage}% OFF
                        </span>
                      </div>
                    ) : (
                      <p className="text-xs font-bold text-stone-900">
                        ${totalItemUsd.toFixed(2)}
                      </p>
                    )}
                    <p className="text-[10px] text-stone-400 font-mono mt-0.5">
                      ~{Math.round(totalItemUsd * exchangeRate).toLocaleString()} {t('currency_iqd')}
                    </p>
                  </div>

                  <DeleteButton
                    onClick={() => removeFromCart(product.id, item.selectedSize, item.selectedColor)}
                    className="self-end"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Order Summary & checkout buttons */}
        <div className="lg:col-span-1">
          <div className="border border-stone-200 bg-white p-5 space-y-6 sticky top-24">
            <h3 className="text-xs font-bold uppercase tracking-widest text-stone-900 border-b border-stone-100 pb-3">
              {t('cart_summary')}
            </h3>

            <div className="space-y-3.5 text-xs">
              <div className="flex justify-between">
                <span className="text-stone-500">{t('subtotal')}</span>
                <div className="text-right">
                  <span className="font-mono text-stone-900 font-bold">${subtotalUSD.toFixed(2)}</span>
                  <span className="block text-[10px] text-stone-400 font-mono">
                    ~{subtotalIQD.toLocaleString()} {t('currency_iqd')}
                  </span>
                </div>
              </div>

              <div className="flex justify-between text-stone-400 border-t border-stone-100 pt-3">
                <span>{t('shipping')}</span>
                <span className="text-[10px] uppercase font-mono">
                  {language === 'ku' ? 'لە چکۆتدا ئەژمار دەکرێت' : 'Calculated next step'}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-stone-100 space-y-3">
              {isAuthenticated ? (
                <div className="w-full flex justify-center">
                  <CtaBuyButton
                    onClick={onProceedToCheckout}
                    className="w-full py-3.5 text-xs"
                  >
                    <span>{t('proceed_to_checkout')}</span>
                  </CtaBuyButton>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[11px] leading-relaxed text-stone-500 text-center">
                    {language === 'ku'
                      ? 'بۆ تەواوکردنی کڕین و سەیرکردنی تێچووی گەیاندن، تکایە بچۆ ژوورەوە.'
                      : 'Please sign in to configure shipping costs and finalize checkout.'}
                  </p>
                  <GoogleSignInButton onSuccess={onAuthSuccess} />
                </div>
              )}

              <button
                onClick={onBackToShop}
                className="w-full text-center text-[10px] font-semibold uppercase tracking-wider text-stone-400 hover:text-stone-900 transition-colors pt-2 block"
              >
                {language === 'ku' ? '← بەردەوامبە لە گەڕان' : '← Continue Shopping'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

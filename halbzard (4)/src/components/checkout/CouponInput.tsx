/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Tag, CheckCircle2, XCircle, Trash2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Coupon } from '../../types';
import DeleteButton from '../DeleteButton';

interface CouponInputProps {
  cartSubtotalUsd: number;
  appliedCoupon: Coupon | null;
  onApplyCoupon: (coupon: Coupon, discountAmount: number) => void;
  onRemoveCoupon: () => void;
  exchangeRate: number;
  userId?: string;
  cartItems?: any[];
}

export default function CouponInput({
  cartSubtotalUsd,
  appliedCoupon,
  onApplyCoupon,
  onRemoveCoupon,
  exchangeRate,
  userId,
  cartItems,
}: CouponInputProps) {
  const { language, t } = useLanguage();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/validate-coupon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: code.toUpperCase().trim(),
          subtotal: cartSubtotalUsd,
          userId,
          cartItems,
        }),
      });

      const data = await response.json();

      if (response.ok && data.valid) {
        onApplyCoupon(data.coupon, data.discountAmountUsd);
        setCode('');
      } else {
        setError(language === 'ku' ? data.messageKu || 'کۆدی داشکاندنەکە هەڵەیە یان بەسەرچووە' : data.messageEn || 'Invalid or expired coupon.');
      }
    } catch (err) {
      setError(language === 'ku' ? 'تۆڕەکە ناچالاکە، دووبارە هەوڵبدەرەوە' : 'Network error, please try again.');
    } finally {
      setLoading(false);
    }
  };

  const calculateDiscountValueDisplay = () => {
    if (!appliedCoupon) return '';
    if (appliedCoupon.discount_type === 'free_shipping') {
      return language === 'ku' ? 'گواستنەوەی بێ بەرامبەر' : 'Free Shipping';
    }
    if (appliedCoupon.discount_type === 'percentage') {
      return `${appliedCoupon.discount_value}%`;
    } else {
      const discountUSD = appliedCoupon.discount_value;
      const discountIQD = Math.round(discountUSD * exchangeRate);
      return `$${discountUSD} (~${discountIQD.toLocaleString()} ${t('currency_iqd')})`;
    }
  };

  return (
    <div className="border border-stone-200 bg-stone-50 p-4">
      <div className="flex items-center gap-2 mb-3">
        <Tag className="h-4 w-4 text-stone-500" />
        <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-700">
          {t('promo_code')}
        </h4>
      </div>

      {appliedCoupon ? (
        <div className="flex items-center justify-between border border-stone-900 bg-white p-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <div>
              <span className="font-mono text-sm font-bold uppercase tracking-wider text-stone-900">
                {appliedCoupon.code}
              </span>
              <span className="mx-2 text-xs text-stone-500">•</span>
              <span className="text-xs font-medium text-emerald-700">
                {calculateDiscountValueDisplay()} {t('promo_applied')}
              </span>
            </div>
          </div>
          <DeleteButton
            onClick={onRemoveCoupon}
          />
        </div>
      ) : (
        <form onSubmit={handleApply} className="flex gap-2">
          <input
            type="text"
            placeholder={t('promo_placeholder')}
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setError(null);
            }}
            className="flex-1 rounded-none border border-stone-300 bg-white px-3 py-2 text-xs font-mono uppercase tracking-wider placeholder:normal-case placeholder:font-sans focus:border-stone-900 focus:outline-none"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="border border-stone-950 bg-stone-950 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-stone-900 active:bg-stone-800 disabled:opacity-40"
          >
            {loading ? t('loading') : t('apply')}
          </button>
        </form>
      )}

      {error && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-red-600">
          <XCircle className="h-3.5 w-3.5" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

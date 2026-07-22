/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Check, Calendar, Truck, CreditCard, ArrowRight, ShoppingBag, ListOrdered, Loader2, DollarSign, PackageCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Order } from '../../types';
import { sounds } from '../../lib/soundEffects';
import Delivery3DLoader from './Delivery3DLoader';

interface OrderSuccessPageProps {
  orderId: string;
  userId: string;
  onContinueShopping: () => void;
  onViewOrders: () => void;
}

export default function OrderSuccessPage({
  orderId,
  userId,
  onContinueShopping,
  onViewOrders,
}: OrderSuccessPageProps) {
  const { language, t } = useLanguage();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchOrderDetails() {
      try {
        setLoading(true);
        const response = await fetch(`/api/orders/${orderId}?userId=${userId}`, {
          headers: {
            'x-user-id': userId,
          }
        });
        const data = await response.json();
        if (response.ok && data.success) {
          setOrder(data.order);
        } else {
          setError(data.error || 'Failed to fetch order details');
        }
      } catch (err) {
        setError('Network error loading order details.');
      } finally {
        setLoading(false);
      }
    }

    if (orderId && userId) {
      fetchOrderDetails();
    }
  }, [orderId, userId]);

  const handleContinueClick = () => {
    sounds.playClick();
    onContinueShopping();
  };

  const handleViewOrdersClick = () => {
    sounds.playClick();
    onViewOrders();
  };

  const purchasedImages = (order?.items || [])
    .map((item) => item.product_image)
    .filter((img): img is string => Boolean(img));

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center space-y-4 max-w-lg mx-auto border border-stone-200 bg-white p-6 sm:p-8">
        <Delivery3DLoader
          title={language === 'ku' ? 'خەریکە زانیارییەکان باردەکرێن...' : 'Loading Order Details...'}
          subtitle={language === 'ku' ? 'تکایە چاوەڕێ بکە' : 'Please wait'}
        />
      </div>
    );
  }

  // Fallback in case of fetch errors, showing basic mock data so experience is resilient
  const displayId = order?.id || orderId;
  const displayDate = order?.created_at
    ? new Date(order.created_at).toLocaleDateString(language === 'ku' ? 'ku-IQ' : 'en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString(language === 'ku' ? 'ku-IQ' : 'en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

  const displayTotalUsd = order?.total_amount_usd || 0;
  const displayRate = order?.exchange_rate_at_purchase || 1500;
  const displayTotalIqd = Math.round(displayTotalUsd * displayRate);

  const displayPaymentMethod = order?.payment_method === 'COD' 
    ? (language === 'ku' ? 'پارەدان لە کاتی گەیاندن (COD)' : 'Cash on Delivery (COD)')
    : (order?.payment_method || 'COD');

  // Estimated delivery calculation: Erbil 1-2 days, other provinces 2-4 days
  const isErbil = order?.customer_governorate?.toLowerCase() === 'erbil' || order?.customer_city?.toLowerCase() === 'erbil';
  const deliveryRange = isErbil
    ? (language === 'ku' ? '١ - ٢ ڕۆژی کارکردن' : '1 - 2 Business Days')
    : (language === 'ku' ? '٢ - ٤ ڕۆژی کارکردن' : '2 - 4 Business Days');

  return (
    <div className="max-w-xl mx-auto border border-stone-200 bg-white p-6 sm:p-10 space-y-8 animate-fade-in">
      {/* 3D Delivery Packaging Stage Banner */}
      <div className="border border-stone-200 bg-stone-50/70 p-4 sm:p-6 text-center space-y-2">
        <div className="flex justify-center items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-stone-900 font-sans mb-1">
          <PackageCheck className="h-4 w-4 text-emerald-600" />
          <span>{language === 'ku' ? 'قۆناغی پاکەتکردن و ئامادەکردنی داواکاری' : '3D Packaging & Dispatch Process'}</span>
        </div>
        <Delivery3DLoader
          productImages={purchasedImages}
          title={
            language === 'ku'
              ? 'کاڵا کڕدراوەکانت خرانە ناو کارتۆنی گەیاندن'
              : 'Purchased Items Directly Placed In Delivery Box'
          }
          subtitle={
            language === 'ku'
              ? 'وێنەی کاڵاکانت دەبینیت کە لەناو پرۆسەی پاکەتکردنی ٣D دانراون'
              : 'Your items are being safely packaged into the isometric delivery container'
          }
        />
      </div>

      {/* Success Banner Section */}
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <div className="h-16 w-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-sm animate-scale-up">
            <Check className="h-8 w-8 stroke-[2.5]" />
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-600 font-mono">
            {language === 'ku' ? 'داواکارییەکەت سەرکەوتووبوو' : 'ORDER CONFIRMED'}
          </span>
          <h1 className="text-xl sm:text-2xl font-bold uppercase tracking-widest text-stone-900">
            {language === 'ku' ? 'سوپاس بۆ کڕینەکەت!' : 'Thank you for your order!'}
          </h1>
          <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed font-serif">
            {language === 'ku' 
              ? 'داواکارییەکەت بە سەرکەوتوویی تۆمارکرا. پسوولەی کڕینەکەت لای خۆمان پارێزراوە و لە بەشی داواکارییەکانت دەتوانی بیبینیت.' 
              : 'Your order has been recorded successfully. Your invoice is securely processed and ready to view under your account profile.'}
          </p>
        </div>
      </div>

      {/* Structured Order Information Card */}
      <div className="border border-stone-200 bg-stone-50 p-6 space-y-5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900 border-b border-stone-200 pb-2 flex items-center gap-2">
          <ListOrdered className="h-4 w-4" />
          {language === 'ku' ? 'کورتەی داواکاری' : 'Order Summary'}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {/* Order Number */}
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">
              {language === 'ku' ? 'ژمارەی داواکاری' : 'Order Number'}
            </span>
            <p className="font-mono font-bold text-stone-900 select-all">
              {displayId}
            </p>
          </div>

          {/* Order Date */}
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">
              {language === 'ku' ? 'ڕێکەوتی داواکاری' : 'Order Date'}
            </span>
            <p className="font-serif font-medium text-stone-800">
              {displayDate}
            </p>
          </div>

          {/* Estimated Delivery */}
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider flex items-center gap-1">
              <Truck className="h-3 w-3" />
              {language === 'ku' ? 'ماوەی گەیاندنی خەمڵێندراو' : 'Estimated Delivery'}
            </span>
            <p className="font-medium text-stone-800">
              {deliveryRange}
            </p>
          </div>

          {/* Payment Method */}
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider flex items-center gap-1">
              <CreditCard className="h-3 w-3" />
              {language === 'ku' ? 'ڕێگای پارەدان' : 'Payment Method'}
            </span>
            <p className="font-medium text-stone-800">
              {displayPaymentMethod}
            </p>
          </div>
        </div>

        {/* Total Price Callout */}
        <div className="border-t border-stone-200 pt-4 flex items-center justify-between">
          <span className="text-[10px] uppercase font-bold text-stone-700 tracking-widest flex items-center gap-1">
            <DollarSign className="h-3.5 w-3.5" />
            {language === 'ku' ? 'کۆی گشتی' : 'Total Amount'}
          </span>
          <div className="text-right">
            <p className="text-base font-bold text-stone-900 font-mono">
              ${displayTotalUsd.toFixed(2)}
            </p>
            <p className="text-[10px] text-stone-500 font-mono font-medium mt-0.5">
              ~{displayTotalIqd.toLocaleString()} {t('currency_iqd')}
            </p>
          </div>
        </div>
      </div>

      {/* Dynamic Delivery Warning/Information */}
      <div className="border border-amber-200 bg-amber-50/60 p-4 text-[11px] text-stone-700 leading-relaxed font-serif flex items-start gap-2.5">
        <span className="text-amber-600 text-sm mt-0.5 font-bold">ℹ</span>
        <div className="space-y-1">
          <p>
            {language === 'ku'
              ? 'تکایە ئاگاداربە! گەیاندنکارەکەمان پەیوەندیت پێوە دەکات پێش گەیاندن. دڵنیابە لەوەی مۆبایلەکەت کراوەیە بۆ وەرگرتنی داواکارییەکەت.'
              : 'Our delivery agent will call you to coordinate the delivery. Please keep your phone reachable to ensure a smooth transition of your packages.'}
          </p>
          <p className="text-amber-900 font-bold font-sans text-[10px]">
            {language === 'ku'
              ? 'تێبینی: دەتوانیت لە ماوەی ٥ خولەکی سەرەتادا داواکارییەکەت هەڵبوەشێنیتەوە لە بەشی (داواکارییەکانم).'
              : 'Note: You can cancel this order within the first 5 minutes from your account orders section.'}
          </p>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <button
          onClick={handleContinueClick}
          className="flex-1 border border-stone-200 bg-white py-4 text-[11px] font-bold uppercase tracking-widest text-stone-800 hover:border-stone-900 hover:text-stone-900 transition-colors flex items-center justify-center gap-2"
        >
          <ShoppingBag className="h-4 w-4" />
          {language === 'ku' ? 'بەردەوامبە لە بازاڕکردن' : 'Continue Shopping'}
        </button>
        <button
          onClick={handleViewOrdersClick}
          className="flex-1 border border-stone-950 bg-stone-950 py-4 text-[11px] font-bold uppercase tracking-widest text-white hover:bg-stone-900 transition-colors flex items-center justify-center gap-2"
        >
          {language === 'ku' ? 'داواکارییەکانی من' : 'View My Orders'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

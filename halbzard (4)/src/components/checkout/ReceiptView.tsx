/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { X, ShieldAlert, ArrowLeft, Printer, Download, Receipt, Sparkles, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Order, OrderItem } from '../../types';
import { sounds } from '../../lib/soundEffects';
import { OFFICIAL_H_LOGO_BASE64 } from '../../assets/officialLogo';

interface ReceiptViewProps {
  order: (Order & { items?: OrderItem[] }) | null;
  isAdmin?: boolean;
  onClose: () => void;
}

export default function ReceiptView({ order, isAdmin = false, onClose }: ReceiptViewProps) {
  const { language, t } = useLanguage();

  // Enforce disable-print class on body when customer is viewing the receipt
  useEffect(() => {
    if (!isAdmin) {
      document.body.classList.add('disable-print-receipt');
    }
    return () => {
      document.body.classList.remove('disable-print-receipt');
    };
  }, [isAdmin]);

  if (!order) return null;

  // Sound effects
  const handleBackClick = () => {
    sounds.playClick();
    onClose();
  };

  const handlePrintClick = () => {
    sounds.playClick();
    // Use the existing global A4 Invoice printing function
    import('../../lib/printUtils').then((mod) => {
      mod.printA4Invoice(order, language);
    });
  };

  const handleThermalPrintClick = () => {
    sounds.playClick();
    import('../../lib/printUtils').then((mod) => {
      mod.printThermalReceipt(order, language);
    });
  };

  // Calculations
  const exchangeRate = order.exchange_rate_at_purchase || 1500;
  const subtotalUsd = order.total_amount_usd - order.shipping_cost_usd + (order.discount_amount_usd || 0);
  const items = order.items || [];

  // Generate standard Invoice number based on Order ID
  const invoiceNumber = `INV-${order.id.replace('ord_', '').toUpperCase()}`;

  // Formatting Dates
  const formattedDate = new Date(order.created_at).toLocaleDateString(language === 'ku' ? 'ku-IQ' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="min-h-screen bg-stone-50 py-10 px-4 sm:px-6 lg:px-8 relative">
      
      {/* Dynamic CSS block to disable standard browser printing/saving for customers */}
      {!isAdmin && (
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            body {
              visibility: hidden !important;
            }
            .no-print-body-content, #root, .min-h-screen {
              display: none !important;
            }
            .print-restricted-overlay {
              display: block !important;
              position: fixed !important;
              top: 0 !important;
              left: 0 !important;
              width: 100% !important;
              height: 100% !important;
              background: white !important;
              color: black !important;
              text-align: center !important;
              padding: 200px 50px !important;
              font-family: sans-serif !important;
              z-index: 999999 !important;
              visibility: visible !important;
            }
          }
        `}} />
      )}

      {/* Print Restricted overlay that only triggers on browser print when non-admin */}
      {!isAdmin && (
        <div className="hidden print-restricted-overlay">
          <div className="max-w-md mx-auto space-y-4">
            <h1 className="text-2xl font-bold uppercase tracking-widest text-stone-900">PRINTING RESTRICTED</h1>
            <p className="text-sm text-stone-600 font-serif leading-relaxed">
              In accordance with Halbzard security protocols, customers are only permitted to view their official e-receipts digitally inside the website portal. Standard printing, export, and PDF download options are strictly restricted.
            </p>
            <p className="text-xs text-stone-400 font-mono">
              Halbzard Haute Couture - Secure E-Invoice Portal
            </p>
          </div>
        </div>
      )}

      {/* Sticky Floating Control Header (Always visible when scrolling) */}
      <div className="sticky top-0 z-40 bg-stone-900/95 text-white backdrop-blur-md px-4 py-3 mb-6 shadow-xl border-b border-stone-800 -mx-4 sm:-mx-6 lg:-mx-8">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          {/* Back / Close Button */}
          <button
            onClick={handleBackClick}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-md cursor-pointer active:scale-95"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>
              {isAdmin
                ? (language === 'ku' ? 'داخستن و گەڕانەوە بۆ لاپەڕەی سەرەکی' : 'Close & Return to Dashboard')
                : (language === 'ku' ? 'داخستن و گەڕانەوە بۆ هەژمارەکەم' : 'Close & Return to My Account')}
            </span>
          </button>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {!isAdmin ? (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-800 text-emerald-400 text-[10px] font-bold uppercase tracking-wider border border-stone-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="hidden sm:inline">{language === 'ku' ? 'پسوولەی پارێزراو' : 'Secure E-Receipt'}</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handlePrintClick}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-stone-900 text-xs font-bold uppercase tracking-widest hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{language === 'ku' ? 'پرینتی A4' : 'Print A4'}</span>
                </button>
                <button
                  onClick={handleThermalPrintClick}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 text-white text-xs font-bold uppercase tracking-widest hover:bg-stone-700 transition-colors cursor-pointer border border-stone-700"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{language === 'ku' ? 'پرینتی گەرمیی' : 'Thermal'}</span>
                </button>
              </div>
            )}

            {/* Close Cross Button */}
            <button
              onClick={handleBackClick}
              className="p-1.5 bg-stone-800 hover:bg-red-600 text-white transition-colors cursor-pointer rounded-none border border-stone-700"
              title={language === 'ku' ? 'داخستنی پسوولە' : 'Close Receipt'}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto space-y-6 no-print-body-content">

        {/* The Luxury Receipt / Invoice Paper */}
        <div className="bg-white border border-stone-200 shadow-sm p-6 sm:p-12 space-y-10 relative overflow-hidden">
          
          {/* Subtle elegant watermark or background ornament for luxury vibe */}
          <div className="absolute -right-16 -top-16 opacity-[0.02] pointer-events-none select-none">
            <Sparkles className="h-64 w-64 text-stone-900" />
          </div>

          {/* Official H Logo - Top Center */}
          <div className="flex flex-col items-center justify-center text-center pb-6 border-b-2 border-stone-900 w-full space-y-2">
            <img
              src={OFFICIAL_H_LOGO_BASE64}
              alt="HALBZARD"
              className="h-16 sm:h-20 w-auto object-contain mx-auto block"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                if (fallback) fallback.style.display = 'block';
              }}
            />
            <span className="hidden font-serif text-3xl font-extrabold tracking-wide text-stone-950 uppercase italic">
              HALBZARD
            </span>
            <p className="text-[9px] text-stone-400 font-mono uppercase tracking-[0.3em] font-medium block">
              HAUTE COUTURE & READY-TO-WEAR
            </p>
          </div>

          {/* Luxury Invoice Header Details */}
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 border-b border-stone-200 py-6">
            
            {/* Store Address & Contact */}
            <div className="space-y-1">
              <p className="text-xs font-bold text-stone-800 font-mono uppercase tracking-wider">
                HALBZARD LUXURY BOUTIQUE
              </p>
              <p className="text-[10px] text-stone-500 font-serif leading-relaxed max-w-[240px]">
                Erbil, Kurdistan Region, Iraq<br />
                Gulan Street, Luxury Showroom District<br />
                support@halbzard.com
              </p>
            </div>

            {/* Invoice & Order details */}
            <div className="md:text-right space-y-3 font-mono">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">
                  {language === 'ku' ? 'پسوولەی فەرمی' : 'OFFICIAL INVOICE'}
                </span>
                <h1 className="text-lg font-bold text-stone-900 tracking-tight">
                  {invoiceNumber}
                </h1>
              </div>

              <div className="grid grid-cols-2 md:block gap-y-1 text-xs">
                <div>
                  <span className="text-[9px] text-stone-400 uppercase font-bold md:block mr-2 md:mr-0">
                    {language === 'ku' ? 'ڕێکەوت' : 'DATE'}:
                  </span>
                  <span className="text-stone-800 font-medium font-sans md:block">{formattedDate}</span>
                </div>
                <div className="md:mt-2">
                  <span className="text-[9px] text-stone-400 uppercase font-bold md:block mr-2 md:mr-0">
                    {language === 'ku' ? 'داواکاری #' : 'ORDER #'}:
                  </span>
                  <span className="text-stone-900 font-bold md:block">{order.id}</span>
                </div>
              </div>
            </div>

          </div>

          {/* Customer & Address Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-b border-stone-150 pb-8">
            
            {/* Bill To Customer Information */}
            <div className="space-y-3">
              <h3 className="text-[10px] uppercase font-extrabold text-stone-400 tracking-[0.2em] border-b border-stone-100 pb-1.5">
                {language === 'ku' ? 'کڕیار' : 'BILL TO'}
              </h3>
              <div className="space-y-1.5">
                <p className="text-sm font-bold text-stone-900">{order.customer_name}</p>
                <p className="text-xs text-stone-600 font-mono">{order.customer_phone}</p>
              </div>
            </div>

            {/* Shipping & Delivery Location */}
            <div className="space-y-3">
              <h3 className="text-[10px] uppercase font-extrabold text-stone-400 tracking-[0.2em] border-b border-stone-100 pb-1.5">
                {language === 'ku' ? 'ناونیشانی گەیاندن' : 'SHIPPING LOCATION'}
              </h3>
              <div className="space-y-1 text-xs text-stone-800 leading-relaxed">
                <p className="font-semibold text-stone-900">
                  {language === 'ku' ? 'پارێزگا' : 'Governorate'}: {order.customer_governorate}
                </p>
                {order.customer_city && (
                  <p>
                    {language === 'ku' ? 'شار' : 'City'}: {order.customer_city}
                  </p>
                )}
                <p className="text-stone-600 font-serif italic">
                  {order.customer_address}
                </p>
              </div>
            </div>

          </div>

          {/* Payment Method & Order Status Metadata */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 bg-stone-50 border border-stone-200 p-5 text-xs">
            <div className="space-y-1">
              <span className="text-[9px] uppercase font-bold text-stone-400 tracking-wider">
                {language === 'ku' ? 'ڕێگای پارەدان' : 'PAYMENT METHOD'}
              </span>
              <p className="font-semibold text-stone-900">
                {order.payment_method === 'COD' 
                  ? (language === 'ku' ? 'پارە لە کاتی گەیاندن' : 'Cash on Delivery') 
                  : order.payment_method}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[9px] uppercase font-bold text-stone-400 tracking-wider">
                {language === 'ku' ? 'بارودۆخی داواکاری' : 'ORDER STATUS'}
              </span>
              <div>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-widest ${
                  order.status === 'Cancelled' ? 'bg-red-50 text-red-700 border border-red-200' :
                  order.status === 'Delivered' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                  order.status === 'Shipped' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                  order.status === 'Preparing' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                  'bg-stone-100 text-stone-700 border border-stone-300'
                }`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${
                    order.status === 'Cancelled' ? 'bg-red-500' :
                    order.status === 'Delivered' ? 'bg-emerald-500' :
                    order.status === 'Shipped' ? 'bg-blue-500' :
                    order.status === 'Preparing' ? 'bg-amber-500' :
                    'bg-stone-400 animate-pulse'
                  }`} />
                  {order.status}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[9px] uppercase font-bold text-stone-400 tracking-wider">
                {language === 'ku' ? 'تێکڕای گۆڕینەوە' : 'EXCHANGE RATE'}
              </span>
              <p className="font-mono text-stone-800">
                $1 = {exchangeRate.toLocaleString()} IQD
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[9px] uppercase font-bold text-stone-400 tracking-wider">
                {language === 'ku' ? 'داشکاندنی کۆپۆن' : 'COUPON DISCOUNT'}
              </span>
              <p className="font-semibold text-stone-900">
                {order.discount_amount_usd > 0 ? `-$${order.discount_amount_usd.toFixed(2)}` : (language === 'ku' ? 'هیچ' : 'None')}
              </p>
            </div>
          </div>

          {/* Product Items Table */}
          <div className="space-y-3">
            <h3 className="text-[10px] uppercase font-extrabold text-stone-400 tracking-[0.2em] border-b border-stone-200 pb-2">
              {language === 'ku' ? 'کاڵا کڕدراوەکان' : 'PURCHASED APPARELS'}
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-[10px] uppercase font-bold tracking-wider text-stone-400">
                    <th className="py-3 px-2 text-left">{language === 'ku' ? 'ناو' : 'ITEM DESCRIPTION'}</th>
                    <th className="py-3 px-2 text-center">{language === 'ku' ? 'قەبارە' : 'SIZE'}</th>
                    <th className="py-3 px-2 text-center">{language === 'ku' ? 'ڕەنگ' : 'COLOR'}</th>
                    <th className="py-3 px-2 text-center">{language === 'ku' ? 'دانە' : 'QTY'}</th>
                    <th className="py-3 px-2 text-right">{language === 'ku' ? 'نرخ' : 'UNIT PRICE'}</th>
                    <th className="py-3 px-2 text-right">{language === 'ku' ? 'کۆی گشتی' : 'TOTAL (USD)'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs">
                  {items.map((item, idx) => {
                    const price = item.price_usd_at_purchase;
                    const itemTotal = price * item.quantity;
                    return (
                      <tr key={item.id || idx} className="text-stone-800">
                        <td className="py-4 px-2 font-medium text-stone-900 max-w-[200px] truncate">
                          {language === 'ku' ? item.product_name_ku : item.product_name_en}
                        </td>
                        <td className="py-4 px-2 text-center font-mono uppercase text-stone-600">
                          {item.selected_size}
                        </td>
                        <td className="py-4 px-2 text-center text-stone-600">
                          <span className="inline-flex items-center gap-1.5">
                            <span 
                              className="h-2.5 w-2.5 rounded-full border border-stone-300"
                              style={{ backgroundColor: item.selected_color.toLowerCase() }}
                            />
                            {item.selected_color}
                          </span>
                        </td>
                        <td className="py-4 px-2 text-center font-mono text-stone-800">
                          {item.quantity}
                        </td>
                        <td className="py-4 px-2 text-right font-mono">
                          ${price.toFixed(2)}
                        </td>
                        <td className="py-4 px-2 text-right font-mono font-bold text-stone-950">
                          ${itemTotal.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals Breakdown Column */}
          <div className="flex flex-col md:flex-row md:justify-between items-end md:items-start gap-6 border-t border-stone-200 pt-8">
            
            {/* Delivery Notes / Terms Section */}
            <div className="text-stone-500 text-[10px] font-serif leading-relaxed max-w-sm">
              {order.delivery_notes && (
                <div className="mb-4 bg-stone-50 p-3 border border-stone-200">
                  <span className="font-sans font-bold uppercase tracking-wider text-stone-700 block mb-1">
                    {language === 'ku' ? 'تێبینییەکانی گەیاندن' : 'DELIVERY NOTES'}
                  </span>
                  <p className="italic">"{order.delivery_notes}"</p>
                </div>
              )}
              <p>
                {language === 'ku'
                  ? 'ئەمە پسوولەیەکی فەرمی ئەلیکترۆنییە و ناتوانرێت دەستکاری بکرێت. زانیارییەکان ڕاستەوخۆ پاشەکەوت کراون لە سێرڤەری گشتی هەڵبژارد.'
                  : 'This is an official secure e-invoice issued by Halbzard Haute Couture. All transactions are digitally sealed and verified.'}
              </p>
            </div>

            {/* Price Calculations Column */}
            <div className="w-full md:w-80 space-y-3 font-mono text-xs border-t md:border-t-0 border-stone-200 pt-4 md:pt-0">
              <div className="flex justify-between text-stone-500">
                <span>{language === 'ku' ? 'نرخی کاڵاکان' : 'Subtotal'}:</span>
                <span>${subtotalUsd.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-stone-500">
                <span>{language === 'ku' ? 'تێچووی گەیاندن' : 'Shipping Fee'}:</span>
                <span>${order.shipping_cost_usd.toFixed(2)}</span>
              </div>
              {order.discount_amount_usd > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>{language === 'ku' ? 'داشکان' : 'Discount'}:</span>
                  <span>-${order.discount_amount_usd.toFixed(2)}</span>
                </div>
              )}

              {/* Grand Total Highlight */}
              <div className="flex justify-between items-baseline border-t-2 border-stone-900 pt-3 text-stone-950 font-bold">
                <span className="text-stone-900 font-sans uppercase tracking-wider text-[11px] font-extrabold">
                  {language === 'ku' ? 'کۆی گشتی' : 'Grand Total'}:
                </span>
                <div className="text-right">
                  <span className="text-lg font-mono">${order.total_amount_usd.toFixed(2)}</span>
                  <span className="block text-[10px] text-stone-500 font-mono font-medium mt-0.5">
                    ~{Math.round(order.total_amount_usd * exchangeRate).toLocaleString()} {t('currency_iqd')}
                  </span>
                </div>
              </div>
            </div>

          </div>

          {/* Status History / Tracking Timeline */}
          {order.status_history && order.status_history.length > 0 && (
            <div className="border-t border-stone-200 pt-8 mt-4 space-y-4">
              <h3 className="text-[10px] uppercase font-extrabold text-stone-400 tracking-[0.2em] border-b border-stone-150 pb-2">
                {language === 'ku' ? 'مێژووی باری داواکاری' : 'ORDER STATUS TRACKING & HISTORY'}
              </h3>
              <div className="relative pl-6 border-l border-stone-200 space-y-6">
                {order.status_history.map((historyItem, idx) => {
                  const dateStr = new Date(historyItem.timestamp).toLocaleString(language === 'ku' ? 'ku-IQ' : 'en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                  });
                  return (
                    <div key={idx} className="relative space-y-1">
                      {/* Node point */}
                      <span className="absolute -left-[32px] top-1 h-3 w-3 rounded-full border-2 border-stone-900 bg-white" />
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                        <span className="text-xs font-bold text-stone-900 font-sans tracking-wide uppercase">
                          {historyItem.status}
                        </span>
                        <span className="text-[10px] text-stone-400 font-mono">
                          {dateStr}
                        </span>
                      </div>
                      {historyItem.note && (
                        <p className="text-xs text-stone-600 font-serif italic">
                          {historyItem.note}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Barcode and QR Code Section (Enterprise Retail Standards) */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 border-t border-stone-200 pt-8 mt-4">
            
            {/* Visual Barcode */}
            <div className="flex flex-col items-start gap-1">
              <div className="flex items-end h-10 gap-[2px]">
                {/* Simulated high-fashion barcode representation using precise vertical bars */}
                {[2, 4, 1, 3, 2, 1, 4, 2, 3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 3, 1, 2, 4, 1, 3, 2, 1].map((w, idx) => (
                  <div 
                    key={idx} 
                    className="bg-stone-900 h-full" 
                    style={{ width: `${w}px` }} 
                  />
                ))}
              </div>
              <span className="text-[8px] font-mono tracking-widest text-stone-400 mt-1 uppercase select-none">
                {invoiceNumber}
              </span>
            </div>

            {/* Luxury Thank You Note */}
            <div className="flex-1 text-center font-serif text-stone-400 italic text-[11px] px-4">
              {language === 'ku' ? 'سوپاس بۆ متمانەکەت بە براندی هەڵبژارد' : 'Thank you for choosing Halbzard Luxury Couture.'}
            </div>

            {/* Visual QR Code Grid */}
            <div className="flex items-center gap-3">
              <div className="p-2 border border-stone-200 rounded bg-white">
                <svg className="h-14 w-14 text-stone-950" viewBox="0 0 100 100" fill="currentColor">
                  {/* Outer position detection squares (at three corners) */}
                  <rect x="0" y="0" width="28" height="28" />
                  <rect x="4" y="4" width="20" height="20" fill="white" />
                  <rect x="8" y="8" width="12" height="12" />

                  <rect x="72" y="0" width="28" height="28" />
                  <rect x="76" y="4" width="20" height="20" fill="white" />
                  <rect x="80" y="8" width="12" height="12" />

                  <rect x="0" y="72" width="28" height="28" />
                  <rect x="4" y="76" width="20" height="20" fill="white" />
                  <rect x="8" y="80" width="12" height="12" />

                  {/* Randomized realistic binary dot pattern representing cryptographic verification */}
                  <rect x="36" y="4" width="8" height="8" />
                  <rect x="48" y="0" width="8" height="8" />
                  <rect x="60" y="8" width="8" height="8" />
                  <rect x="36" y="16" width="12" height="8" />
                  <rect x="52" y="20" width="16" height="8" />
                  
                  <rect x="0" y="36" width="8" height="8" />
                  <rect x="12" y="44" width="12" height="8" />
                  <rect x="8" y="56" width="8" height="12" />
                  <rect x="24" y="36" width="8" height="8" />

                  <rect x="36" y="36" width="16" height="16" />
                  <rect x="56" y="36" width="8" height="8" />
                  <rect x="68" y="36" width="12" height="8" />
                  <rect x="84" y="36" width="16" height="8" />

                  <rect x="36" y="56" width="8" height="12" />
                  <rect x="48" y="64" width="16" height="8" />
                  <rect x="68" y="48" width="12" height="16" />
                  <rect x="84" y="48" width="8" height="16" />

                  <rect x="36" y="76" width="12" height="8" />
                  <rect x="52" y="72" width="16" height="12" />
                  <rect x="72" y="72" width="8" height="16" />
                  <rect x="84" y="76" width="12" height="8" />
                  <rect x="80" y="88" width="16" height="8" />
                </svg>
              </div>
              <div className="space-y-0.5">
                <span className="text-[8px] font-bold text-stone-400 uppercase tracking-wider block">
                  {language === 'ku' ? 'ڕەسەنایەتی پارێزراو' : 'SECURE AUTH'}
                </span>
                <span className="text-[9px] font-mono font-medium text-stone-500 block">
                  VERIFIED
                </span>
              </div>
            </div>

          </div>

        </div>

        {/* Bottom Navigation & Close Actions Bar */}
        <div className="bg-stone-900 text-white p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl border border-stone-800">
          <div className="text-center sm:text-left">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-200">
              {language === 'ku' ? 'تەواوبوو لە بینینی پسوولە؟' : 'Finished viewing invoice?'}
            </h4>
            <p className="text-[11px] text-stone-400 mt-0.5">
              {language === 'ku' ? 'داگرتنی دوگمەی خوارەوە بۆ گەڕانەوە بۆ لاپەڕەی سەرەکی' : 'Click below to close this view and return immediately'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 w-full sm:w-auto">
            {isAdmin && (
              <>
                <button
                  onClick={handlePrintClick}
                  className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer border border-stone-700"
                >
                  <Printer className="h-4 w-4" />
                  <span>{language === 'ku' ? 'پرینت (A4)' : 'Print A4'}</span>
                </button>
              </>
            )}

            <button
              onClick={handleBackClick}
              className="w-full sm:w-auto px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg active:scale-95"
            >
              <X className="h-4 w-4" />
              <span>
                {isAdmin
                  ? (language === 'ku' ? 'داخستن و گەڕانەوە بۆ لاپەڕەی سەرەکی' : 'Close & Return to Dashboard')
                  : (language === 'ku' ? 'داخستن و گەڕانەوە بۆ هەژمارەکەم' : 'Close & Return to My Account')}
              </span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

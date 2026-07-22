/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Order, OrderItem, Product } from '../../types';
import { OFFICIAL_H_LOGO_BASE64 } from '../../assets/officialLogo';

interface OrderConfirmationEmailProps {
  order: Order;
  items: OrderItem[];
  exchangeRate: number;
}

export default function OrderConfirmationEmail({
  order,
  items,
  exchangeRate,
}: OrderConfirmationEmailProps) {
  const { language, t } = useLanguage();

  const totalUSD = order.total_amount_usd;
  const shippingUSD = order.shipping_cost_usd;
  const subtotalUSD = totalUSD - shippingUSD;

  const totalIQD = Math.round(totalUSD * order.exchange_rate_at_purchase);
  const shippingIQD = Math.round(shippingUSD * order.exchange_rate_at_purchase);
  const subtotalIQD = Math.round(subtotalUSD * order.exchange_rate_at_purchase);

  return (
    <div
      className="mx-auto max-w-xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8"
      dir={language === 'ku' ? 'rtl' : 'ltr'}
    >
      {/* Header */}
      <div className="border-b border-stone-200 pb-6 text-center space-y-2">
        <img
          src={OFFICIAL_H_LOGO_BASE64}
          alt="HALBZARD"
          className="h-16 w-auto object-contain mx-auto block"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
            const fallback = e.currentTarget.nextElementSibling as HTMLElement;
            if (fallback) fallback.style.display = 'block';
          }}
        />
        <h1 className="hidden font-sans text-2xl font-bold uppercase tracking-widest text-stone-900">
          {language === 'ku' ? 'هەڵبژارد' : 'Halbzard'}
        </h1>
        <p className="text-xs text-stone-400 uppercase tracking-widest">
          {language === 'ku' ? 'جلی ناوازە و مۆدێرن' : 'Premium Apparel'}
        </p>
      </div>

      {/* Greeting */}
      <div className="py-6 border-b border-stone-100">
        <h2 className="text-sm font-semibold text-stone-900 mb-2">
          {language === 'ku'
            ? `بەڕێز ${order.customer_name || 'کڕیار'}،`
            : `Dear ${order.customer_name || 'Customer'},`}
        </h2>
        <p className="text-xs leading-relaxed text-stone-600">
          {language === 'ku'
            ? 'سوپاس بۆ کڕینەکەت لە هەڵبژارد. داواکارییەکەت تۆمارکرا و ئێستا لە لایەن تیمەکەمانەوە کاری لەسەر دەکرێت. لە خوارەوە کورتەی وردەکاری داواکارییەکەت دەبینیت.'
            : 'Thank you for shopping at Halbzard. Your order is confirmed and is currently being processed by our team. Below are the details of your purchase.'}
        </p>
        <div className="mt-4 bg-stone-50 p-3 flex flex-wrap justify-between items-center text-xs font-mono">
          <span className="text-stone-500">
            {language === 'ku' ? 'کۆدی داواکاری:' : 'Order ID:'}
          </span>
          <span className="font-bold text-stone-900 uppercase">#{order.id.slice(0, 8)}</span>
        </div>
      </div>

      {/* Items Section */}
      <div className="py-6 border-b border-stone-100">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-4">
          {language === 'ku' ? 'کاڵا کڕدراوەکان' : 'Purchased Items'}
        </h3>
        <div className="space-y-4">
          {items.map((item, idx) => {
            const itemPriceUSD = item.price_usd_at_purchase;
            const itemPriceIQD = Math.round(itemPriceUSD * order.exchange_rate_at_purchase);
            return (
              <div key={idx} className="flex gap-3">
                {item.product_image && (
                  <img
                    src={item.product_image}
                    alt="Clothing item"
                    className="h-14 w-11 object-cover border border-stone-200"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-stone-900 truncate">
                    {language === 'ku' ? item.product_name_ku : item.product_name_en}
                  </h4>
                  <p className="text-[10px] text-stone-500 mt-0.5">
                    {t('size')}: <span className="font-mono text-stone-900">{item.selected_size}</span>
                    <span className="mx-1.5">|</span>
                    {language === 'ku' ? 'ڕەنگ' : 'Color'}:{' '}
                    <span className="font-mono text-stone-900 uppercase">{item.selected_color}</span>
                  </p>
                  <p className="text-[10px] text-stone-500">
                    {language === 'ku' ? 'بڕ' : 'Qty'}:{' '}
                    <span className="font-mono text-stone-900 font-bold">{item.quantity}</span>
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-stone-900">
                    ${itemPriceUSD.toFixed(2)}
                  </p>
                  <p className="text-[10px] text-stone-400 font-mono">
                    ~{itemPriceIQD.toLocaleString()} {t('currency_iqd')}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Address */}
      <div className="py-6 border-b border-stone-100 text-xs">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-2">
          {language === 'ku' ? 'ناونیشانی گەیاندن' : 'Shipping Address'}
        </h3>
        <p className="font-bold text-stone-900">{order.customer_name}</p>
        <p className="text-stone-600 mt-1">
          {order.customer_governorate}, {order.customer_city}
        </p>
        <p className="text-stone-600 font-mono mt-0.5">{order.customer_address}</p>
        <p className="text-stone-900 font-semibold font-mono mt-1">
          {order.customer_phone}
        </p>
      </div>

      {/* Summary Cost breakdown */}
      <div className="py-6 border-b border-stone-200 space-y-2 text-xs">
        <div className="flex justify-between">
          <span className="text-stone-500">{t('subtotal')}</span>
          <div className="text-right">
            <span className="font-mono text-stone-900 font-medium">${subtotalUSD.toFixed(2)}</span>
            <span className="block text-[10px] text-stone-400 font-mono">
              ~{subtotalIQD.toLocaleString()} {t('currency_iqd')}
            </span>
          </div>
        </div>

        {order.discount_amount_usd && order.discount_amount_usd > 0 ? (
          <div className="flex justify-between text-emerald-700">
            <span>{t('discount')}</span>
            <div className="text-right">
              <span className="font-mono font-medium">-${order.discount_amount_usd.toFixed(2)}</span>
              <span className="block text-[10px] font-mono">
                ~{Math.round(order.discount_amount_usd * order.exchange_rate_at_purchase).toLocaleString()}{' '}
                {t('currency_iqd')}
              </span>
            </div>
          </div>
        ) : null}

        <div className="flex justify-between">
          <span className="text-stone-500">{t('shipping')}</span>
          <div className="text-right">
            <span className="font-mono text-stone-900 font-medium">${shippingUSD.toFixed(2)}</span>
            <span className="block text-[10px] text-stone-400 font-mono">
              ~{shippingIQD.toLocaleString()} {t('currency_iqd')}
            </span>
          </div>
        </div>

        <div className="flex justify-between border-t border-stone-200 pt-3 text-sm font-bold">
          <span className="text-stone-900">{t('total_to_pay')}</span>
          <div className="text-right">
            <span className="font-mono text-stone-950">${totalUSD.toFixed(2)}</span>
            <span className="block text-xs text-stone-500 font-mono font-normal">
              ~{totalIQD.toLocaleString()} {t('currency_iqd')}
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="pt-6 text-center text-[10px] text-stone-400">
        <p className="font-medium">
          {language === 'ku'
            ? 'Cash on Delivery — کاش لە کاتی گەیاندن'
            : 'Cash on Delivery — COD Payment Method'}
        </p>
        <p className="mt-1 leading-relaxed">
          {language === 'ku'
            ? 'ئەمە نامەیەکی فەرمی فرۆشتنە لە هەڵبژارد. ئەگەر کێشەیەکت هەیە تکایە پەیوەندیمان پێوە بکە.'
            : 'This is an official transactional message from Halbzard. If you have any questions, please reply.'}
        </p>
      </div>
    </div>
  );
}

export const serverEmailBlueprintCode = `
import { Resend } from 'resend';
import OrderConfirmationEmail from './OrderConfirmationEmail';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendOrderEmails(order: any, items: any[], customerEmail: string) {
  try {
    // 1. Send HTML confirmation to the Customer
    const customerSubject = order.language === 'ku' 
      ? \`هەڵبژارد - داواکارییەکەت پشتڕاستکرایەوە #\${order.id.slice(0, 8)}\`
      : \`Halbzard - Order Confirmed #\${order.id.slice(0, 8)}\`;

    await resend.emails.send({
      from: 'Halbzard <orders@halbzard.com>',
      to: [customerEmail],
      subject: customerSubject,
      html: renderEmailTemplate(order, items, 'customer'),
    });

    // 2. Send short Alert to Admin
    const adminSubject = \`🚨 New Order #\${order.id.slice(0,8)} - \${order.customer_governorate} - $\${order.total_amount_usd}\`;
    
    await resend.emails.send({
      from: 'Halbzard System <alerts@halbzard.com>',
      to: ['admin@halbzard.com'],
      subject: adminSubject,
      html: \`
        <div style="font-family: sans-serif; padding: 20px;">
          <h2>New Customer Order placed!</h2>
          <p><strong>Customer:</strong> \${order.customer_name}</p>
          <p><strong>Phone:</strong> \${order.customer_phone}</p>
          <p><strong>Destination:</strong> \${order.customer_governorate} - \${order.customer_city}</p>
          <p><strong>Total Amount:</strong> \$\${order.total_amount_usd} (~ \${Math.round(order.total_amount_usd * order.exchange_rate_at_purchase).toLocaleString()} IQD)</p>
          <p>Please log in to the Halbzard Admin Panel to process shipping.</p>
        </div>
      \`,
    });

  } catch (error) {
    console.error('Failed to trigger emails via Resend SDK', error);
  }
}
`;

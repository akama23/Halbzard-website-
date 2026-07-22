/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Order, OrderItem } from '../types';
import { OFFICIAL_H_LOGO_BASE64 } from '../assets/officialLogo';

interface ExtendedOrder extends Order {
  items?: OrderItem[];
}

export function printA4Invoice(order: ExtendedOrder, language: 'en' | 'ku' = 'en') {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const items = order.items || [];
  const subtotal = order.total_amount_usd - order.shipping_cost_usd + order.discount_amount_usd;
  const iqdGrandTotal = Math.round(order.total_amount_usd * order.exchange_rate_at_purchase);

  const html = `
    <!DOCTYPE html>
    <html lang="${language}">
    <head>
      <meta charset="UTF-8">
      <title>Invoice #${order.id.toUpperCase()}</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=JetBrains+Mono:wght@400;500;600&display=swap');
        
        body {
          font-family: 'Inter', sans-serif;
          color: #1a1a1a;
          margin: 0;
          padding: 40px;
          background: #fff;
          -webkit-print-color-adjust: exact;
        }
        .invoice-card {
          max-width: 800px;
          margin: 0 auto;
          border: 1px solid #e5e5e1;
          padding: 40px;
          background-color: #fff;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: start;
          border-bottom: 2px solid #1a1a1a;
          padding-bottom: 20px;
        }
        .logo-block {
          font-family: 'Playfair Display', serif;
          font-size: 28px;
          font-weight: bold;
          font-style: italic;
          line-height: 1.1;
        }
        .logo-subtitle {
          font-family: 'JetBrains Mono', monospace;
          font-size: 9px;
          letter-spacing: 2px;
          text-transform: uppercase;
          margin: 4px 0 0 0;
          color: #70706b;
          font-style: normal;
        }
        .title-block {
          text-align: right;
        }
        .title-block h2 {
          margin: 0;
          font-size: 24px;
          text-transform: uppercase;
          letter-spacing: 2px;
          font-weight: 700;
        }
        .order-meta {
          font-family: 'JetBrains Mono', monospace;
          margin: 6px 0 0 0;
          font-size: 11px;
          color: #555;
          line-height: 1.4;
        }
        .details-grid {
          display: grid;
          grid-template-cols: 1fr 1fr;
          gap: 40px;
          margin-top: 30px;
        }
        .details-block h3 {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: #70706b;
          border-bottom: 1px solid #e5e5e1;
          padding-bottom: 6px;
          margin-bottom: 10px;
          font-weight: 600;
        }
        .details-block p {
          margin: 4px 0;
          font-size: 13px;
          line-height: 1.4;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 40px;
        }
        th {
          background-color: #f8f8f7;
          border-bottom: 2px solid #1a1a1a;
          padding: 12px 10px;
          font-size: 11px;
          text-transform: uppercase;
          font-weight: 700;
          text-align: left;
        }
        td {
          border-bottom: 1px solid #e5e5e1;
          padding: 12px 10px;
          font-size: 13px;
        }
        .text-right {
          text-align: right;
        }
        .font-mono {
          font-family: 'JetBrains Mono', monospace;
        }
        .totals-block {
          width: 320px;
          margin-left: auto;
          margin-top: 30px;
          border-top: 2px solid #1a1a1a;
          padding-top: 15px;
        }
        .totals-row {
          display: flex;
          justify-content: space-between;
          font-size: 13px;
          margin-bottom: 8px;
        }
        .totals-row.grand {
          font-size: 16px;
          font-weight: bold;
          border-top: 1px solid #e5e5e1;
          padding-top: 10px;
          margin-top: 10px;
        }
        .codes-block {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 50px;
          border-top: 1px dashed #e5e5e1;
          padding-top: 30px;
        }
        .code-img-container {
          background: #fff;
          padding: 8px;
          border: 1px solid #e5e5e1;
          display: inline-block;
        }
        .footer-msg {
          text-align: center;
          margin-top: 50px;
          font-family: 'Playfair Display', serif;
          font-style: italic;
          font-size: 14px;
          color: #42423e;
          border-top: 1px solid #e5e5e1;
          padding-top: 20px;
        }
        @media print {
          body {
            padding: 0;
            background: #fff;
          }
          .invoice-card {
            border: none;
            padding: 0;
            max-width: 100%;
          }
        }
      </style>
    </head>
    <body>
      <div class="invoice-card">
        <div style="text-align: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 2px solid #1a1a1a;">
          <img src="${OFFICIAL_H_LOGO_BASE64}" alt="HALBZARD" class="official-logo-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" style="max-height: 80px; height: auto; width: auto; max-width: 240px; object-fit: contain; margin: 0 auto; display: block;" />
          <div class="logo-fallback" style="display: none; font-family: 'Playfair Display', serif; font-size: 28px; font-weight: bold; text-transform: uppercase;">HALBZARD</div>
          <div class="logo-subtitle" style="font-family: 'JetBrains Mono', monospace; font-size: 9px; letter-spacing: 2px; text-transform: uppercase; margin-top: 6px; color: #70706b;">
            HAUTE COUTURE & READY-TO-WEAR • ERBIL, KURDISTAN
          </div>
        </div>
        <div class="header" style="border-bottom: none; padding-bottom: 0;">
          <div class="logo-block">
            <div style="font-family: 'Inter', sans-serif; font-size: 11px; color: #555; font-weight: normal; font-style: normal; line-height: 1.5;">
              <strong>HALBZARD LUXURY STORE</strong><br/>
              Erbil, Gulan Street, Luxury District, Iraq<br/>
              Email: support@halbzard.com | Tel: +964 751 178 1674
            </div>
          </div>
          <div class="title-block">
            <h2>Invoice</h2>
            <div class="order-meta">
              <strong>Order ID:</strong> #${order.id.toUpperCase()}<br/>
              <strong>Date:</strong> ${new Date(order.created_at).toLocaleString()}<br/>
              <strong>Status:</strong> ${order.status.toUpperCase()}
            </div>
          </div>
        </div>
        
        <div class="details-grid">
          <div class="details-block">
            <h3>Customer Information</h3>
            <p><strong>Name:</strong> ${order.customer_name}</p>
            <p><strong>Phone:</strong> ${order.customer_phone}</p>
            <p><strong>City:</strong> ${order.customer_city}</p>
          </div>
          <div class="details-block">
            <h3>Delivery Location</h3>
            <p><strong>Governorate:</strong> ${order.customer_governorate}</p>
            <p><strong>Address:</strong> ${order.customer_address}</p>
            <p><strong>Method:</strong> Cash on Delivery (COD)</p>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Ordered Products</th>
              <th class="text-right" style="width: 100px;">Size</th>
              <th class="text-right" style="width: 100px;">Qty</th>
              <th class="text-right" style="width: 120px;">Unit Price</th>
              <th class="text-right" style="width: 120px;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${items.map(item => `
              <tr>
                <td>
                  <strong style="display:block; font-size:13px; margin-bottom:2px;">
                    ${language === 'ku' ? item.product_name_ku : item.product_name_en}
                  </strong>
                </td>
                <td class="text-right font-mono">${item.selected_size || 'M'}</td>
                <td class="text-right font-mono">${item.quantity}</td>
                <td class="text-right font-mono">$${item.price_usd_at_purchase.toFixed(2)}</td>
                <td class="text-right font-mono">$${(item.price_usd_at_purchase * item.quantity).toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="totals-block">
          <div class="totals-row">
            <span>Subtotal:</span>
            <span class="font-mono">$${subtotal.toFixed(2)}</span>
          </div>
          ${order.discount_amount_usd > 0 ? `
            <div class="totals-row" style="color: #10b981;">
              <span>Discount:</span>
              <span class="font-mono">-$${order.discount_amount_usd.toFixed(2)}</span>
            </div>
          ` : ''}
          <div class="totals-row">
            <span>Delivery Fee:</span>
            <span class="font-mono">$${order.shipping_cost_usd.toFixed(2)}</span>
          </div>
          <div class="totals-row grand">
            <span>Total Payable:</span>
            <div class="text-right">
              <span class="font-mono" style="display: block; font-size: 16px; font-weight: 700;">$${order.total_amount_usd.toFixed(2)}</span>
              <span class="font-mono" style="font-size: 12px; font-weight: normal; color: #555;">~${iqdGrandTotal.toLocaleString()} IQD</span>
            </div>
          </div>
        </div>

        <div class="codes-block">
          <div>
            <div style="font-size: 9px; text-transform: uppercase; letter-spacing: 1px; color: #70706b; margin-bottom: 6px; font-weight: 600;">Scan to Verify Order</div>
            <div class="code-img-container">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=https://halbzard.com/order/${order.id}" width="90" height="90" alt="QR Code" />
            </div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 9px; text-transform: uppercase; letter-spacing: 1px; color: #70706b; margin-bottom: 6px; font-weight: 600;">Tracking Barcode</div>
            <div class="code-img-container">
              <img src="https://bwipjs-api.metafloor.com/?bcid=code128&text=${order.id}&scale=2&rotate=N&includetext" style="max-height: 44px; max-width: 180px;" alt="Barcode" />
            </div>
          </div>
        </div>

        <div class="footer-msg">
          Thank you for shopping with Halbzard! / سوپاس بۆ کڕینت لە هەڵبژارد!
        </div>
      </div>
      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
            setTimeout(function() { window.close(); }, 500);
          }, 400);
        }
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}

export async function printThermalReceipt(order: ExtendedOrder, language: 'en' | 'ku' = 'en') {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const items = order.items || [];
  const subtotal = order.total_amount_usd - order.shipping_cost_usd + order.discount_amount_usd;
  const iqdGrandTotal = Math.round(order.total_amount_usd * order.exchange_rate_at_purchase);

  // Fetch Customer historical statistics & coupon details
  let stats = {
    customerNumber: 'Customer #000001',
    completedOrdersCount: 1,
    lifetimeSpending: 0,
    lifetimeSavings: 0,
    rewardPoints: 0,
    thisOrderSequence: '1st',
    couponCode: 'None',
    couponDiscountPercentage: '0%',
    couponDiscountType: 'N/A',
    couponDiscountValue: 0
  };

  if (order.user_id) {
    try {
      const response = await fetch(`/api/customer-stats/${order.user_id}?orderId=${order.id}`);
      if (response.ok) {
        stats = await response.json();
      }
    } catch (err) {
      console.error('Failed to load customer statistics:', err);
    }
  }

  // Fetch campaign details to check if it was automatic
  let couponDetails: any = null;
  if (order.applied_coupon_id) {
    try {
      const adminToken = localStorage.getItem('halbzard_admin_token') || '';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (adminToken) {
        headers['Authorization'] = `Bearer ${adminToken}`;
        headers['x-admin-token'] = adminToken;
      }
      const res = await fetch('/api/admin/coupons', { headers });
      if (res.ok) {
        const coupons = await res.json();
        couponDetails = coupons.find((c: any) => c.id === order.applied_coupon_id);
      }
    } catch (err) {
      console.error('Failed to load coupon details for receipt:', err);
    }
  }

  // Fetch products to retrieve SKUs and Brand names
  let products: any[] = [];
  try {
    const res = await fetch('/api/products');
    if (res.ok) {
      products = await res.json();
    }
  } catch (err) {
    console.error('Failed to load products for receipt catalog mapping:', err);
  }

  // Map Payment status
  let paymentStatus = 'Pending (COD)';
  if (order.status === 'Delivered') {
    paymentStatus = language === 'ku' ? 'دراوە' : 'Paid';
  } else if (order.status === 'Cancelled') {
    paymentStatus = language === 'ku' ? 'هەڵوەشێنراوەتەوە' : 'Cancelled';
  } else if (order.payment_method !== 'COD') {
    paymentStatus = language === 'ku' ? 'دراوە (دیجیتاڵی)' : 'Paid (Digital)';
  } else {
    paymentStatus = language === 'ku' ? 'چاوەڕوانکراو (کاش)' : 'Pending (COD)';
  }

  // Map Shipping status
  let shippingStatus = 'Pending';
  if (order.status === 'Delivered') {
    shippingStatus = language === 'ku' ? 'گەیەندراوە' : 'Delivered';
  } else if (order.status === 'Shipped') {
    shippingStatus = language === 'ku' ? 'ڕەوانەکراوە' : 'In Transit / Shipped';
  } else if (order.status === 'Processing') {
    shippingStatus = language === 'ku' ? 'ئامادەکردن' : 'Processing / Packing';
  } else if (order.status === 'Cancelled') {
    shippingStatus = language === 'ku' ? 'هەڵوەشێنراوەتەوە' : 'Cancelled';
  } else {
    shippingStatus = language === 'ku' ? 'لە چاوەڕوانیدا' : 'Pending / Awaiting dispatch';
  }

  const html = `
    <!DOCTYPE html>
    <html lang="${language}">
    <head>
      <meta charset="UTF-8">
      <title>Receipt #${order.id.toUpperCase()}</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Playfair+Display:ital,wght@0,600;1,600&display=swap');
        
        @page {
          margin: 0;
        }
        
        * {
          box-sizing: border-box;
        }
        
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          font-size: 11px;
          line-height: 1.4;
          color: #000;
          margin: 0;
          padding: 12px;
          background: #fff;
          width: 80mm;
          max-width: 100%;
          -webkit-print-color-adjust: exact;
        }
        
        .font-mono {
          font-family: 'JetBrains Mono', monospace;
        }
        
        .center {
          text-align: center;
        }
        
        .logo {
          font-family: 'Playfair Display', serif;
          font-size: 24px;
          font-weight: bold;
          font-style: italic;
          margin-bottom: 2px;
        }
        
        .subtitle {
          font-size: 8px;
          text-transform: uppercase;
          letter-spacing: 1.5px;
          font-weight: 600;
          margin-bottom: 4px;
        }
        
        .divider {
          border-top: 1px solid #000;
          margin: 10px 0;
        }
        
        .divider.dashed {
          border-top: 1px dashed #000;
        }
        
        .meta-section {
          font-family: 'JetBrains Mono', monospace;
          font-size: 9px;
          margin: 8px 0;
          line-height: 1.5;
        }
        
        .meta-row {
          display: flex;
          justify-content: space-between;
          border-bottom: 1px dotted #ccc;
          padding: 2px 0;
        }
        
        .meta-row span {
          color: #333;
        }
        
        .section-title {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-top: 12px;
          margin-bottom: 4px;
        }
        
        .customer-info-box {
          font-size: 9.5px;
          line-height: 1.4;
          border: 1px solid #000;
          padding: 6px;
          margin-bottom: 8px;
        }
        
        .notes-text {
          font-style: italic;
          color: #444;
        }
        
        .items-table {
          width: 100%;
          border-collapse: collapse;
          margin: 8px 0;
        }
        
        .items-table th {
          border-bottom: 1.5px solid #000;
          font-size: 9px;
          text-transform: uppercase;
          font-weight: 700;
          padding: 4px 0;
        }
        
        .items-table td {
          padding: 6px 0;
          font-size: 9.5px;
          vertical-align: top;
          border-bottom: 1px solid #eee;
        }
        
        .product-name {
          font-weight: 600;
          word-break: break-word;
          white-space: normal;
        }
        
        .product-meta {
          font-size: 8px;
          color: #555;
          margin-top: 2px;
          line-height: 1.3;
        }
        
        .totals-section {
          margin: 8px 0;
        }
        
        .totals-row {
          display: flex;
          justify-content: space-between;
          font-size: 9.5px;
          padding: 2.5px 0;
        }
        
        .totals-row.grand-total {
          font-size: 11px;
          font-weight: 700;
          padding: 4px 0;
        }
        
        .totals-row.exchange-rate {
          font-size: 8px;
          color: #555;
          margin-top: 2px;
        }
        
        .loyalty-container {
          border: 1.5px solid #000;
          padding: 8px;
          margin: 12px 0;
          text-align: center;
        }
        
        .loyalty-header {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: 2px;
        }
        
        .loyalty-id {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10px;
          font-weight: bold;
          margin-bottom: 6px;
        }
        
        .loyalty-grid {
          display: grid;
          grid-template-cols: 1fr 1fr;
          gap: 6px;
          text-align: left;
          font-size: 8.5px;
        }
        
        .loyalty-item {
          display: flex;
          flex-direction: column;
          border-bottom: 1px dotted #ccc;
          padding-bottom: 2px;
        }
        
        .loyalty-label {
          color: #555;
        }
        
        .loyalty-value {
          font-family: 'JetBrains Mono', monospace;
          font-weight: bold;
        }
        
        .barcode-container, .qr-container {
          text-align: center;
          margin: 14px 0;
        }
        
        .barcode-text, .qr-text {
          font-family: 'JetBrains Mono', monospace;
          font-size: 8.5px;
          margin-top: 4.5px;
          font-weight: bold;
        }
        
        .footer-section {
          font-size: 9.5px;
          line-height: 1.4;
        }
        
        .thank-you-title {
          font-weight: bold;
          font-size: 11px;
          margin: 0 0 2px 0;
        }
        
        .thank-you-subtitle {
          margin: 0 0 8px 0;
        }
        
        .footer-stats {
          border: 1px dotted #000;
          padding: 6px;
          margin: 8px auto;
          max-width: 200px;
          font-size: 9px;
          text-align: center;
        }
        
        .appreciate-msg {
          margin: 8px 0;
          font-size: 9px;
        }
        
        .contact-footer {
          font-size: 9px;
          margin: 6px 0 0 0;
        }
        
        @media print {
          body {
            width: 76mm;
            padding: 0;
            margin: 0;
          }
        }
      </style>
    </head>
    <body>
      <div class="center">
        <img src="${OFFICIAL_H_LOGO_BASE64}" alt="HALBZARD" class="official-logo-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" style="max-height: 60px; height: auto; width: auto; max-width: 180px; object-fit: contain; margin: 0 auto 6px auto; display: block;" />
        <div class="logo-fallback" style="display: none; font-family: 'Playfair Display', serif; font-size: 22px; font-weight: bold; text-align: center;">HALBZARD</div>
        <div class="subtitle">هەڵبژارد • Premium Platform</div>
        <div class="font-mono" style="font-size: 8px; margin-top: 4px;">
          WWW.HALBZARD.COM<br/>
          Tel: 07511781674
        </div>
      </div>
      
      <div class="divider"></div>
      
      <div class="meta-section">
        <div class="meta-row">
          <span>Order Number:</span>
          <strong>#${order.id.toUpperCase()}</strong>
        </div>
        <div class="meta-row">
          <span>Customer Number:</span>
          <strong>${stats.customerNumber}</strong>
        </div>
        <div class="meta-row">
          <span>Customer Total Orders:</span>
          <strong>${stats.thisOrderSequence} Order</strong>
        </div>
        <div class="meta-row">
          <span>Order Date & Time:</span>
          <strong>${new Date(order.created_at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</strong>
        </div>
        <div class="meta-row">
          <span>Payment Method:</span>
          <strong>${order.payment_method}</strong>
        </div>
        <div class="meta-row">
          <span>Payment Status:</span>
          <strong>${paymentStatus}</strong>
        </div>
        <div class="meta-row">
          <span>Shipping Status:</span>
          <strong>${shippingStatus}</strong>
        </div>
        <div class="meta-row">
          <span>Order Status:</span>
          <strong>${order.status}</strong>
        </div>
      </div>
      
      <div class="divider"></div>
      
      <div class="section-title">Customer Information</div>
      <div class="customer-info-box">
        <div><strong>Customer Name:</strong> ${order.customer_name}</div>
        <div><strong>Phone Number:</strong> ${order.customer_phone}</div>
        <div><strong>Delivery Address:</strong> ${order.customer_governorate}, ${order.customer_city}, ${order.customer_address}</div>
        ${order.delivery_notes ? `<div><strong>Delivery Notes:</strong> <span class="notes-text">${order.delivery_notes}</span></div>` : ''}
      </div>
      
      <div class="divider"></div>
      
      <div class="section-title">Purchased Products</div>
      <table class="items-table">
        <thead>
          <tr>
            <th style="text-align: left;">Product Details</th>
            <th style="text-align: center; width: 40px;">Qty</th>
            <th style="text-align: right; width: 80px;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => {
            const pDetail = products.find(p => p.id === item.product_id);
            const brand = pDetail?.brand || 'Halbzard';
            const sku = pDetail ? `HZ-${pDetail.id.slice(-6).toUpperCase()}` : `HZ-${item.product_id.slice(-6).toUpperCase()}`;
            const name = language === 'ku' ? (item.product_name_ku || item.product_name_en) : item.product_name_en;
            const unitPrice = item.price_usd_at_purchase;
            const totalPrice = unitPrice * item.quantity;
            const size = item.selected_size || 'M';
            const color = item.selected_color || 'Standard';

            return `
              <tr>
                <td>
                  <div class="product-name">${name}</div>
                  <div class="product-meta">
                    <span>Brand: ${brand}</span> • <span>SKU: ${sku}</span><br/>
                    <span>Color: ${color}</span> • <span>Size: ${size}</span><br/>
                    <span>Unit Price: $${unitPrice.toFixed(2)}</span>
                  </div>
                </td>
                <td style="text-align: center; vertical-align: middle;">${item.quantity}</td>
                <td style="text-align: right; vertical-align: middle;" class="font-mono">$${totalPrice.toFixed(2)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
      
      <div class="divider"></div>
      
      <div class="section-title">Price Summary</div>
      <div class="totals-section">
        <div class="totals-row">
          <span>Subtotal:</span>
          <span class="font-mono">$${subtotal.toFixed(2)}</span>
        </div>
        <div class="totals-row">
          <span>Coupon Code Used:</span>
          <span class="font-mono">${stats.couponCode}</span>
        </div>
        ${couponDetails?.auto_apply ? `
        <div class="totals-row" style="color: #16a34a; font-weight: bold;">
          <span>Discount Method:</span>
          <span>Automatic Campaign Applied</span>
        </div>
        ` : couponDetails ? `
        <div class="totals-row">
          <span>Discount Method:</span>
          <span>Manual Coupon Code Entry</span>
        </div>
        ` : ''}
        <div class="totals-row">
          <span>Discount Percentage:</span>
          <span class="font-mono">${stats.couponDiscountPercentage}</span>
        </div>
        <div class="totals-row">
          <span>Discount Amount:</span>
          <span class="font-mono">-$${(order.discount_amount_usd || 0).toFixed(2)}</span>
        </div>
        <div class="totals-row">
          <span>Delivery Fee:</span>
          <span class="font-mono">$${order.shipping_cost_usd.toFixed(2)}</span>
        </div>
        <div class="divider dashed" style="margin: 4px 0;"></div>
        <div class="totals-row grand-total">
          <span>Grand Total (USD):</span>
          <span class="font-mono" style="font-size: 13px; font-weight: bold;">$${order.total_amount_usd.toFixed(2)}</span>
        </div>
        <div class="totals-row grand-total">
          <span>Grand Total (IQD):</span>
          <span class="font-mono" style="font-size: 13px; font-weight: bold;">${iqdGrandTotal.toLocaleString()} IQD</span>
        </div>
        <div class="totals-row exchange-rate">
          <span>Exchange Rate Used:</span>
          <span class="font-mono">1 USD = ${order.exchange_rate_at_purchase} IQD</span>
        </div>
      </div>
      
      <div class="divider"></div>
      
      <div class="loyalty-container">
        <div class="loyalty-header">Halbzard Loyalty Club</div>
        <div class="loyalty-id">${stats.customerNumber}</div>
        <div class="loyalty-grid">
          <div class="loyalty-item">
            <span class="loyalty-label">Completed Orders</span>
            <span class="loyalty-value">${stats.completedOrdersCount}</span>
          </div>
          <div class="loyalty-item">
            <span class="loyalty-label">Lifetime Spending</span>
            <span class="loyalty-value">$${stats.lifetimeSpending}</span>
          </div>
          <div class="loyalty-item">
            <span class="loyalty-label">Total Saved</span>
            <span class="loyalty-value">$${stats.lifetimeSavings}</span>
          </div>
          <div class="loyalty-item">
            <span class="loyalty-label">Reward Points</span>
            <span class="loyalty-value" style="color: #000; font-weight: bold;">${stats.rewardPoints} pts</span>
          </div>
        </div>
      </div>
      
      <div class="divider dashed"></div>
      
      <div class="barcode-container">
        <img src="https://bwipjs-api.metafloor.com/?bcid=code128&text=${order.id.toUpperCase()}&scale=2&rotate=N" style="max-height: 42px; max-width: 180px;" alt="Barcode" />
        <div class="barcode-text">#${order.id.toUpperCase()}</div>
      </div>
      
      <div class="qr-container">
        <img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=https://www.halbzard.com/order/${order.id}" width="90" height="90" alt="QR Verification" />
        <div class="qr-text">Scan to Track Order</div>
      </div>
      
      <div class="divider"></div>
      
      <div class="center footer-section">
        <p class="thank-you-title">Thank you for shopping with Halbzard.</p>
        <p class="thank-you-subtitle">This is your <strong>${stats.thisOrderSequence} order</strong> with us.</p>
        
        <div class="footer-stats">
          <div>You have spent: <strong>$${stats.lifetimeSpending}</strong></div>
          <div>You have saved: <strong>$${stats.lifetimeSavings}</strong></div>
        </div>
        
        <p class="appreciate-msg">
          We truly appreciate your trust and support.<br/>
          We look forward to serving you again.
        </p>
        
        <div class="divider dashed" style="margin: 8px 0;"></div>
        
        <p class="contact-footer">
          Visit: <strong>www.halbzard.com</strong><br/>
          Phone: <strong>07511781674</strong>
        </p>
      </div>
      
      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
            setTimeout(function() { window.close(); }, 500);
          }, 400);
        }
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}

export function printShippingLabel(order: ExtendedOrder, language: 'en' | 'ku' = 'en') {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Shipping Label #${order.id.toUpperCase()}</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap');
        body {
          font-family: 'Inter', sans-serif;
          color: #000;
          margin: 0;
          padding: 10px;
          background: #fff;
          width: 100mm;
          height: 150mm;
          box-sizing: border-box;
          -webkit-print-color-adjust: exact;
        }
        .label-container {
          border: 3px solid #000;
          padding: 15px;
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          box-sizing: border-box;
        }
        .section-header {
          border-bottom: 2px solid #000;
          padding-bottom: 8px;
          margin-bottom: 10px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .brand-name {
          font-size: 16px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .carrier-tag {
          background: #000;
          color: #fff;
          font-weight: bold;
          font-size: 11px;
          padding: 3px 8px;
          text-transform: uppercase;
        }
        .to-block {
          flex-grow: 1;
        }
        .to-title {
          font-size: 10px;
          text-transform: uppercase;
          font-weight: bold;
          color: #555;
          margin-bottom: 3px;
        }
        .customer-name {
          font-size: 20px;
          font-weight: 800;
          margin-bottom: 5px;
          text-transform: uppercase;
        }
        .customer-phone {
          font-family: 'JetBrains Mono', monospace;
          font-size: 16px;
          font-weight: 700;
          margin-bottom: 8px;
        }
        .city-badge {
          background: #000;
          color: #fff;
          font-size: 22px;
          font-weight: 800;
          padding: 6px 12px;
          display: inline-block;
          margin-bottom: 8px;
          text-transform: uppercase;
        }
        .address-text {
          font-size: 13px;
          line-height: 1.4;
          font-weight: 500;
        }
        .footer-barcode {
          border-top: 2px solid #000;
          padding-top: 15px;
          text-align: center;
        }
        .order-ref {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          font-weight: 700;
          margin-top: 5px;
        }
        @media print {
          body {
            width: 100mm;
            height: 150mm;
            padding: 0;
            margin: 0;
          }
          .label-container {
            border: 2px solid #000;
          }
        }
      </style>
    </head>
    <body>
      <div class="label-container">
        <div>
          <div class="section-header" style="align-items: center;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <img src="${OFFICIAL_H_LOGO_BASE64}" alt="HALBZARD" class="official-logo-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline-block';" style="max-height: 42px; width: auto; object-fit: contain; display: block;" />
              <span class="brand-name logo-fallback" style="display: none;">Halbzard</span>
            </div>
            <span class="carrier-tag">Standard Delivery</span>
          </div>
          
          <div class="to-block">
            <div class="to-title">Deliver To:</div>
            <div class="customer-name">${order.customer_name}</div>
            <div class="customer-phone">${order.customer_phone}</div>
            
            <div style="margin: 10px 0;">
              <div class="city-badge">${order.customer_city}</div>
            </div>
            
            <div class="address-text">
              <strong>Gov:</strong> ${order.customer_governorate}<br/>
              <strong>Address:</strong> ${order.customer_address}
            </div>
          </div>
        </div>
        
        <div class="footer-barcode">
          <img src="https://bwipjs-api.metafloor.com/?bcid=code128&text=${order.id}&scale=2&rotate=N&includetext" style="max-height: 50px; max-width: 250px;" alt="Barcode" />
          <div class="order-ref">ORDER ID: #${order.id.toUpperCase()}</div>
        </div>
      </div>
      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
            setTimeout(function() { window.close(); }, 500);
          }, 400);
        }
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}

export function printPackingSlip(order: ExtendedOrder, language: 'en' | 'ku' = 'en') {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const items = order.items || [];

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Packing Slip #${order.id.toUpperCase()}</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@500;700&display=swap');
        body {
          font-family: 'Inter', sans-serif;
          color: #000;
          margin: 0;
          padding: 30px;
          background: #fff;
          -webkit-print-color-adjust: exact;
        }
        .slip-container {
          max-width: 800px;
          margin: 0 auto;
          border: 1px solid #ccc;
          padding: 30px;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2px solid #000;
          padding-bottom: 15px;
          margin-bottom: 25px;
        }
        .title {
          font-size: 20px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .details-grid {
          display: grid;
          grid-template-cols: 1fr 1fr;
          gap: 30px;
          margin-bottom: 30px;
          font-size: 13px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
        }
        th {
          background: #f0f0f0;
          border-bottom: 2px solid #000;
          padding: 10px;
          font-size: 11px;
          text-transform: uppercase;
          text-align: left;
        }
        td {
          border-bottom: 1px solid #e5e5e1;
          padding: 10px;
          font-size: 13px;
        }
        .qty-box {
          border: 2px solid #000;
          font-size: 16px;
          font-weight: bold;
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .checkbox-cell {
          width: 30px;
        }
        .checkbox-box {
          border: 1px solid #000;
          width: 18px;
          height: 18px;
        }
        @media print {
          body { padding: 0; }
          .slip-container { border: none; padding: 0; }
        }
      </style>
    </head>
    <body>
      <div class="slip-container">
        <div class="header" style="flex-direction: column; align-items: center; text-align: center; gap: 12px; border-bottom: 2px solid #000; padding-bottom: 20px; margin-bottom: 25px;">
          <div>
            <img src="${OFFICIAL_H_LOGO_BASE64}" alt="HALBZARD" class="official-logo-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" style="max-height: 65px; width: auto; object-fit: contain; margin: 0 auto; display: block;" />
            <div class="logo-fallback" style="display: none; font-size: 20px; font-weight: 800; text-transform: uppercase;">Halbzard Store</div>
            <div class="title" style="margin-top: 8px; font-size: 18px;">Packing Slip</div>
          </div>
          <div style="text-align: center;">
            <div style="font-family: 'JetBrains Mono', monospace; font-size: 13px; font-weight: 700;">#${order.id.toUpperCase()}</div>
            <div style="font-size: 11px; color: #555; margin-top: 3px;">Date: ${new Date(order.created_at).toLocaleDateString()}</div>
          </div>
        </div>
        
        <div class="details-grid">
          <div>
            <strong>Deliver To:</strong><br/>
            ${order.customer_name}<br/>
            ${order.customer_phone}<br/>
            ${order.customer_city}, ${order.customer_governorate}
          </div>
          <div>
            <strong>Special Delivery Notes:</strong><br/>
            <span style="font-style: italic; color: #444;">${order.delivery_notes || 'No notes provided.'}</span>
          </div>
        </div>
        
        <table>
          <thead>
            <tr>
              <th class="checkbox-cell">Packed</th>
              <th>Product Details</th>
              <th>Selected Size</th>
              <th>Selected Color</th>
              <th style="width: 80px; text-align: center;">Qty Ordered</th>
            </tr>
          </thead>
          <tbody>
            ${items.map(item => `
              <tr>
                <td class="checkbox-cell">
                  <div class="checkbox-box"></div>
                </td>
                <td>
                  <strong>${language === 'ku' ? item.product_name_ku : item.product_name_en}</strong>
                  <div style="font-size: 10px; color: #555; margin-top: 2px;">ID: ${item.product_id}</div>
                </td>
                <td style="font-weight: 600;">${item.selected_size || 'M'}</td>
                <td>
                  <div style="display: flex; align-items: center; gap: 5px;">
                    <span style="display: inline-block; width: 12px; height: 12px; border: 1px solid #ccc; background-color: ${item.selected_color || '#000'}"></span>
                    <span style="font-size: 11px; font-family: monospace;">${item.selected_color || '#000'}</span>
                  </div>
                </td>
                <td>
                  <div class="qty-box" style="margin: 0 auto;">${item.quantity}</div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        
        <div style="margin-top: 50px; border-top: 1px solid #ccc; padding-top: 20px; display: flex; justify-content: space-between; font-size: 12px; color: #555;">
          <span>Picker Initials: ___________</span>
          <span>Packer Initials: ___________</span>
        </div>
      </div>
      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
            setTimeout(function() { window.close(); }, 500);
          }, 400);
        }
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}

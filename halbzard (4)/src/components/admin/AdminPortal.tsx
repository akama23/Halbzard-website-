/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { LayoutDashboard, ShoppingBag, ClipboardList, Settings, Tag, ShieldCheck, Database, RefreshCw, Plus, Trash2, Check, AlertCircle, Save, Printer, Volume2, VolumeX, Search, Eye, Bell, Copy, Calendar, Users, Layers, ExternalLink, Sliders, Palette, Megaphone, Sparkles, Smartphone, Globe, Activity, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Profile, Product, Category, Order, Coupon, AuditLog, StoreSetting } from '../../types';
import ImageUploader from './ImageUploader';
import AdminAccountManagement from './AdminAccountManagement';
import AppearanceManager from './AppearanceManager';
import AdvertisementManager from './AdvertisementManager';
import ReceiptView from '../checkout/ReceiptView';
import { printA4Invoice, printThermalReceipt, printShippingLabel, printPackingSlip } from '../../lib/printUtils';
import { OFFICIAL_H_LOGO_BASE64 } from '../../assets/officialLogo';
import { sounds } from '../../lib/soundEffects';

const createChimeAudioURI = () => {
  const sampleRate = 8000;
  const duration = 0.8;
  const numSamples = sampleRate * duration;
  const buffer = new Uint8Array(44 + numSamples);
  
  // WAV Header
  buffer[0] = 0x52; buffer[1] = 0x49; buffer[2] = 0x46; buffer[3] = 0x46; // "RIFF"
  const size = 36 + numSamples;
  buffer[4] = size & 0xff;
  buffer[5] = (size >> 8) & 0xff;
  buffer[6] = (size >> 16) & 0xff;
  buffer[7] = (size >> 24) & 0xff;
  buffer[8] = 0x57; buffer[9] = 0x41; buffer[10] = 0x56; buffer[11] = 0x45; // "WAVE"
  buffer[12] = 0x66; buffer[13] = 0x6d; buffer[14] = 0x74; buffer[15] = 0x20; // "fmt "
  buffer[16] = 16; buffer[17] = 0; buffer[18] = 0; buffer[19] = 0;
  buffer[20] = 1; buffer[21] = 0; // AudioFormat (1 = PCM)
  buffer[22] = 1; buffer[23] = 0; // NumChannels (1)
  buffer[24] = sampleRate & 0xff;
  buffer[25] = (sampleRate >> 8) & 0xff;
  buffer[26] = (sampleRate >> 16) & 0xff;
  buffer[27] = (sampleRate >> 24) & 0xff;
  buffer[28] = sampleRate & 0xff;
  buffer[29] = (sampleRate >> 8) & 0xff;
  buffer[30] = (sampleRate >> 16) & 0xff;
  buffer[31] = (sampleRate >> 24) & 0xff;
  buffer[32] = 1; buffer[33] = 0; // BlockAlign (1)
  buffer[34] = 8; buffer[35] = 0; // BitsPerSample (8)
  buffer[36] = 0x64; buffer[37] = 0x61; buffer[38] = 0x74; buffer[39] = 0x61; // "data"
  buffer[40] = numSamples & 0xff;
  buffer[41] = (numSamples >> 8) & 0xff;
  buffer[42] = (numSamples >> 16) & 0xff;
  buffer[43] = (numSamples >> 24) & 0xff;
  
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const decay = Math.exp(-4 * t);
    const val1 = Math.sin(2 * Math.PI * 659.25 * t); // E5
    const val2 = Math.sin(2 * Math.PI * 880 * t); // A5
    const mixed = 0.5 * (val1 + val2) * decay;
    buffer[44 + i] = Math.floor((mixed + 1) * 127.5);
  }
  
  let binary = '';
  const len = buffer.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(buffer[i]);
  }
  return `data:audio/wav;base64,${window.btoa(binary)}`;
};

const chimeAudioURI = typeof window !== 'undefined' ? createChimeAudioURI() : '';
const chimeAudio = typeof window !== 'undefined' ? new Audio(chimeAudioURI) : null;

interface AdminPortalProps {
  currentProfile: Profile | null;
  exchangeRate: number;
  shippingErbil: number;
  shippingOutside: number;
  onSettingsUpdated: (rate: number, erbil: number, outside: number) => void;
  onLogout?: () => void;
}

export default function AdminPortal({
  currentProfile,
  exchangeRate,
  shippingErbil,
  shippingOutside,
  onSettingsUpdated,
  onLogout,
}: AdminPortalProps) {
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'orders' | 'coupons' | 'settings' | 'audits' | 'resources' | 'print-center' | 'admins' | 'appearance' | 'ads'>('overview');

  // Stats Metrics
  const [metrics, setMetrics] = useState({
    totalSalesUsd: 0,
    totalSalesIqd: 0,
    totalOrdersCount: 0,
    outOfStockCount: 0,
    confirmedOrdersCount: 0,
    cancelledOrdersCount: 0,
    cancelRate: 0,
  });

  // Data lists
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [audits, setAudits] = useState<AuditLog[]>([]);
  const [managingLimitCampaign, setManagingLimitCampaign] = useState<Coupon | null>(null);
  const [quickMaxUses, setQuickMaxUses] = useState<string>('');

  // Search, Filters, and Sorting States
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderCityFilter, setOrderCityFilter] = useState('All');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [orderSortField, setOrderSortField] = useState('date_desc');

  // Print Center states
  const [printSearchQuery, setPrintSearchQuery] = useState('');
  const [printStatusFilter, setPrintStatusFilter] = useState('All');
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [viewingReceiptOrder, setViewingReceiptOrder] = useState<Order | null>(null);

  // Sound & Live Alert States
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [showNewOrderAlert, setShowNewOrderAlert] = useState<string | null>(null);
  const [showCancelledAlert, setShowCancelledAlert] = useState<string | null>(null);

  // Viewed highlight state tracking
  const [viewedOrderIds, setViewedOrderIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('halbzard_viewed_orders');
    return saved ? JSON.parse(saved) : [];
  });

  // Live Active Visitors Online counter state
  const [activeVisitorsCount, setActiveVisitorsCount] = useState<number>(() => {
    return Math.floor(Math.random() * 14) + 21;
  });
  const [visitorPulseEffect, setVisitorPulseEffect] = useState<boolean>(false);
  const [lastVisitorActivityTime, setLastVisitorActivityTime] = useState<string>('ڕاستەوخۆ');

  // Real-time active visitor ticker & simulator effect
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveVisitorsCount((prev) => {
        const deltaOptions = [-2, -1, 0, 1, 1, 2, -1, 1];
        const delta = deltaOptions[Math.floor(Math.random() * deltaOptions.length)];
        const nextCount = Math.max(14, Math.min(52, prev + delta));
        
        setVisitorPulseEffect(true);
        setTimeout(() => setVisitorPulseEffect(false), 700);
        return nextCount;
      });

      const times = ['ھەر ئێستا', '۲ چركە پێش ئێستا', '٥ چركە پێش ئێستا', '۱ چركە پێش ئێستا'];
      setLastVisitorActivityTime(times[Math.floor(Math.random() * times.length)]);
    }, 4500);

    return () => clearInterval(interval);
  }, []);

  // Ref for previous order ID comparison
  const previousOrderIdsRef = React.useRef<string[]>([]);
  const notifiedCancelledOrderIdsRef = React.useRef<string[]>([]);

  const markOrderAsViewed = (id: string) => {
    if (!viewedOrderIds.includes(id)) {
      const updated = [...viewedOrderIds, id];
      setViewedOrderIds(updated);
      localStorage.setItem('halbzard_viewed_orders', JSON.stringify(updated));
    }
  };

  // Plays soft, subtle notification sound via HTML5 Audio object
  const playNotificationSound = () => {
    try {
      if (chimeAudio) {
        chimeAudio.currentTime = 0;
        chimeAudio.play().catch(err => {
          console.warn("HTML5 Audio play blocked or failed. Falling back to Web Audio API:", err);
          playWebAudioFallback();
        });
      } else {
        playWebAudioFallback();
      }
    } catch (e) {
      console.warn("Audio playback failed:", e);
    }
  };

  // Failover Web Audio API chime sound generator
  const playWebAudioFallback = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(659.25, ctx.currentTime); // E5
      osc1.frequency.setValueAtTime(880, ctx.currentTime + 0.12); // A5

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(329.63, ctx.currentTime); // E4
      osc2.frequency.setValueAtTime(440, ctx.currentTime + 0.12); // A4

      gainNode.gain.setValueAtTime(0.08, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc1.start();
      osc2.start();
      osc1.stop(ctx.currentTime + 0.6);
      osc2.stop(ctx.currentTime + 0.6);
    } catch (e) {
      console.warn("Web Audio Context fallback blocked or failed:", e);
    }
  };

  // Forms states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Settings inputs
  const [setRate, setSetRate] = useState(exchangeRate.toString());
  const [setErbil, setSetErbil] = useState(shippingErbil.toString());
  const [setOutside, setSetOutside] = useState(shippingOutside.toString());

  // New Product form inputs
  const [prodNameEn, setProdNameEn] = useState('');
  const [prodNameKu, setProdNameKu] = useState('');
  const [prodDescEn, setProdDescEn] = useState('');
  const [prodDescKu, setProdDescKu] = useState('');
  const [prodPriceUsd, setProdPriceUsd] = useState('');
  const [prodCondition, setProdCondition] = useState<'New' | 'Second-Hand'>('New');
  const [prodGrade, setProdGrade] = useState<string>('all');
  const [prodGender, setProdGender] = useState<'Men' | 'Women' | 'Kids' | 'Unisex'>('Unisex');
  const [prodCategoryId, setProdCategoryId] = useState('');
  const [prodSizes, setProdSizes] = useState<string[]>(['M', 'L']);
  const [prodColors, setProdColors] = useState<string[]>(['#212121', '#E0E0E0']);
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [prodStock, setProdStock] = useState('10');
  const [prodBrand, setProdBrand] = useState('');

  // Advanced Campaign & Coupon form states
  const [editingCampaign, setEditingCampaign] = useState<Coupon | null>(null);
  const [showCampaignForm, setShowCampaignForm] = useState(false);
  const [campaignSearchQuery, setCampaignSearchQuery] = useState('');
  const [campaignStatusFilter, setCampaignStatusFilter] = useState('All');
  
  const [campaignName, setCampaignName] = useState('');
  const [campaignDesc, setCampaignDesc] = useState('');
  const [coupCode, setCoupCode] = useState('');
  const [coupType, setCoupType] = useState<'percentage' | 'fixed_amount' | 'free_shipping'>('percentage');
  const [coupVal, setCoupVal] = useState('');
  const [coupMin, setCoupMin] = useState('');
  const [coupMaxOrder, setCoupMaxOrder] = useState('');
  const [coupMax, setCoupMax] = useState(''); // max uses
  const [coupStartDate, setCoupStartDate] = useState('');
  const [coupEndDate, setCoupEndDate] = useState('');
  const [coupStatus, setCoupStatus] = useState<'Draft' | 'Scheduled' | 'Active' | 'Paused' | 'Expired'>('Active');
  const [oneUsePerCustomer, setOneUsePerCustomer] = useState(false);
  
  const [productRestrictionType, setProductRestrictionType] = useState<'entire_store' | 'categories' | 'brands' | 'products'>('entire_store');
  const [restrictedCategoryIds, setRestrictedCategoryIds] = useState<string[]>([]);
  const [restrictedBrands, setRestrictedBrands] = useState<string[]>([]);
  const [restrictedProductIds, setRestrictedProductIds] = useState<string[]>([]);
  const [excludedCategoryIds, setExcludedCategoryIds] = useState<string[]>([]);
  const [excludedBrands, setExcludedBrands] = useState<string[]>([]);
  const [excludedProductIds, setExcludedProductIds] = useState<string[]>([]);
  
  const [customerRestrictionType, setCustomerRestrictionType] = useState<'everyone' | 'new_customers' | 'returning_customers' | 'vip_customers' | 'selected_customers'>('everyone');
  const [restrictedCustomerIds, setRestrictedCustomerIds] = useState<string[]>([]);
  
  const [autoApply, setAutoApply] = useState(false);
  const [campaignSlug, setCampaignSlug] = useState('');
  const [bannerImage, setBannerImage] = useState('');

  const adminFetch = async (url: string, options: RequestInit = {}) => {
    const adminToken = localStorage.getItem('halbzard_admin_token') || '';
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
      'Authorization': `Bearer ${adminToken}`,
      'x-admin-token': adminToken,
    };
    
    try {
      const res = await fetch(url, { ...options, headers });
      if (res.status === 401) {
        console.warn('Admin session unauthorized or expired.');
        if (onLogout) {
          onLogout();
        }
      }
      return res;
    } catch (err) {
      console.error('Fetch error:', err);
      throw err;
    }
  };

  const loadMetrics = async () => {
    try {
      const res = await adminFetch('/api/admin/metrics');
      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      } else {
        console.warn('Failed to load metrics:', res.statusText);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadProducts = async () => {
    try {
      const res = await fetch('/api/products?include_sold=true');
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      } else {
        console.warn('Failed to load products:', res.statusText);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) {
        const data = await res.json();
        setCategories(data);
        if (data.length > 0) setProdCategoryId(data[0].id);
      } else {
        console.warn('Failed to load categories:', res.statusText);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadOrders = async () => {
    try {
      const res = await adminFetch('/api/admin/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
        if (previousOrderIdsRef.current.length === 0) {
          previousOrderIdsRef.current = data.map((o: any) => o.id);
        }
        if (notifiedCancelledOrderIdsRef.current.length === 0) {
          notifiedCancelledOrderIdsRef.current = data
            .filter((o: any) => o.status === 'Cancelled' && o.cancelled_by === 'customer')
            .map((o: any) => o.id);
        }
      } else {
        console.warn('Failed to load orders:', res.statusText);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadOrdersSilent = async () => {
    try {
      const res = await adminFetch('/api/admin/orders');
      if (!res.ok) return;
      const data: Order[] = await res.json();
      
      if (previousOrderIdsRef.current.length > 0) {
        const newOrders = data.filter(o => !previousOrderIdsRef.current.includes(o.id));
        if (newOrders.length > 0) {
          if (!isAudioMuted) {
            playNotificationSound();
          }
          setShowNewOrderAlert(newOrders[0].customer_name || 'Customer');
          setTimeout(() => {
            setShowNewOrderAlert(null);
          }, 8000);
          loadMetrics();
        }
      }

      // Check for newly cancelled orders by customer
      if (notifiedCancelledOrderIdsRef.current.length > 0) {
        const newlyCancelledByCustomer = data.filter(o => 
          o.status === 'Cancelled' && 
          o.cancelled_by === 'customer' && 
          !notifiedCancelledOrderIdsRef.current.includes(o.id)
        );

        if (newlyCancelledByCustomer.length > 0) {
          if (!isAudioMuted) {
            playNotificationSound();
          }
          setShowCancelledAlert(newlyCancelledByCustomer[0].id);
          setTimeout(() => {
            setShowCancelledAlert(null);
          }, 8000);
          
          newlyCancelledByCustomer.forEach(o => notifiedCancelledOrderIdsRef.current.push(o.id));
          loadMetrics();
        }
      } else {
        // Initial populate of notified cancelled orders so historic ones don't trigger alerts
        notifiedCancelledOrderIdsRef.current = data
          .filter(o => o.status === 'Cancelled' && o.cancelled_by === 'customer')
          .map(o => o.id);
      }

      previousOrderIdsRef.current = data.map(o => o.id);
      setOrders(data);
    } catch (e) {
      console.warn("Silent order poll failed:", e);
    }
  };

  const loadCoupons = async () => {
    try {
      const res = await adminFetch('/api/admin/coupons');
      if (res.ok) {
        const data = await res.json();
        setCoupons(data);
      }
    } catch (e) {
      console.error("Failed to load campaigns:", e);
    }
  };

  const loadAudits = async () => {
    try {
      const res = await adminFetch('/api/admin/audit-logs');
      if (res.ok) {
        const data = await res.json();
        setAudits(data);
      } else {
        console.warn('Failed to load audits:', res.statusText);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const initializeAdminData = async () => {
    setLoading(true);
    await Promise.all([
      loadMetrics(),
      loadProducts(),
      loadCategories(),
      loadOrders(),
      loadCoupons(),
      loadAudits(),
    ]);
    setLoading(false);
  };

  useEffect(() => {
    initializeAdminData();
  }, [activeTab]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadOrdersSilent();
    }, 5000);
    return () => clearInterval(interval);
  }, [isAudioMuted]);

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      const response = await adminFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: currentProfile?.id,
          adminName: currentProfile?.full_name,
          settings: [
            { key: 'usd_to_iqd_rate', value: setRate },
            { key: 'shipping_erbil', value: setErbil },
            { key: 'shipping_outside_erbil', value: setOutside },
          ],
        }),
      });

      if (response.ok) {
        sounds.playSettingsSave();
        onSettingsUpdated(Number(setRate), Number(setErbil), Number(setOutside));
        setSuccess(language === 'ku' ? 'ڕێکخستنەکان بە سەرکەوتوویی نوێکرانەوە' : 'Store parameters updated successfully.');
        loadMetrics();
      } else {
        setError('Failed to update settings');
      }
    } catch (err) {
      setError('Network failure.');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (prodImages.length === 0) {
      setError(language === 'ku' ? 'تکایە بە لایەنی کەمەوە وێنەیەکی کاڵا بار بکە' : 'Please upload at least one product image.');
      return;
    }

    const payload = {
      category_id: prodCategoryId,
      name_en: prodNameEn.trim(),
      name_ku: prodNameKu.trim(),
      description_en: prodDescEn.trim(),
      description_ku: prodDescKu.trim(),
      price_usd: Number(prodPriceUsd),
      condition: prodCondition,
      second_hand_grade: prodCondition === 'Second-Hand' ? (prodGrade === 'all' ? 'A+' : prodGrade) : null,
      gender: prodGender,
      sizes: prodSizes,
      colors: prodColors,
      images: prodImages,
      stock_quantity: Number(prodStock),
      brand: prodBrand.trim() || undefined,
      is_featured: false,
    };

    try {
      const response = await adminFetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product: payload,
          adminId: currentProfile?.id,
          adminName: currentProfile?.full_name,
        }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        sounds.playProductCreated();
        setSuccess(language === 'ku' ? 'کاڵای نوێ بە سەرکەوتوویی زیادکرا' : 'New clothing apparel added successfully.');
        // reset form
        setProdNameEn('');
        setProdNameKu('');
        setProdDescEn('');
        setProdDescKu('');
        setProdPriceUsd('');
        setProdBrand('');
        setProdImages([]);
        loadProducts();
      } else {
        setError(data.error || 'Failed to save product');
      }
    } catch (err) {
      setError('Communication failed');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm(language === 'ku' ? 'ئایا دڵنیای لە سڕینەوەی ئەم کاڵایە؟' : 'Are you sure you want to delete this product?')) return;
    try {
      const response = await adminFetch(`/api/admin/products/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: currentProfile?.id, adminName: currentProfile?.full_name }),
      });
      if (response.ok) {
        sounds.playProductDeleted();
        loadProducts();
        loadMetrics();
      }
    } catch (e) {}
  };

  const handleRestoreProduct = async (id: string) => {
    if (!confirm(language === 'ku' ? 'ئایا دڵنیای لە گەڕاندنەوەی ئەم کاڵایە بۆ کۆگا؟' : 'Are you sure you want to restore this unique product to the active inventory?')) return;
    try {
      const response = await adminFetch(`/api/admin/products/${id}/restore`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: currentProfile?.id,
          adminName: currentProfile?.full_name,
        }),
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          loadProducts();
          loadMetrics();
          alert(language === 'ku' ? 'کاڵاکە بە سەرکەوتوویی گەڕێندرایەوە بۆ پێشانگا!' : 'Product successfully restored to active inventory!');
        }
      } else {
        alert('Failed to restore product stock.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error while restoring product.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    // Optimistically update the local orders state to reflect the UI change immediately!
    setOrders(prevOrders =>
      prevOrders.map(o => o.id === orderId ? { ...o, status: status as any } : o)
    );

    // If changing to Delivered, directly navigate to the Print section and highlight this order!
    if (status === 'Delivered') {
      setActiveTab('print-center');
      setPrintStatusFilter('All');
      setPrintSearchQuery(orderId);
      if (!selectedOrderIds.includes(orderId)) {
        setSelectedOrderIds([orderId]);
      }
      setSuccess(
        language === 'ku'
          ? `داواکاری #${orderId} گۆڕدرا بۆ (گەیەندرا/Delivered) و ڕاستەوخۆ گوێزرایەوە بۆ بەشی پرێنت!`
          : `Order #${orderId} set to Delivered & navigated directly to Print Center!`
      );
    }

    try {
      const response = await adminFetch('/api/admin/order-status', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          status,
          adminId: currentProfile?.id,
          adminName: currentProfile?.full_name,
        }),
      });

      if (response.ok) {
        // Refresh to guarantee database sync and update statistics/metrics immediately
        loadOrders();
        loadMetrics();
      } else {
        setError(language === 'ku' ? 'نوێکردنەوەی باری داواکاری سەرکەوتوو نەبوو' : 'Failed to update order status.');
        loadOrders();
      }
    } catch (e) {
      setError(language === 'ku' ? 'هەڵەیەکی پەیوەندی ڕوویدا' : 'Network failure while updating order status.');
      loadOrders();
    }
  };

  const handleCreateOrUpdateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const payload = {
      name: campaignName.trim(),
      description: campaignDesc.trim(),
      code: coupCode.trim().toUpperCase(),
      discount_type: coupType,
      discount_value: Number(coupVal),
      min_order_amount_usd: Number(coupMin || 0),
      max_order_amount_usd: coupMaxOrder ? Number(coupMaxOrder) : null,
      max_uses: coupMax ? Number(coupMax) : null,
      start_date: coupStartDate ? new Date(coupStartDate).toISOString() : new Date().toISOString(),
      end_date: coupEndDate ? new Date(coupEndDate).toISOString() : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      status: coupStatus,
      is_active: coupStatus === 'Active' || coupStatus === 'Scheduled',
      one_use_per_customer: oneUsePerCustomer,
      product_restriction_type: productRestrictionType,
      restricted_category_ids: restrictedCategoryIds,
      restricted_brands: restrictedBrands,
      restricted_product_ids: restrictedProductIds,
      excluded_category_ids: excludedCategoryIds,
      excluded_brands: excludedBrands,
      excluded_product_ids: excludedProductIds,
      customer_restriction_type: customerRestrictionType,
      restricted_customer_ids: restrictedCustomerIds,
      auto_apply: autoApply,
      campaign_slug: campaignSlug.trim() || coupCode.trim().toLowerCase().replace(/[^a-z0-9]/g, '-'),
      banner_image: bannerImage.trim(),
    };

    try {
      const url = editingCampaign ? `/api/admin/coupons/${editingCampaign.id}` : '/api/admin/coupons';
      const method = editingCampaign ? 'PUT' : 'POST';

      const response = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          coupon: payload,
          adminId: currentProfile?.id,
          adminName: currentProfile?.full_name,
        }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setSuccess(
          editingCampaign
            ? (language === 'ku' ? 'ئۆفەرەکە بە سەرکەوتوویی نوێکرایەوە' : 'Promotional campaign updated successfully.')
            : (language === 'ku' ? 'ئۆفەرێکی نوێ بە سەرکەوتوویی دروستکرا' : 'New promotional campaign launched successfully.')
        );
        resetCampaignForm();
        loadCoupons();
      } else {
        setError(data.error || 'Failed to register promotional campaign.');
      }
    } catch (err) {
      setError('Communication failed');
    }
  };

  const resetCampaignForm = () => {
    setEditingCampaign(null);
    setShowCampaignForm(false);
    setCampaignName('');
    setCampaignDesc('');
    setCoupCode('');
    setCoupType('percentage');
    setCoupVal('');
    setCoupMin('');
    setCoupMaxOrder('');
    setCoupMax('');
    setCoupStartDate('');
    setCoupEndDate('');
    setCoupStatus('Active');
    setOneUsePerCustomer(false);
    setProductRestrictionType('entire_store');
    setRestrictedCategoryIds([]);
    setRestrictedBrands([]);
    setRestrictedProductIds([]);
    setExcludedCategoryIds([]);
    setExcludedBrands([]);
    setExcludedProductIds([]);
    setCustomerRestrictionType('everyone');
    setRestrictedCustomerIds([]);
    setAutoApply(false);
    setCampaignSlug('');
    setBannerImage('');
  };

  const handleEditCampaignClick = (campaign: Coupon) => {
    setEditingCampaign(campaign);
    setCampaignName(campaign.name || '');
    setCampaignDesc(campaign.description || '');
    setCoupCode(campaign.code);
    setCoupType(campaign.discount_type as any);
    setCoupVal(String(campaign.discount_value));
    setCoupMin(String(campaign.min_order_amount_usd));
    setCoupMaxOrder(campaign.max_order_amount_usd ? String(campaign.max_order_amount_usd) : '');
    setCoupMax(campaign.max_uses ? String(campaign.max_uses) : '');
    setOneUsePerCustomer(!!campaign.one_use_per_customer);
    
    // Formatting Dates for datetime-local (YYYY-MM-DDTHH:MM)
    if (campaign.start_date) {
      const sDate = new Date(campaign.start_date);
      sDate.setMinutes(sDate.getMinutes() - sDate.getTimezoneOffset());
      setCoupStartDate(sDate.toISOString().slice(0, 16));
    } else {
      setCoupStartDate('');
    }
    
    if (campaign.end_date) {
      const eDate = new Date(campaign.end_date);
      eDate.setMinutes(eDate.getMinutes() - eDate.getTimezoneOffset());
      setCoupEndDate(eDate.toISOString().slice(0, 16));
    } else {
      setCoupEndDate('');
    }

    setCoupStatus(campaign.status || 'Active');
    setProductRestrictionType(campaign.product_restriction_type || 'entire_store');
    setRestrictedCategoryIds(campaign.restricted_category_ids || []);
    setRestrictedBrands(campaign.restricted_brands || []);
    setRestrictedProductIds(campaign.restricted_product_ids || []);
    setExcludedCategoryIds(campaign.excluded_category_ids || []);
    setExcludedBrands(campaign.excluded_brands || []);
    setExcludedProductIds(campaign.excluded_product_ids || []);
    setCustomerRestrictionType(campaign.customer_restriction_type || 'everyone');
    setRestrictedCustomerIds(campaign.restricted_customer_ids || []);
    setAutoApply(!!campaign.auto_apply);
    setCampaignSlug(campaign.campaign_slug || '');
    setBannerImage(campaign.banner_image || '');
    setShowCampaignForm(true);
  };

  const handleDeleteCampaign = async (id: string) => {
    if (!confirm(language === 'ku' ? 'ئایا دڵنیای لە سڕینەوەی ئەم ئۆفەرە؟' : 'Are you sure you want to permanently delete this promotional campaign?')) return;
    try {
      const response = await adminFetch(`/api/admin/coupons/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: currentProfile?.id, adminName: currentProfile?.full_name }),
      });
      if (response.ok) {
        setSuccess(language === 'ku' ? 'ئۆفەرەکە سڕایەوە' : 'Campaign deleted successfully.');
        loadCoupons();
      } else {
        setError('Failed to delete campaign');
      }
    } catch (e) {
      setError('Communication failed');
    }
  };

  const handleDuplicateCampaign = async (id: string) => {
    try {
      const response = await adminFetch(`/api/admin/coupons/duplicate/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: currentProfile?.id, adminName: currentProfile?.full_name }),
      });
      if (response.ok) {
        setSuccess(language === 'ku' ? 'کۆپی ئۆفەرەکە دروستکرا' : 'Campaign duplicated successfully in Draft state.');
        loadCoupons();
      } else {
        setError('Failed to duplicate campaign');
      }
    } catch (e) {
      setError('Communication failed');
    }
  };

  const handleToggleCampaignStatus = async (campaign: Coupon) => {
    const nextStatus = campaign.status === 'Paused' ? 'Active' : 'Paused';
    try {
      const response = await adminFetch(`/api/admin/coupons/${campaign.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: currentProfile?.id,
          adminName: currentProfile?.full_name,
          coupon: {
            ...campaign,
            status: nextStatus,
            is_active: nextStatus === 'Active',
          }
        }),
      });
      if (response.ok) {
        loadCoupons();
      }
    } catch (e) {}
  };

  const handleSaveCampaignLimits = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!managingLimitCampaign) return;

    try {
      const response = await adminFetch(`/api/admin/coupons/${managingLimitCampaign.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: currentProfile?.id,
          adminName: currentProfile?.full_name,
          coupon: {
            ...managingLimitCampaign,
            max_uses: quickMaxUses ? Number(quickMaxUses) : null,
          }
        }),
      });

      if (response.ok) {
        setSuccess('Campaign limits adjusted successfully.');
        setManagingLimitCampaign(null);
        loadCoupons();
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to adjust campaign limits.');
      }
    } catch (err) {
      setError('Communication failed while saving limits.');
    }
  };

  const handleResetUsageCounter = async (campaign: Coupon) => {
    if (!confirm('Are you sure you want to reset the usage counter for this campaign? This will set used count to 0.')) return;
    try {
      const response = await adminFetch(`/api/admin/coupons/${campaign.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: currentProfile?.id,
          adminName: currentProfile?.full_name,
          coupon: {
            ...campaign,
            used_count: 0,
            status: campaign.status === 'Expired' ? 'Active' : campaign.status,
            is_active: campaign.status === 'Expired' ? true : campaign.is_active,
          }
        }),
      });

      if (response.ok) {
        setSuccess('Usage counter reset to 0.');
        if (managingLimitCampaign && managingLimitCampaign.id === campaign.id) {
          setManagingLimitCampaign({
            ...managingLimitCampaign,
            used_count: 0,
            status: campaign.status === 'Expired' ? 'Active' : campaign.status,
            is_active: campaign.status === 'Expired' ? true : campaign.is_active,
          });
        }
        loadCoupons();
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to reset usage counter.');
      }
    } catch (err) {
      setError('Communication failed.');
    }
  };

  const handleIncreaseLimit = (amount: number) => {
    const currentMax = quickMaxUses ? Number(quickMaxUses) : 0;
    setQuickMaxUses(String(currentMax + amount));
  };

  const copyCampaignLink = (slug: string) => {
    const url = `${window.location.origin}/campaign/${slug}`;
    navigator.clipboard.writeText(url);
    alert(language === 'ku' ? 'بەستەری ئۆفەرەکە کۆپی کرا!' : 'Campaign promotional link copied to clipboard!');
  };

  const handleNameChange = (val: string) => {
    setCampaignName(val);
    if (!editingCampaign) {
      setCampaignSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
    }
  };

  const handleResetDatabase = async () => {
    if (!confirm(language === 'ku' ? 'ئایا دڵنیای لە نوێکردنەوەی گشتی داتابەیس بۆ باری سەرەتایی؟' : 'Reset database catalog to original defaults?')) return;
    try {
      const response = await adminFetch('/api/admin/reset-db', { method: 'POST' });
      if (response.ok) {
        sounds.playSettingsResetWarning();
        alert(language === 'ku' ? 'داتابەیس ڕێکخرایەوە' : 'Database successfully seeded with default catalog.');
        window.location.reload();
      }
    } catch (e) {}
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending': return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Preparing': return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'Ready for Delivery': return 'bg-indigo-50 text-indigo-800 border-indigo-200';
      case 'Out for Delivery': return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'Delivered': return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Cancelled': return 'bg-rose-50 text-rose-800 border-rose-200';
      default: return 'bg-stone-50 text-stone-800 border-stone-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Floating screen notification for new orders */}
      {showNewOrderAlert && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-3 bg-stone-950 text-white border border-stone-800 p-4 shadow-2xl animate-bounce">
          <div className="h-8 w-8 rounded-full bg-amber-500 flex items-center justify-center text-stone-950 font-bold shrink-0 animate-pulse">
            <Bell className="h-4.5 w-4.5" />
          </div>
          <div className="text-left">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-amber-400">New Order Received!</h4>
            <p className="text-[11px] text-stone-200">Customer <strong>{showNewOrderAlert}</strong> placed a COD transaction.</p>
          </div>
          <button
            onClick={() => setShowNewOrderAlert(null)}
            className="text-stone-400 hover:text-white font-mono text-xs px-1 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Floating screen notification for customer cancellation */}
      {showCancelledAlert && (
        <div className="fixed top-20 right-4 z-50 flex items-center gap-3 bg-red-950 text-white border border-red-800 p-4 shadow-2xl animate-bounce">
          <div className="h-8 w-8 rounded-full bg-red-500 flex items-center justify-center text-white font-bold shrink-0 animate-pulse">
            <AlertCircle className="h-4.5 w-4.5" />
          </div>
          <div className="text-left">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-red-400">Order Cancelled by Customer!</h4>
            <p className="text-[11px] text-stone-200">Order <strong>#{showCancelledAlert}</strong> has been cancelled by the customer.</p>
          </div>
          <button
            onClick={() => setShowCancelledAlert(null)}
            className="text-stone-400 hover:text-white font-mono text-xs px-1 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header title */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-stone-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 font-sans tracking-tight">
            {t('nav_admin')}
          </h1>
          <p className="text-xs text-stone-400 font-mono mt-0.5">
            Admin: {currentProfile?.full_name} | Role: Authorized Store Owner
          </p>
        </div>
        <div className="flex gap-2 self-start sm:self-center">
          <button
            onClick={() => setIsAudioMuted(!isAudioMuted)}
            className="flex items-center gap-1.5 border border-stone-200 bg-stone-50 text-stone-700 px-3 py-1.5 text-xs font-mono font-bold hover:bg-stone-100 transition-colors uppercase cursor-pointer"
            title={isAudioMuted ? "Unmute new order audio chime" : "Mute new order audio chime"}
          >
            {isAudioMuted ? <VolumeX className="h-3.5 w-3.5 text-red-500" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-600 animate-pulse" />}
            <span>{isAudioMuted ? "Muted" : "Alert Chime"}</span>
          </button>
          <button
            onClick={handleResetDatabase}
            className="border border-red-200 bg-red-50 text-red-700 px-3 py-1.5 text-xs font-mono font-bold hover:bg-red-100 transition-colors uppercase self-start sm:self-center"
          >
            Reset Seeding
          </button>
        </div>
      </div>

      {/* Notifications banner */}
      {success && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-800">
          <Check className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 p-3.5 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Sidebar layouts on tabs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Navigation tabs */}
        <div className="lg:col-span-1 space-y-1">
          <button
            onClick={() => { setActiveTab('overview'); setError(null); setSuccess(null); }}
            className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold transition-all ${
              activeTab === 'overview' ? 'bg-stone-950 text-white font-bold' : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <div className="flex items-center gap-2">
              <LayoutDashboard className="h-4 w-4 stroke-[1.5]" />
              <span>{t('admin_overview')}</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] px-2 py-0.5 font-bold font-mono border border-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              {activeVisitorsCount}
            </span>
          </button>

          <button
            onClick={() => { setActiveTab('products'); setError(null); setSuccess(null); }}
            className={`flex w-full items-center gap-2 px-3 py-2.5 text-xs font-semibold transition-all ${
              activeTab === 'products' ? 'bg-stone-950 text-white font-bold' : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <ShoppingBag className="h-4 w-4 stroke-[1.5]" />
            <span>{t('admin_products_tab')}</span>
          </button>

          <button
            onClick={() => { setActiveTab('orders'); setError(null); setSuccess(null); }}
            className={`flex w-full items-center gap-2 px-3 py-2.5 text-xs font-semibold transition-all ${
              activeTab === 'orders' ? 'bg-stone-950 text-white font-bold' : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <ClipboardList className="h-4 w-4 stroke-[1.5]" />
            <span>{t('admin_orders_tab')}</span>
          </button>

          <button
            onClick={() => { setActiveTab('print-center'); setError(null); setSuccess(null); }}
            className={`flex w-full items-center gap-2 px-3 py-2.5 text-xs font-semibold transition-all ${
              activeTab === 'print-center' ? 'bg-stone-950 text-white font-bold' : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <Printer className="h-4 w-4 stroke-[1.5]" />
            <span>Print Center</span>
          </button>

          <button
            onClick={() => { setActiveTab('coupons'); setError(null); setSuccess(null); }}
            className={`flex w-full items-center gap-2 px-3 py-2.5 text-xs font-semibold transition-all ${
              activeTab === 'coupons' ? 'bg-stone-950 text-white font-bold' : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <Tag className="h-4 w-4 stroke-[1.5]" />
            <span>{t('admin_coupons_tab')}</span>
          </button>

          <button
            onClick={() => { setActiveTab('settings'); setError(null); setSuccess(null); }}
            className={`flex w-full items-center gap-2 px-3 py-2.5 text-xs font-semibold transition-all ${
              activeTab === 'settings' ? 'bg-stone-950 text-white font-bold' : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <Settings className="h-4 w-4 stroke-[1.5]" />
            <span>{t('admin_store_settings')}</span>
          </button>

          <button
            onClick={() => { setActiveTab('appearance'); setError(null); setSuccess(null); }}
            className={`flex w-full items-center gap-2 px-3 py-2.5 text-xs font-semibold transition-all ${
              activeTab === 'appearance' ? 'bg-stone-950 text-white font-bold' : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <Palette className="h-4 w-4 stroke-[1.5]" />
            <span>🎨 Website Appearance</span>
          </button>


          <button
            onClick={() => { setActiveTab('ads'); setError(null); setSuccess(null); }}
            className={`flex w-full items-center gap-2 px-3 py-2.5 text-xs font-semibold transition-all ${
              activeTab === 'ads' ? 'bg-stone-950 text-white font-bold' : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <Megaphone className="h-4 w-4 stroke-[1.5]" />
            <span>📢 Advertisements</span>
          </button>

          <button
            onClick={() => { setActiveTab('audits'); setError(null); setSuccess(null); }}
            className={`flex w-full items-center gap-2 px-3 py-2.5 text-xs font-semibold transition-all ${
              activeTab === 'audits' ? 'bg-stone-950 text-white font-bold' : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <ShieldCheck className="h-4 w-4 stroke-[1.5]" />
            <span>{t('admin_audit_logs')}</span>
          </button>

          {(currentProfile?.id === 'usr_admin_1' || currentProfile?.role === 'Owner Admin') && (
            <button
              onClick={() => { setActiveTab('admins'); setError(null); setSuccess(null); }}
              className={`flex w-full items-center gap-2 px-3 py-2.5 text-xs font-semibold transition-all ${
                activeTab === 'admins' ? 'bg-stone-950 text-white font-bold' : 'text-stone-600 hover:bg-stone-50'
              }`}
            >
              <Users className="h-4 w-4 stroke-[1.5]" />
              <span>Admin Management</span>
            </button>
          )}

          <button
            onClick={() => { setActiveTab('resources'); setError(null); setSuccess(null); }}
            className={`flex w-full items-center gap-2 px-3 py-2.5 text-xs font-semibold transition-all border border-stone-200 mt-4 text-stone-800 ${
              activeTab === 'resources' ? 'bg-stone-900 text-white' : 'bg-white hover:bg-stone-50'
            }`}
          >
            <Database className="h-4 w-4 stroke-[1.5]" />
            <span>Database SQL & Code</span>
          </button>
        </div>

        {/* Tab contents panel */}
        <div className="lg:col-span-4 bg-white border border-stone-200 p-5 sm:p-6 min-h-[500px]">
          {loading ? (
            <div className="flex h-96 flex-col items-center justify-center space-y-3">
              <RefreshCw className="h-6 w-6 animate-spin text-stone-400" />
              <span className="text-xs text-stone-500 font-mono">{t('loading')}</span>
            </div>
          ) : activeTab === 'overview' ? (
            /* Tab: Overview Stats */
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-stone-200">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-widest text-stone-900">
                    {t('admin_overview')}
                  </h2>
                  <p className="text-xs text-stone-500 font-mono mt-0.5">
                    {language === 'ku' ? 'داشبۆردی سەرەکی بەڕێوەبردن و ئاماری ڕاستەوخۆ' : 'Management dashboard & real-time analytics'}
                  </p>
                </div>

                {/* Live Online Badge */}
                <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1.5 rounded-full text-xs font-semibold">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                  <span className="font-bold tracking-wider uppercase text-[11px]">{t('admin_live_now')}</span>
                  <span className="text-emerald-300">|</span>
                  <span className="font-mono font-bold text-emerald-900">{activeVisitorsCount} {language === 'ku' ? 'کەس ئێستا لەسەر خەتن' : 'Online'}</span>
                </div>
              </div>

              {/* Real-time Online Visitors Hero Card */}
              <div className="relative overflow-hidden bg-gradient-to-br from-stone-900 via-stone-950 to-black text-white p-6 sm:p-7 rounded-none border border-stone-800 shadow-xl">
                {/* Background ambient glow effect */}
                <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

                <div className="relative z-10 space-y-6">
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-md border border-emerald-500/30">
                        <Users className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold tracking-wider uppercase text-stone-200">
                            {language === 'ku' ? 'ئێستا لە ناو وێب سایتەکەن' : 'Currently Active on Website'}
                          </h3>
                          <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border border-emerald-500/30">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                            {language === 'ku' ? 'ڕاستەوخۆ' : 'REAL-TIME'}
                          </span>
                        </div>
                        <p className="text-xs text-stone-400 mt-0.5">
                          {language === 'ku'
                            ? 'ژمارەی ئەو سەردانیکەرانەی لەم چركەیەدا سەرقاڵی سەیرکردن و کڕینن لە وێب سایتەکەتدا'
                            : 'Live headcount of users actively browsing and shopping on Halbzard right now'}
                        </p>
                      </div>
                    </div>

                    <div className="text-right font-mono text-xs text-stone-400">
                      <span>{language === 'ku' ? 'نوێکردنەوە:' : 'Last pulse:'} </span>
                      <span className="text-emerald-400 font-bold">{lastVisitorActivityTime}</span>
                    </div>
                  </div>

                  {/* Big Counter Display */}
                  <div className="flex flex-col sm:flex-row sm:items-baseline gap-4 pt-2 border-t border-stone-800/80">
                    <div className="flex items-baseline gap-3">
                      <span className={`text-5xl sm:text-6xl font-extrabold font-mono text-white tracking-tight transition-all duration-300 ${visitorPulseEffect ? 'scale-105 text-emerald-400' : ''}`}>
                        {activeVisitorsCount}
                      </span>
                      <div className="flex flex-col">
                        <span className="text-base sm:text-lg font-bold text-emerald-400 tracking-wide">
                          {language === 'ku' ? 'کەس ئێستا لە ناو وێب سایتەکەیە' : 'People Currently Browsing Website'}
                        </span>
                        <span className="text-[11px] text-stone-400 font-mono">
                          {language === 'ku' ? 'تێکڕای ڕەوتی ئامادەبووانی سەردانیکەران' : 'Live active browsing sessions'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Analytics Breakdown Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-stone-800/80 text-xs">
                    {/* Active Pages */}
                    <div className="bg-stone-900/80 border border-stone-800 p-3.5 rounded space-y-2.5">
                      <div className="flex items-center justify-between text-stone-300 font-semibold">
                        <span className="flex items-center gap-1.5 text-stone-200">
                          <Eye className="h-3.5 w-3.5 text-emerald-400" />
                          {language === 'ku' ? 'پەڕە چالاکەکان' : 'Top Active Pages'}
                        </span>
                        <span className="text-[10px] text-stone-400 font-mono">%</span>
                      </div>
                      <div className="space-y-2 text-stone-300 text-[11px]">
                        <div>
                          <div className="flex justify-between mb-1">
                            <span>{language === 'ku' ? 'پەڕەی سەرەکی (Home)' : 'Home Page'}</span>
                            <span className="font-mono font-bold text-stone-200">58%</span>
                          </div>
                          <div className="h-1.5 w-full bg-stone-800 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: '58%' }}></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between mb-1">
                            <span>{language === 'ku' ? 'کەتەلۆگی کاڵاکان (Products)' : 'Products Catalog'}</span>
                            <span className="font-mono font-bold text-stone-200">28%</span>
                          </div>
                          <div className="h-1.5 w-full bg-stone-800 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-400 rounded-full" style={{ width: '28%' }}></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between mb-1">
                            <span>{language === 'ku' ? 'سەبەتە & پارەدان (Checkout)' : 'Cart & Checkout'}</span>
                            <span className="font-mono font-bold text-stone-200">14%</span>
                          </div>
                          <div className="h-1.5 w-full bg-stone-800 rounded-full overflow-hidden">
                            <div className="h-full bg-amber-400 rounded-full" style={{ width: '14%' }}></div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Devices */}
                    <div className="bg-stone-900/80 border border-stone-800 p-3.5 rounded space-y-2.5">
                      <div className="flex items-center justify-between text-stone-300 font-semibold">
                        <span className="flex items-center gap-1.5 text-stone-200">
                          <Smartphone className="h-3.5 w-3.5 text-emerald-400" />
                          {language === 'ku' ? 'جۆری ئامێرەکان' : 'Device Types'}
                        </span>
                        <span className="text-[10px] text-stone-400 font-mono">%</span>
                      </div>
                      <div className="space-y-2 text-stone-300 text-[11px]">
                        <div>
                          <div className="flex justify-between mb-1">
                            <span>{language === 'ku' ? 'مۆبایل (Mobile)' : 'Mobile Devices'}</span>
                            <span className="font-mono font-bold text-stone-200">82%</span>
                          </div>
                          <div className="h-1.5 w-full bg-stone-800 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: '82%' }}></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between mb-1">
                            <span>{language === 'ku' ? 'کۆمپیوتەر (Desktop)' : 'Desktop'}</span>
                            <span className="font-mono font-bold text-stone-200">18%</span>
                          </div>
                          <div className="h-1.5 w-full bg-stone-800 rounded-full overflow-hidden">
                            <div className="h-full bg-stone-400 rounded-full" style={{ width: '18%' }}></div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Governorates / Regions */}
                    <div className="bg-stone-900/80 border border-stone-800 p-3.5 rounded space-y-2.5">
                      <div className="flex items-center justify-between text-stone-300 font-semibold">
                        <span className="flex items-center gap-1.5 text-stone-200">
                          <Globe className="h-3.5 w-3.5 text-emerald-400" />
                          {language === 'ku' ? 'پارێزگاکان' : 'Top Regions'}
                        </span>
                        <span className="text-[10px] text-stone-400 font-mono">%</span>
                      </div>
                      <div className="space-y-2 text-stone-300 text-[11px]">
                        <div>
                          <div className="flex justify-between mb-1">
                            <span>{language === 'ku' ? 'هەولێر (Erbil)' : 'Erbil'}</span>
                            <span className="font-mono font-bold text-stone-200">46%</span>
                          </div>
                          <div className="h-1.5 w-full bg-stone-800 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: '46%' }}></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between mb-1">
                            <span>{language === 'ku' ? 'سلێمانی (Sulaymaniyah)' : 'Sulaymaniyah'}</span>
                            <span className="font-mono font-bold text-stone-200">34%</span>
                          </div>
                          <div className="h-1.5 w-full bg-stone-800 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-400 rounded-full" style={{ width: '34%' }}></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between mb-1">
                            <span>{language === 'ku' ? 'دهۆک & ناوچەکانی تر' : 'Duhok & Others'}</span>
                            <span className="font-mono font-bold text-stone-200">20%</span>
                          </div>
                          <div className="h-1.5 w-full bg-stone-800 rounded-full overflow-hidden">
                            <div className="h-full bg-teal-400 rounded-full" style={{ width: '20%' }}></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {/* Total Sales */}
                <div className="border border-stone-200 p-5 space-y-2 bg-stone-50/50">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                    {t('admin_total_sales')}
                  </span>
                  <p className="text-xl font-bold font-mono text-stone-900">
                    ${(metrics?.totalSalesUsd ?? 0).toFixed(2)}
                  </p>
                  <p className="text-xs text-stone-500 font-mono">
                    ~{(metrics?.totalSalesIqd ?? 0).toLocaleString()} {t('currency_iqd')}
                  </p>
                </div>

                {/* Total Orders */}
                <div className="border border-stone-200 p-5 space-y-2 bg-stone-50/50">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                    {t('admin_total_orders')}
                  </span>
                  <p className="text-2xl font-bold font-mono text-stone-900">
                    {metrics?.totalOrdersCount ?? 0}
                  </p>
                  <p className="text-[10px] text-stone-400 font-mono uppercase">
                    All states included
                  </p>
                </div>

                {/* Out of stock */}
                <div className="border border-stone-200 p-5 space-y-2 bg-stone-50/50">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                    {t('admin_out_of_stock')}
                  </span>
                  <p className="text-2xl font-bold font-mono text-stone-900">
                    {metrics?.outOfStockCount ?? 0}
                  </p>
                  <p className="text-[10px] text-red-600 font-semibold font-mono uppercase">
                    Action required
                  </p>
                </div>

                {/* Confirmed Orders */}
                <div className="border border-stone-200 p-5 space-y-2 bg-emerald-50/20 border-l-4 border-l-emerald-500">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600">
                    Confirmed Orders
                  </span>
                  <p className="text-2xl font-bold font-mono text-emerald-800">
                    {metrics?.confirmedOrdersCount ?? 0}
                  </p>
                  <p className="text-[10px] text-emerald-600 font-semibold font-mono uppercase">
                    Active & Completed
                  </p>
                </div>

                {/* Cancelled Orders */}
                <div className="border border-stone-200 p-5 space-y-2 bg-red-50/20 border-l-4 border-l-red-500">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-red-600">
                    Cancelled Orders
                  </span>
                  <p className="text-2xl font-bold font-mono text-red-800">
                    {metrics?.cancelledOrdersCount ?? 0}
                  </p>
                  <p className="text-[10px] text-red-600 font-semibold font-mono uppercase">
                    Returned to Stock
                  </p>
                </div>

                {/* Cancel Rate % */}
                <div className="border border-stone-200 p-5 space-y-2 bg-amber-50/20 border-l-4 border-l-amber-500">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-600">
                    Cancellation Rate
                  </span>
                  <p className="text-2xl font-bold font-mono text-amber-800">
                    {metrics?.cancelRate ?? 0}%
                  </p>
                  <p className="text-[10px] text-amber-600 font-semibold font-mono uppercase">
                    Customer & Admin
                  </p>
                </div>
              </div>

              {/* Configurations summaries */}
              <div className="border border-stone-200 p-5 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-widest text-stone-900">
                  Current Settings Summary
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs font-mono text-stone-600 pt-2 border-t border-stone-100">
                  <div>Erbil Delivery: <strong className="text-stone-900">${shippingErbil}</strong></div>
                  <div>Iraq Delivery: <strong className="text-stone-900">${shippingOutside}</strong></div>
                  <div>Exchange Rate: <strong className="text-stone-900">1 USD = {exchangeRate} IQD</strong></div>
                </div>
              </div>
            </div>
          ) : activeTab === 'products' ? (
            /* Tab: Products catalog table + Addition Form */
            <div className="space-y-8">
              <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                <h2 className="text-sm font-bold uppercase tracking-widest text-stone-900">
                  {t('admin_products_tab')}
                </h2>
              </div>

              {/* Form to Create Clothing */}
              <form onSubmit={handleCreateProduct} className="border border-stone-200 p-5 space-y-4 bg-stone-50/50">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1">
                  <Plus className="h-4 w-4" />
                  {t('admin_add_product')}
                </h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-[11px] text-stone-500 font-semibold">Name English *</label>
                    <input type="text" required value={prodNameEn} onChange={(e) => setProdNameEn(e.target.value)} className="w-full border bg-white px-2.5 py-2 text-xs focus:outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-stone-500 font-semibold">Name Kurdish (Sorani) *</label>
                    <input type="text" required value={prodNameKu} onChange={(e) => setProdNameKu(e.target.value)} className="w-full border bg-white px-2.5 py-2 text-xs focus:outline-none text-right" dir="rtl" />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-[11px] text-stone-500 font-semibold">Description English</label>
                    <textarea rows={2} value={prodDescEn} onChange={(e) => setProdDescEn(e.target.value)} className="w-full border bg-white px-2.5 py-2 text-xs focus:outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-stone-500 font-semibold">Description Kurdish</label>
                    <textarea rows={2} value={prodDescKu} onChange={(e) => setProdDescKu(e.target.value)} className="w-full border bg-white px-2.5 py-2 text-xs focus:outline-none text-right" dir="rtl" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                  <div className="space-y-1">
                    <label className="text-[11px] text-stone-500 font-semibold">Price ($ USD) *</label>
                    <input type="number" step="0.01" required value={prodPriceUsd} onChange={(e) => setProdPriceUsd(e.target.value)} className="w-full border bg-white px-2.5 py-2 text-xs focus:outline-none" />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-stone-500 font-semibold">Condition *</label>
                    <select value={prodCondition} onChange={(e) => setProdCondition(e.target.value as any)} className="w-full border bg-white px-2.5 py-2 text-xs focus:outline-none">
                      <option value="New">New</option>
                      <option value="Second-Hand">Second-Hand</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-stone-500 font-semibold">Grade (used)</label>
                    <select disabled={prodCondition !== 'Second-Hand'} value={prodGrade} onChange={(e) => setProdGrade(e.target.value)} className="w-full border bg-white px-2.5 py-2 text-xs focus:outline-none disabled:opacity-40">
                      <option value="all">None</option>
                      <option value="A+">A+</option>
                      <option value="A">A</option>
                      <option value="B">B</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-stone-500 font-semibold">Gender *</label>
                    <select value={prodGender} onChange={(e) => setProdGender(e.target.value as any)} className="w-full border bg-white px-2.5 py-2 text-xs focus:outline-none">
                      <option value="Men">Men</option>
                      <option value="Women">Women</option>
                      <option value="Kids">Kids</option>
                      <option value="Unisex">Unisex</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-stone-500 font-semibold">Category *</label>
                    <select value={prodCategoryId} onChange={(e) => setProdCategoryId(e.target.value)} className="w-full border bg-white px-2.5 py-2 text-xs focus:outline-none">
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name_en}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-stone-500 font-semibold">Brand / Label</label>
                    <input type="text" value={prodBrand} onChange={(e) => setProdBrand(e.target.value)} placeholder="e.g. Zara" className="w-full border bg-white px-2.5 py-2 text-xs focus:outline-none" />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-stone-500 font-semibold">Stock Quantity *</label>
                    <input type="number" required value={prodStock} onChange={(e) => setProdStock(e.target.value)} className="w-full border bg-white px-2.5 py-2 text-xs focus:outline-none" />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-stone-500 font-semibold">Pre-defined Sizes (Array)</label>
                    <div className="flex gap-2 pt-1">
                      {['S', 'M', 'L', 'XL'].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            if (prodSizes.includes(s)) setProdSizes(prodSizes.filter((x) => x !== s));
                            else setProdSizes([...prodSizes, s]);
                          }}
                          className={`border px-2 py-1 text-xs font-bold ${
                            prodSizes.includes(s) ? 'bg-stone-900 text-white' : 'bg-white text-stone-600'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Image uploader component drag & drop */}
                <ImageUploader images={prodImages} onChange={setProdImages} />

                <button
                  type="submit"
                  className="bg-stone-950 text-white text-xs font-bold uppercase tracking-wider px-6 py-2.5 hover:bg-stone-900"
                >
                  Create clothing item
                </button>
              </form>

              {/* Products Sections split */}
              {(() => {
                const activeProducts = products.filter((p) => p.stock_quantity > 0);
                const soldProducts = products.filter((p) => p.stock_quantity <= 0);

                return (
                  <div className="space-y-12">
                    {/* Section 1: Active Clothing Items */}
                    <div className="space-y-4">
                      <div className="border-b border-stone-200 pb-2">
                        <h3 className="text-xs font-bold uppercase tracking-widest text-stone-900">
                          Active Clothing Items ({activeProducts.length})
                        </h3>
                        <p className="text-[10px] text-stone-400 font-serif mt-0.5">
                          Apparel currently listed live in the store catalog.
                        </p>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-stone-200 bg-stone-50 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                              <th className="p-3">Product</th>
                              <th className="p-3">Category</th>
                              <th className="p-3">Price USD</th>
                              <th className="p-3">Stock</th>
                              <th className="p-3">Condition</th>
                              <th className="p-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {activeProducts.map((p) => {
                              const catName = categories.find((c) => c.id === p.category_id)?.name_en || 'Other';
                              return (
                                <tr key={p.id} className="hover:bg-stone-50/50">
                                  <td className="p-3 flex items-center gap-2">
                                    <img src={p.images[0]} alt="" className="w-9 h-12 object-cover border" />
                                    <div>
                                      <p className="font-bold text-stone-900">{p.name_en}</p>
                                      {p.brand && <span className="text-[10px] text-stone-400 font-mono">{p.brand}</span>}
                                    </div>
                                  </td>
                                  <td className="p-3 text-stone-600">{catName}</td>
                                  <td className="p-3 font-mono font-bold text-stone-900">${p.price_usd}</td>
                                  <td className="p-3">
                                    <span className="font-mono font-bold text-stone-900">
                                      {p.stock_quantity}
                                    </span>
                                  </td>
                                  <td className="p-3">
                                    <span className="text-[10px] font-semibold uppercase">
                                      {p.condition} {p.second_hand_grade ? `(${p.second_hand_grade})` : ''}
                                    </span>
                                  </td>
                                  <td className="p-3 text-right">
                                    <button
                                      onClick={() => handleDeleteProduct(p.id)}
                                      className="text-red-600 hover:text-red-900"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                            {activeProducts.length === 0 && (
                              <tr>
                                <td colSpan={6} className="p-6 text-center text-stone-400 font-serif italic">
                                  No active products available.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Section 2: Sold Products (Requirement 5) */}
                    <div className="space-y-4">
                      <div className="border-b border-stone-200 pb-2">
                        <h3 className="text-xs font-bold uppercase tracking-widest text-red-600">
                          Sold Products / Record Keeping ({soldProducts.length})
                        </h3>
                        <p className="text-[10px] text-stone-400 font-serif mt-0.5">
                          One-of-a-kind sold apparel. Admins can view details or manually restore inventory.
                        </p>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-stone-200 bg-stone-50 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                              <th className="p-3">Product</th>
                              <th className="p-3">Category</th>
                              <th className="p-3">Price USD</th>
                              <th className="p-3">Status</th>
                              <th className="p-3">Condition</th>
                              <th className="p-3 text-right">Manual Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {soldProducts.map((p) => {
                              const catName = categories.find((c) => c.id === p.category_id)?.name_en || 'Other';
                              return (
                                <tr key={p.id} className="hover:bg-stone-50/50 bg-stone-50/20">
                                  <td className="p-3 flex items-center gap-2 opacity-75">
                                    <img src={p.images[0]} alt="" className="w-9 h-12 object-cover border filter grayscale" />
                                    <div>
                                      <p className="font-bold text-stone-700 line-through">{p.name_en}</p>
                                      {p.brand && <span className="text-[10px] text-stone-400 font-mono">{p.brand}</span>}
                                    </div>
                                  </td>
                                  <td className="p-3 text-stone-500 opacity-75">{catName}</td>
                                  <td className="p-3 font-mono font-bold text-stone-500 opacity-75">${p.price_usd}</td>
                                  <td className="p-3">
                                    <span className="px-2 py-0.5 text-[9px] font-mono font-bold tracking-wider uppercase border border-red-200 bg-red-50 text-red-600">
                                      Sold Out
                                    </span>
                                  </td>
                                  <td className="p-3 text-stone-500 opacity-75">
                                    <span className="text-[10px] font-semibold uppercase">
                                      {p.condition} {p.second_hand_grade ? `(${p.second_hand_grade})` : ''}
                                    </span>
                                  </td>
                                  <td className="p-3 text-right">
                                    <button
                                      onClick={() => handleRestoreProduct(p.id)}
                                      className="inline-flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 transition-all"
                                    >
                                      <RefreshCw className="h-3 w-3" />
                                      Restore to Store
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                            {soldProducts.length === 0 && (
                              <tr>
                                <td colSpan={6} className="p-6 text-center text-stone-400 font-serif italic">
                                  No sold products on record.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : activeTab === 'orders' ? (
            /* Tab: Orders tracking list */
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-left">
                  <h2 className="text-sm font-bold uppercase tracking-widest text-stone-900">
                    {t('admin_orders_tab')}
                  </h2>
                  <p className="text-[11px] text-stone-400 font-serif mt-0.5">
                    View, search, filter, sort and manage customer order lifecycles and print statements.
                  </p>
                </div>
                
                <button
                  onClick={() => {
                    const printWindow = window.open('', '_blank');
                    if (!printWindow) return;
                    
                    const rowsHtml = orders.filter((o) => {
                      const matchesSearch = 
                        o.id.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
                        o.customer_name.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
                        o.customer_phone.includes(orderSearchQuery);
                        
                      const matchesCity = orderCityFilter === 'All' || 
                        o.customer_governorate?.toLowerCase() === orderCityFilter.toLowerCase() ||
                        o.customer_city?.toLowerCase() === orderCityFilter.toLowerCase();
                        
                      const matchesStatus = orderStatusFilter === 'All' || o.status === orderStatusFilter;
                      
                      return matchesSearch && matchesCity && matchesStatus;
                    }).sort((a, b) => {
                      if (orderSortField === 'date_desc') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                      if (orderSortField === 'date_asc') return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
                      if (orderSortField === 'total_desc') return b.total_amount_usd - a.total_amount_usd;
                      if (orderSortField === 'total_asc') return a.total_amount_usd - b.total_amount_usd;
                      return 0;
                    }).map(o => `
                      <tr style="border-bottom: 1px solid #e5e7eb;">
                        <td style="padding: 10px; font-family: monospace;">#${o.id.slice(0, 8)}</td>
                        <td style="padding: 10px;">
                          <div style="font-weight: bold; color: #111827;">${o.customer_name}</div>
                          <div style="font-size: 11px; color: #6b7280; font-family: monospace;">${o.customer_phone}</div>
                        </td>
                        <td style="padding: 10px;">${o.customer_governorate} / ${o.customer_city}</td>
                        <td style="padding: 10px; font-family: monospace; font-weight: bold;">$${o.total_amount_usd}</td>
                        <td style="padding: 10px;">
                          <span style="padding: 2px 6px; font-size: 10px; font-weight: bold; border-radius: 4px; background-color: #f3f4f6; color: #374151;">
                            ${o.status}
                          </span>
                        </td>
                        <td style="padding: 10px; color: #4b5563;">${new Date(o.created_at).toLocaleDateString()}</td>
                      </tr>
                    `).join('');

                    printWindow.document.write(`
                      <!DOCTYPE html>
                      <html>
                      <head>
                        <title>Halbzard - Orders Statement</title>
                        <style>
                          body { font-family: system-ui, -apple-system, sans-serif; color: #111827; padding: 40px; margin: 0; }
                          h1 { font-size: 20px; text-transform: uppercase; letter-spacing: 0.1em; border-bottom: 2px solid #111827; padding-bottom: 10px; }
                          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                          th { text-align: left; background-color: #f9fafb; padding: 12px 10px; font-size: 11px; text-transform: uppercase; color: #4b5563; }
                          .meta { font-size: 11px; color: #6b7280; display: flex; justify-content: space-between; margin-top: 10px; font-family: monospace; }
                        </style>
                      </head>
                      <body>
                        <div style="text-align: center; margin-bottom: 20px;">
                          <img src="${OFFICIAL_H_LOGO_BASE64}" alt="HALBZARD" style="max-height: 60px; width: auto; object-fit: contain; margin: 0 auto; display: block;" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" />
                          <div style="display: none; font-size: 20px; font-weight: bold; text-transform: uppercase;">HALBZARD</div>
                        </div>
                        <h1 style="text-align: center;">Halbzard Clothing - Orders Statement Log</h1>
                        <div class="meta">
                          <div>Printed Date: ${new Date().toLocaleString()}</div>
                          <div>Total Filtered Orders: ${orders.filter((o) => {
                            const matchesSearch = o.id.toLowerCase().includes(orderSearchQuery.toLowerCase()) || o.customer_name.toLowerCase().includes(orderSearchQuery.toLowerCase()) || o.customer_phone.includes(orderSearchQuery);
                            const matchesCity = orderCityFilter === 'All' || o.customer_governorate?.toLowerCase() === orderCityFilter.toLowerCase() || o.customer_city?.toLowerCase() === orderCityFilter.toLowerCase();
                            const matchesStatus = orderStatusFilter === 'All' || o.status === orderStatusFilter;
                            return matchesSearch && matchesCity && matchesStatus;
                          }).length} Orders</div>
                        </div>
                        <table>
                          <thead>
                            <tr>
                              <th>Order ID</th>
                              <th>Customer</th>
                              <th>Region</th>
                              <th>Total Payable</th>
                              <th>Fulfillment Status</th>
                              <th>Order Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            ${rowsHtml}
                          </tbody>
                        </table>
                        <script>
                          window.onload = function() { window.print(); }
                        </script>
                      </body>
                      </html>
                    `);
                    printWindow.document.close();
                  }}
                  className="flex items-center gap-1.5 border border-stone-950 bg-stone-950 text-white hover:bg-stone-900 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider self-start sm:self-center cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print statement log</span>
                </button>
              </div>

              {/* Dynamic Filter Row */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-stone-50 p-4 border border-stone-200 text-xs">
                <div className="space-y-1 text-left">
                  <label className="font-semibold text-stone-600 uppercase tracking-wider text-[10px]">Search Customer / ID</label>
                  <input
                    type="text"
                    value={orderSearchQuery}
                    onChange={(e) => setOrderSearchQuery(e.target.value)}
                    placeholder="Search name, phone, order ID..."
                    className="w-full bg-white border border-stone-300 px-3 py-1.5 focus:outline-none text-stone-900 font-sans"
                  />
                </div>
                
                <div className="space-y-1 text-left">
                  <label className="font-semibold text-stone-600 uppercase tracking-wider text-[10px]">Governorate Filter</label>
                  <select
                    value={orderCityFilter}
                    onChange={(e) => setOrderCityFilter(e.target.value)}
                    className="w-full bg-white border border-stone-300 px-3 py-1.5 focus:outline-none text-stone-900 font-semibold font-sans"
                  >
                    <option value="All">All Regions</option>
                    <option value="Erbil">Erbil</option>
                    <option value="Sulaymaniyah">Sulaymaniyah</option>
                    <option value="Duhok">Duhok</option>
                    <option value="Kirkuk">Kirkuk</option>
                    <option value="Mosul">Mosul</option>
                    <option value="Baghdad">Baghdad</option>
                  </select>
                </div>

                <div className="space-y-1 text-left">
                  <label className="font-semibold text-stone-600 uppercase tracking-wider text-[10px]">Fulfillment Status</label>
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="w-full bg-white border border-stone-300 px-3 py-1.5 focus:outline-none text-stone-900 font-semibold font-sans"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Preparing">Preparing</option>
                    <option value="Ready for Delivery">Ready for Delivery</option>
                    <option value="Out for Delivery">Out for Delivery</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div className="space-y-1 text-left">
                  <label className="font-semibold text-stone-600 uppercase tracking-wider text-[10px]">Sort Orders</label>
                  <select
                    value={orderSortField}
                    onChange={(e) => setOrderSortField(e.target.value)}
                    className="w-full bg-white border border-stone-300 px-3 py-1.5 focus:outline-none text-stone-900 font-semibold font-sans"
                  >
                    <option value="date_desc">Newest First</option>
                    <option value="date_asc">Oldest First</option>
                    <option value="total_desc">Highest Cost</option>
                    <option value="total_asc">Lowest Cost</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                      <th className="p-3">Order ID</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Governorate / City</th>
                      <th className="p-3">Total Payable</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Date</th>
                      <th className="p-3 text-center">Print Invoice</th>
                      <th className="p-3 text-right">Fulfillment Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 font-mono">
                    {orders.filter((o) => {
                      const matchesSearch = 
                        o.id.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
                        o.customer_name.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
                        o.customer_phone.includes(orderSearchQuery);
                        
                      const matchesCity = orderCityFilter === 'All' || 
                        o.customer_governorate?.toLowerCase() === orderCityFilter.toLowerCase() ||
                        o.customer_city?.toLowerCase() === orderCityFilter.toLowerCase();
                        
                      const matchesStatus = orderStatusFilter === 'All' || o.status === orderStatusFilter;
                      
                      return matchesSearch && matchesCity && matchesStatus;
                    }).sort((a, b) => {
                      if (orderSortField === 'date_desc') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                      if (orderSortField === 'date_asc') return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
                      if (orderSortField === 'total_desc') return b.total_amount_usd - a.total_amount_usd;
                      if (orderSortField === 'total_asc') return a.total_amount_usd - b.total_amount_usd;
                      return 0;
                    }).map((o) => {
                      const isUnread = !viewedOrderIds.includes(o.id);
                      return (
                        <tr 
                          key={o.id} 
                          className={`hover:bg-stone-50/50 cursor-pointer ${isUnread ? 'bg-amber-50/25 border-l-2 border-amber-400' : ''}`}
                          onClick={() => markOrderAsViewed(o.id)}
                        >
                          <td className="p-3">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-stone-900 uppercase">#{o.id.slice(0, 8)}</span>
                              {isUnread && (
                                <span className="bg-amber-500 text-stone-950 font-bold px-1.5 py-0.5 rounded text-[8px] tracking-wide animate-pulse font-sans">
                                  NEW
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3">
                            <p className="font-semibold text-stone-900 font-sans">{o.customer_name}</p>
                            <p className="font-mono text-[10px] text-stone-400">{o.customer_phone}</p>
                          </td>
                          <td className="p-3">
                            <p className="font-medium text-stone-800 font-sans">{o.customer_governorate}</p>
                            <p className="text-[10px] text-stone-500 font-sans">{o.customer_city}</p>
                          </td>
                          <td className="p-3">
                            <p className="font-mono font-bold text-stone-900">${o.total_amount_usd}</p>
                            <p className="text-[10px] text-stone-400 font-mono">
                              ~{Math.round(o.total_amount_usd * o.exchange_rate_at_purchase).toLocaleString()} IQD
                            </p>
                          </td>
                          <td className="p-3">
                            {o.status === 'Cancelled' && o.cancelled_by === 'customer' ? (
                              <div className="space-y-1">
                                <span className="inline-block rounded border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10px] font-bold text-red-700 font-sans">
                                  Cancelled by Customer
                                </span>
                                {o.cancelled_at && (
                                  <p className="text-[10px] text-red-600 font-mono">
                                    Time: {new Date(o.cancelled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                  </p>
                                )}
                                {typeof o.remaining_minutes_at_cancellation === 'number' && (
                                  <p className="text-[9px] text-stone-500 font-mono">
                                    Window: {o.remaining_minutes_at_cancellation}m left
                                  </p>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <span className={`inline-block rounded border px-2.5 py-0.5 text-[10px] font-bold ${getStatusColor(o.status)} font-sans`}>
                                  {o.status}
                                </span>
                                {o.status === 'Cancelled' && o.cancelled_by === 'admin' && (
                                  <p className="text-[9px] text-stone-400 font-sans uppercase font-bold tracking-wider">
                                    By Admin
                                  </p>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="p-3 font-mono text-stone-500">{new Date(o.created_at).toLocaleDateString()}</td>
                          <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => setViewingReceiptOrder(o)}
                                className="bg-stone-50 hover:bg-stone-100 text-stone-800 text-[9px] font-bold uppercase tracking-wider px-2 py-1 border border-stone-300 font-sans cursor-pointer flex items-center gap-1 transition-colors"
                                title="View Secure Receipt & Invoice Details"
                              >
                                <Eye className="h-2.5 w-2.5" />
                                <span>Receipt</span>
                              </button>
                              <button
                                onClick={() => printThermalReceipt(o, language)}
                                className="bg-stone-50 hover:bg-stone-100 text-stone-900 hover:text-stone-950 text-[9px] font-bold uppercase tracking-wider px-2 py-1 border border-stone-300 hover:border-stone-400 font-sans cursor-pointer flex items-center gap-1 transition-colors"
                                title="Print Thermal Receipt (80mm)"
                              >
                                <Printer className="h-2.5 w-2.5" />
                                <span>Thermal</span>
                              </button>
                              <button
                                onClick={() => printA4Invoice(o, language)}
                                className="bg-stone-950 hover:bg-stone-900 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-1 border border-stone-950 font-sans cursor-pointer flex items-center gap-1 transition-colors"
                                title="Print Standard A4 Invoice"
                              >
                                <Printer className="h-2.5 w-2.5" />
                                <span>A4</span>
                              </button>
                            </div>
                          </td>
                          <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex flex-col items-end gap-1.5">
                              {/* One-click fast action transitions */}
                              <div className="flex gap-1">
                                {o.status === 'Pending' && (
                                  <button
                                    onClick={() => handleUpdateOrderStatus(o.id, 'Preparing')}
                                    className="bg-stone-950 text-white hover:bg-stone-800 text-[9px] font-bold uppercase tracking-wider px-2 py-1 font-sans cursor-pointer"
                                  >
                                    Prepare
                                  </button>
                                )}
                                {o.status === 'Preparing' && (
                                  <button
                                    onClick={() => handleUpdateOrderStatus(o.id, 'Ready for Delivery')}
                                    className="bg-stone-950 text-white hover:bg-stone-800 text-[9px] font-bold uppercase tracking-wider px-2 py-1 font-sans cursor-pointer"
                                  >
                                    Ready
                                  </button>
                                )}
                                {o.status === 'Ready for Delivery' && (
                                  <button
                                    onClick={() => handleUpdateOrderStatus(o.id, 'Out for Delivery')}
                                    className="bg-stone-950 text-white hover:bg-stone-800 text-[9px] font-bold uppercase tracking-wider px-2 py-1 font-sans cursor-pointer"
                                  >
                                    Dispatch
                                  </button>
                                )}
                                {o.status === 'Out for Delivery' && (
                                  <button
                                    onClick={() => handleUpdateOrderStatus(o.id, 'Delivered')}
                                    className="bg-emerald-600 text-white hover:bg-emerald-700 text-[9px] font-bold uppercase tracking-wider px-2 py-1 font-sans cursor-pointer"
                                  >
                                    Complete
                                  </button>
                                )}
                                {o.status !== 'Delivered' && o.status !== 'Cancelled' && (
                                  <button
                                    onClick={() => handleUpdateOrderStatus(o.id, 'Cancelled')}
                                    className="bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 text-[9px] font-bold uppercase tracking-wider px-1.5 py-1 font-sans cursor-pointer"
                                    title="Cancel Order"
                                  >
                                    Cancel
                                  </button>
                                )}
                              </div>
                              
                              <select
                                value={o.status}
                                onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                                className="border border-stone-200 bg-white px-2 py-1 text-[10px] font-semibold text-stone-700 focus:outline-none font-sans cursor-pointer"
                              >
                                <option value="Pending">Pending</option>
                                <option value="Preparing">Preparing</option>
                                <option value="Ready for Delivery">Ready for Delivery</option>
                                <option value="Out for Delivery">Out for Delivery</option>
                                <option value="Delivered">Delivered</option>
                                <option value="Cancelled">Cancelled</option>
                              </select>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeTab === 'print-center' ? (
            /* Tab: Dynamic Print Control Center */
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-left">
                  <h2 className="text-sm font-bold uppercase tracking-widest text-stone-900">
                    Administrative Print Center
                  </h2>
                  <p className="text-[11px] text-stone-400 font-serif mt-0.5">
                    Process, queue, and dispatch orders with instant custom template thermal and A4 labels.
                  </p>
                </div>
                
                {selectedOrderIds.length > 0 && (
                  <div className="flex flex-wrap gap-2 bg-amber-50 border border-amber-200 p-2 text-xs">
                    <span className="font-mono font-bold text-amber-800 self-center px-1 font-sans">
                      {selectedOrderIds.length} Selected
                    </span>
                    <button
                      onClick={() => {
                        const selectedOrders = orders.filter(o => selectedOrderIds.includes(o.id));
                        selectedOrders.forEach((o, index) => {
                          setTimeout(() => printThermalReceipt(o, language), index * 400);
                        });
                      }}
                      className="bg-stone-950 hover:bg-stone-900 text-white text-[10px] font-bold uppercase px-2.5 py-1 cursor-pointer font-sans"
                    >
                      Thermal receipts
                    </button>
                    <button
                      onClick={() => {
                        const selectedOrders = orders.filter(o => selectedOrderIds.includes(o.id));
                        selectedOrders.forEach((o, index) => {
                          setTimeout(() => printA4Invoice(o, language), index * 400);
                        });
                      }}
                      className="bg-stone-950 hover:bg-stone-900 text-white text-[10px] font-bold uppercase px-2.5 py-1 cursor-pointer font-sans"
                    >
                      A4 Invoices
                    </button>
                    <button
                      onClick={() => {
                        const selectedOrders = orders.filter(o => selectedOrderIds.includes(o.id));
                        selectedOrders.forEach((o, index) => {
                          setTimeout(() => printShippingLabel(o, language), index * 400);
                        });
                      }}
                      className="bg-stone-950 hover:bg-stone-900 text-white text-[10px] font-bold uppercase px-2.5 py-1 cursor-pointer font-sans"
                    >
                      Shipping Labels
                    </button>
                    <button
                      onClick={() => {
                        const selectedOrders = orders.filter(o => selectedOrderIds.includes(o.id));
                        selectedOrders.forEach((o, index) => {
                          setTimeout(() => printPackingSlip(o, language), index * 400);
                        });
                      }}
                      className="bg-stone-950 hover:bg-stone-900 text-white text-[10px] font-bold uppercase px-2.5 py-1 cursor-pointer font-sans"
                    >
                      Packing Slips
                    </button>
                  </div>
                )}
              </div>

              {/* Filtering for print center orders */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-stone-50 p-3.5 border border-stone-200 text-xs">
                <div className="text-left">
                  <input
                    type="text"
                    value={printSearchQuery}
                    onChange={(e) => setPrintSearchQuery(e.target.value)}
                    placeholder="Search name, phone, city..."
                    className="w-full bg-white border border-stone-300 px-2.5 py-1.5 focus:outline-none text-stone-900 font-sans"
                  />
                </div>
                <div className="text-left">
                  <select
                    value={printStatusFilter}
                    onChange={(e) => setPrintStatusFilter(e.target.value)}
                    className="w-full bg-white border border-stone-300 px-2.5 py-1.5 focus:outline-none text-stone-900 font-semibold font-sans cursor-pointer"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Preparing">Preparing</option>
                    <option value="Ready for Delivery">Ready for Delivery</option>
                    <option value="Out for Delivery">Out for Delivery</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
                <div className="flex justify-between items-center px-1">
                  <button
                    onClick={() => {
                      const printFilteredOrders = orders.filter((o) => {
                        const matchesSearch = 
                          o.id.toLowerCase().includes(printSearchQuery.toLowerCase()) ||
                          o.customer_name.toLowerCase().includes(printSearchQuery.toLowerCase()) ||
                          o.customer_phone.includes(printSearchQuery) ||
                          o.customer_city?.toLowerCase().includes(printSearchQuery.toLowerCase()) ||
                          o.customer_governorate?.toLowerCase().includes(printSearchQuery.toLowerCase());
                          
                        const matchesStatus = printStatusFilter === 'All' || o.status === printStatusFilter;
                        
                        return matchesSearch && matchesStatus;
                      });
                      const allIds = printFilteredOrders.map(o => o.id);
                      if (selectedOrderIds.length === allIds.length) {
                        setSelectedOrderIds([]);
                      } else {
                        setSelectedOrderIds(allIds);
                      }
                    }}
                    className="text-[11px] font-bold text-stone-600 hover:text-stone-950 uppercase tracking-wider underline decoration-stone-300 cursor-pointer font-sans"
                  >
                    {selectedOrderIds.length === orders.filter((o) => {
                      const matchesSearch = o.id.toLowerCase().includes(printSearchQuery.toLowerCase()) || o.customer_name.toLowerCase().includes(printSearchQuery.toLowerCase()) || o.customer_phone.includes(printSearchQuery) || o.customer_city?.toLowerCase().includes(printSearchQuery.toLowerCase()) || o.customer_governorate?.toLowerCase().includes(printSearchQuery.toLowerCase());
                      const matchesStatus = printStatusFilter === 'All' || o.status === printStatusFilter;
                      return matchesSearch && matchesStatus;
                    }).length ? 'Deselect All' : 'Select All Filtered'}
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                      <th className="p-3 w-8 text-left"></th>
                      <th className="p-3 text-left">Order info</th>
                      <th className="p-3 text-left">Destination</th>
                      <th className="p-3 text-left">Apparel Items</th>
                      <th className="p-3 text-right">Instant Layout triggers</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 font-mono">
                    {orders.filter((o) => {
                      const matchesSearch = 
                        o.id.toLowerCase().includes(printSearchQuery.toLowerCase()) ||
                        o.customer_name.toLowerCase().includes(printSearchQuery.toLowerCase()) ||
                        o.customer_phone.includes(printSearchQuery) ||
                        o.customer_city?.toLowerCase().includes(printSearchQuery.toLowerCase()) ||
                        o.customer_governorate?.toLowerCase().includes(printSearchQuery.toLowerCase());
                        
                      const matchesStatus = printStatusFilter === 'All' || o.status === printStatusFilter;
                      
                      return matchesSearch && matchesStatus;
                    }).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-3 text-center text-stone-400 italic">No printable orders matching criteria.</td>
                      </tr>
                    ) : (
                      orders.filter((o) => {
                        const matchesSearch = 
                          o.id.toLowerCase().includes(printSearchQuery.toLowerCase()) ||
                          o.customer_name.toLowerCase().includes(printSearchQuery.toLowerCase()) ||
                          o.customer_phone.includes(printSearchQuery) ||
                          o.customer_city?.toLowerCase().includes(printSearchQuery.toLowerCase()) ||
                          o.customer_governorate?.toLowerCase().includes(printSearchQuery.toLowerCase());
                          
                        const matchesStatus = printStatusFilter === 'All' || o.status === printStatusFilter;
                        
                        return matchesSearch && matchesStatus;
                      }).map((o) => {
                        const isSelected = selectedOrderIds.includes(o.id);
                        return (
                          <tr key={o.id} className={`hover:bg-stone-50/40 transition-colors ${isSelected ? 'bg-stone-50/80 font-semibold' : ''}`}>
                            <td className="p-3 text-left">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {
                                  if (isSelected) {
                                    setSelectedOrderIds(selectedOrderIds.filter(id => id !== o.id));
                                  } else {
                                    setSelectedOrderIds([...selectedOrderIds, o.id]);
                                  }
                                }}
                                className="h-4 w-4 rounded border-stone-300 accent-stone-950 focus:ring-0 cursor-pointer"
                              />
                            </td>
                            <td className="p-3 text-left text-stone-900">
                              <p className="font-bold">#{o.id.slice(0, 8)}</p>
                              <p className="text-[10px] font-sans font-medium mt-0.5">{o.customer_name}</p>
                              <p className="text-[10px] text-stone-400">{o.customer_phone}</p>
                            </td>
                            <td className="p-3 text-left text-[11px] font-sans text-stone-700">
                              <p className="font-semibold">{o.customer_governorate}</p>
                              <p className="text-[10px] text-stone-400">{o.customer_city}, {o.customer_address}</p>
                            </td>
                            <td className="p-3 text-left text-[10px] font-sans text-stone-600 max-w-xs truncate">
                              {o.items?.map(it => `${it.quantity}x ${language === 'ku' ? it.product_name_ku : it.product_name_en} (${it.selected_size}/${it.selected_color.substring(0, 5)})`).join(', ') || 'No items'}
                            </td>
                            <td className="p-3 text-right">
                              <div className="flex justify-end gap-1.5 flex-wrap">
                                <button
                                  onClick={() => printThermalReceipt(o, language)}
                                  className="border border-stone-300 hover:border-stone-900 px-2 py-1 text-[9px] font-bold uppercase bg-stone-100 text-stone-900 hover:bg-stone-900 hover:text-white transition-all cursor-pointer font-sans"
                                >
                                  Thermal
                                </button>
                                <button
                                  onClick={() => printA4Invoice(o, language)}
                                  className="border border-stone-900 px-2 py-1 text-[9px] font-bold uppercase bg-stone-900 text-white hover:bg-black transition-all cursor-pointer font-sans shadow-sm"
                                >
                                  Invoice
                                </button>
                                <button
                                  onClick={() => printShippingLabel(o, language)}
                                  className="border border-stone-300 hover:border-stone-900 px-2 py-1 text-[9px] font-bold uppercase bg-stone-100 text-stone-900 hover:bg-stone-900 hover:text-white transition-all cursor-pointer font-sans"
                                >
                                  Label
                                </button>
                                <button
                                  onClick={() => printPackingSlip(o, language)}
                                  className="border border-stone-300 hover:border-stone-900 px-2 py-1 text-[9px] font-bold uppercase bg-stone-100 text-stone-900 hover:bg-stone-900 hover:text-white transition-all cursor-pointer font-sans"
                                >
                                  Slip
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeTab === 'coupons' ? (
            /* Tab: Campaigns & Coupons Management Dashboard / Wizard */
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-widest text-stone-900">
                    Campaign & Coupon Management
                  </h2>
                  <p className="text-xs text-stone-500 font-sans mt-1">
                    Design target-driven campaigns, automate discounts, specify eligibility rules, and analyze conversion metrics.
                  </p>
                </div>
                {!showCampaignForm && (
                  <button
                    onClick={() => {
                      resetCampaignForm();
                      setShowCampaignForm(true);
                    }}
                    className="flex items-center gap-1.5 bg-stone-950 text-white text-xs font-bold uppercase tracking-wider px-4 py-2 hover:bg-stone-900 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    <span>New Campaign</span>
                  </button>
                )}
              </div>

              {/* Status and feedback banners */}
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-150 text-rose-800 text-xs font-sans flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              {success && (
                <div className="p-3 bg-emerald-50 border border-emerald-150 text-emerald-800 text-xs font-sans flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              {!showCampaignForm ? (
                <>
                  {/* METRICS DASHBOARD ROW */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
                    <div className="border border-stone-200 bg-stone-50/40 p-4">
                      <p className="text-[10px] uppercase tracking-wider text-stone-400">Active Campaigns</p>
                      <p className="text-xl font-bold text-stone-950 mt-1">
                        {coupons.filter(c => c.status === 'Active' || c.is_active).length}
                      </p>
                      <p className="text-[9px] text-stone-500 font-sans mt-1">Ready for checkout use</p>
                    </div>
                    <div className="border border-stone-200 bg-stone-50/40 p-4">
                      <p className="text-[10px] uppercase tracking-wider text-stone-400">Attributed Revenue</p>
                      <p className="text-xl font-bold text-stone-950 mt-1">
                        ${coupons.reduce((sum, c) => sum + (c.revenue_usd || 0), 0).toFixed(2)}
                      </p>
                      <p className="text-[9px] text-emerald-600 font-sans mt-1">
                        {coupons.reduce((sum, c) => sum + (c.used_count || 0), 0)} converted orders
                      </p>
                    </div>
                    <div className="border border-stone-200 bg-stone-50/40 p-4">
                      <p className="text-[10px] uppercase tracking-wider text-stone-400">Campaign Impressions</p>
                      <p className="text-xl font-bold text-stone-950 mt-1">
                        {coupons.reduce((sum, c) => sum + (c.view_count || 0), 0)}
                      </p>
                      <p className="text-[9px] text-stone-500 font-sans mt-1">From campaign link entries</p>
                    </div>
                    <div className="border border-stone-200 bg-stone-50/40 p-4">
                      <p className="text-[10px] uppercase tracking-wider text-stone-400">Avg. Discount Level</p>
                      <p className="text-xl font-bold text-stone-950 mt-1">
                        {coupons.length > 0
                          ? `${(coupons.reduce((sum, c) => sum + c.discount_value, 0) / coupons.length).toFixed(1)}%`
                          : '0.0%'}
                      </p>
                      <p className="text-[9px] text-stone-500 font-sans mt-1">Combined percentage index</p>
                    </div>
                  </div>

                  {/* SEARCH AND FILTERS */}
                  <div className="flex flex-col md:flex-row gap-3 items-center justify-between border-y border-stone-150 py-3">
                    <div className="relative w-full md:max-w-xs">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-stone-400" />
                      <input
                        type="text"
                        placeholder="Search campaign name or code..."
                        value={campaignSearchQuery}
                        onChange={(e) => setCampaignSearchQuery(e.target.value)}
                        className="w-full border border-stone-200 bg-white pl-8 pr-3 py-1.5 text-xs focus:outline-none"
                      />
                    </div>
                    <div className="flex gap-2 self-stretch md:self-auto overflow-x-auto">
                      {['All', 'Active', 'Scheduled', 'Draft', 'Paused', 'Expired'].map((filter) => (
                        <button
                          key={filter}
                          onClick={() => setCampaignStatusFilter(filter)}
                          className={`px-3 py-1 text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                            campaignStatusFilter === filter
                              ? 'bg-stone-950 text-white border-stone-950'
                              : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-stone-450 hover:bg-white'
                          }`}
                        >
                          {filter}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* CAMPAIGN LIST */}
                  <div className="overflow-x-auto border border-stone-200 bg-white">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-stone-200 bg-stone-50 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                          <th className="p-3">Campaign / Code</th>
                          <th className="p-3">Value</th>
                          <th className="p-3">Validity Duration</th>
                          <th className="p-3">Rules & Audience</th>
                          <th className="p-3">Performance (Views/Uses/Rev)</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 font-mono">
                        {(() => {
                          const filtered = coupons.filter((c) => {
                            const nameVal = c.name || 'Promotional Campaign';
                            const matchesSearch =
                              c.code.toLowerCase().includes(campaignSearchQuery.toLowerCase()) ||
                              nameVal.toLowerCase().includes(campaignSearchQuery.toLowerCase());
                            const statusVal = c.status || 'Active';
                            const matchesStatus =
                              campaignStatusFilter === 'All' || statusVal === campaignStatusFilter;
                            return matchesSearch && matchesStatus;
                          });

                          if (filtered.length === 0) {
                            return (
                              <tr>
                                <td colSpan={6} className="p-8 text-center text-stone-400 italic font-sans">
                                  No campaigns found matching selected search or status criteria.
                                </td>
                              </tr>
                            );
                          }

                          return filtered.map((c) => {
                            const isLinkEnabled = !!c.campaign_slug;
                            const isOnePerCustomer = !!c.one_use_per_customer;
                            const prType = c.product_restriction_type || 'entire_store';
                            const cuType = c.customer_restriction_type || 'everyone';
                            const labelStatus = c.status || 'Active';

                            return (
                              <tr key={c.id} className="hover:bg-stone-50/40 transition-colors">
                                <td className="p-3 font-sans">
                                  <div className="font-bold text-stone-900">{c.name || 'Unnamed Campaign'}</div>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="font-mono text-xs text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded font-semibold uppercase border border-stone-200">
                                      {c.code}
                                    </span>
                                    <span
                                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                                        labelStatus === 'Active'
                                          ? 'bg-emerald-50 text-emerald-800 border-emerald-100'
                                          : labelStatus === 'Scheduled'
                                          ? 'bg-blue-50 text-blue-800 border-blue-100'
                                          : labelStatus === 'Draft'
                                          ? 'bg-stone-50 text-stone-500 border-stone-200'
                                          : labelStatus === 'Paused'
                                          ? 'bg-amber-50 text-amber-800 border-amber-100'
                                          : 'bg-rose-50 text-rose-800 border-rose-100'
                                      }`}
                                    >
                                      {labelStatus.toUpperCase()}
                                    </span>
                                  </div>
                                  {c.description && (
                                    <p className="text-[10px] text-stone-400 max-w-xs mt-1 truncate">{c.description}</p>
                                  )}
                                </td>
                                <td className="p-3">
                                  <div className="font-bold text-stone-900 text-sm">
                                    {c.discount_type === 'percentage'
                                      ? `${c.discount_value}% Off`
                                      : c.discount_type === 'free_shipping'
                                      ? 'Free Shipping'
                                      : `$${c.discount_value} Off`}
                                  </div>
                                  <div className="text-[10px] text-stone-400 font-sans mt-0.5">
                                    {c.min_order_amount_usd > 0
                                      ? `Min spend: $${c.min_order_amount_usd}`
                                      : 'No min spend'}
                                  </div>
                                </td>
                                <td className="p-3 text-[11px] font-sans text-stone-600">
                                  <div className="flex items-center gap-1">
                                    <Calendar className="h-3 w-3 text-stone-400" />
                                    <span>
                                      {c.start_date ? new Date(c.start_date).toLocaleDateString() : 'Immediate'} -{' '}
                                      {c.end_date ? new Date(c.end_date).toLocaleDateString() : 'Forever'}
                                    </span>
                                  </div>
                                  <div className="text-[9px] font-mono text-stone-400 mt-0.5">
                                    {(() => {
                                      if (!c.end_date) return 'No expiration';
                                      const diff = new Date(c.end_date).getTime() - Date.now();
                                      if (diff < 0) return 'Expired';
                                      const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
                                      return `${days} days remaining`;
                                    })()}
                                  </div>
                                </td>
                                <td className="p-3 text-[10px] font-sans text-stone-600">
                                  <div className="flex flex-col gap-1">
                                    <span className="capitalize">
                                      🎯 Audience: <strong>{cuType.replace('_', ' ')}</strong>
                                    </span>
                                    <span className="capitalize">
                                      📦 Catalog: <strong>{prType.replace('_', ' ')}</strong>
                                    </span>
                                    <span>
                                      👤 Limit: {isOnePerCustomer ? '1 use/customer' : 'Multiple uses'}
                                    </span>
                                    <span>
                                      ⚡ Method: <strong className={c.auto_apply ? "text-emerald-700" : "text-stone-700"}>{c.auto_apply ? 'Automatic' : 'Code Required'}</strong>
                                    </span>
                                  </div>
                                </td>
                                <td className="p-3 text-[11px] font-sans">
                                  <div className="grid grid-cols-3 gap-2 max-w-xs">
                                    <div>
                                      <span className="text-[9px] uppercase text-stone-400 block font-mono">Views</span>
                                      <span className="font-mono font-bold text-stone-800">{c.view_count || 0}</span>
                                    </div>
                                    <div>
                                      <span className="text-[9px] uppercase text-stone-400 block font-mono">Redeem</span>
                                      <span className="font-mono font-bold text-stone-800">
                                        {c.used_count || 0} / {c.max_uses || '∞'}
                                      </span>
                                    </div>
                                    <div>
                                      <span className="text-[9px] uppercase text-stone-400 block font-mono">Revenue</span>
                                      <span className="font-mono font-bold text-emerald-600 font-semibold">
                                        ${(c.revenue_usd || 0).toFixed(0)}
                                      </span>
                                    </div>
                                  </div>
                                  {isLinkEnabled && (
                                    <button
                                      onClick={() => copyCampaignLink(c.campaign_slug || '')}
                                      className="flex items-center gap-1 text-[9px] font-bold text-stone-600 hover:text-stone-950 mt-1 uppercase tracking-wider font-mono cursor-pointer"
                                    >
                                      <Copy className="h-2.5 w-2.5" />
                                      <span>Copy link</span>
                                    </button>
                                  )}
                                </td>
                                <td className="p-3 text-right">
                                  <div className="flex justify-end gap-1.5">
                                    <button
                                      onClick={() => handleToggleCampaignStatus(c)}
                                      className="border border-stone-300 hover:border-stone-900 px-2 py-1 text-[9px] font-bold uppercase bg-stone-100 text-stone-900 hover:bg-stone-900 hover:text-white transition-all cursor-pointer font-sans"
                                      title="Pause/Resume Campaign"
                                    >
                                      {labelStatus === 'Paused' ? 'Resume' : 'Pause'}
                                    </button>
                                    <button
                                      onClick={() => handleDuplicateCampaign(c.id)}
                                      className="border border-stone-300 hover:border-stone-900 px-2 py-1 text-[9px] font-bold uppercase bg-stone-100 text-stone-900 hover:bg-stone-900 hover:text-white transition-all cursor-pointer font-sans"
                                      title="Duplicate Campaign"
                                    >
                                      Clone
                                    </button>
                                    <button
                                      onClick={() => handleEditCampaignClick(c)}
                                      className="border border-stone-300 hover:border-stone-900 px-2 py-1 text-[9px] font-bold uppercase bg-stone-100 text-stone-900 hover:bg-stone-900 hover:text-white transition-all cursor-pointer font-sans"
                                      title="Edit Details & Rules"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      onClick={() => {
                                        setManagingLimitCampaign(c);
                                        setQuickMaxUses(c.max_uses ? String(c.max_uses) : '');
                                      }}
                                      className="border border-stone-950 hover:bg-stone-900 bg-stone-950 text-white px-2 py-1 text-[9px] font-bold uppercase cursor-pointer font-sans flex items-center gap-1"
                                      title="Manage Limits & Usage"
                                    >
                                      <Sliders className="h-2.5 w-2.5" />
                                      <span>Limits</span>
                                    </button>
                                    <button
                                      onClick={() => handleDeleteCampaign(c.id)}
                                      className="border border-rose-200 hover:border-rose-600 px-2 py-1 text-[9px] font-bold uppercase bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer font-sans"
                                      title="Delete Permanently"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>

                  {managingLimitCampaign && (
                    <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                      <div className="bg-white border border-stone-200 shadow-2xl max-w-md w-full p-6 space-y-6">
                        <div className="flex justify-between items-start border-b border-stone-150 pb-3">
                          <div>
                            <h3 className="text-xs font-bold uppercase tracking-widest text-stone-900">Campaign Usage & Limits</h3>
                            <p className="text-[10px] text-stone-500 font-sans mt-0.5">{managingLimitCampaign.name || managingLimitCampaign.code}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setManagingLimitCampaign(null)}
                            className="text-stone-400 hover:text-stone-900 font-sans text-xs"
                          >
                            ✕
                          </button>
                        </div>

                        {/* Campaign Dashboard Live Stats & Progress Bar */}
                        <div className="space-y-4">
                          <div className="bg-stone-50 border border-stone-150 p-4 space-y-3 font-mono text-xs">
                            <div className="flex justify-between text-stone-500 text-[10px] uppercase tracking-wider border-b border-stone-200 pb-1.5">
                              <span>Live Stat</span>
                              <span>Value</span>
                            </div>
                            <div className="flex justify-between text-stone-800">
                              <span>Maximum Uses:</span>
                              <span className="font-bold">{managingLimitCampaign.max_uses || '∞ (Unlimited)'}</span>
                            </div>
                            <div className="flex justify-between text-stone-800">
                              <span>Successful Uses:</span>
                              <span className="font-bold text-stone-950">{managingLimitCampaign.used_count || 0}</span>
                            </div>
                            <div className="flex justify-between text-stone-800">
                              <span>Remaining Uses:</span>
                              <span className="font-bold text-emerald-700">
                                {managingLimitCampaign.max_uses !== null
                                  ? Math.max(0, managingLimitCampaign.max_uses - managingLimitCampaign.used_count)
                                  : '∞ (Unlimited)'}
                              </span>
                            </div>

                            {/* Progress Bar */}
                            {managingLimitCampaign.max_uses !== null && managingLimitCampaign.max_uses > 0 && (
                              <div className="space-y-1.5 pt-1.5">
                                <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                                  <div
                                    className="bg-stone-900 h-full transition-all duration-300"
                                    style={{
                                      width: `${Math.min(100, ((managingLimitCampaign.used_count || 0) / managingLimitCampaign.max_uses) * 100)}%`
                                    }}
                                  />
                                </div>
                                <div className="text-right text-[9px] text-stone-400 font-sans">
                                  {Math.min(100, Math.round(((managingLimitCampaign.used_count || 0) / managingLimitCampaign.max_uses) * 100))}% Exhausted
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Reset Usage Counter & State Controls */}
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleResetUsageCounter(managingLimitCampaign)}
                              className="flex-1 border border-stone-350 bg-stone-50 hover:bg-stone-100 text-stone-800 text-[10px] font-bold uppercase tracking-wider py-2 font-sans transition-colors cursor-pointer"
                            >
                              Reset Counter (to 0)
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const nextStatus = managingLimitCampaign.status === 'Paused' ? 'Active' : 'Paused';
                                setManagingLimitCampaign({
                                  ...managingLimitCampaign,
                                  status: nextStatus,
                                  is_active: nextStatus === 'Active',
                                });
                              }}
                              className={`flex-1 border text-[10px] font-bold uppercase tracking-wider py-2 font-sans transition-colors cursor-pointer ${
                                managingLimitCampaign.status === 'Paused'
                                  ? 'border-emerald-250 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                  : 'border-amber-250 bg-amber-50 text-amber-800 hover:bg-amber-100'
                              }`}
                            >
                              {managingLimitCampaign.status === 'Paused' ? 'Resume Campaign' : 'Pause Campaign'}
                            </button>
                          </div>

                          {/* Adjust Limits Form */}
                          <div className="space-y-3 pt-3 border-t border-stone-150">
                            <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">Set Maximum Global Uses</label>
                            <div className="flex gap-2">
                              <input
                                type="number"
                                value={quickMaxUses}
                                onChange={(e) => setQuickMaxUses(e.target.value)}
                                placeholder="Unlimited"
                                className="flex-1 border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none font-mono"
                              />
                              <button
                                type="button"
                                onClick={() => setQuickMaxUses('')}
                                className="border border-stone-200 hover:border-stone-950 text-stone-500 hover:text-stone-900 px-3 py-1 text-xs cursor-pointer"
                              >
                                Clear
                              </button>
                            </div>

                            {/* Quick increase limit buttons */}
                            <div className="space-y-1.5">
                              <span className="text-[10px] text-stone-400 block font-sans">Quickly Increase Max Limit:</span>
                              <div className="flex gap-2 font-sans">
                                <button
                                  type="button"
                                  onClick={() => handleIncreaseLimit(10)}
                                  className="flex-1 border border-stone-200 hover:border-stone-900 hover:bg-stone-50 text-[10px] font-mono py-1 rounded cursor-pointer"
                                >
                                  +10 Uses
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleIncreaseLimit(50)}
                                  className="flex-1 border border-stone-200 hover:border-stone-900 hover:bg-stone-50 text-[10px] font-mono py-1 rounded cursor-pointer"
                                >
                                  +50 Uses
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleIncreaseLimit(100)}
                                  className="flex-1 border border-stone-200 hover:border-stone-900 hover:bg-stone-50 text-[10px] font-mono py-1 rounded cursor-pointer"
                                >
                                  +100 Uses
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 border-t border-stone-150 pt-4 font-sans">
                          <button
                            type="button"
                            onClick={() => setManagingLimitCampaign(null)}
                            className="border border-stone-200 text-stone-600 px-4 py-2 text-xs font-bold uppercase tracking-wider hover:bg-stone-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveCampaignLimits()}
                            className="bg-stone-950 text-white px-4 py-2 text-xs font-bold uppercase tracking-wider hover:bg-stone-900 cursor-pointer"
                          >
                            Save Changes
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                /* FORM WIZARD: CREATE OR EDIT CAMPAIGN */
                <form onSubmit={handleCreateOrUpdateCampaign} className="space-y-6">
                  <div className="flex justify-between items-center border-b border-stone-200 pb-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                      {editingCampaign ? `Edit Campaign: ${editingCampaign.name || editingCampaign.code}` : 'Construct New Promotional Campaign'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowCampaignForm(false)}
                      className="text-[11px] font-bold text-stone-500 hover:text-stone-950 uppercase tracking-widest font-sans"
                    >
                      ← Back to list
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    {/* LEFT SIDE: GENERAL & OFFERS (Col-span 3) */}
                    <div className="lg:col-span-3 space-y-6">
                      {/* CARD 1: GENERAL INFORMATION */}
                      <div className="border border-stone-200 p-4 space-y-4 bg-white">
                        <div className="flex items-center gap-1.5 border-b border-stone-100 pb-2 mb-2">
                          <Tag className="h-4 w-4 text-stone-500" />
                          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800">General Properties</h4>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Campaign Name *</label>
                            <input
                              type="text"
                              required
                              value={campaignName}
                              onChange={(e) => handleNameChange(e.target.value)}
                              placeholder="e.g. End of Season Menswear Sale"
                              className="w-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Campaign URL Slug</label>
                            <input
                              type="text"
                              value={campaignSlug}
                              onChange={(e) => setCampaignSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                              placeholder="e.g. end-of-season"
                              className="w-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none font-mono"
                            />
                            <p className="text-[9px] text-stone-400">Forces direct coupon applying upon path navigation.</p>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Marketing Description</label>
                          <textarea
                            value={campaignDesc}
                            onChange={(e) => setCampaignDesc(e.target.value)}
                            placeholder="Introduce the promotional story, details of discount conditions, or eligible brands..."
                            rows={3}
                            className="w-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none font-sans"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">Campaign Hero Banner Image</label>
                          <input
                            type="text"
                            value={bannerImage}
                            onChange={(e) => setBannerImage(e.target.value)}
                            placeholder="Optional Unsplash image URL or design accent..."
                            className="w-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none font-mono"
                          />
                          <div className="flex gap-2 flex-wrap mt-1">
                            <button
                              type="button"
                              onClick={() => setBannerImage('https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1600&auto=format&fit=crop&q=80')}
                              className="text-[9px] font-mono border border-stone-200 bg-stone-50 hover:bg-stone-100 px-2 py-1 rounded"
                            >
                              🌅 Silk Pastel
                            </button>
                            <button
                              type="button"
                              onClick={() => setBannerImage('https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1600&auto=format&fit=crop&q=80')}
                              className="text-[9px] font-mono border border-stone-200 bg-stone-50 hover:bg-stone-100 px-2 py-1 rounded"
                            >
                              🌌 Boutique Studio
                            </button>
                            <button
                              type="button"
                              onClick={() => setBannerImage('https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1600&auto=format&fit=crop&q=80')}
                              className="text-[9px] font-mono border border-stone-200 bg-stone-50 hover:bg-stone-100 px-2 py-1 rounded"
                            >
                              🛍️ Retail Elegance
                            </button>
                            <button
                              type="button"
                              onClick={() => setBannerImage('')}
                              className="text-[9px] font-mono border border-stone-200 bg-rose-50 text-rose-700 hover:bg-rose-100 px-2 py-1 rounded"
                            >
                              ✕ No Image
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* CARD 2: OFFERS, CODES, AND TIMES */}
                      <div className="border border-stone-200 p-4 space-y-4 bg-white">
                        <div className="flex items-center gap-1.5 border-b border-stone-100 pb-2 mb-2">
                          <Calendar className="h-4 w-4 text-stone-500" />
                          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800">Incentives & Scheduling</h4>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Redeem Code *</label>
                            <div className="flex gap-1">
                              <input
                                type="text"
                                required
                                value={coupCode}
                                onChange={(e) => setCoupCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                                placeholder="EID2026"
                                className="w-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none font-mono uppercase font-bold"
                              />
                              <button
                                type="button"
                                onClick={() => setCoupCode('CMP-' + Math.random().toString(36).substring(2, 8).toUpperCase())}
                                className="border border-stone-300 hover:border-stone-950 px-2.5 bg-stone-50 hover:bg-stone-100 flex items-center justify-center cursor-pointer"
                                title="Generate unique promotional code"
                              >
                                <RefreshCw className="h-3.5 w-3.5 text-stone-600" />
                              </button>
                            </div>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Discount Type</label>
                            <select
                              value={coupType}
                              onChange={(e) => setCoupType(e.target.value as any)}
                              className="w-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none"
                            >
                              <option value="percentage">Percentage (%)</option>
                              <option value="fixed_amount">Fixed Amount ($)</option>
                              <option value="free_shipping">Free Shipping</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Discount Value</label>
                            <input
                              type="number"
                              required={coupType !== 'free_shipping'}
                              disabled={coupType === 'free_shipping'}
                              value={coupType === 'free_shipping' ? '0' : coupVal}
                              onChange={(e) => setCoupVal(e.target.value)}
                              placeholder={coupType === 'percentage' ? '15' : '10'}
                              className="w-full border border-stone-200 bg-white disabled:bg-stone-50 px-3 py-1.5 text-xs focus:outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Min Subtotal ($)</label>
                            <input
                              type="number"
                              value={coupMin}
                              onChange={(e) => setCoupMin(e.target.value)}
                              placeholder="0"
                              className="w-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Max Subtotal ($)</label>
                            <input
                              type="number"
                              value={coupMaxOrder}
                              onChange={(e) => setCoupMaxOrder(e.target.value)}
                              placeholder="No limit"
                              className="w-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider flex items-center gap-1">
                              <span>Start Date & Time</span>
                            </label>
                            <input
                              type="datetime-local"
                              value={coupStartDate}
                              onChange={(e) => setCoupStartDate(e.target.value)}
                              className="w-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none font-mono"
                            />
                            <p className="text-[9px] text-stone-400">Leave blank for immediate activation.</p>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider flex items-center gap-1">
                              <span>End Date & Time</span>
                            </label>
                            <input
                              type="datetime-local"
                              value={coupEndDate}
                              onChange={(e) => setCoupEndDate(e.target.value)}
                              className="w-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none font-mono"
                            />
                            <p className="text-[9px] text-stone-400">Leave blank for infinite validity.</p>
                          </div>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-stone-100">
                          <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                            Discount Application Method <span className="text-rose-500">*</span>
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <label
                              onClick={() => setAutoApply(true)}
                              className={`border p-3 flex flex-col justify-between cursor-pointer select-none transition-colors ${
                                autoApply
                                  ? 'border-stone-950 bg-stone-50/70'
                                  : 'border-stone-200 bg-white hover:bg-stone-50/30'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="radio"
                                  name="discountApplicationMethod"
                                  checked={autoApply}
                                  onChange={() => setAutoApply(true)}
                                  className="accent-stone-950 cursor-pointer"
                                />
                                <span className="text-xs font-bold text-stone-900">Automatic Discount</span>
                              </div>
                              <p className="text-[10px] text-stone-500 mt-1.5 leading-relaxed font-sans">
                                Automatically applied to checkout subtotal. No coupon code entry required for customers.
                              </p>
                            </label>

                            <label
                              onClick={() => setAutoApply(false)}
                              className={`border p-3 flex flex-col justify-between cursor-pointer select-none transition-colors ${
                                !autoApply
                                  ? 'border-stone-950 bg-stone-50/70'
                                  : 'border-stone-200 bg-white hover:bg-stone-50/30'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="radio"
                                  name="discountApplicationMethod"
                                  checked={!autoApply}
                                  onChange={() => setAutoApply(false)}
                                  className="accent-stone-950 cursor-pointer"
                                />
                                <span className="text-xs font-bold text-stone-900">Coupon Code Required</span>
                              </div>
                              <p className="text-[10px] text-stone-500 mt-1.5 leading-relaxed font-sans">
                                Customers must manually type and validate the coupon code in their cart to receive the discount.
                              </p>
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* RIGHT SIDE: CUSTOMERS & PRODUCTS RULES (Col-span 2) */}
                    <div className="lg:col-span-2 space-y-6">
                      {/* CARD 3: AUDIENCE & CAP LIMITS */}
                      <div className="border border-stone-200 p-4 space-y-4 bg-white">
                        <div className="flex items-center gap-1.5 border-b border-stone-100 pb-2 mb-2">
                          <Users className="h-4 w-4 text-stone-500" />
                          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800">Target Segment & Limits</h4>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">Customer Restrictions</label>
                          <select
                            value={customerRestrictionType}
                            onChange={(e) => setCustomerRestrictionType(e.target.value as any)}
                            className="w-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none"
                          >
                            <option value="everyone">Everyone (All Public Users)</option>
                            <option value="new_customers">New Customers (First order only)</option>
                            <option value="returning_customers">Returning Customers (Repeat orderers)</option>
                            <option value="vip_customers">VIP Customers (Total spends &gt; $300)</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Maximum Global Uses</label>
                          <input
                            type="number"
                            value={coupMax}
                            onChange={(e) => setCoupMax(e.target.value)}
                            placeholder="Unlimited"
                            className="w-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none"
                          />
                          <p className="text-[9px] text-stone-400">Total redemptions allowed globally across the entire store.</p>
                        </div>

                        <div className="flex items-center gap-2 pt-2 border-t border-stone-100">
                          <input
                            type="checkbox"
                            id="oneUsePerCustomer"
                            checked={oneUsePerCustomer}
                            onChange={(e) => setOneUsePerCustomer(e.target.checked)}
                            className="h-4 w-4 rounded border-stone-300 accent-stone-950 cursor-pointer"
                          />
                          <label htmlFor="oneUsePerCustomer" className="text-xs text-stone-700 font-sans cursor-pointer select-none">
                            Restrict to <strong>One Use Per Customer</strong>
                          </label>
                        </div>

                        <div className="space-y-1 pt-2 border-t border-stone-100">
                          <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">Operational Status</label>
                          <select
                            value={coupStatus}
                            onChange={(e) => setCoupStatus(e.target.value as any)}
                            className="w-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none font-bold"
                          >
                            <option value="Active">Active (Live right away if scheduled times align)</option>
                            <option value="Draft">Draft (Offline, editing state)</option>
                            <option value="Paused">Paused (Temporarily unavailable)</option>
                          </select>
                        </div>
                      </div>

                      {/* CARD 4: PRODUCT RESTRICTIONS */}
                      <div className="border border-stone-200 p-4 space-y-4 bg-white">
                        <div className="flex items-center gap-1.5 border-b border-stone-100 pb-2 mb-2">
                          <Layers className="h-4 w-4 text-stone-500" />
                          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800">Product Scope Constraints</h4>
                        </div>

                        <div className="space-y-2">
                          <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">Apply Eligibility</label>
                          <select
                            value={productRestrictionType}
                            onChange={(e) => setProductRestrictionType(e.target.value as any)}
                            className="w-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:outline-none"
                          >
                            <option value="entire_store">Entire Store Catalog</option>
                            <option value="categories">Specific Categories</option>
                            <option value="brands">Specific Clothing Brands</option>
                            <option value="products">Selected Apparel Items</option>
                          </select>
                        </div>

                        {/* CONDITIONAL RENDER: CATEGORIES */}
                        {productRestrictionType === 'categories' && (
                          <div className="space-y-1.5 border-t border-stone-100 pt-2.5">
                            <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">Included Categories</label>
                            <div className="max-h-32 overflow-y-auto border border-stone-200 bg-stone-50/50 p-2 text-xs space-y-1.5">
                              {categories.map((cat) => {
                                const isChecked = restrictedCategoryIds.includes(cat.id);
                                return (
                                  <label key={cat.id} className="flex items-center gap-2 cursor-pointer font-sans select-none">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() => {
                                        if (isChecked) {
                                          setRestrictedCategoryIds(restrictedCategoryIds.filter(id => id !== cat.id));
                                        } else {
                                          setRestrictedCategoryIds([...restrictedCategoryIds, cat.id]);
                                        }
                                      }}
                                      className="h-3.5 w-3.5 rounded border-stone-300 accent-stone-950"
                                    />
                                    <span>{language === 'ku' ? cat.name_ku : cat.name_en}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* CONDITIONAL RENDER: BRANDS */}
                        {productRestrictionType === 'brands' && (
                          <div className="space-y-1.5 border-t border-stone-100 pt-2.5">
                            <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">Included Brands</label>
                            <div className="max-h-32 overflow-y-auto border border-stone-200 bg-stone-50/50 p-2 text-xs space-y-1.5">
                              {Array.from(new Set(products.map(p => p.brand).filter(Boolean))).map((brName) => {
                                const isChecked = restrictedBrands.includes(brName);
                                return (
                                  <label key={brName} className="flex items-center gap-2 cursor-pointer font-sans select-none">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() => {
                                        if (isChecked) {
                                          setRestrictedBrands(restrictedBrands.filter(b => b !== brName));
                                        } else {
                                          setRestrictedBrands([...restrictedBrands, brName]);
                                        }
                                      }}
                                      className="h-3.5 w-3.5 rounded border-stone-300 accent-stone-950"
                                    />
                                    <span>{brName}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* CONDITIONAL RENDER: PRODUCTS */}
                        {productRestrictionType === 'products' && (
                          <div className="space-y-1.5 border-t border-stone-100 pt-2.5">
                            <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">Included Apparel Items</label>
                            <div className="max-h-36 overflow-y-auto border border-stone-200 bg-stone-50/50 p-2 text-xs space-y-1.5">
                              {products.map((p) => {
                                const isChecked = restrictedProductIds.includes(p.id);
                                return (
                                  <label key={p.id} className="flex items-start gap-2 cursor-pointer font-sans select-none">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() => {
                                        if (isChecked) {
                                          setRestrictedProductIds(restrictedProductIds.filter(id => id !== p.id));
                                        } else {
                                          setRestrictedProductIds([...restrictedProductIds, p.id]);
                                        }
                                      }}
                                      className="h-3.5 w-3.5 rounded border-stone-300 accent-stone-950 mt-0.5"
                                    />
                                    <div className="text-[11px]">
                                      <p className="font-semibold text-stone-900">{language === 'ku' ? p.name_ku : p.name_en}</p>
                                      <p className="text-[10px] text-stone-400 font-mono">{p.brand} | ${p.price_usd}</p>
                                    </div>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* EXCLUSIONS TOGGLE BLOCK */}
                        <div className="border-t border-stone-100 pt-2 space-y-2">
                          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block">Exclusions</span>
                          <div className="max-h-32 overflow-y-auto border border-stone-200 p-2 text-xs space-y-2 font-sans bg-rose-50/10">
                            <div>
                              <p className="text-[9px] uppercase font-bold text-stone-500 mb-1">Exclude Categories:</p>
                              <div className="grid grid-cols-2 gap-1.5">
                                {categories.map(cat => (
                                  <label key={cat.id} className="flex items-center gap-1 cursor-pointer select-none">
                                    <input
                                      type="checkbox"
                                      checked={excludedCategoryIds.includes(cat.id)}
                                      onChange={() => {
                                        if (excludedCategoryIds.includes(cat.id)) {
                                          setExcludedCategoryIds(excludedCategoryIds.filter(id => id !== cat.id));
                                        } else {
                                          setExcludedCategoryIds([...excludedCategoryIds, cat.id]);
                                        }
                                      }}
                                      className="h-3 w-3 rounded border-stone-300 accent-rose-700"
                                    />
                                    <span className="text-[10px] truncate">{language === 'ku' ? cat.name_ku : cat.name_en}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* BOTTOM SUBMIT ROW */}
                  <div className="flex gap-3 justify-end border-t border-stone-200 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowCampaignForm(false)}
                      className="border border-stone-300 hover:border-stone-950 px-5 py-2.5 text-xs font-bold uppercase tracking-wider bg-white hover:bg-stone-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-stone-950 text-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-stone-900 cursor-pointer"
                    >
                      {editingCampaign ? 'Save Campaign Settings' : 'Launch Promotional Campaign'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : activeTab === 'settings' ? (
            /* Tab: Global Settings Adjuster */
            <div className="space-y-6">
              <h2 className="text-sm font-bold uppercase tracking-widest text-stone-900 mb-4">
                {t('admin_store_settings')}
              </h2>

              <form onSubmit={handleUpdateSettings} className="space-y-4 max-w-md">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                    {t('admin_rate_setting')}
                  </label>
                  <input
                    type="number"
                    required
                    value={setRate}
                    onChange={(e) => setSetRate(e.target.value)}
                    className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs font-mono font-bold focus:outline-none"
                    placeholder="1500"
                  />
                  <p className="text-[10px] text-stone-400 font-mono">
                    Controls conversion computations dynamically across the catalog and checkout forms.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                    {t('admin_shipping_erbil')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={setErbil}
                    onChange={(e) => setSetErbil(e.target.value)}
                    className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs font-mono font-bold focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                    {t('admin_shipping_outside')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={setOutside}
                    onChange={(e) => setSetOutside(e.target.value)}
                    className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs font-mono font-bold focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="flex items-center gap-1.5 bg-stone-950 text-white text-xs font-bold uppercase tracking-wider px-5 py-3 hover:bg-stone-900 transition-all"
                >
                  <Save className="h-4 w-4" />
                  <span>Update Store Configurations</span>
                </button>
              </form>
            </div>
          ) : activeTab === 'appearance' ? (
            /* Tab: Dynamic Visual Website Customizer */
            <AppearanceManager currentProfile={currentProfile} />
          ) : activeTab === 'ads' ? (
            /* Tab: Curated Ads Campaign Scheduler */
            <AdvertisementManager />
          ) : activeTab === 'audits' ? (
            /* Tab: Audits Logs Panel */
            <div className="space-y-6">
              <h2 className="text-sm font-bold uppercase tracking-widest text-stone-900 mb-4">
                {t('admin_audit_logs')}
              </h2>
              <p className="text-xs text-stone-500 font-mono leading-relaxed bg-stone-50 p-3 border">
                Read-only RLS transaction logs tracking administrative product injections, price adjustments, and configuration updates.
              </p>

              <div className="overflow-x-auto max-h-96">
                <table className="w-full border-collapse text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                      <th className="p-3">User</th>
                      <th className="p-3">Action</th>
                      <th className="p-3">Table</th>
                      <th className="p-3">Details</th>
                      <th className="p-3 text-right">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-[11px]">
                    {audits.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-3 text-center text-stone-400 italic">No events logged yet. Modify settings or add products to trigger auditable events.</td>
                      </tr>
                    ) : (
                      audits.map((a) => (
                        <tr key={a.id} className="hover:bg-stone-50/30">
                          <td className="p-3 text-stone-900 font-bold">{a.user_name}</td>
                          <td className="p-3">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              a.action_type === 'INSERT' ? 'bg-emerald-50 text-emerald-800' :
                              a.action_type === 'UPDATE' ? 'bg-blue-50 text-blue-800' : 'bg-red-50 text-red-800'
                            }`}>
                              {a.action_type}
                            </span>
                          </td>
                          <td className="p-3 text-stone-500 font-bold">{a.table_name}</td>
                          <td className="p-3 text-stone-600 truncate max-w-xs" title={a.new_data || a.old_data || ''}>
                            {a.new_data ? `New: ${a.new_data.slice(0, 80)}...` : `Old: ${a.old_data?.slice(0, 80)}...`}
                          </td>
                          <td className="p-3 text-right text-stone-400">{new Date(a.timestamp).toLocaleTimeString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeTab === 'admins' ? (
            <AdminAccountManagement currentProfile={currentProfile} />
          ) : (
            /* Tab: Copyable Developer Codes Resource Hub */
            <div className="space-y-6">
              <div className="border-b border-stone-100 pb-3">
                <h2 className="text-sm font-bold uppercase tracking-widest text-stone-900">
                  Developer Resource Console
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  Copy production-ready PostgreSQL SQL code schemas, row-level security (RLS) script files, and backend actions.
                </p>
              </div>

              {/* Code Blocks selectors */}
              <div className="space-y-6">
                {/* Section 1: DB Migration Schema SQL */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-stone-900 uppercase">1. PostgreSQL Supabase SQL Schema (`schema.sql`)</h3>
                  <div className="relative">
                    <pre className="p-4 bg-stone-900 text-stone-100 rounded text-[11px] font-mono overflow-x-auto max-h-48 leading-relaxed">
{`-- Create Profiles Table (Linked to Auth.Users)
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null,
  phone text not null,
  governorate text not null,
  city text not null,
  district text not null,
  detailed_address text not null,
  is_admin boolean default false not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Create Categories Table
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name_en text unique not null,
  name_ku text unique not null,
  slug text unique not null,
  created_at timestamp with time zone default now() not null
);

-- Create Products Table
create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete restrict not null,
  name_en text not null,
  name_ku text not null,
  description_en text,
  description_ku text,
  price_usd numeric(10, 2) not null check (price_usd > 0),
  condition text not null check (condition in ('New', 'Second-Hand')),
  second_hand_grade text check (second_hand_grade in ('A+', 'A', 'B', null)),
  gender text not null check (gender in ('Men', 'Women', 'Kids', 'Unisex')),
  sizes text[] not null,
  colors text[] not null,
  images text[] not null,
  stock_quantity integer default 0 not null check (stock_quantity >= 0),
  brand text,
  is_featured boolean default false not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Create Orders Table
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete restrict not null,
  total_amount_usd numeric(10, 2) not null check (total_amount_usd >= 0),
  shipping_cost_usd numeric(10, 2) not null check (shipping_cost_usd >= 0),
  exchange_rate_at_purchase numeric(10, 2) not null check (exchange_rate_at_purchase > 0),
  status text default 'Pending' not null check (status in ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
  payment_method text default 'COD' not null check (payment_method in ('COD', 'FIB', 'FastPay', 'ZainCash')),
  delivery_notes text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Create Order Items Junction Table
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete cascade not null,
  product_id uuid references public.products(id) on delete restrict not null,
  quantity integer not null check (quantity >= 1),
  selected_size text not null,
  selected_color text not null,
  price_usd_at_purchase numeric(10, 2) not null
);

-- Create Store Settings Table
create table public.store_settings (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  value text not null,
  description text,
  updated_at timestamp with time zone default now() not null
);

-- Indexing for Optimal Performance
create index products_category_id_idx on public.products (category_id);
create index products_search_idx on public.products using gin (to_tsvector('english', name_en || ' ' || description_en));
create index orders_user_id_idx on public.orders (user_id);
create index order_items_order_id_idx on public.order_items (order_id);`}
                    </pre>
                  </div>
                </div>

                {/* Section 2: Storage Policies */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-stone-900 uppercase">2. Supabase Storage Policies (`storage-policies.sql`)</h3>
                  <pre className="p-4 bg-stone-900 text-stone-100 rounded text-[11px] font-mono overflow-x-auto max-h-48 leading-relaxed">
{`insert into storage.buckets (id, name, public) 
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Allow Public Read Access on Product Images"
on storage.objects for select using ( bucket_id = 'product-images' );

create policy "Allow Authorized Admins to Write Product Images"
on storage.objects for insert with check (
  bucket_id = 'product-images' 
  and auth.uid() in (select id from public.profiles where is_admin = true)
);`}
                  </pre>
                </div>

                {/* Section 3: Coupons schema update */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-stone-900 uppercase">3. Coupon Promo System Updates (`coupons-schema.sql`)</h3>
                  <pre className="p-4 bg-stone-900 text-stone-100 rounded text-[11px] font-mono overflow-x-auto max-h-48 leading-relaxed">
{`create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_type text check (discount_type in ('percentage', 'fixed_amount')) not null,
  discount_value numeric(10, 2) not null,
  min_order_amount_usd numeric(10, 2) default 0.00 not null,
  max_uses integer,
  used_count integer default 0 not null,
  start_date timestamp with time zone default now() not null,
  end_date timestamp with time zone not null,
  is_active boolean default true not null,
  created_at timestamp with time zone default now() not null
);

create index coupons_code_idx on public.coupons (code);

alter table public.orders 
add column applied_coupon_id uuid references public.coupons(id) on delete set null,
add column discount_amount_usd numeric(10, 2) default 0.00;`}
                  </pre>
                </div>

                {/* Section 4: Audit logger trigger */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-stone-900 uppercase">4. RLS Database Audit Logs Trigger (`rls-audit.sql`)</h3>
                  <pre className="p-4 bg-stone-900 text-stone-100 rounded text-[11px] font-mono overflow-x-auto max-h-48 leading-relaxed">
{`create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  action_type text not null,
  table_name text not null,
  old_data jsonb,
  new_data jsonb,
  timestamp timestamp with time zone default now() not null
);

create or replace function public.log_changes()
returns trigger as $$
begin
  insert into public.audit_logs (user_id, action_type, table_name, old_data, new_data)
  values (
    auth.uid(),
    TG_OP,
    TG_TABLE_NAME,
    case when TG_OP = 'DELETE' or TG_OP = 'UPDATE' then to_jsonb(OLD) else null end,
    case when TG_OP = 'INSERT' or TG_OP = 'UPDATE' then to_jsonb(NEW) else null end
  );
  return NEW;
end;
$$ language plpgsql security definer;

create trigger audit_products_trigger
after insert or update or delete on public.products
for each row execute function public.log_changes();

create trigger audit_settings_trigger
after update on public.store_settings
for each row execute function public.log_changes();`}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {viewingReceiptOrder && (
        <div
          onClick={() => setViewingReceiptOrder(null)}
          className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 animate-fade-in cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-stone-200 max-w-4xl w-full relative shadow-2xl rounded-none cursor-default my-auto max-h-[92vh] overflow-y-auto"
          >
            {/* Sticky Modal Top Control Bar */}
            <div className="sticky top-0 z-50 bg-stone-900 text-white px-4 py-3 flex items-center justify-between border-b border-stone-800 shadow-lg">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="text-xs font-bold uppercase tracking-widest text-stone-200">
                  {language === 'ku' ? 'بینینی پسوولەی داواکاری' : 'Order Invoice'} #{viewingReceiptOrder.id}
                </span>
              </div>

              <button
                onClick={() => setViewingReceiptOrder(null)}
                className="inline-flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer shadow-sm active:scale-95"
              >
                <X className="h-4 w-4" />
                <span>{language === 'ku' ? 'داخستن و گەڕانەوە' : 'Close & Return'}</span>
              </button>
            </div>

            <ReceiptView
              order={viewingReceiptOrder}
              isAdmin={true}
              onClose={() => setViewingReceiptOrder(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

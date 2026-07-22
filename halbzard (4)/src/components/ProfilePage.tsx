/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  User, 
  Phone, 
  MapPin, 
  CheckCircle, 
  AlertTriangle, 
  Save, 
  Volume2, 
  VolumeX, 
  ShoppingBag, 
  Eye, 
  Loader2, 
  Calendar, 
  CreditCard, 
  ListOrdered,
  Clock,
  Check
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Profile, Order, OrderItem } from '../types';
import { sounds } from '../lib/soundEffects';
import ReceiptView from './checkout/ReceiptView';
import DeleteButton from './DeleteButton';

interface ProfilePageProps {
  profile: Profile | null;
  onProfileUpdate: (updatedProfile: Profile) => void;
  initialTab?: 'address' | 'orders';
}

type ExtendedOrder = Order & { items?: OrderItem[] };

export default function ProfilePage({ profile, onProfileUpdate, initialTab = 'address' }: ProfilePageProps) {
  const { language, t } = useLanguage();

  // Tab State
  const [activeTab, setActiveTab] = useState<'address' | 'orders'>(initialTab);

  // Address Form States
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [city, setCity] = useState(profile?.city || '');
  const [district, setDistrict] = useState(profile?.district || '');
  const [detailedAddress, setDetailedAddress] = useState(profile?.detailed_address || '');

  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Orders History States
  const [orders, setOrders] = useState<ExtendedOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  // Receipt viewing state
  const [selectedOrderForReceipt, setSelectedOrderForReceipt] = useState<ExtendedOrder | null>(null);

  // Sound configurations
  const [soundEnabled, setSoundEnabled] = useState(sounds.isEnabled());
  const [soundVolume, setSoundVolume] = useState(sounds.getVolume());

  // Live countdown timer states for cancellations
  const [tick, setTick] = useState(0);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    let interval: any = null;
    if (activeTab === 'orders' && orders.length > 0) {
      interval = setInterval(() => {
        setTick((t) => t + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeTab, orders]);

  const handleCancelOrder = async (orderId: string) => {
    if (!profile) return;
    try {
      setIsCancelling(true);
      setErrorMsg(null);
      setSuccessMsg(null);
      const response = await fetch(`/api/orders/${orderId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': profile.id,
        },
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setSuccessMsg(
          language === 'ku'
            ? 'داواکارییەکەت بە سەرکەوتوویی هەڵوەشێنرایەوە.'
            : 'Your order has been cancelled successfully.'
        );
        if (typeof (sounds as any).playCancelOrder === 'function') {
          (sounds as any).playCancelOrder();
        } else {
          sounds.playClick();
        }
        await fetchOrders();
      } else {
        setErrorMsg(
          language === 'ku'
            ? (data.errorKu || data.error || 'کێشەیەک ڕوویدا لە هەڵوەشاندنەوەی داواکارییەکە.')
            : (data.errorEn || data.error || 'Failed to cancel order.')
        );
      }
    } catch (err) {
      setErrorMsg(
        language === 'ku'
          ? 'تۆڕەکە ناچالاکە، تکایە دووبارە هەوڵبدەرەوە.'
          : 'Network error. Please try again.'
      );
    } finally {
      setIsCancelling(false);
      setCancellingOrderId(null);
    }
  };

  // Handle Fetching Orders
  const fetchOrders = async () => {
    if (!profile) return;
    try {
      setOrdersLoading(true);
      setOrdersError(null);
      const response = await fetch(`/api/users/${profile.id}/orders`, {
        headers: {
          'x-user-id': profile.id,
        }
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setOrders(data.orders);
      } else {
        setOrdersError(data.error || 'Failed to load order history.');
      }
    } catch (err) {
      setOrdersError(language === 'ku' ? 'تۆڕەکە ناچالاکە، تکایە دووبارە هەوڵبدەرەوە' : 'Network error loading order history.');
    } finally {
      setOrdersLoading(false);
    }
  };

  // Fetch orders when tab shifts to orders
  useEffect(() => {
    if (activeTab === 'orders') {
      fetchOrders();
    }
  }, [activeTab, profile?.id]);

  const handleToggleSound = () => {
    const nextEnabled = sounds.toggleSound();
    setSoundEnabled(nextEnabled);
    if (nextEnabled) {
      sounds.playClick();
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    sounds.setVolume(val);
    setSoundVolume(val);
    sounds.playQuantityChange();
  };

  const validateIraqiPhone = (num: string) => {
    const cleaned = num.replace(/[\s-]/g, '');
    const regex = /^07[3-9]\d{8}$/;
    return regex.test(cleaned);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    if (!fullName.trim() || !phone.trim() || !city.trim() || !district.trim() || !detailedAddress.trim()) {
      setErrorMsg(language === 'ku' ? 'تکایە هەموو خانەکان پڕبکەرەوە.' : 'All fields are required.');
      return;
    }

    if (!validateIraqiPhone(phone)) {
      setErrorMsg(
        language === 'ku'
          ? 'ژمارەی مۆبایل نادروستە. پێویستە ١١ ژمارە بێت و بە 07 دەستپێبکات.'
          : 'Invalid Iraqi phone format. Must be 11 digits starting with 07.'
      );
      return;
    }

    setIsSaving(true);

    try {
      const response = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: profile.id,
          full_name: fullName.trim(),
          phone: phone.trim(),
          governorate: city.trim(),
          city: city.trim(),
          district: district.trim(),
          detailed_address: detailedAddress.trim(),
          is_admin: profile.is_admin,
        }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        onProfileUpdate(data.profile);
        setSuccessMsg(
          language === 'ku'
            ? 'زانیارییەکانی هەژمارەکەت بە سەرکەوتوویی نوێکرانەوە.'
            : 'Your account profile has been updated successfully.'
        );
      } else {
        const errorText = language === 'ku' ? (data.errorKu || data.error || 'شکستی هێنا لە نوێکردنەوە') : (data.errorEn || data.error || 'Failed to update profile.');
        setErrorMsg(errorText);
      }
    } catch (err) {
      setErrorMsg(language === 'ku' ? 'کێشەیەک لە پەیوەندی ڕوویدا.' : 'A network error occurred.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!profile) {
    return (
      <div className="text-center py-20 border border-stone-200 bg-white">
        <p className="text-stone-500 font-serif">{language === 'ku' ? 'تکایە سەرەتا بچۆ ژوورەوە.' : 'Please register or sign in first.'}</p>
      </div>
    );
  }

  // If a receipt is active, render the receipt viewer instead of the profile tabs
  if (selectedOrderForReceipt) {
    return (
      <ReceiptView 
        order={selectedOrderForReceipt} 
        isAdmin={false} 
        onClose={() => setSelectedOrderForReceipt(null)} 
      />
    );
  }

  const citiesList = [
    { en: 'Erbil', ku: 'هەولێر' },
    { en: 'Sulaymaniyah', ku: 'سلێمانی' },
    { en: 'Duhok', ku: 'دهۆک' },
    { en: 'Halabja', ku: 'هەڵەبجە' },
    { en: 'Kirkuk', ku: 'کەرکووک' },
    { en: 'Baghdad', ku: 'بەغداد' },
    { en: 'Mosul', ku: 'مووسڵ' },
    { en: 'Basra', ku: 'بەسرە' },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      
      {/* Tab Controls Bar */}
      <div className="flex border border-stone-200 bg-white p-1">
        <button
          onClick={() => {
            sounds.playClick();
            setActiveTab('address');
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-xs font-bold uppercase tracking-wider transition-colors ${
            activeTab === 'address' 
              ? 'bg-stone-950 text-white font-bold' 
              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
          }`}
        >
          <User className="h-4 w-4" />
          {language === 'ku' ? 'زانیاری هەژمار و ناونیشان' : 'Address & Settings'}
        </button>
        <button
          onClick={() => {
            sounds.playClick();
            setActiveTab('orders');
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-xs font-bold uppercase tracking-wider transition-colors ${
            activeTab === 'orders' 
              ? 'bg-stone-950 text-white font-bold' 
              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
          }`}
        >
          <ShoppingBag className="h-4 w-4" />
          {language === 'ku' ? 'داواکارییەکانی من' : 'My Orders'}
        </button>
      </div>

      {/* Address Form Tab */}
      {activeTab === 'address' && (
        <div className="border border-stone-200 bg-white p-6 sm:p-8">
          <div className="flex items-center gap-3 border-b border-stone-100 pb-4 mb-6">
            <User className="h-6 w-6 text-stone-900" />
            <div>
              <h1 className="text-base font-bold uppercase tracking-wider text-stone-900">
                {language === 'ku' ? 'هەژمار و ناونیشانی من' : 'My Account & Address'}
              </h1>
              <p className="text-[11px] text-stone-500 font-serif">
                {language === 'ku' ? 'دەستکاری زانیارییەکان و ناونیشانی بارکردن لێرە بکە' : 'Manage your contact details and default shipping address'}
              </p>
            </div>
          </div>

          {successMsg && (
            <div className="mb-5 flex items-start gap-2 bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-800 font-medium">
              <CheckCircle className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 flex items-start gap-2 bg-red-50 border border-red-200 p-3.5 text-xs text-red-800 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleUpdate} className="space-y-4">
            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                {language === 'ku' ? 'ناوی سیانی *' : 'Full Name *'}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs focus:border-stone-900 focus:outline-none"
                placeholder="e.g. Karwan Azad"
              />
            </div>

            {/* Phone Number */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                {language === 'ku' ? 'ژمارەی مۆبایل *' : 'Phone Number *'}
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs focus:border-stone-900 focus:outline-none font-mono"
                placeholder="e.g. 07501234567"
              />
            </div>

            {/* City Dropdown */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                {language === 'ku' ? 'شار *' : 'City *'}
              </label>
              <select
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs focus:border-stone-900 focus:outline-none"
              >
                <option value="">{language === 'ku' ? 'شار هەڵبژێرە' : 'Select City'}</option>
                {citiesList.map((item) => (
                  <option key={item.en} value={item.en}>
                    {language === 'ku' ? `${item.ku} (${item.en})` : item.en}
                  </option>
                ))}
              </select>
            </div>

            {/* Neighborhood / District */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                {language === 'ku' ? 'گەڕەک / قەزا *' : 'Neighborhood / District *'}
              </label>
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs focus:border-stone-900 focus:outline-none"
                placeholder="e.g. Bakhtiyari"
              />
            </div>

            {/* Full Address */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                {language === 'ku' ? 'ناونیشانی تەواو *' : 'Full Address *'}
              </label>
              <textarea
                required
                value={detailedAddress}
                onChange={(e) => setDetailedAddress(e.target.value)}
                rows={3}
                className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs focus:border-stone-900 focus:outline-none resize-none"
                placeholder="Street name, landmark details, house no."
              />
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full rounded-none border border-stone-950 bg-stone-950 py-3.5 text-xs font-bold uppercase tracking-widest text-white hover:bg-stone-900 active:bg-stone-800 disabled:opacity-55 cursor-pointer flex items-center justify-center gap-2 font-mono"
            >
              <Save className="h-4 w-4" />
              <span>{isSaving ? t('saving') : (language === 'ku' ? 'پاشەکەوتکردنی گۆڕانکارییەکان' : 'Save Changes')}</span>
            </button>
          </form>

          {/* Premium UI Sound Effects section */}
          <div className="mt-10 pt-8 border-t border-stone-200 space-y-4">
            <div className="flex items-center gap-3">
              <Volume2 className="h-5 w-5 text-stone-900" />
              <div>
                <h2 className="text-xs font-bold uppercase tracking-widest text-stone-900">
                  {language === 'ku' ? 'کاریگەری دەنگی نێوانڕوو' : 'UI Sound Effects'}
                </h2>
                <p className="text-[10px] text-stone-500 font-serif">
                  {language === 'ku' 
                    ? 'چالاککردنی کاریگەری دەنگی زۆر ناسک و بێزارنەکەر بۆ گشت کارلێکە گرنگەکان' 
                    : 'Configure subtle, modern audio feedback for your website interactions'}
                </p>
              </div>
            </div>

            <div className="bg-stone-50 border border-stone-200 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-700">
                  {language === 'ku' ? 'دەنگەکان چالاک بکە' : 'Enable Interaction Sounds'}
                </span>
                <button
                  type="button"
                  onClick={handleToggleSound}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    soundEnabled ? 'bg-stone-900' : 'bg-stone-200'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      soundEnabled ? (language === 'ku' ? 'translate-x-0 -translate-x-5' : 'translate-x-5') : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {soundEnabled && (
                <div className="space-y-2">
                  <div className="flex justify-between text-[11px] text-stone-600 font-medium">
                    <span>{language === 'ku' ? 'پلەی دەنگ' : 'Volume Level'}</span>
                    <span className="font-mono">{Math.round(soundVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="1.0"
                    step="0.05"
                    value={soundVolume}
                    onChange={handleVolumeChange}
                    className="w-full h-1 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-stone-900"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Orders History Tab */}
      {activeTab === 'orders' && (
        <div className="border border-stone-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 border-b border-stone-100 pb-4 mb-2">
            <ShoppingBag className="h-6 w-6 text-stone-900" />
            <div>
              <h1 className="text-base font-bold uppercase tracking-wider text-stone-900">
                {language === 'ku' ? 'لیستی کڕینەکانم' : 'My Purchase History'}
              </h1>
              <p className="text-[11px] text-stone-500 font-serif">
                {language === 'ku' ? 'سەیری بارودۆخ و زانیاری هەموو کڕینەکانت لێرە بکە' : 'Review status, delivery metrics, and view secure receipts for all orders'}
              </p>
            </div>
          </div>

          {ordersLoading ? (
            <div className="text-center py-16 flex flex-col items-center justify-center gap-3">
              <Loader2 className="h-7 w-7 animate-spin text-stone-900" />
              <p className="text-xs text-stone-500 font-mono uppercase tracking-wider">
                {language === 'ku' ? 'خەریکە باردەکرێت...' : 'Retrieving secured orders...'}
              </p>
            </div>
          ) : ordersError ? (
            <div className="bg-red-50 border border-red-200 p-4 text-xs text-red-800 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{ordersError}</span>
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-16 space-y-4 border border-dashed border-stone-300">
              <p className="text-stone-400 text-xs font-serif italic">
                {language === 'ku' ? 'تۆ تا ئێستا هیچ کاڵایەکت نەکڕیوە.' : 'You have not placed any orders yet.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const formattedDate = new Date(order.created_at).toLocaleDateString(language === 'ku' ? 'ku-IQ' : 'en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                });
                
                const rate = order.exchange_rate_at_purchase || 1500;
                const totalIqd = Math.round(order.total_amount_usd * rate);

                const createdTime = new Date(order.created_at).getTime();
                const now = Date.now();
                const diffMs = now - createdTime;
                const limitMs = 5 * 60 * 1000;
                const remainingMs = Math.max(0, limitMs - diffMs);
                
                const showCountdown = remainingMs > 0 && order.status !== 'Cancelled' && order.status !== 'Shipped' && order.status !== 'Delivered' && order.status !== 'Preparing' && order.status !== 'Ready for Delivery' && order.status !== 'Out for Delivery';
                
                const totalSeconds = Math.floor(remainingMs / 1000);
                const minutes = Math.floor(totalSeconds / 60);
                const seconds = totalSeconds % 60;
                const countdownText = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

                return (
                  <div key={order.id} className="border border-stone-200 bg-stone-50 p-5 space-y-4 flex flex-col gap-4">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-stone-900 bg-white border border-stone-200 px-2 py-0.5 select-all">
                            {order.id}
                          </span>
                          
                          {/* Status Badge */}
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest ${
                            order.status === 'Cancelled' ? 'bg-red-100 text-red-700' :
                            order.status === 'Delivered' ? 'bg-emerald-100 text-emerald-700' :
                            order.status === 'Shipped' ? 'bg-blue-100 text-blue-700' :
                            order.status === 'Preparing' ? 'bg-amber-100 text-amber-700' :
                            showCountdown ? 'bg-amber-100 text-amber-800' :
                            'bg-stone-200 text-stone-700'
                          }`}>
                            <span className={`h-1 w-1 rounded-full ${
                              order.status === 'Cancelled' ? 'bg-red-500' :
                              order.status === 'Delivered' ? 'bg-emerald-500' :
                              order.status === 'Shipped' ? 'bg-blue-500' :
                              order.status === 'Preparing' ? 'bg-amber-500' :
                              showCountdown ? 'bg-amber-500 animate-pulse' :
                              'bg-stone-400'
                            }`} />
                            {order.status === 'Pending' && showCountdown ? (language === 'ku' ? 'چاوەڕوانە (کات ماوە بۆ هەڵوەشاندنەوە)' : 'Pending (Cancellable)') : order.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                          <div className="flex items-center gap-1.5 text-stone-500 font-serif">
                            <Calendar className="h-3.5 w-3.5 text-stone-400" />
                            <span>{formattedDate}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-stone-500">
                            <CreditCard className="h-3.5 w-3.5 text-stone-400" />
                            <span>
                              {order.payment_method === 'COD' 
                                ? (language === 'ku' ? 'پارەدان لە گەیاندن' : 'COD') 
                                : order.payment_method}
                            </span>
                          </div>
                        </div>

                        {/* Display some product items summary inside the card for high density premium feeling */}
                        {order.items && order.items.length > 0 && (
                          <p className="text-[10px] text-stone-400 uppercase tracking-wider font-semibold">
                            {order.items.length} {order.items.length === 1 ? (language === 'ku' ? 'کاڵا' : 'item') : (language === 'ku' ? 'کاڵاکان' : 'items')} — {
                              order.items.map(item => language === 'ku' ? item.product_name_ku : item.product_name_en).join(', ')
                            }
                          </p>
                        )}
                      </div>

                      <div className="flex items-end justify-between md:flex-col md:justify-center md:items-end gap-3 border-t md:border-t-0 border-stone-200 pt-3 md:pt-0">
                        {/* Price breakdown */}
                        <div className="md:text-right font-mono">
                          <p className="text-sm font-bold text-stone-900">${order.total_amount_usd.toFixed(2)}</p>
                          <p className="text-[10px] text-stone-500">~{totalIqd.toLocaleString()} IQD</p>
                        </div>

                        {/* View Receipt button (ONE button constraint) */}
                        <button
                          onClick={() => {
                            sounds.playClick();
                            setSelectedOrderForReceipt(order);
                          }}
                          className="inline-flex items-center gap-2 border border-stone-900 hover:bg-stone-950 hover:text-white bg-white text-stone-900 px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>{language === 'ku' ? 'بینینی پسوولە' : 'View Receipt'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Cancellation Section */}
                    {order.status !== 'Cancelled' && (
                      <div className="mt-1 border-t border-stone-200/60 pt-3">
                        {showCountdown ? (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-amber-50 border border-amber-200 p-3.5">
                            <div className="space-y-1">
                              <p className="text-[11px] font-medium text-amber-800">
                                {language === 'ku'
                                  ? 'دەتوانیت ئەم داواکارییە هەڵبوەشێنیتەوە لە ماوەی ٥ خولەکی سەرەتادا.'
                                  : 'You can cancel this order within the next 5 minutes.'}
                              </p>
                              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 font-mono">
                                <Clock className="h-3.5 w-3.5 animate-pulse text-amber-600" />
                                <span>{countdownText}</span>
                              </div>
                            </div>

                            {cancellingOrderId === order.id ? (
                              <div className="flex items-center gap-2">
                                <DeleteButton
                                  disabled={isCancelling}
                                  onClick={() => handleCancelOrder(order.id)}
                                  label={isCancelling ? (language === 'ku' ? 'خەریکە...' : 'Cancelling...') : (language === 'ku' ? 'دڵنیام لە سڕینەوە' : 'Confirm Delete')}
                                />
                                <button
                                  disabled={isCancelling}
                                  onClick={() => setCancellingOrderId(null)}
                                  className="bg-stone-200 hover:bg-stone-300 text-stone-800 text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 transition-colors"
                                >
                                  {language === 'ku' ? 'پاشگەزبوونەوە' : 'Cancel'}
                                </button>
                              </div>
                            ) : (
                              <DeleteButton
                                onClick={() => {
                                  sounds.playClick();
                                  setCancellingOrderId(order.id);
                                }}
                                label={language === 'ku' ? 'هەڵوەشاندنەوە' : 'Cancel Order'}
                              />
                            )}
                          </div>
                        ) : (
                          /* Cancellation period ended or confirmed badge */
                          <div className="inline-flex items-center gap-1.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2">
                            <Check className="h-4 w-4 text-emerald-600" />
                            <span className="font-semibold uppercase tracking-wider text-[10px]">
                              {language === 'ku' ? 'داواکاری پشتڕاستکرایەوە (ماوەی هەڵوەشاندنەوە کۆتایی پێهات)' : 'Order Confirmed (Cancellation Period Ended)'}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {order.status === 'Cancelled' && (
                      <div className="mt-1 border-t border-stone-200/60 pt-3">
                        <div className="inline-flex items-center gap-1.5 text-xs text-red-800 bg-red-50 border border-red-200 px-3 py-2">
                          <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                          <span className="font-semibold uppercase tracking-wider text-[10px]">
                            {order.cancelled_by === 'customer' 
                              ? (language === 'ku' ? 'لەلایەن کڕیارەوە هەڵوەشێنرایەوە' : 'Cancelled by Customer')
                              : (language === 'ku' ? 'لەلایەن بەڕێوەبەرەوە هەڵوەشێنرایەوە' : 'Cancelled')}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

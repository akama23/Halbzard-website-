/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Truck, Landmark, CreditCard, ChevronRight, CheckCircle2, ShoppingBag, ArrowRight, AlertTriangle, XCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useCart } from '../../context/CartContext';
import { Profile, Coupon } from '../../types';
import CouponInput from './CouponInput';
import Delivery3DLoader from './Delivery3DLoader';
import CtaBuyButton from '../CtaBuyButton';
import { printThermalReceipt } from '../../lib/printUtils';
import { sounds } from '../../lib/soundEffects';

interface CheckoutPageProps {
  userSession: { id: string; email?: string; name: string; isGuest?: boolean } | null;
  profile: Profile | null;
  onProfileUpdate: (updatedProfile: Profile) => void;
  exchangeRate: number;
  shippingErbil: number;
  shippingOutside: number;
  onOrderSuccess: (orderId: string) => void;
  onBackToShop: () => void;
}

export default function CheckoutPage({
  userSession,
  profile,
  onProfileUpdate,
  exchangeRate,
  shippingErbil,
  shippingOutside,
  onOrderSuccess,
  onBackToShop,
}: CheckoutPageProps) {
  const { language, t } = useLanguage();
  const { cartItems, getCartSubtotalUsd, clearCart } = useCart();

  // Onboarding Form State
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formGovernorate, setFormGovernorate] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formDistrict, setFormDistrict] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFormError, setProfileFormError] = useState<string | null>(null);

  // Checkout Specific States
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [confirmingOrder, setConfirmingOrder] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Reservation States
  const [reservationError, setReservationError] = useState<string | null>(null);
  const [reservationExpiresAt, setReservationExpiresAt] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  // Manage stock reservation
  useEffect(() => {
    if (!userSession || cartItems.length === 0) return;

    const productIds = cartItems.map((item) => item.product.id);

    const performReservation = async () => {
      try {
        const response = await fetch('/api/reservations/reserve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: userSession.id,
            productIds,
          }),
        });

        if (!response.ok) {
          let errorMsg = 'Failed to reserve items.';
          try {
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
              const data = await response.json();
              errorMsg = language === 'ku' ? (data.errorKu || data.error) : (data.errorEn || data.error) || errorMsg;
            }
          } catch (e) {
            console.error('Failed to parse error response:', e);
          }
          setReservationError(errorMsg);
          return;
        }

        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await response.json();
          if (data.success) {
            setReservationError(null);
            setReservationExpiresAt(data.expiresAt);
          } else {
            const errMsg = language === 'ku' ? (data.errorKu || data.error) : (data.errorEn || data.error);
            setReservationError(errMsg || 'Some items are reserved by another user.');
          }
        } else {
          console.warn('Received non-JSON response from reservation endpoint.');
        }
      } catch (err) {
        console.error('Reservation failed:', err);
      }
    };

    // Initial reserve
    performReservation();

    // Extend reservation every 30 seconds
    const intervalId = setInterval(performReservation, 30000);

    // Release reservations on unmount/leaving checkout page
    return () => {
      clearInterval(intervalId);
      fetch('/api/reservations/release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userSession.id }),
      }).catch((e) => console.error('Failed to release reservation on leave:', e));
    };
  }, [userSession, cartItems, language]);

  // Live countdown timer for the reservation expiration
  useEffect(() => {
    if (!reservationExpiresAt) {
      setTimeLeft(null);
      return;
    }

    const updateTimer = () => {
      const remaining = Math.max(0, Math.floor((reservationExpiresAt - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining <= 0) {
        setReservationError(
          language === 'ku'
            ? 'کاتی وەرگرتنی ئەم کاڵایە بەسەرچوو. تکایە لاپەڕەکە نوێ بکەرەوە بۆ گرتنی دووبارە.'
            : 'Your temporary reservation has expired. Please refresh to try reserving again.'
        );
      }
    };

    updateTimer();
    const timerId = setInterval(updateTimer, 1000);

    return () => clearInterval(timerId);
  }, [reservationExpiresAt, language]);

  const formatTimeLeft = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const [isDraftLoaded, setIsDraftLoaded] = useState(false);

  // Load draft on mount / userSession change / profile change
  useEffect(() => {
    if (!userSession) return;

    const saveKey = `halbzard_checkout_autosave_${userSession.id}`;
    const saved = localStorage.getItem(saveKey);
    let draftLoaded = false;

    if (saved) {
      try {
        const draft = JSON.parse(saved);
        setFormName(draft.formName ?? '');
        setFormPhone(draft.formPhone ?? '');
        setFormGovernorate(draft.formGovernorate ?? '');
        setFormCity(draft.formCity ?? '');
        setFormDistrict(draft.formDistrict ?? '');
        setFormAddress(draft.formAddress ?? '');
        setDeliveryNotes(draft.deliveryNotes ?? '');
        draftLoaded = true;
      } catch (e) {
        console.error('Failed to parse checkout draft', e);
      }
    }

    if (!draftLoaded) {
      if (profile) {
        setFormName(profile.full_name || userSession.name || '');
        setFormPhone(profile.phone || '');
        setFormGovernorate(profile.governorate || '');
        setFormCity(profile.city || '');
        setFormDistrict(profile.district || '');
        setFormAddress(profile.detailed_address || '');
      } else {
        setFormName(userSession.name || '');
        setFormPhone('');
        setFormGovernorate('');
        setFormCity('');
        setFormDistrict('');
        setFormAddress('');
      }
      setDeliveryNotes('');
    }

    setIsDraftLoaded(true);
  }, [profile, userSession]);

  // Save draft on changes
  useEffect(() => {
    if (!userSession || !isDraftLoaded) return;
    const saveKey = `halbzard_checkout_autosave_${userSession.id}`;
    const draft = {
      formName,
      formPhone,
      formGovernorate,
      formCity,
      formDistrict,
      formAddress,
      deliveryNotes,
    };
    localStorage.setItem(saveKey, JSON.stringify(draft));
  }, [formName, formPhone, formGovernorate, formCity, formDistrict, formAddress, deliveryNotes, userSession, isDraftLoaded]);

  // State to track if the user has manually applied or removed a coupon
  const [isManuallyModified, setIsManuallyModified] = useState(false);

  // Auto-apply eligible campaigns
  useEffect(() => {
    if (!userSession || isManuallyModified || cartItems.length === 0) return;

    const checkAutoApply = async () => {
      try {
        const response = await fetch('/api/coupons/auto-apply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subtotal: getCartSubtotalUsd(),
            userId: userSession.id,
            cartItems: cartItems,
          }),
        });
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.candidates && data.candidates.length > 0) {
            const bestCandidate = data.candidates[0];
            setAppliedCoupon(bestCandidate.coupon);
            setDiscountAmount(bestCandidate.discountAmountUsd);
          } else {
            setAppliedCoupon(null);
            setDiscountAmount(0);
          }
        }
      } catch (err) {
        console.error('Error fetching auto-apply coupons:', err);
      }
    };

    checkAutoApply();
  }, [userSession, cartItems, isManuallyModified]);

  const validateIraqiPhone = (phone: string) => {
    // Standard Iraq format: 0750xxxxxxx, 0770xxxxxxx, 0780xxxxxxx, etc. (11 digits starting with 07)
    const cleaned = phone.replace(/[\s-]/g, '');
    const regex = /^07[3-9]\d{8}$/;
    return regex.test(cleaned);
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userSession) return;

    setProfileFormError(null);

    if (!formName.trim()) {
      setProfileFormError(language === 'ku' ? 'تکایە ناوی تەواو بنووسە' : 'Full Name is required.');
      return;
    }

    if (!validateIraqiPhone(formPhone)) {
      setProfileFormError(
        language === 'ku'
          ? 'ژمارەی مۆبایل نادروستە. پێویستە بە شێوازی 0750xxxxxxx یان هاوشێوەی بێت (١١ ژمارە)'
          : 'Invalid Iraqi/Kurdish phone format. Must be 11 digits starting with 07.'
      );
      return;
    }

    if (!formGovernorate) {
      setProfileFormError(language === 'ku' ? 'تکایە پارێزگا هەڵبژێرە' : 'Please select a governorate.');
      return;
    }

    if (!formCity.trim() || !formDistrict.trim() || !formAddress.trim()) {
      setProfileFormError(language === 'ku' ? 'تکایە هەموو خانە ناونیشانییەکان پڕ بکەرەوە' : 'Please complete all address fields.');
      return;
    }

    setSavingProfile(true);

    try {
      const response = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: userSession.id,
          full_name: formName.trim(),
          phone: formPhone.trim(),
          governorate: formGovernorate,
          city: formCity.trim(),
          district: formDistrict.trim(),
          detailed_address: formAddress.trim(),
        }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        onProfileUpdate(data.profile);
        // Clear onboarding autosave draft since it's now saved to database
        const saveKey = `halbzard_checkout_autosave_${userSession.id}`;
        localStorage.removeItem(saveKey);
      } else {
        setProfileFormError(language === 'ku' ? 'شکستی هێنا لە پاشەکەوتکردن' : 'Failed to save delivery profile.');
      }
    } catch (err) {
      setProfileFormError(language === 'ku' ? 'کێشەی تۆڕ ڕوویدا' : 'Network communication failure.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Check if user's profile is fully registered/complete
  const isProfileComplete = profile && profile.phone && profile.governorate && profile.city;

  // Shipping logic based on Governorate selection
  const isErbil = profile?.governorate?.toLowerCase() === 'erbil' || profile?.governorate === 'هەولێر';
  const rawShippingCost = isProfileComplete 
    ? (isErbil ? shippingErbil : shippingOutside) 
    : 0;
  const shippingCost = appliedCoupon?.discount_type === 'free_shipping' ? 0 : rawShippingCost;

  const subtotalUSD = getCartSubtotalUsd();
  const totalUSD = subtotalUSD + shippingCost - discountAmount;

  const subtotalIQD = Math.round(subtotalUSD * exchangeRate);
  const shippingIQD = Math.round(shippingCost * exchangeRate);
  const discountIQD = Math.round(discountAmount * exchangeRate);
  const totalIQD = Math.round(totalUSD * exchangeRate);

  const cartProductImages = cartItems
    .map((item) => item.product?.images?.[0])
    .filter((img): img is string => Boolean(img));

  const handleConfirmOrder = async () => {
    if (!profile || !userSession) return;
    if (reservationError) {
      setCheckoutError(reservationError);
      return;
    }
    setConfirmingOrder(true);
    setCheckoutError(null);

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: userSession.id,
          cartItems: cartItems,
          shippingCostUsd: shippingCost,
          exchangeRateAtPurchase: exchangeRate,
          appliedCouponId: appliedCoupon ? appliedCoupon.id : null,
          discountAmountUsd: discountAmount,
          paymentMethod: 'COD',
          deliveryNotes: deliveryNotes.trim(),
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        sounds.playOrderSuccess();

        // Brief delay to allow full 3D delivery animation experience
        setTimeout(() => {
          clearCart();
          onOrderSuccess(data.orderId);
          const saveKey = `halbzard_checkout_autosave_${userSession.id}`;
          localStorage.removeItem(saveKey);
          setConfirmingOrder(false);
        }, 1800);
      } else {
        sounds.playOrderFailed();
        setCheckoutError(language === 'ku' ? data.error || 'هەڵەیەک ڕوویدا لە کاتی ناردنی کڕین' : data.error || 'Failed to confirm order.');
        setConfirmingOrder(false);
      }
    } catch (err) {
      sounds.playOrderFailed();
      setCheckoutError(language === 'ku' ? 'تۆڕەکە ناچالاکە، تکایە دووبارە هەوڵبدەرەوە' : 'Network error during transaction processing.');
      setConfirmingOrder(false);
    }
  };

  const handleRejectOrder = async () => {
    setIsRejecting(true);
    sounds.playError();

    try {
      if (userSession) {
        await fetch('/api/reservations/release', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: userSession.id }),
        }).catch((e) => console.error('Failed to release reservation on reject:', e));
      }
    } catch (err) {
      console.error('Failed to release reservation:', err);
    } finally {
      setIsRejecting(false);
      setShowRejectModal(false);
      clearCart();
      onBackToShop();
    }
  };

  // 1. If profile is incomplete, render the Complete Profile Onboarding Form
  if (!isProfileComplete) {
    return (
      <div className="max-w-xl mx-auto border border-stone-200 bg-white p-6 sm:p-8">
        <div className="text-center space-y-2 mb-6">
          <h1 className="text-lg font-bold uppercase tracking-widest text-stone-900 font-sans">
            {t('complete_profile_title')}
          </h1>
          <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
            {t('complete_profile_desc')}
          </p>
        </div>

        {profileFormError && (
          <div className="mb-5 flex items-start gap-2 bg-red-50 border border-red-200 p-3 text-xs text-red-800">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{profileFormError}</span>
          </div>
        )}

        <form onSubmit={handleProfileSubmit} className="space-y-4">
          {/* Full Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              {t('full_name')} *
            </label>
            <input
              type="text"
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs focus:border-stone-900 focus:outline-none"
              placeholder="e.g. Karwan Azad"
            />
          </div>

          {/* Phone Number */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-baseline">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                {t('phone_number')} *
              </label>
              <span className="text-[10px] text-stone-400 font-mono">{t('phone_hint')}</span>
            </div>
            <input
              type="tel"
              required
              value={formPhone}
              onChange={(e) => setFormPhone(e.target.value)}
              className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs focus:border-stone-900 focus:outline-none"
              placeholder="07501234567"
            />
          </div>

          {/* Governorate */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              {t('governorate')} *
            </label>
            <select
              required
              value={formGovernorate}
              onChange={(e) => setFormGovernorate(e.target.value)}
              className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs focus:border-stone-900 focus:outline-none"
            >
              <option value="">{t('select_governorate')}</option>
              <option value="Erbil">{language === 'ku' ? 'هەولێر (Erbil)' : 'Erbil'}</option>
              <option value="Sulaymaniyah">{language === 'ku' ? 'سلێمانی (Sulaymaniyah)' : 'Sulaymaniyah'}</option>
              <option value="Duhok">{language === 'ku' ? 'دهۆک (Duhok)' : 'Duhok'}</option>
              <option value="Halabja">{language === 'ku' ? 'هەڵبژە (Halabja)' : 'Halabja'}</option>
              <option value="Kirkuk">{language === 'ku' ? 'کەرکووک (Kirkuk)' : 'Kirkuk'}</option>
              <option value="Baghdad">{language === 'ku' ? 'بەغداد (Baghdad)' : 'Baghdad'}</option>
              <option value="Other">{language === 'ku' ? 'پارێزگاکانی تر (Other)' : 'Other'}</option>
            </select>
          </div>

          {/* City */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              {t('city')} *
            </label>
            <input
              type="text"
              required
              value={formCity}
              onChange={(e) => setFormCity(e.target.value)}
              className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs focus:border-stone-900 focus:outline-none"
              placeholder="e.g. Erbil, Koya, Soran..."
            />
          </div>

          {/* District */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              {t('district')} *
            </label>
            <input
              type="text"
              required
              value={formDistrict}
              onChange={(e) => setFormDistrict(e.target.value)}
              className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs focus:border-stone-900 focus:outline-none"
              placeholder="e.g. Bakhtiyari, Gulan, Dream City..."
            />
          </div>

          {/* Detailed Address */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              {t('detailed_address')} *
            </label>
            <textarea
              required
              value={formAddress}
              onChange={(e) => setFormAddress(e.target.value)}
              rows={3}
              className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs focus:border-stone-900 focus:outline-none resize-none"
              placeholder="House Number, Street details, landmarks near you..."
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full rounded-none border border-stone-950 bg-stone-950 py-3.5 text-xs font-bold uppercase tracking-widest text-white hover:bg-stone-900 active:bg-stone-800 disabled:opacity-55"
          >
            {savingProfile ? t('saving') : t('save')}
          </button>
        </form>
      </div>
    );
  }

  // 2. If profile is complete, render checkout split summaries
  return (
    <div className="space-y-8 relative">
      {/* 3D Delivery Box Packaging Animation Modal */}
      {confirmingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/80 backdrop-blur-md p-4 animate-fade-in">
          <div className="bg-white border border-stone-200 shadow-2xl p-6 sm:p-8 max-w-lg w-full text-center space-y-4">
            <Delivery3DLoader
              productImages={cartProductImages}
              title={
                language === 'ku'
                  ? 'کاڵاکانت لە ئامادەکردندان بۆ گەیاندن...'
                  : 'Packaging & Dispatching Purchased Items...'
              }
              subtitle={
                language === 'ku'
                  ? 'وێنەی کاڵاکانت دەخرێنە ناو کارتۆنی گەیاندنەوە'
                  : 'Your purchased items are directly placed inside the 3D isometric delivery containers.'
              }
            />
          </div>
        </div>
      )}

      {timeLeft !== null && !reservationError && (
        <div className="flex items-center justify-between bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 rounded-none animate-pulse">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
            <span className="font-medium">
              {language === 'ku'
                ? '⚠️ ئەم کاڵا دەگمەنانە تەنها بۆ تۆ گیراون بۆ ماوەی دیاریکراو'
                : '⚠️ These unique items are temporarily reserved for you to complete checkout'}
            </span>
          </div>
          <span className="font-mono font-bold text-stone-950 bg-white border border-amber-300 px-2.5 py-1 text-xs">
            {formatTimeLeft(timeLeft)}
          </span>
        </div>
      )}

      {reservationError && (
        <div className="bg-red-50 border border-red-200 p-6 text-center space-y-4 rounded-none">
          <div className="flex justify-center">
            <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center text-red-600">
              <AlertTriangle className="h-6 w-6" />
            </div>
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold uppercase tracking-wider text-red-950">
              {language === 'ku' ? 'کاڵاکە لە ئێستادا بەردەست نییە' : 'Item Reservation Conflict'}
            </h3>
            <p className="text-xs text-red-800 max-w-md mx-auto leading-relaxed font-semibold">
              {reservationError}
            </p>
          </div>
          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={onBackToShop}
              className="border border-stone-900 bg-white text-stone-900 px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-stone-50 transition-colors cursor-pointer"
            >
              {language === 'ku' ? 'گەڕانەوە بۆ پێشانگا' : 'Back to Shop'}
            </button>
            <button
              onClick={() => window.location.reload()}
              className="border border-transparent bg-stone-950 text-white px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-stone-900 transition-colors cursor-pointer"
            >
              {language === 'ku' ? 'نوێکردنەوە' : 'Refresh Page'}
            </button>
          </div>
        </div>
      )}

      <h1 className="text-xl font-bold tracking-tight text-stone-900 font-sans">
        {language === 'ku' ? 'تەواوکردنی بارکردن و پارەدان' : 'Shipping & Checkout'}
      </h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left column: address review, payment review, coupon field */}
        <div className="lg:col-span-2 space-y-6">
          {/* Shipping delivery summary block */}
          <div className="border border-stone-200 bg-white p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-stone-100 pb-3 justify-between">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-stone-700" />
                <h3 className="text-xs font-bold uppercase tracking-widest text-stone-900">
                  {language === 'ku' ? 'ناونیشانی گەیاندن' : 'Delivery Details'}
                </h3>
              </div>
              <button
                onClick={() => {
                  // Trigger form reload
                  onProfileUpdate({ ...profile, phone: '', governorate: '' });
                }}
                className="text-[10px] font-mono font-bold text-stone-400 hover:text-stone-900 hover:underline uppercase"
              >
                {t('edit')}
              </button>
            </div>

            <div className="text-xs space-y-1 text-stone-600">
              <p className="font-bold text-stone-900 text-sm">{profile.full_name}</p>
              <p className="font-mono">{profile.phone}</p>
              <p className="mt-2 font-medium text-stone-800">
                {profile.governorate}, {profile.city}, {profile.district}
              </p>
              <p className="italic font-mono">{profile.detailed_address}</p>
            </div>
          </div>

          {/* Coupon input code */}
          <CouponInput
            cartSubtotalUsd={subtotalUSD}
            appliedCoupon={appliedCoupon}
            onApplyCoupon={(coupon, discAmt) => {
              setAppliedCoupon(coupon);
              setDiscountAmount(discAmt);
              setIsManuallyModified(true);
            }}
            onRemoveCoupon={() => {
              setAppliedCoupon(null);
              setDiscountAmount(0);
              setIsManuallyModified(true);
            }}
            exchangeRate={exchangeRate}
            userId={userSession?.id}
            cartItems={cartItems}
          />

          {/* Payment COD block default */}
          <div className="border border-stone-200 bg-white p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
              <Landmark className="h-4 w-4 text-stone-700" />
              <h3 className="text-xs font-bold uppercase tracking-widest text-stone-900">
                {t('payment_method')}
              </h3>
            </div>

            <div className="flex items-start gap-3 bg-stone-50 border border-stone-200 p-4">
              <div className="h-4 w-4 rounded-full border-4 border-stone-950 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-bold text-stone-900">
                  {language === 'ku' ? 'کاش لە کاتی گەیاندن (COD)' : 'Cash on Delivery (COD)'}
                </p>
                <p className="text-stone-500 leading-relaxed">{t('cod_description')}</p>
                
                {/* Visual placeholders for digital integrations */}
                <div className="flex gap-2 pt-2.5 flex-wrap">
                  <span className="px-2 py-1 border border-stone-200 bg-white text-[9px] font-mono text-stone-400 font-semibold rounded uppercase">FIB (Coming Soon)</span>
                  <span className="px-2 py-1 border border-stone-200 bg-white text-[9px] font-mono text-stone-400 font-semibold rounded uppercase">FastPay (Coming Soon)</span>
                  <span className="px-2 py-1 border border-stone-200 bg-white text-[9px] font-mono text-stone-400 font-semibold rounded uppercase">ZainCash (Coming Soon)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Delivery Notes */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              {t('delivery_notes_label')}
            </label>
            <input
              type="text"
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              placeholder="e.g. Please call before 3PM, deliver near the mosque..."
              className="w-full border border-stone-200 bg-white px-3 py-2.5 text-xs focus:border-stone-900 focus:outline-none"
            />
          </div>
        </div>

        {/* Right column: checkout totals order summary */}
        <div className="lg:col-span-1">
          <div className="border border-stone-200 bg-white p-5 space-y-6 sticky top-24">
            <h3 className="text-xs font-bold uppercase tracking-widest text-stone-900 border-b border-stone-100 pb-3">
              {t('cart_summary')}
            </h3>

            {/* Sub-item review list */}
            <div className="space-y-3 max-h-40 overflow-y-auto pr-1">
              {cartItems.map((item, index) => {
                const itemPrice = item.product.discount_info ? item.product.discount_info.discounted_price_usd : item.product.price_usd;
                return (
                  <div key={index} className="flex justify-between text-xs font-mono">
                    <span className="text-stone-500 truncate max-w-[150px]">
                      {language === 'ku' ? item.product.name_ku : item.product.name_en}
                    </span>
                    <span className="text-stone-900 font-bold font-mono">
                      {item.quantity}x (${itemPrice.toFixed(2)})
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-3.5 text-xs border-t border-stone-100 pt-4">
              {/* Subtotal */}
              <div className="flex justify-between">
                <span className="text-stone-500">{t('subtotal')}</span>
                <div className="text-right">
                  <span className="font-mono text-stone-900 font-bold">${subtotalUSD.toFixed(2)}</span>
                  <span className="block text-[10px] text-stone-400 font-mono">
                    ~{subtotalIQD.toLocaleString()} {t('currency_iqd')}
                  </span>
                </div>
              </div>

              {/* Discount if coupon active */}
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>{t('discount')}</span>
                  <div className="text-right">
                    <span className="font-mono font-bold">-${discountAmount.toFixed(2)}</span>
                    <span className="block text-[10px] font-mono">
                      ~{discountIQD.toLocaleString()} {t('currency_iqd')}
                    </span>
                  </div>
                </div>
              )}

              {/* Shipping dynamic */}
              <div className="flex justify-between">
                <span className="text-stone-500">{t('shipping')}</span>
                <div className="text-right">
                  <span className="font-mono text-stone-900 font-bold">${shippingCost.toFixed(2)}</span>
                  <span className="block text-[10px] text-stone-400 font-mono">
                    ~{shippingIQD.toLocaleString()} {t('currency_iqd')}
                  </span>
                </div>
              </div>

              {/* Live exchange rate label */}
              <div className="bg-stone-50 p-2 border border-stone-100 flex justify-between items-center text-[10px] text-stone-400 font-mono">
                <span>{t('exchange_rate_label')}</span>
                <span className="font-bold">1 USD = {exchangeRate} IQD</span>
              </div>

              {/* Final Payable */}
              <div className="flex justify-between border-t border-stone-300 pt-4 text-sm font-bold">
                <span className="text-stone-950">{t('total_to_pay')}</span>
                <div className="text-right">
                  <span className="font-mono text-stone-950">${totalUSD.toFixed(2)}</span>
                  <span className="block text-xs text-stone-500 font-mono font-normal">
                    ~{totalIQD.toLocaleString()} {t('currency_iqd')}
                  </span>
                </div>
              </div>
            </div>

            {checkoutError && (
              <div className="rounded-none bg-red-50 border border-red-200 p-3 text-xs text-red-800 text-center">
                {checkoutError}
              </div>
            )}

            <div className="w-full flex flex-col gap-3">
              <CtaBuyButton
                onClick={handleConfirmOrder}
                disabled={confirmingOrder || isRejecting || !!reservationError}
                className="w-full py-4 text-xs"
              >
                {confirmingOrder ? (
                  <>
                    <svg className="h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>{t('loading')}</span>
                  </>
                ) : (
                  <span>{t('confirm_order')}</span>
                )}
              </CtaBuyButton>

              <CtaBuyButton
                onClick={() => setShowRejectModal(true)}
                disabled={confirmingOrder || isRejecting}
                variant="reject"
                className="w-full py-4 text-xs"
              >
                {isRejecting ? (
                  <>
                    <svg className="h-4 w-4 animate-spin text-red-500" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>{language === 'ku' ? 'لە پرۆسەی ڕەفزکردنەوە...' : 'Rejecting...'}</span>
                  </>
                ) : (
                  <div className="flex items-center justify-center gap-2">
                    <XCircle className="h-4 w-4 text-red-400 shrink-0" />
                    <span>{language === 'ku' ? 'ڕەفزکردنەوە' : 'Reject Order'}</span>
                  </div>
                )}
              </CtaBuyButton>
            </div>
          </div>
        </div>
      </div>

      {/* Reject Order Modal Confirmation */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-2xl bg-stone-900 border border-stone-800 p-6 text-stone-100 shadow-2xl space-y-5 text-start">
            <div className="flex items-center gap-3 text-red-500 border-b border-stone-800 pb-3">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h3 className="text-base font-bold">
                {language === 'ku' ? 'ڕەفزکردنەوەی داواکاری' : 'Reject / Cancel Order'}
              </h3>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">
              {language === 'ku'
                ? 'ئایا دڵنیایت لە ڕەفزکردنەوەی ئەم داواکارییە؟ کاڵاکانی ناو سەبەتەکەت و هەڵبژاردنەکانت لادەبرێن.'
                : 'Are you sure you want to reject and cancel this order? Your cart items and checkout reservations will be cleared.'}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="px-4 py-2.5 rounded-xl border border-stone-700 bg-stone-800 text-xs font-semibold text-stone-300 hover:bg-stone-700 hover:text-white transition-colors cursor-pointer"
              >
                {language === 'ku' ? 'پاشگەزبوونەوە' : 'Back / Keep Order'}
              </button>
              <button
                type="button"
                onClick={handleRejectOrder}
                disabled={isRejecting}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all shadow-lg shadow-red-900/30 cursor-pointer flex items-center gap-2"
              >
                {isRejecting ? (
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                <span>{language === 'ku' ? 'بەڵێ، ڕەفز بکەرەوە' : 'Yes, Reject Order'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export const sqlCouponsSchemaBlueprint = `
-- Create coupons table
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_type text check (discount_type in ('percentage', 'fixed_amount')) not null,
  discount_value numeric(10, 2) not null check (discount_value > 0),
  min_order_amount_usd numeric(10, 2) default 0.00 check (min_order_amount_usd >= 0),
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer default 0 check (used_count >= 0),
  start_date timestamp with time zone default now() not null,
  end_date timestamp with time zone not null,
  is_active boolean default true not null,
  created_at timestamp with time zone default now() not null
);

-- Index coupon code
create index coupons_code_idx on public.coupons (code);

-- Update orders to link coupons
alter table public.orders 
add column applied_coupon_id uuid references public.coupons(id) on delete set null,
add column discount_amount_usd numeric(10, 2) default 0.00 check (discount_amount_usd >= 0);
`;

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Star, CheckCircle2, ShieldAlert, MessageSquare, Send, Loader2, User } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Review } from '../types';

interface ProductReviewsProps {
  productId: string;
  currentUser?: { id: string; name: string; email?: string; isGuest?: boolean } | null;
}

export default function ProductReviews({ productId, currentUser }: ProductReviewsProps) {
  const { language, t } = useLanguage();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState<number>(0);
  const [totalReviews, setTotalReviews] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  // Eligibility state
  const [eligibility, setEligibility] = useState<{ hasPurchased: boolean; alreadyReviewed: boolean }>({
    hasPurchased: false,
    alreadyReviewed: false,
  });
  const [checkingEligibility, setCheckingEligibility] = useState<boolean>(false);

  // Form state
  const [newRating, setNewRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [newComment, setNewComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);

  // Fetch product reviews
  const fetchReviews = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/products/${productId}/reviews`);
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
        setAverageRating(data.averageRating || 0);
        setTotalReviews(data.totalReviews || 0);
      }
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  // Check if current user is eligible to review
  const checkEligibility = async () => {
    if (!currentUser || currentUser.isGuest || !currentUser.id) {
      setEligibility({ hasPurchased: false, alreadyReviewed: false });
      return;
    }

    try {
      setCheckingEligibility(true);
      const res = await fetch(
        `/api/reviews/check-eligibility?userId=${encodeURIComponent(
          currentUser.id
        )}&productId=${encodeURIComponent(productId)}`
      );
      if (res.ok) {
        const data = await res.json();
        setEligibility(data);
      }
    } catch (err) {
      console.error('Failed to check eligibility:', err);
    } finally {
      setCheckingEligibility(false);
    }
  };

  useEffect(() => {
    fetchReviews();
    checkEligibility();
  }, [productId, currentUser?.id]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || currentUser.isGuest) return;

    if (!newComment.trim()) {
      setSubmitError(
        language === 'ku'
          ? 'تکایە کورتە ڕایەک بنووسە پیش ناردن.'
          : 'Please enter a short review before submitting.'
      );
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError(null);

      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          userName: currentUser.name || 'Verified Customer',
          productId,
          rating: newRating,
          comment: newComment.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit review');
      }

      setSubmitSuccess(true);
      setNewComment('');
      setEligibility((prev) => ({ ...prev, alreadyReviewed: true }));
      fetchReviews();
    } catch (err: any) {
      setSubmitError(err.message || 'Error posting review');
    } finally {
      setSubmitting(false);
    }
  };

  // Calculate rating breakdown distribution
  const ratingCounts = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((r) => Math.round(r.rating) === stars).length;
    const percentage = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
    return { stars, count, percentage };
  });

  const starLabels: Record<number, string> = {
    5: language === 'ku' ? 'زۆر باشە (٥ لە ٥)' : 'Excellent (5/5)',
    4: language === 'ku' ? 'باشە (٤ لە ٥)' : 'Very Good (4/5)',
    3: language === 'ku' ? 'ئاسایی (٣ لە ٥)' : 'Average (3/5)',
    2: language === 'ku' ? 'مامناوەند (٢ لە ٥)' : 'Below Average (2/5)',
    1: language === 'ku' ? 'لاواز (١ لە ٥)' : 'Poor (1/5)',
  };

  return (
    <div className="mt-16 border-t border-stone-200 pt-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <span className="text-[10px] font-mono text-stone-400 uppercase tracking-widest block mb-1">
            {language === 'ku' ? 'ڕاو بۆچوونی بەکارهێنەران' : 'Customer Feedback'}
          </span>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 tracking-tight">
            {language === 'ku' ? 'پێداچوونەوەی بەرهەم' : 'Product Reviews'}
          </h2>
        </div>
      </div>

      {/* Summary & Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 bg-stone-50/80 p-6 sm:p-8 border border-stone-200">
        {/* Rating Overview */}
        <div className="md:col-span-5 flex flex-col justify-center items-center md:items-start text-center md:text-left border-b md:border-b-0 md:border-r border-stone-200 pb-6 md:pb-0 md:pr-8 space-y-3">
          <div className="flex items-baseline gap-2">
            <span className="text-5xl font-serif font-extrabold text-stone-950">
              {totalReviews > 0 ? averageRating.toFixed(1) : '0.0'}
            </span>
            <span className="text-sm font-mono text-stone-400">/ 5.0</span>
          </div>

          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-5 h-5 ${
                  star <= Math.round(averageRating)
                    ? 'text-amber-500 fill-amber-500'
                    : 'text-stone-300'
                }`}
              />
            ))}
          </div>

          <p className="text-xs font-mono text-stone-500 uppercase tracking-wider">
            {totalReviews === 0
              ? language === 'ku'
                ? 'هیچ پێداچوونەوەیەک نییە'
                : 'No reviews yet'
              : `${totalReviews} ${
                  language === 'ku' ? 'پێداچوونەوەی کڕیارانی بەڵگەدار' : 'verified buyer review(s)'
                }`}
          </p>
        </div>

        {/* Rating Breakdown Bars */}
        <div className="md:col-span-7 space-y-2 flex flex-col justify-center">
          {ratingCounts.map(({ stars, count, percentage }) => (
            <div key={stars} className="flex items-center gap-3 text-xs font-mono">
              <span className="w-12 text-stone-600 flex items-center gap-1 justify-end">
                {stars} <Star className="w-3 h-3 text-amber-500 fill-amber-500 inline" />
              </span>
              <div className="flex-1 h-2 bg-stone-200 overflow-hidden">
                <div
                  className="h-full bg-stone-900 transition-all duration-500"
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <span className="w-10 text-stone-400 text-right">{percentage}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* Review Submission Box */}
      <div className="bg-white border border-stone-200 p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2 border-b border-stone-100 pb-4">
          <MessageSquare className="w-4 h-4 text-stone-900" />
          <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-stone-900">
            {language === 'ku' ? 'ڕای خۆت بنووسە' : 'Write a Product Review'}
          </h3>
        </div>

        {!currentUser || currentUser.isGuest ? (
          <div className="bg-stone-50 border border-stone-200 p-4 text-xs text-stone-600 flex items-center gap-3">
            <User className="w-5 h-5 text-stone-400 shrink-0" />
            <span>
              {language === 'ku'
                ? 'تکایە بچۆ ژوورەوە بۆ هەژمارەکەت تا بتوانیت پێداچوونەوە بۆ ئەم بەرهەمە بنووسیت.'
                : 'Please sign in to your account to leave a review for this product.'}
            </span>
          </div>
        ) : checkingEligibility ? (
          <div className="flex items-center gap-2 text-xs text-stone-500 font-mono py-4">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{language === 'ku' ? 'پشکنینی شیاوی کڕین...' : 'Checking purchase status...'}</span>
          </div>
        ) : !eligibility.hasPurchased ? (
          <div className="bg-amber-50/70 border border-amber-200/80 p-4 text-xs text-amber-900 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold uppercase font-mono tracking-wider">
                {language === 'ku' ? 'کڕیاری بەڵگەدار تەنها' : 'Verified Purchasers Only'}
              </p>
              <p className="leading-relaxed">
                {language === 'ku'
                  ? 'تەنها ئەو بەکارهێنەرانەی کڕینی ئەم بەرهەمەیان ڕاستەوخۆ ئەنجامداوە دەتوانن ڕاو سەرنج بنووسن.'
                  : 'You must have purchased and received this product to submit a review. If you recently placed an order, please check back once processed.'}
              </p>
            </div>
          </div>
        ) : eligibility.alreadyReviewed ? (
          <div className="bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-900 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              {language === 'ku'
                ? 'سوپاس! تۆ پێشتر پێداچوونەوەت بۆ ئەم بەرهەمە تۆمارکردووە.'
                : 'Thank you! You have already submitted a verified review for this product.'}
            </span>
          </div>
        ) : (
          <form onSubmit={handleSubmitReview} className="space-y-5">
            {submitSuccess && (
              <div className="bg-emerald-50 border border-emerald-300 p-3 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {language === 'ku'
                    ? 'سوپاس! پێداچوونەوەکەت بە سەرکەوتوویی نێردرا.'
                    : 'Your review has been successfully submitted! Thank you.'}
                </span>
              </div>
            )}

            {submitError && (
              <div className="bg-rose-50 border border-rose-300 p-3 text-xs text-rose-800">
                {submitError}
              </div>
            )}

            {/* Star Selector */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-bold uppercase text-stone-700 block">
                {language === 'ku' ? 'پلەبەندی (ئەستێرە):' : 'Overall Rating:'}
              </label>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-1 focus:outline-none transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= (hoverRating || newRating)
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-stone-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="text-xs font-mono text-stone-500 ml-2">
                  {starLabels[hoverRating || newRating]}
                </span>
              </div>
            </div>

            {/* Comment Textarea */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-bold uppercase text-stone-700 block">
                {language === 'ku' ? 'سەرنج و سەرنجەکانت:' : 'Your Review:'}
              </label>
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                rows={4}
                required
                placeholder={
                  language === 'ku'
                    ? 'ڕاو سەرنجی خۆت بنووسە لەسەر کوالێتی، قەبارە، و خێرایی گەیاندن...'
                    : 'Share your experience with fit, material quality, delivery speed, and overall value...'
                }
                className="w-full border border-stone-300 p-3 text-xs focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900 font-sans leading-relaxed"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex items-center justify-center gap-2 bg-stone-950 text-white hover:bg-stone-800 px-6 py-3 text-xs font-mono font-bold uppercase tracking-widest disabled:opacity-50 transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{language === 'ku' ? 'لە ناردندایە...' : 'Submitting...'}</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{language === 'ku' ? 'ناردنی پێداچوونەوە' : 'Submit Review'}</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* Reviews List */}
      <div className="space-y-4">
        <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-stone-500 border-b border-stone-200 pb-2">
          {language === 'ku' ? 'پێداچوونەوەکانی تر' : 'Customer Reviews'} ({reviews.length})
        </h3>

        {loading ? (
          <div className="py-8 text-center text-xs font-mono text-stone-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{language === 'ku' ? 'بارکردنی پێداچوونەوەکان...' : 'Loading reviews...'}</span>
          </div>
        ) : reviews.length === 0 ? (
          <div className="bg-stone-50 border border-stone-200/80 p-8 text-center space-y-2">
            <p className="text-sm font-serif text-stone-600 italic">
              {language === 'ku'
                ? 'هیچ پێداچوونەوەیەک تۆمارنەکراوە بۆ ئەم بەرهەمە.'
                : 'No reviews submitted yet.'}
            </p>
            <p className="text-xs font-mono text-stone-400 uppercase">
              {language === 'ku'
                ? 'یەکەم کڕیاربە کە پێداچوونەوە بنووسێت!'
                : 'Be the first verified buyer to leave feedback!'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white border border-stone-200 p-5 sm:p-6 space-y-3 transition-all hover:border-stone-300"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-stone-900 text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      {rev.user_name ? rev.user_name.substring(0, 2).toUpperCase() : 'VB'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-stone-900 font-sans">
                          {rev.user_name}
                        </span>
                        {rev.verified_purchase && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>
                              {language === 'ku' ? 'کڕیاری بەڵگەدار' : 'Verified Buyer'}
                            </span>
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-mono text-stone-400 block">
                        {new Date(rev.created_at).toLocaleDateString(
                          language === 'ku' ? 'ar-IQ' : 'en-US',
                          { year: 'numeric', month: 'short', day: 'numeric' }
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Stars */}
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= rev.rating
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-stone-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-xs text-stone-700 leading-relaxed font-sans">
                  {rev.comment}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Category, ProductCondition, SecondHandGrade, GenderClassification } from '../../types';

interface MobileFilterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  selectedCondition: string;
  onSelectCondition: (cond: string) => void;
  selectedGrade: string;
  onSelectGrade: (grade: string) => void;
  selectedGender: string;
  onSelectGender: (gender: string) => void;
  selectedSize: string;
  onSelectSize: (size: string) => void;
  minPrice: string;
  onMinPriceChange: (val: string) => void;
  maxPrice: string;
  onMaxPriceChange: (val: string) => void;
  onApplyFilters: () => void;
  onClearFilters: () => void;
}

export default function MobileFilterDrawer({
  isOpen,
  onClose,
  categories,
  selectedCategory,
  onSelectCategory,
  selectedCondition,
  onSelectCondition,
  selectedGrade,
  onSelectGrade,
  selectedGender,
  onSelectGender,
  selectedSize,
  onSelectSize,
  minPrice,
  onMinPriceChange,
  maxPrice,
  onMaxPriceChange,
  onApplyFilters,
  onClearFilters,
}: MobileFilterDrawerProps) {
  const { language, t } = useLanguage();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end md:hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-stone-900/30 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Content */}
      <div
        className="relative flex h-full w-full max-w-sm flex-col bg-white px-6 py-6 shadow-xl transition-transform duration-300 ease-out translate-x-0"
        dir={language === 'ku' ? 'rtl' : 'ltr'}
      >
        <div className="flex items-center justify-between border-b border-stone-100 pb-4">
          <h2 className="text-lg font-semibold text-stone-900 font-sans tracking-tight">
            {t('filters')}
          </h2>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-stone-400 hover:bg-stone-50 hover:text-stone-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable filters list */}
        <div className="flex-1 overflow-y-auto py-6 space-y-6">
          {/* Categories */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-3">
              {t('all_categories')}
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => onSelectCategory('')}
                className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                  selectedCategory === ''
                    ? 'border-stone-950 bg-stone-950 text-white'
                    : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                }`}
              >
                {language === 'ku' ? 'هەمووی' : 'All'}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => onSelectCategory(cat.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                    selectedCategory === cat.id
                      ? 'border-stone-950 bg-stone-950 text-white'
                      : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                  }`}
                >
                  {language === 'ku' ? cat.name_ku : cat.name_en}
                </button>
              ))}
            </div>
          </div>

          {/* Gender */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-3">
              {t('gender')}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {['all', 'Men', 'Women', 'Kids', 'Unisex'].map((g) => (
                <button
                  key={g}
                  onClick={() => onSelectGender(g)}
                  className={`rounded-md py-2 text-xs font-medium border text-center transition-colors ${
                    selectedGender === g
                      ? 'border-stone-950 bg-stone-950 text-white'
                      : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                  }`}
                >
                  {g === 'all'
                    ? language === 'ku' ? 'هەموو ڕەگەزەکان' : 'All Genders'
                    : g === 'Men' ? t('gender_men')
                    : g === 'Women' ? t('gender_women')
                    : g === 'Kids' ? t('gender_kids')
                    : t('gender_unisex')}
                </button>
              ))}
            </div>
          </div>

          {/* Condition */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-3">
              {t('condition')}
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {['all', 'New', 'Second-Hand'].map((c) => (
                <button
                  key={c}
                  onClick={() => onSelectCondition(c)}
                  className={`rounded-md py-2 text-xs font-medium border text-center transition-colors ${
                    selectedCondition === c
                      ? 'border-stone-950 bg-stone-950 text-white'
                      : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                  }`}
                >
                  {c === 'all'
                    ? language === 'ku' ? 'هەمووی' : 'All'
                    : c === 'New' ? t('condition_new')
                    : t('condition_used')}
                </button>
              ))}
            </div>
          </div>

          {/* Second-Hand Grade */}
          {selectedCondition === 'Second-Hand' && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-3">
                {t('grade')}
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {['all', 'A+', 'A', 'B'].map((gr) => (
                  <button
                    key={gr}
                    onClick={() => onSelectGrade(gr)}
                    className={`rounded-md py-2 text-xs font-medium border text-center transition-colors ${
                      selectedGrade === gr
                        ? 'border-stone-950 bg-stone-950 text-white'
                        : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                    }`}
                  >
                    {gr === 'all' ? t('grade_any') : gr}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sizes */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-3">
              {t('size')}
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {['', 'XS', 'S', 'M', 'L', 'XL', 'XXL'].map((sz) => (
                <button
                  key={sz}
                  onClick={() => onSelectSize(sz)}
                  className={`rounded-md py-2 text-xs font-medium border text-center transition-colors ${
                    selectedSize === sz
                      ? 'border-stone-950 bg-stone-950 text-white'
                      : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                  }`}
                >
                  {sz === '' ? (language === 'ku' ? 'هەموو' : 'All') : sz}
                </button>
              ))}
            </div>
          </div>

          {/* Price Range */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-3">
              {t('price_range')}
            </h3>
            <div className="flex items-center gap-2">
              <input
                type="number"
                placeholder="Min ($)"
                value={minPrice}
                onChange={(e) => onMinPriceChange(e.target.value)}
                className="w-full rounded-md border border-stone-200 bg-white px-3 py-2 text-sm focus:border-stone-950 focus:outline-none"
              />
              <span className="text-stone-400">—</span>
              <input
                type="number"
                placeholder="Max ($)"
                value={maxPrice}
                onChange={(e) => onMaxPriceChange(e.target.value)}
                className="w-full rounded-md border border-stone-200 bg-white px-3 py-2 text-sm focus:border-stone-950 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="border-t border-stone-100 pt-4 space-y-2">
          <button
            onClick={() => {
              onApplyFilters();
              onClose();
            }}
            className="w-full rounded-md bg-stone-950 py-3 text-sm font-semibold text-white hover:bg-stone-900"
          >
            {language === 'ku' ? 'جێبەجێکردنی فلتەرەکان' : 'Apply Filters'}
          </button>
          <button
            onClick={() => {
              onClearFilters();
              onClose();
            }}
            className="w-full rounded-md border border-stone-200 bg-white py-3 text-sm font-semibold text-stone-600 hover:bg-stone-50"
          >
            {language === 'ku' ? 'پاککردنەوە' : 'Clear All'}
          </button>
        </div>
      </div>
    </div>
  );
}

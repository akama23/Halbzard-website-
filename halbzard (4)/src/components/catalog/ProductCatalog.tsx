/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Search, SlidersHorizontal, ArrowUpDown, RefreshCw, Star, ArrowRight, Heart } from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '../../context/LanguageContext';
import { useCart } from '../../context/CartContext';
import { Product, Category } from '../../types';
import OptimizedImage from '../OptimizedImage';
import MobileFilterDrawer from './MobileFilterDrawer';
import { sounds } from '../../lib/soundEffects';
import AdPlacement from '../AdPlacement';
import UiverseWishlistButton from '../common/UiverseWishlistButton';

interface ProductCatalogProps {
  onSelectProduct: (product: Product) => void;
  exchangeRate: number;
  wishlist: Product[];
  onToggleWishlist: (product: Product) => void;
  headerGenderFilter?: string;
  headerOfferFilter?: boolean;
  headerSearchQuery?: string;
  onClearHeaderFilters?: () => void;
}

export default function ProductCatalog({ 
  onSelectProduct, 
  exchangeRate, 
  wishlist, 
  onToggleWishlist,
  headerGenderFilter = 'all',
  headerOfferFilter = false,
  headerSearchQuery = '',
  onClearHeaderFilters
}: ProductCatalogProps) {
  const { language, t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters State
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedCondition, setSelectedCondition] = useState('all');
  const [selectedGrade, setSelectedGrade] = useState('all');
  const [selectedGender, setSelectedGender] = useState('all');
  const [selectedSize, setSelectedSize] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Mobile Filter Drawer
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  // Sorting
  const [sortBy, setSortBy] = useState('newest'); // newest, price-low, price-high

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (selectedCategory) queryParams.append('category', selectedCategory);
      if (selectedCondition !== 'all') queryParams.append('condition', selectedCondition);
      if (selectedGrade !== 'all') queryParams.append('grade', selectedGrade);
      if (selectedGender !== 'all') queryParams.append('gender', selectedGender);
      if (selectedSize) queryParams.append('size', selectedSize);
      if (minPrice) queryParams.append('minPrice', minPrice);
      if (maxPrice) queryParams.append('maxPrice', maxPrice);
      if (searchQuery) queryParams.append('search', searchQuery);

      const response = await fetch(`/api/products?${queryParams.toString()}`);
      const data = await response.json();
      
      // Client-side sort applying on retrieved list
      let sorted = [...data];
      const getActivePrice = (product: any) => {
        return product.discount_info ? product.discount_info.discounted_price_usd : product.price_usd;
      };
      
      if (sortBy === 'price-low') {
        sorted.sort((a, b) => getActivePrice(a) - getActivePrice(b));
      } else if (sortBy === 'price-high') {
        sorted.sort((a, b) => getActivePrice(b) - getActivePrice(a));
      } else {
        // Assume ID or creation date sorting
        sorted.sort((a, b) => b.id.localeCompare(a.id));
      }

      // Apply offer filter if headerOfferFilter is active
      if (headerOfferFilter) {
        sorted = sorted.filter((p: any) => p.discount_info !== null && p.discount_info !== undefined);
      }

      setProducts(sorted);
    } catch (err) {
      console.error('Failed to load products', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories');
      const data = await response.json();
      setCategories(data);
    } catch (err) {
      console.error('Failed to fetch categories', err);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Play a beautiful, subtle shimmer chime when search input is modified
  useEffect(() => {
    if (searchQuery) {
      sounds.playSearchAppear();
    }
  }, [searchQuery]);

  // Play a crisp clean click sound when filters are toggled
  const isFirstFilterRender = React.useRef(true);
  useEffect(() => {
    if (isFirstFilterRender.current) {
      isFirstFilterRender.current = false;
      return;
    }
    sounds.playFilterSelect();
  }, [selectedCategory, selectedCondition, selectedGrade, selectedGender, selectedSize, sortBy]);

  useEffect(() => {
    if (headerGenderFilter) {
      setSelectedGender(headerGenderFilter);
    }
  }, [headerGenderFilter]);

  useEffect(() => {
    if (headerSearchQuery !== undefined) {
      setSearchQuery(headerSearchQuery);
    }
  }, [headerSearchQuery]);

  useEffect(() => {
    fetchProducts();
    const intervalId = setInterval(fetchProducts, 5000);
    return () => clearInterval(intervalId);
  }, [selectedCategory, selectedCondition, selectedGrade, selectedGender, selectedSize, sortBy, searchQuery, headerOfferFilter]);

  const handleClearFilters = () => {
    setSelectedCategory('');
    setSelectedCondition('all');
    setSelectedGrade('all');
    setSelectedGender('all');
    setSelectedSize('');
    setMinPrice('');
    setMaxPrice('');
    setSearchQuery('');
    if (onClearHeaderFilters) {
      onClearHeaderFilters();
    }
  };

  const calculateIqdPrice = (priceUsd: number) => {
    return Math.round(priceUsd * exchangeRate).toLocaleString();
  };

  return (
    <div className="space-y-6">
      {/* Search and Quick Filters bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Search input with minimal luxury style */}
        <div className="relative flex-1 max-w-md">
          <Search className={`absolute top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 ${language === 'ku' ? 'right-3' : 'left-3'}`} />
          <input
            type="text"
            placeholder={t('search_placeholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full rounded-none border border-stone-200 bg-stone-50 py-2.5 text-xs focus:border-stone-900 focus:bg-white focus:outline-none transition-colors ${
              language === 'ku' ? 'pl-4 pr-9 text-right' : 'pl-9 pr-4 text-left'
            }`}
          />
        </div>

        {/* Filter Drawer Triggers and Sorter */}
        <div className="flex items-center gap-2 justify-between sm:justify-end">
          <button
            onClick={() => setIsFilterDrawerOpen(true)}
            className="flex items-center gap-2 border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 hover:border-stone-900 md:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>{t('filters')}</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-stone-400 uppercase hidden sm:inline">
              {language === 'ku' ? 'ڕێکخستن بەپێی:' : 'Sort By:'}
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="border border-stone-200 bg-white px-3 py-2.5 text-xs font-semibold text-stone-700 focus:border-stone-900 focus:outline-none"
            >
              <option value="newest">{language === 'ku' ? 'نوێترین کاڵاکان' : 'Newest Arrival'}</option>
              <option value="price-low">{language === 'ku' ? 'نرخ: لە کەمەوە بۆ زۆر' : 'Price: Low to High'}</option>
              <option value="price-high">{language === 'ku' ? 'نرخ: لە زۆرەوە بۆ کەم' : 'Price: High to Low'}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Catalog View Grid */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
        {/* Desktop Sidebar Filters */}
        <div className="hidden space-y-6 md:block">
          <div className="border border-stone-200 p-5 space-y-6 bg-white sticky top-24">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-stone-900">
                {t('filters')}
              </h3>
              {(selectedCategory || selectedCondition !== 'all' || selectedGrade !== 'all' || selectedGender !== 'all' || selectedSize || minPrice || maxPrice || searchQuery) && (
                <button
                  onClick={handleClearFilters}
                  className="text-[10px] font-mono text-stone-400 hover:text-stone-900 hover:underline uppercase"
                >
                  {language === 'ku' ? 'پاککردنەوە' : 'Clear All'}
                </button>
              )}
            </div>

            {/* Categories */}
            <div>
              <h4 className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 mb-2">
                {t('all_categories')}
              </h4>
              <div className="space-y-1.5 text-xs">
                <button
                  onClick={() => setSelectedCategory('')}
                  className={`block w-full text-start py-1.5 transition-colors ${
                    selectedCategory === '' ? 'font-bold text-stone-900' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {language === 'ku' ? 'هەموو هاوپۆلەکان' : 'All Categories'}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`block w-full text-start py-1.5 transition-colors truncate ${
                      selectedCategory === cat.id ? 'font-bold text-stone-900' : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {language === 'ku' ? cat.name_ku : cat.name_en}
                  </button>
                ))}
              </div>
            </div>

            {/* Gender Selection */}
            <div>
              <h4 className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 mb-2">
                {t('gender')}
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {['all', 'Men', 'Women', 'Kids', 'Unisex'].map((g) => (
                  <button
                    key={g}
                    onClick={() => setSelectedGender(g)}
                    className={`border px-2.5 py-1 text-xs transition-all ${
                      selectedGender === g
                        ? 'border-stone-950 bg-stone-950 text-white font-semibold'
                        : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                    }`}
                  >
                    {g === 'all'
                      ? language === 'ku' ? 'هەموو' : 'All'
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
              <h4 className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 mb-2">
                {t('condition')}
              </h4>
              <div className="grid grid-cols-2 gap-1.5">
                {['all', 'New', 'Second-Hand'].map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      setSelectedCondition(c);
                      if (c !== 'Second-Hand') setSelectedGrade('all');
                    }}
                    className={`border py-1.5 text-xs text-center transition-all ${
                      selectedCondition === c
                        ? 'border-stone-950 bg-stone-950 text-white font-semibold'
                        : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                    }`}
                  >
                    {c === 'all'
                      ? language === 'ku' ? 'هەموو' : 'All'
                      : c === 'New' ? t('condition_new')
                      : t('condition_used')}
                  </button>
                ))}
              </div>
            </div>

            {/* Second-Hand Grade */}
            {selectedCondition === 'Second-Hand' && (
              <div>
                <h4 className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 mb-2">
                  {t('grade')}
                </h4>
                <div className="grid grid-cols-4 gap-1">
                  {['all', 'A+', 'A', 'B'].map((gr) => (
                    <button
                      key={gr}
                      onClick={() => setSelectedGrade(gr)}
                      className={`border py-1.5 text-xs text-center transition-all ${
                        selectedGrade === gr
                          ? 'border-stone-950 bg-stone-950 text-white font-semibold'
                          : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                      }`}
                    >
                      {gr === 'all' ? 'Any' : gr}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sizes filter */}
            <div>
              <h4 className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 mb-2">
                {t('size')}
              </h4>
              <div className="grid grid-cols-4 gap-1.5">
                {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setSelectedSize(selectedSize === sz ? '' : sz)}
                    className={`border py-1 text-center font-mono text-xs transition-all ${
                      selectedSize === sz
                        ? 'border-stone-950 bg-stone-950 text-white font-bold'
                        : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Price ranges inputs */}
            <div>
              <h4 className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 mb-2">
                {t('price_range')}
              </h4>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  onBlur={fetchProducts}
                  className="w-full border border-stone-200 px-2.5 py-1.5 text-xs focus:border-stone-900 focus:outline-none"
                />
                <span className="text-stone-300">—</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  onBlur={fetchProducts}
                  className="w-full border border-stone-200 px-2.5 py-1.5 text-xs focus:border-stone-900 focus:outline-none"
                />
              </div>
            </div>

            {/* Sidebar Advertisement Placement */}
            <div className="pt-6 border-t border-stone-100">
              <AdPlacement placement="sidebar" className="w-full aspect-square" />
            </div>
          </div>
        </div>

        {/* Product Grid Area */}
        <div className="md:col-span-3">
          {loading ? (
            <div className="flex h-96 flex-col items-center justify-center space-y-3">
              <RefreshCw className="h-6 w-6 animate-spin text-stone-400" />
              <span className="text-xs text-stone-500 font-mono">{t('loading')}</span>
            </div>
          ) : products.length === 0 ? (
            <div className="flex h-96 flex-col items-center justify-center border border-dashed border-stone-200 p-8 text-center bg-stone-50/50">
              <Star className="h-8 w-8 text-stone-300 stroke-[1.25] mb-3" />
              <p className="text-sm font-medium text-stone-600 mb-1">{t('no_products')}</p>
              <button
                onClick={handleClearFilters}
                className="mt-2 border border-stone-950 bg-stone-950 px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-900"
              >
                {language === 'ku' ? 'بینینی هەموو کاڵاکان' : 'Show All Apparel'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:gap-x-8">
              {products.map((product, idx) => (
                <React.Fragment key={product.id}>
                  {idx > 0 && idx % 6 === 0 && (
                    <div className="border border-stone-200 bg-stone-50/20 p-2 flex flex-col justify-center min-h-[300px] h-full">
                      <AdPlacement placement="between_products" className="h-full w-full" />
                    </div>
                  )}
                  
                  <div
                    onClick={() => onSelectProduct(product)}
                    className="group cursor-pointer space-y-3"
                  >
                    {/* Card Image Container */}
                    <div className="relative overflow-hidden bg-stone-100 border border-stone-100">
                      <OptimizedImage
                        src={product.images[0]}
                        alt={product.name_en}
                        aspectRatio="aspect-[3/4]"
                      />

                      {/* Wishlist Heart Icon Button */}
                      <div className="absolute top-2.5 right-2.5 z-20">
                        <UiverseWishlistButton
                          product={product}
                          isWishlisted={wishlist.some((p) => p.id === product.id)}
                          onToggleWishlist={onToggleWishlist}
                          language={language}
                          variant="compact"
                        />
                      </div>

                      {/* Condition elegant badge */}
                      <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1">
                        {product.condition === 'New' ? (
                          <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[9px] font-bold tracking-tight px-2 py-0.5 uppercase">
                            {t('condition_new')}
                          </span>
                        ) : (
                          <span className="bg-stone-900 text-white text-[9px] font-bold tracking-tight px-2 py-0.5">
                            {language === 'ku' ? `بەکارهاتوو • ${product.second_hand_grade || 'A+'}` : `Pre-Owned • ${product.second_hand_grade || 'A+'}`}
                          </span>
                        )}

                        {/* Dynamic Discount Badge */}
                        {product.discount_info && (
                          <span className="bg-red-600 text-white text-[9px] font-extrabold tracking-tight px-2 py-0.5 uppercase self-start rounded-sm shadow-sm animate-pulse">
                            -{product.discount_info.discount_percentage}% OFF
                          </span>
                        )}
                      </div>

                      {/* Out of stock tag */}
                      {product.stock_quantity === 0 && (
                        <div className="absolute inset-0 bg-white/70 flex items-center justify-center backdrop-blur-[1px]">
                          <span className="bg-stone-950 text-white text-[10px] font-semibold tracking-wider px-3 py-1 uppercase">
                            {t('out_of_stock')}
                          </span>
                        </div>
                      )}

                      {/* Hover detail trigger overlay */}
                      <div className="absolute inset-x-0 bottom-0 bg-stone-950/80 p-3 translate-y-full group-hover:translate-y-0 transition-transform duration-300 hidden sm:flex items-center justify-between text-white">
                        <span className="text-[10px] font-semibold uppercase tracking-widest">
                          {t('view_details')}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </div>
                    </div>

                    {/* Brand & Name */}
                    <div className="space-y-1">
                      {product.brand && (
                        <span className="text-[9px] font-semibold uppercase tracking-wider text-stone-400 font-mono">
                          {product.brand}
                        </span>
                      )}
                      <h3 className="text-xs font-bold text-stone-900 group-hover:underline line-clamp-1">
                        {language === 'ku' ? product.name_ku : product.name_en}
                      </h3>
                    </div>

                    {/* Pricing double Currency */}
                    <div className="flex flex-col gap-0.5">
                      {product.discount_info ? (
                        <div className="flex flex-wrap items-baseline gap-x-1.5">
                          <span className="text-[10px] font-mono text-stone-400 line-through">
                            ${product.price_usd.toFixed(2)}
                          </span>
                          <span className="text-xs font-mono font-extrabold text-red-600">
                            ${product.discount_info.discounted_price_usd.toFixed(2)}
                          </span>
                          <span className="text-[9px] text-stone-500 font-mono font-semibold">
                            ~{calculateIqdPrice(product.discount_info.discounted_price_usd)} {t('currency_iqd')}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-baseline flex-wrap gap-x-2">
                          <span className="text-xs font-mono font-bold text-stone-900">
                            ${product.price_usd.toFixed(2)}
                          </span>
                          <span className="text-[10px] text-stone-500 font-mono font-medium">
                            ~{calculateIqdPrice(product.price_usd)} {t('currency_iqd')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile filter drawer rendering */}
      <MobileFilterDrawer
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        selectedCondition={selectedCondition}
        onSelectCondition={setSelectedCondition}
        selectedGrade={selectedGrade}
        onSelectGrade={setSelectedGrade}
        selectedGender={selectedGender}
        onSelectGender={setSelectedGender}
        selectedSize={selectedSize}
        onSelectSize={setSelectedSize}
        minPrice={minPrice}
        onMinPriceChange={setMinPrice}
        maxPrice={maxPrice}
        onMaxPriceChange={setMaxPrice}
        onApplyFilters={fetchProducts}
        onClearFilters={handleClearFilters}
      />
    </div>
  );
}

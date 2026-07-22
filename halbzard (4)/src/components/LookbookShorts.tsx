/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { Play, Pause, Eye, ShoppingCart, Sparkles, Flame } from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';
import { Product } from '../types';
import { sounds } from '../lib/soundEffects';
import CtaBuyButton from './CtaBuyButton';

interface LookbookItem {
  id: string;
  videoUrl: string;
  coverImage: string;
  titleKu: string;
  titleEn: string;
  views: string;
  isLive: boolean;
  associatedProduct: Partial<Product>;
}

const LOOKBOOK_REELS: LookbookItem[] = [
  {
    id: 'reel-1',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-beautiful-woman-posing-in-fashionable-clothing-40742-large.mp4',
    coverImage: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=400&q=80',
    titleKu: 'کۆکراوەی زستانەی ناوازە',
    titleEn: 'Elite Winter Collection',
    views: '12.4K',
    isLive: true,
    associatedProduct: {
      id: 'prod-1',
      name_en: 'Classic Suede Aviator Jacket',
      name_ku: 'چاکەتی ئەڤیاتۆر مۆدێرن',
      price_usd: 120.00,
    }
  },
  {
    id: 'reel-2',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-in-fashionable-silver-dress-posing-41614-large.mp4',
    coverImage: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=400&q=80',
    titleKu: 'دراسی مۆدێرنی ئاوریشمی',
    titleEn: 'Modern Silk Evening Look',
    views: '8.9K',
    isLive: false,
    associatedProduct: {
      id: 'prod-4',
      name_en: 'Silk Wrap Evening Dress',
      name_ku: 'کراسی ئاوریشمی ئێواران',
      price_usd: 145.00,
    }
  },
  {
    id: 'reel-3',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-young-man-in-suit-posing-for-camera-42308-large.mp4',
    coverImage: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=400&q=80',
    titleKu: 'قاتی ڕەسمی مۆدێرن',
    titleEn: 'Sharply Tailored Modern Suit',
    views: '14.2K',
    isLive: true,
    associatedProduct: {
      id: 'prod-5',
      name_en: 'Tailored Slim Fit Suit',
      name_ku: 'قاتی فیت و مۆدێرن',
      price_usd: 195.00,
    }
  },
  {
    id: 'reel-4',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-man-posing-in-front-of-a-luxury-car-42304-large.mp4',
    coverImage: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=400&q=80',
    titleKu: 'هودی و کڵاوی لۆکەیی',
    titleEn: 'Heavyweight Minimalist Streetwear',
    views: '10.1K',
    isLive: false,
    associatedProduct: {
      id: 'prod-2',
      name_en: 'Minimalist Heavyweight Cotton Hoodie',
      name_ku: 'هودی لۆکەیی قورس',
      price_usd: 55.00,
    }
  }
];

interface LookbookShortsProps {
  onSelectProductById: (productId: string) => void;
  exchangeRate: number;
}

export default function LookbookShorts({ onSelectProductById, exchangeRate }: LookbookShortsProps) {
  const { language, t } = useLanguage();
  const [playingId, setPlayingId] = useState<string | null>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  const handleMouseEnter = (id: string) => {
    setPlayingId(id);
    const video = videoRefs.current[id];
    if (video) {
      video.play().catch(() => {});
    }
  };

  const handleMouseLeave = (id: string) => {
    setPlayingId(null);
    const video = videoRefs.current[id];
    if (video) {
      video.pause();
      video.currentTime = 0;
    }
  };

  const handleQuickShop = (e: React.MouseEvent, productId: string) => {
    e.stopPropagation();
    sounds.playClick();
    onSelectProductById(productId);
  };

  const formatPrice = (usd: number) => {
    const iqd = Math.round(usd * exchangeRate).toLocaleString();
    return language === 'ku' ? `${iqd} دینار` : `${iqd} IQD`;
  };

  return (
    <div className="space-y-6 select-none" dir="rtl">
      {/* Lookbook Title Section */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#C8AA65]" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#F5F5F5] font-sans">
            {language === 'ku' ? 'لوکبووکی سینەمایی (فیلمی کورت)' : 'Cinematic Lookbook Shorts'}
          </h2>
          <span className="bg-red-500/10 text-red-400 border border-red-500/20 text-[9px] font-bold px-1.5 py-0.5 rounded-sm animate-pulse flex items-center gap-1">
            <Flame className="h-3 w-3" />
            {language === 'ku' ? 'نوێ' : 'LIVE'}
          </span>
        </div>
        <span className="text-[11px] font-mono text-[#8E8E93]">
          {language === 'ku' ? 'ڕابکێشە بۆ بینینی مۆدێلەکان' : 'Swipe for aesthetic reels'}
        </span>
      </div>

      {/* Shorts Horizontal Scroll Wrapper with Faded Edges */}
      <div className="relative group/scroll">
        {/* Left/Right Fading Overlays for cinematic depth */}
        <div className="absolute top-0 right-0 bottom-0 w-8 bg-gradient-to-l from-[#0D0D11] to-transparent z-10 pointer-events-none" />
        <div className="absolute top-0 left-0 bottom-0 w-8 bg-gradient-to-r from-[#0D0D11] to-transparent z-10 pointer-events-none" />

        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-stone-800 scrollbar-none snap-x snap-mandatory">
          {LOOKBOOK_REELS.map((item) => {
            const isPlaying = playingId === item.id;
            const title = language === 'ku' ? item.titleKu : item.titleEn;
            const productTitle = language === 'ku' ? item.associatedProduct.name_ku : item.associatedProduct.name_en;

            return (
              <div
                key={item.id}
                onMouseEnter={() => handleMouseEnter(item.id)}
                onMouseLeave={() => handleMouseLeave(item.id)}
                onClick={(e) => item.associatedProduct.id && handleQuickShop(e, item.associatedProduct.id)}
                className="relative min-w-[200px] w-[220px] aspect-[9/16] bg-[#16161C] border border-white/5 overflow-hidden snap-start group cursor-pointer shadow-lg rounded-sm flex-shrink-0"
              >
                {/* Simulated static cover background */}
                <img
                  src={item.coverImage}
                  alt={title}
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
                    isPlaying ? 'opacity-0 pointer-events-none' : 'opacity-100'
                  }`}
                />

                {/* Actual Video Element playing on hover */}
                <video
                  ref={(el) => {
                    videoRefs.current[item.id] = el;
                  }}
                  src={item.videoUrl}
                  loop
                  muted
                  playsInline
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
                    isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                />

                {/* Bottom cinematic gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/40 z-1" />

                {/* Top-Right view count */}
                <div className="absolute top-3 right-3 z-2 bg-black/60 backdrop-blur-md text-[10px] text-white font-mono px-2 py-1 rounded-full flex items-center gap-1.5 border border-white/10">
                  <Eye className="h-3.5 w-3.5 text-[#C8AA65]" />
                  <span>{item.views}</span>
                </div>

                {/* Top-Left Live or Reel badge */}
                <div className="absolute top-3 left-3 z-2">
                  {item.isLive ? (
                    <span className="bg-red-600 text-white text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-sm flex items-center gap-1">
                      <span className="h-1.5 w-1.5 bg-white rounded-full animate-ping" />
                      {language === 'ku' ? 'ڕاستەوخۆ' : 'LIVE'}
                    </span>
                  ) : (
                    <span className="bg-[#C8AA65] text-[#0D0D11] text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-sm">
                      REEL
                    </span>
                  )}
                </div>

                {/* Center Hover Play Icon */}
                <div className="absolute inset-0 flex items-center justify-center z-2 pointer-events-none">
                  <div className={`h-11 w-11 rounded-full bg-black/70 backdrop-blur-md border border-white/20 flex items-center justify-center text-white transition-all duration-300 ${
                    isPlaying ? 'scale-75 opacity-0' : 'scale-100 opacity-100 group-hover:scale-110'
                  }`}>
                    {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 fill-white text-white translate-x-0.5" />}
                  </div>
                </div>

                {/* Bottom Details Section */}
                <div className="absolute bottom-0 left-0 right-0 p-4 z-2 space-y-2 text-right">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-[#C8AA65] font-mono tracking-widest uppercase block">
                      {title}
                    </span>
                    <h3 className="text-xs font-bold text-[#F5F5F5] font-sans truncate block leading-tight">
                      {productTitle}
                    </h3>
                    <p className="text-[11px] text-[#8E8E93] font-mono">
                      {item.associatedProduct.price_usd && formatPrice(item.associatedProduct.price_usd)}
                    </p>
                  </div>

                  {/* Quick Shop Interactive Button */}
                  <div className="w-full flex justify-center pt-1">
                    <CtaBuyButton
                      onClick={(e) => item.associatedProduct.id && handleQuickShop(e, item.associatedProduct.id)}
                      className="w-full py-2 text-[11px]"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      <span>{language === 'ku' ? 'ئێستا بکڕە' : 'Quick Shop'}</span>
                    </CtaBuyButton>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

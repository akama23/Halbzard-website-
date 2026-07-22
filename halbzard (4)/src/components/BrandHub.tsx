import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Copy, Check, Download, Eye, Image as ImageIcon, Sparkles, Code, Grid, BookOpen, Layers, Briefcase, ShoppingBag, Terminal, ExternalLink } from 'lucide-react';
import { sounds } from '../lib/soundEffects';
import { useLanguage } from '../context/LanguageContext';

interface BrandHubProps {
  onBackToHome: () => void;
}

export default function BrandHub({ onBackToHome }: BrandHubProps) {
  const { language } = useLanguage();
  const [activeTab, setActiveTab] = useState<'showcase' | 'guidelines' | 'applications' | 'svg-code'>('showcase');
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [logoVariant, setLogoVariant] = useState<'color' | 'dark' | 'light' | 'outline'>('color');

  // Asset paths generated previously
  const assetMockup = "/src/assets/images/halbzard_logo_mockup_1784638586034.jpg";
  const assetFlat = "/src/assets/images/halbzard_logo_flat_1784638600691.jpg";
  const assetPackaging = "/src/assets/images/halbzard_logo_packaging_1784638615428.jpg";

  // SVG Logo Code
  const svgLogoCode = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="100%" height="100%">
  <!-- Definitions for luxury gold & emerald gradients -->
  <defs>
    <linearGradient id="emeraldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#10B981" />
      <stop offset="50%" stop-color="#16A34A" />
      <stop offset="100%" stop-color="#047857" />
    </linearGradient>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F59E0B" />
      <stop offset="30%" stop-color="#D4AF37" />
      <stop offset="70%" stop-color="#FBBF24" />
      <stop offset="100%" stop-color="#B45309" />
    </linearGradient>
    <radialGradient id="glowGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#16A34A" stop-opacity="0.15" />
      <stop offset="100%" stop-color="#16A34A" stop-opacity="0" />
    </radialGradient>
  </defs>

  <!-- Ambient Glow Background Layer (Optional) -->
  <circle cx="400" cy="300" r="280" fill="url(#glowGrad)" />

  <!-- THE EMBLEM: Combining Letter "H", Checkmark (✓) & Shopping Bag contour -->
  <g id="halbzard-emblem">
    <!-- Sophisticated Shopping Bag Handle -->
    <path d="M330,190 C330,140 370,140 400,140 C430,140 470,140 470,190" 
          fill="none" 
          stroke="url(#goldGrad)" 
          stroke-width="12" 
          stroke-linecap="round" 
          opacity="0.85" />

    <!-- Left Vertical Stem of the H -->
    <rect x="310" y="210" width="36" height="180" rx="8" fill="url(#emeraldGrad)" />

    <!-- Sleek H Crossbar -->
    <path d="M346,300 L420,300" 
          stroke="url(#emeraldGrad)" 
          stroke-width="28" 
          stroke-linecap="round" />

    <!-- Right Vertical Stem & Integrated Checkmark Sweep -->
    <!-- Starts from the top right vertical portion of H, goes down, loops, and sweeps to make the checkmark -->
    <path d="M414,210 L414,350 L395,350 C380,350 375,370 390,380 L440,415 C450,422 464,418 470,405 L525,275" 
          fill="none" 
          stroke="url(#goldGrad)" 
          stroke-width="36" 
          stroke-linecap="round" 
          stroke-linejoin="round" />

    <!-- A sparkling node on the checkmark tip representing smart smart choice -->
    <circle cx="525" cy="275" r="10" fill="#FFFFFF" />
    <circle cx="525" cy="275" r="18" fill="url(#goldGrad)" opacity="0.5" />
  </g>

  <!-- TYPOGRAPHY: Luxurious Bilingual Wordmarks -->
  <g id="halbzard-typography">
    <!-- Kurdish Elegant Script Wordmark -->
    <text x="400" y="500" 
          font-family="'Inter', 'Noto Sans AR', sans-serif" 
          font-weight="900" 
          font-size="52" 
          fill="#FFFFFF" 
          letter-spacing="1" 
          text-anchor="middle">هەڵبژارد</text>

    <!-- English Modern Geometric Spaced Wordmark -->
    <text x="400" y="565" 
          font-family="'Inter', sans-serif" 
          font-weight="700" 
          font-size="28" 
          fill="#D4AF37" 
          letter-spacing="10" 
          text-anchor="middle">HALBZARD</text>

    <!-- Brand Tagline -->
    <text x="400" y="615" 
          font-family="'Inter', sans-serif" 
          font-weight="500" 
          font-size="12" 
          fill="#8E8E93" 
          letter-spacing="5" 
          text-anchor="middle">THE PREMIUM CHOICE</text>
  </g>
</svg>`;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    sounds.playClick();
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handleDownloadSVG = () => {
    sounds.playClick();
    const element = document.createElement("a");
    const file = new Blob([svgLogoCode], { type: 'image/svg+xml' });
    element.href = URL.createObjectURL(file);
    element.download = "halbzard_logo_vector.svg";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="bg-[#0D0D11] text-[#F5F5F5] rounded-sm border border-white/5 shadow-2xl overflow-hidden" dir="rtl">
      
      {/* Brand Hub Header Banner */}
      <div className="relative bg-gradient-to-r from-[#16161C] via-[#0D0D11] to-[#16161C] border-b border-white/5 py-12 px-6 sm:px-12 text-center overflow-hidden">
        <div className="absolute inset-0 bg-radial-gradient from-[#16A34A]/10 via-transparent to-transparent pointer-events-none" />
        
        <div className="relative z-10 max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 bg-[#C8AA65]/10 border border-[#C8AA65]/20 text-[#C8AA65] text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">
            <Sparkles className="h-3 w-3" />
            <span>{language === 'ku' ? 'ناونیشانی فەرمی براند' : 'Official Brand Guidelines'}</span>
          </div>
          
          <h1 className="text-3xl sm:text-4xl font-serif font-black tracking-tight text-[#F5F5F5] uppercase">
            {language === 'ku' ? 'هەڵبژارد (HALBZARD) ناسنامەی نوێ' : 'HALBZARD Brand Identity Hub'}
          </h1>
          
          <p className="text-xs sm:text-sm text-[#8E8E93] font-serif leading-relaxed">
            {language === 'ku' 
              ? 'کۆمەڵە ناسنامەیەکی لوکس و مینیمالیستی دروستکراو بۆ متمانە، کوالیتی بەرز و پێشانگایەک بۆ هەڵبژاردنی نایاب. لێرەدا دەتوانیت دیزاین، ڕەنگەکان، تایبەتمەندی و هێماکانی فۆڕماتی SVG فەرمی داونلۆد بکەیت.'
              : 'A minimal luxury visual architecture built around trust, premium selection, and elite choice. Explore color matrices, typographic scales, interactive mockups, and copy our production-ready SVG assets.'}
          </p>

          <div className="pt-2 flex justify-center gap-3">
            <button
              onClick={onBackToHome}
              className="bg-white/5 hover:bg-white/10 text-xs font-bold uppercase tracking-widest px-5 py-2.5 rounded-full border border-white/10 transition-colors cursor-pointer"
            >
              {language === 'ku' ? 'گەڕانەوە بۆ سەرەکی' : 'Back to Home'}
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Tabs Menu */}
      <div className="flex border-b border-white/5 bg-[#121217] text-xs font-bold tracking-wider uppercase overflow-x-auto whitespace-nowrap">
        <button
          onClick={() => { sounds.playClick(); setActiveTab('showcase'); }}
          className={`flex items-center gap-2 px-6 py-4 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'showcase' ? 'border-[#C8AA65] text-[#C8AA65] bg-white/[0.02]' : 'border-transparent text-[#8E8E93] hover:text-[#F5F5F5]'
          }`}
        >
          <ImageIcon className="h-4 w-4" />
          <span>{language === 'ku' ? 'پێشاندان و مۆکەپ' : 'Mockups & Presentation'}</span>
        </button>

        <button
          onClick={() => { sounds.playClick(); setActiveTab('guidelines'); }}
          className={`flex items-center gap-2 px-6 py-4 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'guidelines' ? 'border-[#C8AA65] text-[#C8AA65] bg-white/[0.02]' : 'border-transparent text-[#8E8E93] hover:text-[#F5F5F5]'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>{language === 'ku' ? 'ڕێساکانی بەکارهێنان' : 'Brand Rules'}</span>
        </button>

        <button
          onClick={() => { sounds.playClick(); setActiveTab('applications'); }}
          className={`flex items-center gap-2 px-6 py-4 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'applications' ? 'border-[#C8AA65] text-[#C8AA65] bg-white/[0.02]' : 'border-transparent text-[#8E8E93] hover:text-[#F5F5F5]'
          }`}
        >
          <Briefcase className="h-4 w-4" />
          <span>{language === 'ku' ? 'کارت و جێبەجێکردن' : 'Real-World Placements'}</span>
        </button>

        <button
          onClick={() => { sounds.playClick(); setActiveTab('svg-code'); }}
          className={`flex items-center gap-2 px-6 py-4 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'svg-code' ? 'border-[#C8AA65] text-[#C8AA65] bg-white/[0.02]' : 'border-transparent text-[#8E8E93] hover:text-[#F5F5F5]'
          }`}
        >
          <Code className="h-4 w-4" />
          <span>{language === 'ku' ? 'کۆدی سەرەکی SVG' : 'Vector Code (SVG)'}</span>
        </button>
      </div>

      {/* Tab Panels with AnimatePresence */}
      <div className="p-6 sm:p-10">
        <AnimatePresence mode="wait">
          
          {/* TAB 1: SHOWCASE & GENERATED MOCKUPS */}
          {activeTab === 'showcase' && (
            <motion.div
              key="showcase"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="space-y-12"
            >
              {/* Main Mockup Showcase Card */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#16161C] border border-white/5 p-6 rounded-sm">
                <div className="lg:col-span-7 overflow-hidden rounded-sm border border-white/10 shadow-xl relative group">
                  <img 
                    src={assetMockup} 
                    alt="HALBZARD 3D Premium Mockup" 
                    className="w-full h-auto object-cover hover:scale-102 transition-transform duration-700"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                  <span className="absolute bottom-4 right-4 bg-[#C8AA65] text-black font-mono text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-sm shadow-md">
                    3D Studio Render
                  </span>
                </div>
                
                <div className="lg:col-span-5 space-y-4 text-right">
                  <div className="inline-block bg-[#16A34A]/15 text-[#16A34A] text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-sm">
                    {language === 'ku' ? '٣دی مۆکەپ' : 'Cinematic Presentation'}
                  </div>
                  <h3 className="text-xl font-bold font-sans text-white">
                    {language === 'ku' ? 'مۆکەپی سێ ڕەهەندی لوکس' : 'The Luxury 3D Presentation'}
                  </h3>
                  <p className="text-xs text-[#8E8E93] leading-relaxed font-serif">
                    {language === 'ku'
                      ? 'پیشاندانی چۆنیەتی درەوشانەوەی لۆگۆکە لەسەر کاغەزی ڕەشی ماتی تێکسچەردار بە ڕەنگی ئاڵتوونی لوکس و سەوزی زمڕوتی، کە نوێنەرایەتی مۆدێلی مۆدێرنی جیهانی دەکات.'
                      : 'The 3D mockup visualizes our logo as an embossed golden and emerald insignia against a dark, micro-textured premium stock background. Perfect for premium physical collateral and catalog introductions.'}
                  </p>
                  <div className="pt-2">
                    <a 
                      href={assetMockup} 
                      download="halbzard_3d_mockup.jpg"
                      className="inline-flex items-center gap-2 bg-[#C8AA65] hover:bg-[#DBC286] text-[#0D0D11] text-xs font-bold uppercase tracking-widest px-5 py-3 rounded-sm transition-all"
                    >
                      <Download className="h-4 w-4" />
                      <span>{language === 'ku' ? 'داونلۆدکردنی مۆکەپ' : 'Download Mockup Asset'}</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Grid for Flat and Packaging Showcase */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* Flat Vector Design */}
                <div className="bg-[#16161C] border border-white/5 p-6 rounded-sm space-y-4 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="overflow-hidden rounded-sm border border-white/10 bg-[#0D0D11] relative aspect-square flex items-center justify-center">
                      <img 
                        src={assetFlat} 
                        alt="HALBZARD Flat Vector Logo" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="space-y-2 text-right">
                      <span className="text-[10px] text-[#C8AA65] font-mono tracking-widest uppercase">
                        {language === 'ku' ? 'ڤێکتەری تەخت' : 'FLAT VECTOR VIEW'}
                      </span>
                      <h4 className="text-sm font-bold text-white">
                        {language === 'ku' ? 'لووپ و هێما تەختەکان' : 'High-Contrast Flat Signature'}
                      </h4>
                      <p className="text-xs text-[#8E8E93] font-serif leading-relaxed">
                        {language === 'ku'
                          ? 'لۆگۆیەکی سادە و گونجاو بۆ فاویکۆن، هێمای مۆبایل و شوێنی ئامادەکراو بێ هیچ جۆرە تەڵخییەک.'
                          : 'A pure, contrast-optimized design for digital headers, mobile icons, and stamp printing. Features a geometric emerald green H combined with gold.'}
                      </p>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-white/5 flex gap-2">
                    <a 
                      href={assetFlat} 
                      download="halbzard_flat_logo.jpg"
                      className="w-full text-center bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold uppercase tracking-widest py-2.5 rounded-sm transition-colors"
                    >
                      {language === 'ku' ? 'داونلۆدکردنی لۆگۆی تەخت' : 'Download Flat JPG'}
                    </a>
                  </div>
                </div>

                {/* Packaging Mockup */}
                <div className="bg-[#16161C] border border-white/5 p-6 rounded-sm space-y-4 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="overflow-hidden rounded-sm border border-white/10 bg-[#0D0D11] relative aspect-square flex items-center justify-center">
                      <img 
                        src={assetPackaging} 
                        alt="HALBZARD Packaging Mockup" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="space-y-2 text-right">
                      <span className="text-[10px] text-[#C8AA65] font-mono tracking-widest uppercase">
                        {language === 'ku' ? 'پاکێجینگی لوکس' : 'PRODUCT PACKAGING'}
                      </span>
                      <h4 className="text-sm font-bold text-white">
                        {language === 'ku' ? 'جێبەجێکردن لەسەر عەلاگە و کارتۆن' : 'Premium Delivery & Shopping Materials'}
                      </h4>
                      <p className="text-xs text-[#8E8E93] font-serif leading-relaxed">
                        {language === 'ku'
                          ? 'نیشاندانی ناسنامەکە لەسەر عەلاگەی کڕین و سندوقی گەیاندنی کاڵاکان بە باشترین کوالیتی.'
                          : 'Demonstrates our brand on luxury boutique shopping bags and matte paper courier boxes. Delivers uncompromised touchpoints from shipping to unboxing.'}
                      </p>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-white/5 flex gap-2">
                    <a 
                      href={assetPackaging} 
                      download="halbzard_packaging_mockup.jpg"
                      className="w-full text-center bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold uppercase tracking-widest py-2.5 rounded-sm transition-colors"
                    >
                      {language === 'ku' ? 'داونلۆدکردنی پاکێجینگ' : 'Download Packaging JPG'}
                    </a>
                  </div>
                </div>

              </div>
            </motion.div>
          )}

          {/* TAB 2: BRAND GUIDELINES (COLORS, TYPOGRAPHY, EMBLEM CONCEPTS) */}
          {activeTab === 'guidelines' && (
            <motion.div
              key="guidelines"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="space-y-10 text-right"
            >
              {/* Creative Narrative Matrix */}
              <div className="bg-[#16161C] border border-white/5 p-6 rounded-sm space-y-4">
                <h3 className="text-base font-bold text-white font-sans flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#C8AA65]" />
                  <span>{language === 'ku' ? 'میتۆدۆلۆژی دروستکردنی لۆگۆکە' : 'The Creative Philosophy'}</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                  <div className="bg-[#0D0D11]/50 p-4 border border-white/5 rounded-sm space-y-1">
                    <span className="text-xs font-mono text-[#C8AA65] font-black">01 / LETTER "H"</span>
                    <h4 className="text-xs font-bold text-[#F5F5F5]">The Structural Anchor</h4>
                    <p className="text-[11px] text-[#8E8E93] leading-relaxed font-serif">
                      The left vertical beam is anchored in emerald green, expressing stability, foundation, and structural confidence. It acts as the backbone of "هەڵبژارد" (Halbzard).
                    </p>
                  </div>
                  <div className="bg-[#0D0D11]/50 p-4 border border-white/5 rounded-sm space-y-1">
                    <span className="text-xs font-mono text-[#C8AA65] font-black">02 / THE CHECKMARK (✓)</span>
                    <h4 className="text-xs font-bold text-[#F5F5F5]">Symbol of Elite Selection</h4>
                    <p className="text-[11px] text-[#8E8E93] leading-relaxed font-serif">
                      The right sweep ascends elegantly into a gold checkmark. This directly represents the "best choice", verified quality standards, and premium curated streetwear.
                    </p>
                  </div>
                  <div className="bg-[#0D0D11]/50 p-4 border border-white/5 rounded-sm space-y-1">
                    <span className="text-xs font-mono text-[#C8AA65] font-black">03 / THE BOUTIQUE OUTLINE</span>
                    <h4 className="text-xs font-bold text-[#F5F5F5]">Luxurious Silhouette</h4>
                    <p className="text-[11px] text-[#8E8E93] leading-relaxed font-serif">
                      The arching gold handle loop on top converts the entire H-structure into a minimalist boutique shopping bag silhouette, representing retail, commerce, and smart shopping.
                    </p>
                  </div>
                </div>
              </div>

              {/* Precise Color Matrix */}
              <div className="space-y-4">
                <h3 className="text-base font-bold text-white font-sans">
                  {language === 'ku' ? 'ماتریسی فەرمی ڕەنگی براندەکە' : 'Brand Chromatic Grid'}
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  {/* Emerald Green */}
                  <div className="bg-[#16161C] border border-white/5 p-4 rounded-sm space-y-3">
                    <div className="h-16 w-full rounded-sm bg-[#16A34A] shadow-inner" />
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-mono text-[#8E8E93]">#16A34A</span>
                      <span className="font-bold text-white">Emerald Green</span>
                    </div>
                    <button 
                      onClick={() => copyToClipboard('#16A34A', 'emerald')}
                      className="w-full py-1 bg-white/5 hover:bg-white/10 text-[10px] font-mono tracking-widest uppercase text-[#8E8E93] hover:text-[#C8AA65] transition-colors rounded-sm flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedText === 'emerald' ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
                      <span>{copiedText === 'emerald' ? 'COPIED!' : 'COPY HEX'}</span>
                    </button>
                  </div>

                  {/* Luxury Gold */}
                  <div className="bg-[#16161C] border border-white/5 p-4 rounded-sm space-y-3">
                    <div className="h-16 w-full rounded-sm bg-[#D4AF37] shadow-inner" />
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-mono text-[#8E8E93]">#D4AF37</span>
                      <span className="font-bold text-white">Luxury Gold</span>
                    </div>
                    <button 
                      onClick={() => copyToClipboard('#D4AF37', 'gold')}
                      className="w-full py-1 bg-white/5 hover:bg-white/10 text-[10px] font-mono tracking-widest uppercase text-[#8E8E93] hover:text-[#C8AA65] transition-colors rounded-sm flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedText === 'gold' ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
                      <span>{copiedText === 'gold' ? 'COPIED!' : 'COPY HEX'}</span>
                    </button>
                  </div>

                  {/* Charcoal Dark */}
                  <div className="bg-[#16161C] border border-white/5 p-4 rounded-sm space-y-3">
                    <div className="h-16 w-full rounded-sm bg-[#1F2937] border border-white/5 shadow-inner" />
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-mono text-[#8E8E93]">#1F2937</span>
                      <span className="font-bold text-white">Charcoal Gray</span>
                    </div>
                    <button 
                      onClick={() => copyToClipboard('#1F2937', 'charcoal')}
                      className="w-full py-1 bg-white/5 hover:bg-white/10 text-[10px] font-mono tracking-widest uppercase text-[#8E8E93] hover:text-[#C8AA65] transition-colors rounded-sm flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedText === 'charcoal' ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
                      <span>{copiedText === 'charcoal' ? 'COPIED!' : 'COPY HEX'}</span>
                    </button>
                  </div>

                  {/* Premium Pure White */}
                  <div className="bg-[#16161C] border border-white/5 p-4 rounded-sm space-y-3">
                    <div className="h-16 w-full rounded-sm bg-[#FFFFFF] shadow-inner" />
                    <div className="flex justify-between items-center text-xs text-black">
                      <span className="font-mono text-[#8E8E93]">#FFFFFF</span>
                      <span className="font-bold text-[#F5F5F5]">Warm White</span>
                    </div>
                    <button 
                      onClick={() => copyToClipboard('#FFFFFF', 'white')}
                      className="w-full py-1 bg-white/5 hover:bg-white/10 text-[10px] font-mono tracking-widest uppercase text-[#8E8E93] hover:text-[#C8AA65] transition-colors rounded-sm flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedText === 'white' ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
                      <span>{copiedText === 'white' ? 'COPIED!' : 'COPY HEX'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Typography Rules */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-[#16161C] border border-white/5 p-6 rounded-sm">
                <div className="space-y-3">
                  <h4 className="text-xs font-mono tracking-widest text-[#C8AA65] uppercase">KURDISH WORDMARK SCALE</h4>
                  <div className="p-4 bg-[#0D0D11] border border-white/5 rounded-sm flex items-center justify-center">
                    <span className="text-4xl font-black text-[#F5F5F5] font-sans">هەڵبژارد</span>
                  </div>
                  <ul className="text-xs text-[#8E8E93] space-y-1.5 list-disc list-inside font-serif leading-relaxed">
                    <li>Font Family: Inter, Noto Sans Arabic, or customized sans-serif curves.</li>
                    <li>Weight: 900 (Black / Extra Bold) for maximum confidence and structure.</li>
                    <li>Styling: High-contrast thick geometric stems with clean Kurdish dots.</li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-mono tracking-widest text-[#C8AA65] uppercase">ENGLISH WORDMARK SCALE</h4>
                  <div className="p-4 bg-[#0D0D11] border border-white/5 rounded-sm flex items-center justify-center">
                    <span className="text-2xl font-black text-[#D4AF37] font-sans tracking-[10px] mr-[-10px]">HALBZARD</span>
                  </div>
                  <ul className="text-xs text-[#8E8E93] space-y-1.5 list-disc list-inside font-serif leading-relaxed">
                    <li>Font Family: Inter, Space Grotesk, or modular geometric sans-serifs.</li>
                    <li>Weight: 700 / 800 (Bold) for clean modern readability.</li>
                    <li>Letter Spacing: 10px tracking to evoke the high-end luxury editorial look.</li>
                  </ul>
                </div>
              </div>

            </motion.div>
          )}

          {/* TAB 3: APPLICATIONS SIMULATOR (MOBILE ICON, BIZ CARDS, BOXES) */}
          {activeTab === 'applications' && (
            <motion.div
              key="applications"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="space-y-10"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                
                {/* Application 1: Smartphone Home Screen App Icon Preview */}
                <div className="bg-[#16161C] border border-white/5 p-6 rounded-sm text-center space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white font-sans text-right">
                    {language === 'ku' ? 'هێمای ئەپی مۆبایل' : 'iOS / Android App Icon'}
                  </h4>
                  
                  {/* Phone Simulator Body */}
                  <div className="mx-auto w-36 h-36 bg-[#0D0D11] rounded-[28px] border border-white/10 p-4 flex flex-col items-center justify-center shadow-lg relative group">
                    {/* The Icon inside the Simulated app */}
                    <div className="w-24 h-24 bg-[#16161C] border border-white/5 rounded-[22px] shadow-2xl flex items-center justify-center overflow-hidden relative">
                      <div className="absolute inset-0 bg-gradient-to-br from-[#16A34A]/20 via-transparent to-transparent pointer-events-none" />
                      
                      {/* Styled Mini Vector Logo */}
                      <svg viewBox="0 0 100 100" className="w-16 h-16">
                        <rect x="25" y="30" width="10" height="40" rx="2" fill="#16A34A" />
                        <path d="M35,50 L52,50" stroke="#16A34A" strokeWidth="8" strokeLinecap="round" />
                        <path d="M51,30 L51,62 L48,62 C44,62 42,66 45,69 L57,78 C59,80 62,79 63,76 L75,45" fill="none" stroke="#D4AF37" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  </div>
                  
                  <p className="text-[11px] text-[#8E8E93] leading-relaxed font-serif text-right">
                    The standalone H-checkmark icon functions perfectly inside iOS and Android grids. Even at small scales like 120x120px, the green-and-gold color contrast makes the app instantly identifiable.
                  </p>
                </div>

                {/* Application 2: Luxury Business Cards Mockup */}
                <div className="bg-[#16161C] border border-white/5 p-6 rounded-sm space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white font-sans text-right">
                    {language === 'ku' ? 'کارتی کار (کارت ویزیت)' : 'Premium Business Cards'}
                  </h4>
                  
                  {/* Card Front Simulator */}
                  <div className="aspect-[1.586/1] bg-gradient-to-br from-[#16161C] to-[#0D0D11] border border-white/10 rounded-sm p-4 relative flex flex-col justify-between shadow-lg select-none">
                    <div className="flex justify-between items-start">
                      {/* Mini Logo */}
                      <div className="flex items-center gap-1">
                        <svg viewBox="0 0 100 100" className="w-6 h-6">
                          <rect x="25" y="30" width="10" height="40" rx="2" fill="#16A34A" />
                          <path d="M35,50 L52,50" stroke="#16A34A" strokeWidth="8" strokeLinecap="round" />
                          <path d="M51,30 L51,62 L48,62 C44,62 42,66 45,69 L57,78 C59,80 62,79 63,76 L75,45" fill="none" stroke="#D4AF37" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span className="text-[10px] font-sans font-black tracking-tight text-white">هەڵبژارد</span>
                      </div>
                      <span className="text-[8px] font-mono tracking-widest text-[#C8AA65]">PARTNER MANAGER</span>
                    </div>

                    <div className="space-y-1 text-right">
                      <h5 className="text-[10px] font-bold text-white">AKAM A. MUSTAFA</h5>
                      <p className="text-[7px] font-mono text-[#8E8E93]">akama6414@gmail.com • 07511781674</p>
                      <p className="text-[7px] font-mono text-[#C8AA65]">Erbil, Kurdistan Region, Iraq</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#8E8E93] leading-relaxed font-serif text-right">
                    An elegant business card design. Combines a minimalist front grid with plenty of premium negative space to create a world-class luxury feeling.
                  </p>
                </div>

                {/* Application 3: Delivery Boxes Stamps */}
                <div className="bg-[#16161C] border border-white/5 p-6 rounded-sm text-center space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white font-sans text-right">
                    {language === 'ku' ? 'سندوقی دیلیڤەری' : 'Courier Corrugated Stamps'}
                  </h4>
                  
                  {/* Cardboard Stamp Simulator */}
                  <div className="mx-auto w-full aspect-[1.586/1] bg-[#C5A880]/15 border border-[#C5A880]/30 rounded-sm p-4 flex flex-col items-center justify-center relative shadow-lg">
                    {/* Simulated single color stamp in charcoal black */}
                    <div className="opacity-80 flex flex-col items-center space-y-1.5 text-[#1F2937]">
                      <svg viewBox="0 0 100 100" className="w-10 h-10" fill="currentColor">
                        <rect x="25" y="30" width="10" height="40" rx="2" fill="#1F2937" />
                        <path d="M35,50 L52,50" stroke="#1F2937" strokeWidth="8" strokeLinecap="round" />
                        <path d="M51,30 L51,62 L48,62 C44,62 42,66 45,69 L57,78 C59,80 62,79 63,76 L75,45" fill="none" stroke="#1F2937" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span className="text-[11px] font-sans font-black tracking-widest uppercase">HALBZARD</span>
                      <span className="text-[6px] font-mono tracking-widest uppercase font-bold">100% SECURED DEPOSIT</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#8E8E93] leading-relaxed font-serif text-right">
                    Because the vector is extremely simple, it is highly scalable. It works flawlessly as a low-cost, single-color carbon black stamp for ecological cardboard shipping containers and wooden crates.
                  </p>
                </div>

              </div>
            </motion.div>
          )}

          {/* TAB 4: SVG RAW VECTOR CODE & ASSET UTILITY */}
          {activeTab === 'svg-code' && (
            <motion.div
              key="svg-code"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* SVG Visual Render Panel */}
                <div className="lg:col-span-5 bg-[#16161C] border border-white/5 p-6 rounded-sm flex flex-col justify-between items-center h-full min-h-[400px]">
                  <div className="space-y-2 text-center w-full">
                    <span className="text-[10px] text-[#C8AA65] font-mono tracking-widest uppercase">
                      {language === 'ku' ? 'ڕێندەری ڤێکتەری ڕاستەوخۆ' : 'LIVE VECTOR GRAPHIC'}
                    </span>
                    <h4 className="text-sm font-bold text-white">
                      {language === 'ku' ? 'سیستەمی کۆنترۆڵکردنی ڤێکتەر' : 'Raw SVG DOM Canvas'}
                    </h4>
                  </div>

                  {/* Simulated Logo variant changer */}
                  <div className={`w-64 h-64 border border-white/5 rounded-sm flex items-center justify-center p-4 transition-all ${
                    logoVariant === 'color' ? 'bg-[#121217]' : 
                    logoVariant === 'dark' ? 'bg-black' : 
                    logoVariant === 'light' ? 'bg-white' : 'bg-transparent'
                  }`}>
                    {/* Inline SVG element rendering with props */}
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" className="w-full h-full">
                      <defs>
                        <linearGradient id="liveEmerald" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#10B981" />
                          <stop offset="50%" stopColor="#16A34A" />
                          <stop offset="100%" stopColor="#047857" />
                        </linearGradient>
                        <linearGradient id="liveGold" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#F59E0B" />
                          <stop offset="30%" stopColor="#D4AF37" />
                          <stop offset="70%" stopColor="#FBBF24" />
                          <stop offset="100%" stopColor="#B45309" />
                        </linearGradient>
                      </defs>

                      {/* Emblem */}
                      <g>
                        <path d="M330,190 C330,140 370,140 400,140 C430,140 470,140 470,190" 
                              fill="none" 
                              stroke={logoVariant === 'light' ? '#1F2937' : (logoVariant === 'outline' ? '#F5F5F5' : 'url(#liveGold)')} 
                              strokeWidth="12" 
                              strokeLinecap="round" />

                        <rect x="310" y="210" width="36" height="180" rx="8" 
                              fill={logoVariant === 'light' ? '#1F2937' : (logoVariant === 'dark' ? '#FFFFFF' : (logoVariant === 'outline' ? 'none' : 'url(#liveEmerald)'))}
                              stroke={logoVariant === 'outline' ? '#F5F5F5' : 'none'}
                              strokeWidth={logoVariant === 'outline' ? '4' : '0'} />

                        <path d="M346,300 L420,300" 
                              stroke={logoVariant === 'light' ? '#1F2937' : (logoVariant === 'dark' ? '#FFFFFF' : (logoVariant === 'outline' ? '#F5F5F5' : 'url(#liveEmerald)'))} 
                              strokeWidth="28" 
                              strokeLinecap="round" />

                        <path d="M414,210 L414,350 L395,350 C380,350 375,370 390,380 L440,415 C450,422 464,418 470,405 L525,275" 
                              fill="none" 
                              stroke={logoVariant === 'light' ? '#1F2937' : (logoVariant === 'dark' ? '#FFFFFF' : (logoVariant === 'outline' ? '#F5F5F5' : 'url(#liveGold)'))} 
                              strokeWidth="36" 
                              strokeLinecap="round" 
                              strokeLinejoin="round" />

                        <circle cx="525" cy="275" r="10" fill={logoVariant === 'light' ? '#1F2937' : '#FFFFFF'} />
                      </g>

                      {/* Text */}
                      <g>
                        <text x="400" y="500" font-family="'Inter', sans-serif" fontWeight="900" fontSize="56" 
                              fill={logoVariant === 'light' ? '#1F2937' : '#FFFFFF'} textAnchor="middle">هەڵبژارد</text>

                        <text x="400" y="565" font-family="'Inter', sans-serif" fontWeight="700" fontSize="28" 
                              fill={logoVariant === 'light' ? '#1F2937' : (logoVariant === 'outline' ? '#F5F5F5' : '#D4AF37')} 
                              letterSpacing="10" textAnchor="middle">HALBZARD</text>
                      </g>
                    </svg>
                  </div>

                  {/* Variant Controls */}
                  <div className="flex gap-2 w-full pt-4">
                    <button 
                      onClick={() => { sounds.playClick(); setLogoVariant('color'); }} 
                      className={`flex-1 py-1 text-[9px] font-bold tracking-widest uppercase border rounded-sm transition-all cursor-pointer ${
                        logoVariant === 'color' ? 'bg-[#C8AA65] border-[#C8AA65] text-[#0D0D11]' : 'border-white/10 text-[#8E8E93] hover:text-white'
                      }`}
                    >
                      Color
                    </button>
                    <button 
                      onClick={() => { sounds.playClick(); setLogoVariant('light'); }} 
                      className={`flex-1 py-1 text-[9px] font-bold tracking-widest uppercase border rounded-sm transition-all cursor-pointer ${
                        logoVariant === 'light' ? 'bg-[#C8AA65] border-[#C8AA65] text-[#0D0D11]' : 'border-white/10 text-[#8E8E93] hover:text-white'
                      }`}
                    >
                      Black
                    </button>
                    <button 
                      onClick={() => { sounds.playClick(); setLogoVariant('dark'); }} 
                      className={`flex-1 py-1 text-[9px] font-bold tracking-widest uppercase border rounded-sm transition-all cursor-pointer ${
                        logoVariant === 'dark' ? 'bg-[#C8AA65] border-[#C8AA65] text-[#0D0D11]' : 'border-white/10 text-[#8E8E93] hover:text-white'
                      }`}
                    >
                      White
                    </button>
                    <button 
                      onClick={() => { sounds.playClick(); setLogoVariant('outline'); }} 
                      className={`flex-1 py-1 text-[9px] font-bold tracking-widest uppercase border rounded-sm transition-all cursor-pointer ${
                        logoVariant === 'outline' ? 'bg-[#C8AA65] border-[#C8AA65] text-[#0D0D11]' : 'border-white/10 text-[#8E8E93] hover:text-white'
                      }`}
                    >
                      Outline
                    </button>
                  </div>
                </div>

                {/* SVG Code Output Panel */}
                <div className="lg:col-span-7 bg-[#16161C] border border-white/5 p-6 rounded-sm space-y-4 text-right">
                  <div className="flex items-center justify-between border-b border-white/5 pb-3">
                    <div className="flex gap-2">
                      <button
                        onClick={handleDownloadSVG}
                        className="text-xs text-[#C8AA65] hover:text-[#DBC286] flex items-center gap-1 transition-all cursor-pointer bg-white/5 px-2.5 py-1 rounded-sm border border-[#C8AA65]/20 hover:bg-[#C8AA65]/10"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download .SVG</span>
                      </button>
                      <button
                        onClick={() => copyToClipboard(svgLogoCode, 'svg')}
                        className="text-xs text-[#8E8E93] hover:text-[#F5F5F5] flex items-center gap-1 transition-all cursor-pointer bg-white/5 px-2.5 py-1 rounded-sm border border-white/10 hover:bg-white/10"
                      >
                        {copiedText === 'svg' ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copiedText === 'svg' ? 'Copied' : 'Copy Code'}</span>
                      </button>
                    </div>
                    <span className="text-xs font-bold text-white font-sans">
                      {language === 'ku' ? 'تایبەتمەندی ڤێکتەری فەرمی' : 'Production-Ready SVG Markup'}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#8E8E93] leading-relaxed font-serif">
                    {language === 'ku'
                      ? 'ئەم کۆدە بە شێوەیەکی تەواو گونجاو نوسراوە و لە هەموو لایەکەوە ڕوونە. دەتوانیت ڕاستەوخۆ لەسەر وێبسایت، فۆڕماتی HTML، یان کۆدە مۆبایلەکان بەکاری بهێنیت.'
                      : 'Copy this beautifully optimized, manually engineered XML/SVG code directly into your React components, HTML headers, or Adobe Illustrator canvases. No useless nodes, perfectly responsive viewport.'}
                  </p>

                  {/* Code View Block */}
                  <div className="relative" dir="ltr">
                    <pre className="p-4 bg-black/50 border border-white/5 rounded-sm text-[10px] font-mono text-stone-400 overflow-x-auto max-h-[250px] leading-relaxed">
                      {svgLogoCode}
                    </pre>
                    <div className="absolute top-2 right-2 bg-black/80 text-[8px] font-mono tracking-widest uppercase text-stone-500 px-2 py-0.5 rounded-sm">
                      XML • SVG
                    </div>
                  </div>
                </div>

              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

    </div>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import { Palette, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAppearance } from '../context/AppearanceContext';
import { CustomerTheme } from '../types';
import { sounds } from '../lib/soundEffects';

interface ThemeCustomizerProps {
  currentProfile: any;
}

const PALETTES = [
  {
    id: 'cinematic-dark',
    name: 'Cinematic Dark',
    mode: 'dark' as const,
    primary: '#16161C',
    secondary: '#8E8E93',
    accent: '#C8AA65',
    gradient: 'linear-gradient(135deg, #16161C 0%, #0D0D11 100%)',
    hover: '#24242F',
    shadow: 'rgba(200, 170, 101, 0.08)',
    glow: 'rgba(200, 170, 101, 0.25)',
    accentHover: '#DBC286',
    accentActive: '#AA8E4B',
    bgL1: '#0D0D11',
    bgL2: '#16161C',
    bgL3: '#23232C',
    background: '#0D0D11',
    text: '#8E8E93',
    surface: '#16161C',
    elevatedSurface: '#23232C',
    cardBg: '#16161C',
    modalBg: '#16161C',
    navbarBg: 'rgba(13, 13, 17, 0.85)',
    sidebarBg: '#16161C',
    footerBg: '#0A0A0C',
    heroBg: 'linear-gradient(135deg, rgba(200, 170, 101, 0.04) 0%, rgba(22, 22, 28, 0.1) 100%)',
    glassOverlay: 'rgba(22, 22, 28, 0.75)',
    border: '#1E1E26',
    borderSoft: 'rgba(200, 170, 101, 0.12)',
    divider: 'rgba(255, 255, 255, 0.05)',
    textPrimary: '#F5F5F5',
    textSecondary: '#8E8E93',
    textDisabled: '#55555C',
    textPlaceholder: '#44444C',
    icon: '#C8AA65',
    iconActive: '#F5F5F5',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#D93838',
    info: '#3B82F6',
    rating: '#C8AA65',
    favorite: '#D93838',
    notification: '#C8AA65',
    badge: '#23232C',
    link: '#C8AA65',
    linkHover: '#F5F5F5',
    selection: 'rgba(200, 170, 101, 0.15)',
    scrollbar: '#C8AA65',
  },
  {
    id: 'luxury-gold',
    name: 'Luxury Gold',
    primary: '#D4AF37',
    secondary: '#F5E6A5',
    accent: '#8C6A00',
    gradient: 'linear-gradient(135deg, #D4AF37 0%, #F5E6A5 100%)',
    hover: '#C5A028',
    shadow: 'rgba(212, 175, 55, 0.16)',
    glow: 'rgba(212, 175, 55, 0.4)',
    accentHover: '#C5A028',
    accentActive: '#705300',
    bgL1: '#FAFAF9',
    bgL2: '#F5F5F4',
    bgL3: '#EAE8E4',
    surface: '#FFFFFF',
    elevatedSurface: '#FFFFFF',
    cardBg: '#FFFFFF',
    modalBg: '#FFFFFF',
    navbarBg: 'rgba(255, 255, 255, 0.85)',
    sidebarBg: '#FFFFFF',
    footerBg: '#FAFAF9',
    heroBg: 'linear-gradient(135deg, rgba(212, 175, 55, 0.08) 0%, rgba(245, 230, 165, 0.15) 100%)',
    glassOverlay: 'rgba(255, 255, 255, 0.75)',
    border: '#D4AF37',
    borderSoft: 'rgba(212, 175, 55, 0.12)',
    divider: 'rgba(212, 175, 55, 0.15)',
    textPrimary: '#2C2C29',
    textSecondary: '#70706B',
    textDisabled: '#A2A29B',
    textPlaceholder: '#C5C5BF',
    icon: '#8C6A00',
    iconActive: '#D4AF37',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
    rating: '#D4AF37',
    favorite: '#D4AF37',
    notification: '#D4AF37',
    badge: '#F5E6A5',
    link: '#8C6A00',
    linkHover: '#D4AF37',
    selection: 'rgba(212, 175, 55, 0.18)',
    scrollbar: '#D4AF37',
  },
  {
    id: 'ruby-sunset',
    name: 'Ruby Sunset',
    primary: '#D72638',
    secondary: '#FF6B6B',
    accent: '#8B1E2D',
    gradient: 'linear-gradient(135deg, #D72638 0%, #FF6B6B 100%)',
    hover: '#B31D2A',
    shadow: 'rgba(215, 38, 56, 0.15)',
    glow: 'rgba(215, 38, 56, 0.35)',
    accentHover: '#B31D2A',
    accentActive: '#701521',
    bgL1: '#FAFAF9',
    bgL2: '#F6F4F4',
    bgL3: '#ECE9E9',
    surface: '#FFFFFF',
    elevatedSurface: '#FFFFFF',
    cardBg: '#FFFFFF',
    modalBg: '#FFFFFF',
    navbarBg: 'rgba(255, 255, 255, 0.85)',
    sidebarBg: '#FFFFFF',
    footerBg: '#FAFAF9',
    heroBg: 'linear-gradient(135deg, rgba(215, 38, 56, 0.05) 0%, rgba(255, 107, 107, 0.12) 100%)',
    glassOverlay: 'rgba(255, 255, 255, 0.75)',
    border: '#D72638',
    borderSoft: 'rgba(215, 38, 56, 0.1)',
    divider: 'rgba(215, 38, 56, 0.14)',
    textPrimary: '#2C2C29',
    textSecondary: '#70706B',
    textDisabled: '#A2A29B',
    textPlaceholder: '#C5C5BF',
    icon: '#D72638',
    iconActive: '#FF6B6B',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
    rating: '#F59E0B',
    favorite: '#D72638',
    notification: '#D72638',
    badge: '#FFD6D6',
    link: '#D72638',
    linkHover: '#FF6B6B',
    selection: 'rgba(215, 38, 56, 0.12)',
    scrollbar: '#D72638',
  },
  {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    primary: '#0077FF',
    secondary: '#66B3FF',
    accent: '#004A99',
    gradient: 'linear-gradient(135deg, #0077FF 0%, #66B3FF 100%)',
    hover: '#005ECC',
    shadow: 'rgba(0, 119, 255, 0.15)',
    glow: 'rgba(0, 119, 255, 0.35)',
    accentHover: '#005ECC',
    accentActive: '#003D80',
    bgL1: '#FAFAF9',
    bgL2: '#F4F6F9',
    bgL3: '#E9EDF2',
    surface: '#FFFFFF',
    elevatedSurface: '#FFFFFF',
    cardBg: '#FFFFFF',
    modalBg: '#FFFFFF',
    navbarBg: 'rgba(255, 255, 255, 0.85)',
    sidebarBg: '#FFFFFF',
    footerBg: '#FAFAF9',
    heroBg: 'linear-gradient(135deg, rgba(0, 119, 255, 0.05) 0%, rgba(102, 179, 255, 0.12) 100%)',
    glassOverlay: 'rgba(255, 255, 255, 0.75)',
    border: '#0077FF',
    borderSoft: 'rgba(0, 119, 255, 0.1)',
    divider: 'rgba(0, 119, 255, 0.14)',
    textPrimary: '#2C2C29',
    textSecondary: '#70706B',
    textDisabled: '#A2A29B',
    textPlaceholder: '#C5C5BF',
    icon: '#0077FF',
    iconActive: '#66B3FF',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
    rating: '#F59E0B',
    favorite: '#EF4444',
    notification: '#0077FF',
    badge: '#E0F0FF',
    link: '#0077FF',
    linkHover: '#66B3FF',
    selection: 'rgba(0, 119, 255, 0.12)',
    scrollbar: '#0077FF',
  },
  {
    id: 'emerald-forest',
    name: 'Emerald Forest',
    primary: '#00A86B',
    secondary: '#63D9A5',
    accent: '#006B45',
    gradient: 'linear-gradient(135deg, #00A86B 0%, #63D9A5 100%)',
    hover: '#008C59',
    shadow: 'rgba(0, 168, 107, 0.15)',
    glow: 'rgba(0, 168, 107, 0.35)',
    accentHover: '#008C59',
    accentActive: '#005939',
    bgL1: '#FAFAF9',
    bgL2: '#F4F8F6',
    bgL3: '#E9F2ED',
    surface: '#FFFFFF',
    elevatedSurface: '#FFFFFF',
    cardBg: '#FFFFFF',
    modalBg: '#FFFFFF',
    navbarBg: 'rgba(255, 255, 255, 0.85)',
    sidebarBg: '#FFFFFF',
    footerBg: '#FAFAF9',
    heroBg: 'linear-gradient(135deg, rgba(0, 168, 107, 0.05) 0%, rgba(99, 217, 165, 0.12) 100%)',
    glassOverlay: 'rgba(255, 255, 255, 0.75)',
    border: '#00A86B',
    borderSoft: 'rgba(0, 168, 107, 0.1)',
    divider: 'rgba(0, 168, 107, 0.14)',
    textPrimary: '#2C2C29',
    textSecondary: '#70706B',
    textDisabled: '#A2A29B',
    textPlaceholder: '#C5C5BF',
    icon: '#00A86B',
    iconActive: '#63D9A5',
    success: '#00A86B',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
    rating: '#F59E0B',
    favorite: '#EF4444',
    notification: '#00A86B',
    badge: '#E0F7ED',
    link: '#006B45',
    linkHover: '#00A86B',
    selection: 'rgba(0, 168, 107, 0.12)',
    scrollbar: '#00A86B',
  },
  {
    id: 'royal-purple',
    name: 'Royal Purple',
    primary: '#7B2CBF',
    secondary: '#B185DB',
    accent: '#4A148C',
    gradient: 'linear-gradient(135deg, #7B2CBF 0%, #B185DB 100%)',
    hover: '#62219C',
    shadow: 'rgba(123, 44, 191, 0.15)',
    glow: 'rgba(123, 44, 191, 0.35)',
    accentHover: '#62219C',
    accentActive: '#380B6B',
    bgL1: '#FAFAF9',
    bgL2: '#F6F4FA',
    bgL3: '#ECE9F5',
    surface: '#FFFFFF',
    elevatedSurface: '#FFFFFF',
    cardBg: '#FFFFFF',
    modalBg: '#FFFFFF',
    navbarBg: 'rgba(255, 255, 255, 0.85)',
    sidebarBg: '#FFFFFF',
    footerBg: '#FAFAF9',
    heroBg: 'linear-gradient(135deg, rgba(123, 44, 191, 0.05) 0%, rgba(177, 133, 219, 0.12) 100%)',
    glassOverlay: 'rgba(255, 255, 255, 0.75)',
    border: '#7B2CBF',
    borderSoft: 'rgba(123, 44, 191, 0.1)',
    divider: 'rgba(123, 44, 191, 0.14)',
    textPrimary: '#2C2C29',
    textSecondary: '#70706B',
    textDisabled: '#A2A29B',
    textPlaceholder: '#C5C5BF',
    icon: '#7B2CBF',
    iconActive: '#B185DB',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
    rating: '#F59E0B',
    favorite: '#EF4444',
    notification: '#7B2CBF',
    badge: '#F2EBFA',
    link: '#7B2CBF',
    linkHover: '#B185DB',
    selection: 'rgba(123, 44, 191, 0.12)',
    scrollbar: '#7B2CBF',
  },
  {
    id: 'rose-pink',
    name: 'Rose Pink',
    primary: '#E91E63',
    secondary: '#F48FB1',
    accent: '#AD1457',
    gradient: 'linear-gradient(135deg, #E91E63 0%, #F48FB1 100%)',
    hover: '#C2185B',
    shadow: 'rgba(233, 30, 99, 0.15)',
    glow: 'rgba(233, 30, 99, 0.35)',
    accentHover: '#C2185B',
    accentActive: '#880E4F',
    bgL1: '#FAFAF9',
    bgL2: '#F9F4F6',
    bgL3: '#F2E9EC',
    surface: '#FFFFFF',
    elevatedSurface: '#FFFFFF',
    cardBg: '#FFFFFF',
    modalBg: '#FFFFFF',
    navbarBg: 'rgba(255, 255, 255, 0.85)',
    sidebarBg: '#FFFFFF',
    footerBg: '#FAFAF9',
    heroBg: 'linear-gradient(135deg, rgba(233, 30, 99, 0.05) 0%, rgba(244, 143, 177, 0.12) 100%)',
    glassOverlay: 'rgba(255, 255, 255, 0.75)',
    border: '#E91E63',
    borderSoft: 'rgba(233, 30, 99, 0.1)',
    divider: 'rgba(233, 30, 99, 0.14)',
    textPrimary: '#2C2C29',
    textSecondary: '#70706B',
    textDisabled: '#A2A29B',
    textPlaceholder: '#C5C5BF',
    icon: '#E91E63',
    iconActive: '#F48FB1',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
    rating: '#F59E0B',
    favorite: '#E91E63',
    notification: '#E91E63',
    badge: '#FCE4EC',
    link: '#E91E63',
    linkHover: '#F48FB1',
    selection: 'rgba(233, 30, 99, 0.12)',
    scrollbar: '#E91E63',
  },
  {
    id: 'chocolate-coffee',
    name: 'Chocolate Coffee',
    primary: '#8D5B4C',
    secondary: '#E6D8C5',
    accent: '#5D3A2F',
    gradient: 'linear-gradient(135deg, #8D5B4C 0%, #E6D8C5 100%)',
    hover: '#74483B',
    shadow: 'rgba(141, 91, 76, 0.15)',
    glow: 'rgba(141, 91, 76, 0.35)',
    accentHover: '#74483B',
    accentActive: '#452A22',
    bgL1: '#FAFAF9',
    bgL2: '#F6F4F2',
    bgL3: '#ECE9E5',
    surface: '#FFFFFF',
    elevatedSurface: '#FFFFFF',
    cardBg: '#FFFFFF',
    modalBg: '#FFFFFF',
    navbarBg: 'rgba(255, 255, 255, 0.85)',
    sidebarBg: '#FFFFFF',
    footerBg: '#FAFAF9',
    heroBg: 'linear-gradient(135deg, rgba(141, 91, 76, 0.05) 0%, rgba(230, 216, 197, 0.12) 100%)',
    glassOverlay: 'rgba(255, 255, 255, 0.75)',
    border: '#8D5B4C',
    borderSoft: 'rgba(141, 91, 76, 0.1)',
    divider: 'rgba(141, 91, 76, 0.14)',
    textPrimary: '#2C2C29',
    textSecondary: '#70706B',
    textDisabled: '#A2A29B',
    textPlaceholder: '#C5C5BF',
    icon: '#8D5B4C',
    iconActive: '#E6D8C5',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
    rating: '#8D5B4C',
    favorite: '#EF4444',
    notification: '#8D5B4C',
    badge: '#F5EFEB',
    link: '#5D3A2F',
    linkHover: '#8D5B4C',
    selection: 'rgba(141, 91, 76, 0.12)',
    scrollbar: '#8D5B4C',
  },
  {
    id: 'arctic-ice',
    name: 'Arctic Ice',
    primary: '#4A90E2',
    secondary: '#E6F0FA',
    accent: '#1F3B68',
    gradient: 'linear-gradient(135deg, #4A90E2 0%, #E6F0FA 100%)',
    hover: '#357ABD',
    shadow: 'rgba(74, 144, 226, 0.15)',
    glow: 'rgba(74, 144, 226, 0.35)',
    accentHover: '#357ABD',
    accentActive: '#152847',
    bgL1: '#FAFAF9',
    bgL2: '#F2F6FA',
    bgL3: '#E5EEF5',
    surface: '#FFFFFF',
    elevatedSurface: '#FFFFFF',
    cardBg: '#FFFFFF',
    modalBg: '#FFFFFF',
    navbarBg: 'rgba(255, 255, 255, 0.85)',
    sidebarBg: '#FFFFFF',
    footerBg: '#FAFAF9',
    heroBg: 'linear-gradient(135deg, rgba(74, 144, 226, 0.05) 0%, rgba(230, 240, 250, 0.15) 100%)',
    glassOverlay: 'rgba(255, 255, 255, 0.75)',
    border: '#4A90E2',
    borderSoft: 'rgba(74, 144, 226, 0.1)',
    divider: 'rgba(74, 144, 226, 0.14)',
    textPrimary: '#2C2C29',
    textSecondary: '#70706B',
    textDisabled: '#A2A29B',
    textPlaceholder: '#C5C5BF',
    icon: '#4A90E2',
    iconActive: '#1F3B68',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
    rating: '#F59E0B',
    favorite: '#EF4444',
    notification: '#4A90E2',
    badge: '#E6F2FF',
    link: '#1F3B68',
    linkHover: '#4A90E2',
    selection: 'rgba(74, 144, 226, 0.12)',
    scrollbar: '#4A90E2',
  },
];

export default function ThemeCustomizer({ currentProfile }: ThemeCustomizerProps) {
  const { customerTheme, updateCustomerTheme, saveCustomerThemeToServer } = useAppearance();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside the popup and trigger
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const toggleOpen = () => {
    sounds.playClick();
    setIsOpen(!isOpen);
  };

  const handlePaletteSelect = async (palette: typeof PALETTES[0]) => {
    sounds.playClick();
    
    const newTheme: CustomerTheme = {
      mode: (palette as any).mode || 'light', // support custom mode dynamically
      primary: palette.primary,
      secondary: palette.secondary,
      accent: palette.accent,
      button: palette.primary,
      background: (palette as any).background || '#fafaf9',
      text: (palette as any).text || '#44403c',
      gradient: palette.gradient,
      hover: palette.hover,
      shadow: palette.shadow,
      glow: palette.glow,
      accentHover: palette.accentHover,
      accentActive: palette.accentActive,
      bgL1: palette.bgL1,
      bgL2: palette.bgL2,
      bgL3: palette.bgL3,
      surface: palette.surface,
      elevatedSurface: palette.elevatedSurface,
      cardBg: palette.cardBg,
      modalBg: palette.modalBg,
      navbarBg: palette.navbarBg,
      sidebarBg: palette.sidebarBg,
      footerBg: palette.footerBg,
      heroBg: palette.heroBg,
      glassOverlay: palette.glassOverlay,
      border: palette.border,
      borderSoft: palette.borderSoft,
      divider: palette.divider,
      textPrimary: palette.textPrimary,
      textSecondary: palette.textSecondary,
      textDisabled: palette.textDisabled,
      textPlaceholder: palette.textPlaceholder,
      icon: palette.icon,
      iconActive: palette.iconActive,
      success: palette.success,
      warning: palette.warning,
      error: palette.error,
      info: palette.info,
      rating: palette.rating,
      favorite: palette.favorite,
      notification: palette.notification,
      badge: palette.badge,
      link: palette.link,
      linkHover: palette.linkHover,
      selection: palette.selection,
      scrollbar: palette.scrollbar,
    };

    updateCustomerTheme(newTheme);

    // Save to database automatically if user profile exists
    if (currentProfile?.id) {
      await saveCustomerThemeToServer(currentProfile.id, newTheme);
    }
  };

  // Find if current theme matches one of the palettes based on primary + accent matches
  const currentActivePalette = PALETTES.find(
    (p) => customerTheme && customerTheme.primary === p.primary && customerTheme.accent === p.accent
  ) || PALETTES[0]; // fallback/default

  return (
    <div ref={containerRef} className="fixed bottom-24 left-4 z-50">
      {/* Floating Theme Trigger Button */}
      <button
        onClick={toggleOpen}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-stone-900 shadow-2xl border border-stone-200/80 transition-all hover:scale-110 active:scale-95 duration-200 cursor-pointer premium-glow-button"
        aria-label="Theme Color Picker"
        style={{
          boxShadow: `0 8px 30px ${currentActivePalette.shadow}`,
          borderColor: currentActivePalette.secondary,
        }}
      >
        <Palette className="h-6 w-6" style={{ color: currentActivePalette.primary }} />
      </button>

      {/* Mini Color Picker Popup */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 15 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="absolute bottom-16 left-0 bg-white border border-stone-200/80 p-3 rounded-2xl shadow-2xl w-max flex flex-col gap-2.5 select-none"
            style={{
              boxShadow: `0 15px 45px -5px ${currentActivePalette.shadow}`,
            }}
          >
            {/* Header / Title */}
            <div className="text-[10px] text-stone-400 font-sans uppercase tracking-widest font-bold px-1">
              🎨 Color Palette
            </div>

            {/* 4x2 Grid of Premium Palettes */}
            <div className="grid grid-cols-4 gap-3 p-0.5">
              {PALETTES.map((palette) => {
                const isActive = currentActivePalette.id === palette.id;

                return (
                  <button
                    key={palette.id}
                    onClick={() => handlePaletteSelect(palette)}
                    className="relative h-10 w-10 rounded-full transition-transform hover:scale-115 active:scale-90 duration-150 cursor-pointer focus:outline-none"
                    title={palette.name}
                  >
                    {/* Tri-split circle representing the palette */}
                    <div className="h-full w-full rounded-full overflow-hidden flex border border-stone-200/40 relative shadow-sm">
                      {/* Left half: Primary color */}
                      <span className="w-1/2 h-full" style={{ backgroundColor: palette.primary }} />
                      
                      {/* Right half divided vertically: Top right secondary, Bottom right accent */}
                      <div className="w-1/2 h-full flex flex-col">
                        <span className="w-full h-1/2" style={{ backgroundColor: palette.secondary }} />
                        <span className="w-full h-1/2" style={{ backgroundColor: palette.accent }} />
                      </div>
                    </div>

                    {/* Checkmark overlay for selected state */}
                    <AnimatePresence>
                      {isActive && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                          className="absolute inset-0 flex items-center justify-center bg-black/10 rounded-full"
                        >
                          <div className="bg-white text-stone-950 rounded-full p-1 shadow-md border border-stone-200/20">
                            <Check className="h-3 w-3 stroke-[3]" style={{ color: palette.accent }} />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

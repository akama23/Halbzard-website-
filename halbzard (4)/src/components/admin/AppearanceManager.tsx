import React, { useState, useEffect } from 'react';
import { 
  Undo, Redo, RotateCcw, Save, Palette, Sliders, Type, Image as ImageIcon, 
  Sparkles, Layout, History, ArrowUp, ArrowDown, Info, Shield, Plus, Trash2, 
  Eye, Monitor, Smartphone, Tablet, Check, X, Download, Upload, AlertTriangle
} from 'lucide-react';
import { useAppearance, ThemeColors, PageId, BackgroundConfig, FontConfig, Banner, PromoPopup, defaultAppearanceConfig } from '../../context/AppearanceContext';
import { useLanguage } from '../../context/LanguageContext';

// Preset fashion imagery helpers from Unsplash
const PRESET_BANNER_IMAGES = [
  { name: 'Elegant Studio Model', url: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1200&auto=format&fit=crop&q=80' },
  { name: 'Classic Streetwear Trench', url: 'https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=1200&auto=format&fit=crop&q=80' },
  { name: 'Monochrome Coat Set', url: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&auto=format&fit=crop&q=80' },
  { name: 'Minimal Summer Knitwear', url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1200&auto=format&fit=crop&q=80' },
  { name: 'Luxury Leather Bags', url: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=1200&auto=format&fit=crop&q=80' }
];

const PRESET_THEMES = [
  {
    name: 'Clean Minimalism (Default)',
    colors: {
      primary: '#1c1917', // stone-900
      secondary: '#78716c', // stone-500
      accent: '#d97706', // amber-600
      button: '#1c1917',
      buttonHover: '#0c0a09',
      text: '#44403c', // stone-700
      heading: '#1c1917',
      border: '#e7e5e4', // stone-200
      success: '#059669',
      warning: '#d97706',
      error: '#dc2626',
      background: '#fafaf9', // stone-50
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Inter',
      buttons: 'Inter'
    }
  },
  {
    name: 'Midnight Luxury',
    colors: {
      primary: '#f5f5f4', // stone-100
      secondary: '#a8a29e', // stone-400
      accent: '#d4af37', // metallic gold
      button: '#d4af37',
      buttonHover: '#b89420',
      text: '#d6d3d1', // stone-300
      heading: '#ffffff',
      border: '#292524', // stone-800
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
      background: '#0c0a09', // stone-950
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Inter',
      buttons: 'JetBrains Mono'
    }
  },
  {
    name: 'Kurdish Heritage / Heritage Warmth',
    colors: {
      primary: '#3b0712', // deep burgundy
      secondary: '#92400e', // amber-800
      accent: '#b45309', // amber-700
      button: '#7f1d1d', // deep red
      buttonHover: '#450a0a',
      text: '#451a03', // warm brown text
      heading: '#1e0505',
      border: '#fed7aa', // orange-200
      success: '#15803d',
      warning: '#b45309',
      error: '#b91c1c',
      background: '#fffbeb', // amber-50 warm cream
    },
    fonts: {
      heading: 'Vazirmatn',
      body: 'Vazirmatn',
      buttons: 'Vazirmatn'
    }
  },
  {
    name: 'Cyber Arcade / Mono Tech',
    colors: {
      primary: '#10b981', // emerald-500 neon green
      secondary: '#6b7280', // gray-500
      accent: '#f59e0b', // gold amber
      button: '#10b981',
      buttonHover: '#059669',
      text: '#9ca3af', // gray-400
      heading: '#10b981',
      border: '#1f2937', // gray-800
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
      background: '#030712', // gray-950 pitch
    },
    fonts: {
      heading: 'Space Grotesk',
      body: 'JetBrains Mono',
      buttons: 'Fira Code'
    }
  },
  {
    name: 'Serene Lavender',
    colors: {
      primary: '#5b21b6', // purple-800
      secondary: '#7c3aed', // purple-600
      accent: '#db2777', // pink-600
      button: '#6d28d9',
      buttonHover: '#4c1d95',
      text: '#3730a3', // indigo-800
      heading: '#1e1b4b', // indigo-950
      border: '#ddd6fe', // purple-200
      success: '#059669',
      warning: '#d97706',
      error: '#dc2626',
      background: '#f5f3ff', // purple-50
    },
    fonts: {
      heading: 'Outfit',
      body: 'Inter',
      buttons: 'Inter'
    }
  }
];

interface AppearanceManagerProps {
  currentProfile: any;
}

export default function AppearanceManager({ currentProfile }: AppearanceManagerProps) {
  const { language, t } = useLanguage();
  const {
    config, loading, error, history, canUndo, canRedo,
    undo, redo, updateColors, updateBackground, updateText, updateFont,
    updateBanner, updateAnimations, updateBranding, updatePopup,
    updateHomepageSections, updateSecurity, saveToServer, resetToDefault,
    createBackup, getTranslation, importConfig
  } = useAppearance();

  // Selected sub-tabs and mock state
  const [activeEditorTab, setActiveEditorTab] = useState<'colors' | 'backgrounds' | 'texts' | 'fonts' | 'banners' | 'animations' | 'branding' | 'popup' | 'homepage' | 'backups' | 'security'>('colors');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewPage, setPreviewPage] = useState<PageId>('home');
  const [backupDesc, setBackupDesc] = useState('');
  const [saveStatus, setSaveStatus] = useState<{ status: 'idle' | 'saving' | 'success' | 'error'; message?: string }>({ status: 'idle' });
  const [activeBgPage, setActiveBgPage] = useState<PageId>('home');
  const [activeBannerKey, setActiveBannerKey] = useState<string>('homeBanner');
  const [rawJsonText, setRawJsonText] = useState('');
  const [showImportArea, setShowImportArea] = useState(false);
  const [textKeyFilter, setTextKeyFilter] = useState('');

  // Security Check: is owner admin?
  const isOwner = currentProfile?.id === 'usr_admin_1' || currentProfile?.role === 'Owner Admin';
  const hasAccess = isOwner || config.security?.allowNonOwnerAdminsToView;

  // Initialize Raw JSON text when config changes
  useEffect(() => {
    if (config) {
      setRawJsonText(JSON.stringify(config, null, 2));
    }
  }, [config]);

  if (loading) {
    return (
      <div className="flex h-96 flex-col items-center justify-center space-y-3">
        <Sparkles className="h-8 w-8 animate-spin text-stone-900" />
        <p className="text-xs font-mono text-stone-500 uppercase tracking-widest animate-pulse">
          Loading Customizer Studio...
        </p>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="p-8 border border-red-200 bg-red-50/50 rounded-lg text-center space-y-4 max-w-xl mx-auto my-12">
        <AlertTriangle className="h-10 w-10 text-red-600 mx-auto animate-bounce" />
        <h2 className="text-sm font-bold uppercase tracking-widest text-red-900">Access Restricted</h2>
        <p className="text-xs text-red-700 leading-relaxed font-serif">
          The security settings for this premium platform restrict website appearance adjustments exclusively to the **Owner Admin**. Other administrative personnel do not have permission to view or edit these core system configurations unless dynamically granted.
        </p>
        <p className="text-[10px] text-stone-400 font-mono">
          Contact Owner Admin (akama6414@gmail.com) to update your administrative privileges.
        </p>
      </div>
    );
  }

  // Handle server-side save trigger
  const handleSave = async () => {
    if (!isOwner) {
      setSaveStatus({ status: 'error', message: 'Unauthorized: Only Owner Admins can save changes to disk.' });
      setTimeout(() => setSaveStatus({ status: 'idle' }), 4000);
      return;
    }

    setSaveStatus({ status: 'saving' });
    const success = await saveToServer();
    if (success) {
      setSaveStatus({ status: 'success', message: 'Theme applied and written to live system successfully!' });
      setTimeout(() => setSaveStatus({ status: 'idle' }), 4000);
    } else {
      setSaveStatus({ status: 'error', message: 'Failed to commit settings to server JSON store.' });
      setTimeout(() => setSaveStatus({ status: 'idle' }), 4000);
    }
  };

  const handleApplyPreset = (preset: typeof PRESET_THEMES[0]) => {
    if (!isOwner) return;
    updateColors(preset.colors);
    updateFont('heading', { fontFamily: preset.fonts.heading });
    updateFont('body', { fontFamily: preset.fonts.body });
    updateFont('buttons', { fontFamily: preset.fonts.buttons });
  };

  const handleCreateBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner) return;
    if (!backupDesc.trim()) return;

    const success = await createBackup(backupDesc);
    if (success) {
      setBackupDesc('');
      alert('Manual theme backup snapshot saved in history!');
    } else {
      alert('Failed to save manual backup.');
    }
  };

  const handleImportConfig = () => {
    try {
      const parsed = JSON.parse(rawJsonText);
      if (parsed && parsed.colors && parsed.backgrounds) {
        importConfig(parsed);
        alert('Configuration imported successfully! Remember to Save changes to apply permanently.');
        setShowImportArea(false);
      } else {
        alert('Invalid format. Structure must match a valid Theme Config JSON.');
      }
    } catch (err) {
      alert('Failed to parse JSON. Please check syntax.');
    }
  };

  const handleReorderSection = (index: number, direction: 'up' | 'down') => {
    if (!isOwner) return;
    const list = [...(config.homepageSections || [])];
    if (direction === 'up' && index > 0) {
      const temp = list[index];
      list[index] = list[index - 1];
      list[index - 1] = temp;
    } else if (direction === 'down' && index < list.length - 1) {
      const temp = list[index];
      list[index] = list[index + 1];
      list[index + 1] = temp;
    }
    updateHomepageSections(list);
  };

  const handleToggleSectionVisibility = (sec: string) => {
    if (!isOwner) return;
    const list = [...(config.homepageSections || [])];
    if (list.includes(sec)) {
      updateHomepageSections(list.filter(s => s !== sec));
    } else {
      updateHomepageSections([...list, sec]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Customize Header Section with Global Control System */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-stone-200 pb-5 gap-4">
        <div>
          <h2 className="text-sm font-black uppercase tracking-widest text-stone-900 flex items-center gap-1.5">
            <Palette className="h-5 w-5 text-stone-900 stroke-[1.5]" />
            <span>Customize Website Appearance</span>
            {!isOwner && <span className="bg-amber-100 text-amber-800 text-[9px] font-bold px-2 py-0.5 rounded ml-2 font-mono uppercase">View Only Mode</span>}
          </h2>
          <p className="text-xs text-stone-500 font-serif leading-relaxed mt-1">
            Shopify-Style Visual Theme Customization Engine. Modify colors, fonts, translations, custom page backgrounds, and promotional alerts dynamically.
          </p>
        </div>

        {/* Dynamic Navigation History Undo/Redo/Save Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={undo}
            disabled={!canUndo}
            className="p-2 border border-stone-200 hover:border-stone-950 bg-white hover:bg-stone-50 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title="Undo Change"
          >
            <Undo className="h-4 w-4" />
          </button>
          <button
            onClick={redo}
            disabled={!canRedo}
            className="p-2 border border-stone-200 hover:border-stone-950 bg-white hover:bg-stone-50 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title="Redo Change"
          >
            <Redo className="h-4 w-4" />
          </button>
          <button
            onClick={resetToDefault}
            disabled={!isOwner}
            className="px-3 py-2 border border-stone-200 hover:border-red-600 bg-white text-stone-600 hover:text-red-600 disabled:opacity-40 transition-all text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5"
            title="Reset to Factory Defaults"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
          <button
            onClick={handleSave}
            disabled={saveStatus.status === 'saving' || !isOwner}
            className="px-5 py-2 bg-stone-950 hover:bg-stone-900 disabled:bg-stone-300 text-white transition-all text-xs font-bold uppercase tracking-widest flex items-center gap-2 shadow-sm"
          >
            {saveStatus.status === 'saving' ? (
              <>
                <Sparkles className="h-4 w-4 animate-spin" />
                <span>Applying Theme...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Save Theme</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Save Success / Error Toast notification banner */}
      {saveStatus.message && (
        <div className={`p-3 text-xs font-mono border flex items-center gap-2 rounded-sm ${
          saveStatus.status === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          <Check className="h-4 w-4 shrink-0" />
          <span>{saveStatus.message}</span>
        </div>
      )}

      {/* Editor Split Columns Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: EDITOR SETTINGS (lg:col-span-7) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Subcategory selection tab strip */}
          <div className="flex border-b border-stone-200 overflow-x-auto gap-1 py-1 no-scrollbar select-none">
            {[
              { id: 'colors', label: 'Colors', icon: Palette },
              { id: 'backgrounds', label: 'Backgrounds', icon: ImageIcon },
              { id: 'fonts', label: 'Typography', icon: Type },
              { id: 'texts', label: 'Translations', icon: Sliders },
              { id: 'banners', label: 'Banners', icon: ImageIcon },
              { id: 'animations', label: 'Animations', icon: Sparkles },
              { id: 'branding', label: 'Branding', icon: Layout },
              { id: 'popup', label: 'Promo Alert', icon: Sliders },
              { id: 'homepage', label: 'Home Build', icon: Layout },
              { id: 'backups', label: 'Backups & History', icon: History },
              { id: 'security', label: 'Security', icon: Shield },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveEditorTab(tab.id as any)}
                  className={`px-3 py-2 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 shrink-0 ${
                    activeEditorTab === tab.id 
                      ? 'border-stone-950 text-stone-950 font-black bg-stone-50' 
                      : 'border-transparent text-stone-400 hover:text-stone-700'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB CONTENT: 1. COLORS */}
          {activeEditorTab === 'colors' && (
            <div className="space-y-6 animate-fade-in">
              {/* Premium Preset Themes Quick Selection */}
              <div className="bg-stone-50 border border-stone-200 p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-800 flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  <span>Apply Curated Design Preset</span>
                </h3>
                <p className="text-[11px] text-stone-500 font-serif leading-relaxed">
                  Apply a pre-configured professional luxury palette to your entire storefront instantly. You can customize individual shades afterwards.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {PRESET_THEMES.map((theme) => (
                    <button
                      key={theme.name}
                      onClick={() => handleApplyPreset(theme)}
                      disabled={!isOwner}
                      className="text-left border border-stone-200 hover:border-stone-950 bg-white p-2.5 transition-all flex flex-col justify-between group disabled:opacity-50"
                    >
                      <span className="text-[10px] font-bold text-stone-800 group-hover:text-stone-950 truncate">{theme.name}</span>
                      <div className="flex gap-1.5 mt-2">
                        <span className="h-4 w-4 border border-stone-200 rounded-full" style={{ backgroundColor: theme.colors.background }} />
                        <span className="h-4 w-4 border border-stone-200 rounded-full" style={{ backgroundColor: theme.colors.primary }} />
                        <span className="h-4 w-4 border border-stone-200 rounded-full" style={{ backgroundColor: theme.colors.accent }} />
                        <span className="h-4 w-4 border border-stone-200 rounded-full" style={{ backgroundColor: theme.colors.button }} />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Advanced Color Grid Palette Adjustments */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-800">Custom Dynamic Palette</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { key: 'background', label: 'General Background Base', desc: 'Main pages background canvas' },
                    { key: 'primary', label: 'Primary Brand Color', desc: 'Headers, key highlights, strong text' },
                    { key: 'secondary', label: 'Secondary / Muted Text', desc: 'Subheadings, info metadata, neutral borders' },
                    { key: 'accent', label: 'Accent Highlight Color', desc: 'Promo tags, rating stars, action badges' },
                    { key: 'button', label: 'Button Accent Solid Fill', desc: 'Default primary call-to-action buttons' },
                    { key: 'buttonHover', label: 'Button Accent Hover Shade', desc: 'Cursor hover state for buttons' },
                    { key: 'heading', label: 'Core Heading Typography', desc: 'Display serif & title header elements' },
                    { key: 'text', label: 'Default Body Paragraphs', desc: 'Standard readable descriptions and items' },
                    { key: 'border', label: 'Neutral Borders & Dividers', desc: 'Grid lines, boxes, and panel borders' },
                    { key: 'success', label: 'Success Indicators', desc: 'Order success, validated coupons badges' },
                    { key: 'warning', label: 'Warning Highlights', desc: 'Pending alerts and attention areas' },
                    { key: 'error', label: 'Error Messages', desc: 'Validation failures, missing fields indicators' },
                  ].map((item) => {
                    const colorVal = config.colors[item.key as keyof ThemeColors] || '#ffffff';
                    return (
                      <div key={item.key} className="border border-stone-100 bg-stone-50/50 p-3 space-y-1.5 flex flex-col justify-between">
                        <div>
                          <label className="text-[11px] font-bold text-stone-800 uppercase tracking-wide block">{item.label}</label>
                          <span className="text-[9px] text-stone-400 font-serif leading-none">{item.desc}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          {/* Visual Color Input Picker Box */}
                          <div className="relative h-8 w-8 rounded-full border border-stone-300 overflow-hidden shrink-0 shadow-sm cursor-pointer">
                            <input
                              type="color"
                              value={colorVal}
                              disabled={!isOwner}
                              onChange={(e) => updateColors({ [item.key]: e.target.value })}
                              className="absolute inset-0 h-full w-full opacity-100 scale-150 cursor-pointer"
                            />
                          </div>
                          {/* Manual HEX text input code block */}
                          <input
                            type="text"
                            maxLength={7}
                            disabled={!isOwner}
                            value={colorVal.toUpperCase()}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val.startsWith('#') && val.length <= 7) {
                                updateColors({ [item.key]: val });
                              }
                            }}
                            className="w-24 border border-stone-300 bg-white px-2 py-1 text-xs font-mono font-bold uppercase text-center focus:outline-none"
                          />
                          <span className="text-[9px] text-stone-400 font-mono">HEX</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB CONTENT: 2. BACKGROUND MANAGER */}
          {activeEditorTab === 'backgrounds' && (
            <div className="space-y-6 animate-fade-in">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-800">Select Target Page to Configure</label>
                <select
                  value={activeBgPage}
                  onChange={(e) => setActiveBgPage(e.target.value as PageId)}
                  className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs font-semibold focus:outline-none"
                >
                  {[
                    { id: 'home', label: 'Home Page' },
                    { id: 'categories', label: 'Categories Catalog' },
                    { id: 'productDetail', label: 'Product Detail View' },
                    { id: 'favorites', label: 'Favorites / Wishlist' },
                    { id: 'cart', label: 'Cart Checkout Drawer' },
                    { id: 'checkout', label: 'Checkout Forms' },
                    { id: 'login', label: 'Login Overlay' },
                    { id: 'register', label: 'Register Account' },
                    { id: 'account', label: 'User Account details' },
                    { id: 'adminLogin', label: 'Admin Login Area' },
                    { id: 'adminDashboard', label: 'Admin Management Panel' },
                  ].map(p => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
                <p className="text-[10px] text-stone-400 font-serif leading-tight">
                  Customize the visual styling, backdrop filters, and overlay blend modes for this specific section of the application.
                </p>
              </div>

              {/* Specific Configurator block for chosen page */}
              {config.backgrounds[activeBgPage] && (
                <div className="border border-stone-200 bg-stone-50/50 p-4 space-y-4">
                  <h4 className="text-xs font-bold uppercase text-stone-900 border-b pb-2">
                    Backdrop Canvas Settings for **{activeBgPage.toUpperCase()}**
                  </h4>

                  {/* 1. Background Color override */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-stone-700 uppercase">Background Color Fill</label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          disabled={!isOwner}
                          value={config.backgrounds[activeBgPage].color || '#ffffff'}
                          onChange={(e) => updateBackground(activeBgPage, { color: e.target.value })}
                          className="h-8 w-8 border border-stone-300 rounded cursor-pointer"
                        />
                        <input
                          type="text"
                          disabled={!isOwner}
                          value={config.backgrounds[activeBgPage].color}
                          onChange={(e) => updateBackground(activeBgPage, { color: e.target.value })}
                          className="w-full border border-stone-300 px-2 py-1 text-xs font-mono font-bold uppercase bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* 2. Gradient string config */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-stone-700 uppercase">Or Custom CSS Gradient</label>
                      <input
                        type="text"
                        disabled={!isOwner}
                        value={config.backgrounds[activeBgPage].gradient || ''}
                        onChange={(e) => updateBackground(activeBgPage, { gradient: e.target.value })}
                        className="w-full border border-stone-300 px-2 py-1 text-xs font-mono bg-white focus:outline-none"
                        placeholder="linear-gradient(135deg, #f5f5f4, #e7e5e4)"
                      />
                      <p className="text-[9px] text-stone-400 font-serif">Leave blank to default to solid backdrop color.</p>
                    </div>
                  </div>

                  {/* 3. Backdrop Image Url with presets */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-stone-700 uppercase block">Backdrop Image URL (Optional)</label>
                    <input
                      type="url"
                      disabled={!isOwner}
                      value={config.backgrounds[activeBgPage].image || ''}
                      onChange={(e) => updateBackground(activeBgPage, { image: e.target.value })}
                      className="w-full border border-stone-300 px-3 py-2 text-xs font-mono bg-white focus:outline-none"
                      placeholder="https://images.unsplash.com/photo-..."
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {PRESET_BANNER_IMAGES.slice(0, 3).map(p => (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => updateBackground(activeBgPage, { image: p.url })}
                          className="text-[9px] bg-stone-100 border hover:border-stone-900 px-2 py-1 text-stone-600 transition-all font-serif"
                        >
                          Use {p.name}
                        </button>
                      ))}
                      {config.backgrounds[activeBgPage].image && (
                        <button
                          type="button"
                          onClick={() => updateBackground(activeBgPage, { image: '' })}
                          className="text-[9px] bg-red-50 border border-red-200 text-red-600 px-2 py-1"
                        >
                          Clear Image
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 4. Sliders: Blur, Brightness, Opacity */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-bold text-stone-700 uppercase">
                        <span>Backdrop Blur</span>
                        <span className="font-mono text-stone-500">{config.backgrounds[activeBgPage].blur || 0}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={20}
                        step={1}
                        disabled={!isOwner}
                        value={config.backgrounds[activeBgPage].blur || 0}
                        onChange={(e) => updateBackground(activeBgPage, { blur: parseInt(e.target.value) })}
                        className="w-full accent-stone-950 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-bold text-stone-700 uppercase">
                        <span>Brightness</span>
                        <span className="font-mono text-stone-500">{config.backgrounds[activeBgPage].brightness ?? 100}%</span>
                      </div>
                      <input
                        type="range"
                        min={50}
                        max={150}
                        step={5}
                        disabled={!isOwner}
                        value={config.backgrounds[activeBgPage].brightness ?? 100}
                        onChange={(e) => updateBackground(activeBgPage, { brightness: parseInt(e.target.value) })}
                        className="w-full accent-stone-950 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-bold text-stone-700 uppercase">
                        <span>Opacity Layer</span>
                        <span className="font-mono text-stone-500">{config.backgrounds[activeBgPage].opacity ?? 100}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        disabled={!isOwner}
                        value={config.backgrounds[activeBgPage].opacity ?? 100}
                        onChange={(e) => updateBackground(activeBgPage, { opacity: parseInt(e.target.value) })}
                        className="w-full accent-stone-950 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB CONTENT: 3. TYPOGRAPHY */}
          {activeEditorTab === 'fonts' && (
            <div className="space-y-6 animate-fade-in">
              <p className="text-xs text-stone-500 font-serif leading-relaxed bg-stone-50 p-3 border border-stone-200">
                Premium layout typography sets the entire architectural vibe of your fashion platform. Pair modern display serif fonts for luxury headings with high-legibility geometric sans-serif for lists and checkout details.
              </p>

              <div className="space-y-4">
                {[
                  { section: 'heading', label: 'Display Headings & Titles', desc: 'Used for main slogans, hero titles, luxury brand text' },
                  { section: 'body', label: 'Body Paragraphs & Content', desc: 'Used for product titles, catalogs, description grids' },
                  { section: 'buttons', label: 'Buttons & Accents', desc: 'Used for call-to-actions, badges, mono elements' },
                  { section: 'navbar', label: 'Navigation Menu Header', desc: 'Header links, dynamic language toggles, logos' },
                  { section: 'footer', label: 'Footer Links & Credits', desc: 'General fine print, licensing texts, currency guides' },
                ].map((item) => {
                  const fontVal = config.fonts[item.section as keyof typeof config.fonts] || { fontFamily: 'Inter', fontSize: 'text-sm' };
                  return (
                    <div key={item.section} className="border border-stone-200 bg-stone-50/50 p-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                      <div className="md:col-span-1">
                        <label className="text-xs font-bold text-stone-800 uppercase tracking-wide block">{item.label}</label>
                        <span className="text-[9px] text-stone-400 font-serif leading-none">{item.desc}</span>
                        {/* Live Font Visual Preview snippet */}
                        <div className="mt-2 text-stone-900 border-t border-stone-100 pt-1">
                          <p 
                            style={{ fontFamily: fontVal.fontFamily }}
                            className={`${item.section === 'heading' ? 'text-lg font-bold' : 'text-xs'}`}
                          >
                            Halbzard Model Core
                          </p>
                        </div>
                      </div>

                      {/* Dropdown controls for family and size */}
                      <div className="md:col-span-2 grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-stone-500 uppercase">Font Family</span>
                          <select
                            value={fontVal.fontFamily}
                            disabled={!isOwner}
                            onChange={(e) => updateFont(item.section as any, { fontFamily: e.target.value })}
                            className="w-full border border-stone-300 bg-white px-2 py-1.5 text-xs font-semibold focus:outline-none font-mono"
                          >
                            <option value="Inter">Inter (Sans-Serif)</option>
                            <option value="Vazirmatn">Vazirmatn (Kurdish/Arabic)</option>
                            <option value="Playfair Display">Playfair Display (Luxury Serif)</option>
                            <option value="Space Grotesk">Space Grotesk (Neo Tech)</option>
                            <option value="Outfit">Outfit (Clean Geometric)</option>
                            <option value="JetBrains Mono">JetBrains Mono (Console)</option>
                            <option value="Fira Code">Fira Code (Developer Code)</option>
                            <option value="Georgia">Georgia (Editorial Serif)</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-stone-500 uppercase">Font Size Preset</span>
                          <select
                            value={fontVal.fontSize}
                            disabled={!isOwner}
                            onChange={(e) => updateFont(item.section as any, { fontSize: e.target.value })}
                            className="w-full border border-stone-300 bg-white px-2 py-1.5 text-xs font-semibold focus:outline-none"
                          >
                            <option value="text-[10px]">Extra Small (10px)</option>
                            <option value="text-xs">Small (12px)</option>
                            <option value="text-sm">Regular (14px)</option>
                            <option value="text-base">Base (16px)</option>
                            <option value="text-lg">Medium (18px)</option>
                            <option value="text-xl">Large (20px)</option>
                            <option value="text-2xl">Display Small (24px)</option>
                            <option value="text-3xl">Display Med (30px)</option>
                            <option value="text-4xl">Display Huge (36px)</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB CONTENT: 4. TEXTS & TRANSLATIONS */}
          {activeEditorTab === 'texts' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-800">Dynamic Text Override Index</h3>
                <input
                  type="text"
                  placeholder="Filter keys (e.g., hero, button)..."
                  value={textKeyFilter}
                  onChange={(e) => setTextKeyFilter(e.target.value)}
                  className="border border-stone-300 px-2 py-1 text-xs focus:outline-none bg-white font-mono max-w-xs"
                />
              </div>

              <div className="space-y-4 max-h-[450px] overflow-y-auto border border-stone-200 p-3 bg-stone-50/50">
                {Object.keys(config.texts)
                  .filter((key) => key.toLowerCase().includes(textKeyFilter.toLowerCase()))
                  .map((key) => {
                    const item = config.texts[key];
                    return (
                      <div key={key} className="bg-white border border-stone-200 p-3 space-y-2.5">
                        <div className="flex justify-between items-center border-b border-stone-100 pb-1.5">
                          <span className="text-[10px] font-mono font-bold text-stone-900 bg-stone-100 px-2 py-0.5 rounded uppercase">
                            {key}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] font-bold text-stone-400 font-mono w-6 text-center uppercase shrink-0">EN</span>
                            <input
                              type="text"
                              disabled={!isOwner}
                              value={item.en || ''}
                              onChange={(e) => updateText(key, { en: e.target.value })}
                              className="w-full border border-stone-200 bg-stone-50/20 px-2.5 py-1.5 text-xs text-stone-800 focus:outline-none"
                            />
                          </div>
                          <div className="flex items-center gap-1.5" dir="rtl">
                            <span className="text-[9px] font-bold text-stone-400 font-mono w-6 text-center uppercase shrink-0">KU</span>
                            <input
                              type="text"
                              disabled={!isOwner}
                              value={item.ku || ''}
                              onChange={(e) => updateText(key, { ku: e.target.value })}
                              className="w-full border border-stone-200 bg-stone-50/20 px-2.5 py-1.5 text-xs text-stone-800 text-right focus:outline-none font-serif"
                            />
                          </div>
                          <div className="flex items-center gap-1.5" dir="rtl">
                            <span className="text-[9px] font-bold text-stone-400 font-mono w-6 text-center uppercase shrink-0">AR</span>
                            <input
                              type="text"
                              disabled={!isOwner}
                              value={item.ar || ''}
                              onChange={(e) => updateText(key, { ar: e.target.value })}
                              className="w-full border border-stone-200 bg-stone-50/20 px-2.5 py-1.5 text-xs text-stone-800 text-right focus:outline-none font-serif"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* TAB CONTENT: 5. BANNERS MANAGER */}
          {activeEditorTab === 'banners' && (
            <div className="space-y-6 animate-fade-in">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-800">Choose Promotional Banner Slot</label>
                <select
                  value={activeBannerKey}
                  onChange={(e) => setActiveBannerKey(e.target.value)}
                  className="w-full border border-stone-300 bg-white px-3 py-2.5 text-xs font-semibold focus:outline-none"
                >
                  {[
                    { key: 'homeBanner', label: 'Main Homepage Hero Banner' },
                    { key: 'offerBanner', label: 'Flash Offers & Discounts Banner' },
                    { key: 'holidayBanner', label: 'Holiday Season Premium Backdrop' },
                    { key: 'ramadanBanner', label: 'Ramadan Holy Celebration Showcase' },
                    { key: 'newYearBanner', label: 'New Year Mega Launch Backdrop' },
                    { key: 'blackFridayBanner', label: 'Black Friday Markdown Banner' },
                    { key: 'summerBanner', label: 'Summer Collections Editorial' },
                    { key: 'winterBanner', label: 'Winter Luxury Coat Highlights' },
                    { key: 'schoolBanner', label: 'Back To School Premium Packs' },
                  ].map(b => (
                    <option key={b.key} value={b.key}>{b.label}</option>
                  ))}
                </select>
              </div>

              {config.banners[activeBannerKey] && (
                <div className="border border-stone-200 bg-stone-50/50 p-4 space-y-4">
                  <h4 className="text-xs font-bold uppercase text-stone-900 border-b pb-2">
                    Slot: {config.banners[activeBannerKey].title}
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="banner-active"
                        disabled={!isOwner}
                        checked={config.banners[activeBannerKey].isActive}
                        onChange={(e) => updateBanner(activeBannerKey, { isActive: e.target.checked })}
                        className="h-4 w-4 accent-stone-950 cursor-pointer"
                      />
                      <label htmlFor="banner-active" className="text-xs font-bold text-stone-800 uppercase cursor-pointer">
                        Slot Active and Enabled
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="banner-auto"
                        disabled={!isOwner}
                        checked={config.banners[activeBannerKey].autoActivate}
                        onChange={(e) => updateBanner(activeBannerKey, { autoActivate: e.target.checked })}
                        className="h-4 w-4 accent-stone-950 cursor-pointer"
                      />
                      <label htmlFor="banner-auto" className="text-xs font-bold text-stone-800 uppercase cursor-pointer flex items-center gap-1">
                        <span>Auto-Schedule Activation</span>
                        <span title="Will activate automatically during start/end date bounds.">
                          <Info className="h-3 w-3 text-stone-400" />
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-stone-700 uppercase">Banner Title Label</label>
                    <input
                      type="text"
                      disabled={!isOwner}
                      value={config.banners[activeBannerKey].title}
                      onChange={(e) => updateBanner(activeBannerKey, { title: e.target.value })}
                      className="w-full border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-800 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-stone-700 uppercase block">Creative Image Assets URL</label>
                    <input
                      type="url"
                      disabled={!isOwner}
                      value={config.banners[activeBannerKey].imageUrl || ''}
                      onChange={(e) => updateBanner(activeBannerKey, { imageUrl: e.target.value })}
                      className="w-full border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-800 focus:outline-none font-mono"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {PRESET_BANNER_IMAGES.map(p => (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => updateBanner(activeBannerKey, { imageUrl: p.url })}
                          className="text-[9px] bg-stone-100 border hover:border-stone-900 px-2 py-1 text-stone-600 transition-all"
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-stone-500 uppercase">Auto Start Date</span>
                      <input
                        type="date"
                        disabled={!isOwner}
                        value={config.banners[activeBannerKey].startDate || ''}
                        onChange={(e) => updateBanner(activeBannerKey, { startDate: e.target.value })}
                        className="w-full border border-stone-300 px-2 py-1.5 text-xs font-mono bg-white focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-stone-500 uppercase">Auto End Date</span>
                      <input
                        type="date"
                        disabled={!isOwner}
                        value={config.banners[activeBannerKey].endDate || ''}
                        onChange={(e) => updateBanner(activeBannerKey, { endDate: e.target.value })}
                        className="w-full border border-stone-300 px-2 py-1.5 text-xs font-mono bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB CONTENT: 6. ANIMATION SETTINGS */}
          {activeEditorTab === 'animations' && (
            <div className="space-y-6 animate-fade-in">
              <div className="border border-stone-200 bg-stone-50/50 p-4 space-y-4">
                <div className="flex items-center gap-2 border-b pb-3">
                  <input
                    type="checkbox"
                    id="anim-enabled"
                    disabled={!isOwner}
                    checked={config.animations.enabled}
                    onChange={(e) => updateAnimations({ enabled: e.target.checked })}
                    className="h-4.5 w-4.5 accent-stone-950 cursor-pointer"
                  />
                  <label htmlFor="anim-enabled" className="text-xs font-bold text-stone-900 uppercase tracking-wider cursor-pointer">
                    Enable Global Motion Framework
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-stone-700 uppercase">Interactive Transition Speed</label>
                    <select
                      value={config.animations.speed}
                      disabled={!isOwner}
                      onChange={(e) => updateAnimations({ speed: e.target.value as any })}
                      className="w-full border border-stone-300 bg-white px-2 py-1.5 text-xs font-semibold focus:outline-none"
                    >
                      <option value="slow">Luxury Flow (600ms)</option>
                      <option value="normal">Standard Snappy (300ms)</option>
                      <option value="fast">High-Speed (150ms)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-stone-700 uppercase">Page Navigation Transition</label>
                    <select
                      value={config.animations.pageTransition}
                      disabled={!isOwner}
                      onChange={(e) => updateAnimations({ pageTransition: e.target.value as any })}
                      className="w-full border border-stone-300 bg-white px-2 py-1.5 text-xs font-semibold focus:outline-none"
                    >
                      <option value="fade">Elegant Fade-in Transition</option>
                      <option value="slide">Horizontal Slider Slide</option>
                      <option value="zoom">Scale Zoom focus depth</option>
                      <option value="none">Instant Render (No latency)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t">
                  <h4 className="text-[10px] font-bold text-stone-500 uppercase tracking-wide">Micro-Interactions Toggles</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { key: 'hoverEffects', label: 'Dynamic Card Hovers' },
                      { key: 'buttonEffects', label: 'Active Button Scale' },
                      { key: 'cardEffects', label: 'Staggered Entry Lists' },
                    ].map((m) => (
                      <div key={m.key} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id={m.key}
                          disabled={!isOwner}
                          checked={config.animations[m.key as keyof typeof config.animations] as boolean}
                          onChange={(e) => updateAnimations({ [m.key]: e.target.checked })}
                          className="h-4 w-4 accent-stone-950 cursor-pointer"
                        />
                        <label htmlFor={m.key} className="text-[11px] text-stone-700 uppercase select-none cursor-pointer">
                          {m.label}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB CONTENT: 7. BRANDING */}
          {activeEditorTab === 'branding' && (
            <div className="space-y-6 animate-fade-in">
              <div className="border border-stone-200 bg-stone-50/50 p-4 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-800 uppercase">Text Logo Slogan</label>
                  <input
                    type="text"
                    disabled={!isOwner}
                    value={config.branding.logo}
                    onChange={(e) => updateBranding({ logo: e.target.value })}
                    className="w-full border border-stone-300 bg-white px-3 py-2 text-xs font-mono font-bold focus:outline-none"
                    placeholder="HALBZARD"
                  />
                  <p className="text-[9px] text-stone-400 font-serif">Used when custom logo image assets are not uploaded.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-stone-700 uppercase block">Light Logo Asset Image URL</label>
                    <input
                      type="url"
                      disabled={!isOwner}
                      value={config.branding.lightLogo || ''}
                      onChange={(e) => updateBranding({ lightLogo: e.target.value })}
                      className="w-full border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-mono focus:outline-none"
                      placeholder="https://example.com/logo-light.png"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-stone-700 uppercase block">Dark Logo Asset Image URL</label>
                    <input
                      type="url"
                      disabled={!isOwner}
                      value={config.branding.darkLogo || ''}
                      onChange={(e) => updateBranding({ darkLogo: e.target.value })}
                      className="w-full border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-mono focus:outline-none"
                      placeholder="https://example.com/logo-dark.png"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-stone-700 uppercase block">Browser Tab Title Format</label>
                    <input
                      type="text"
                      disabled={!isOwner}
                      value={config.branding.browserTabTitle}
                      onChange={(e) => updateBranding({ browserTabTitle: e.target.value })}
                      className="w-full border border-stone-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none"
                      placeholder="HALBZARD | Curated Minimalism"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-stone-700 uppercase block">Browser Favicon Icon URL</label>
                    <input
                      type="url"
                      disabled={!isOwner}
                      value={config.branding.favicon || ''}
                      onChange={(e) => updateBranding({ favicon: e.target.value, browserTabIcon: e.target.value })}
                      className="w-full border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-mono focus:outline-none"
                      placeholder="https://example.com/favicon.ico"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB CONTENT: 8. PROMOTIONAL POPUP */}
          {activeEditorTab === 'popup' && (
            <div className="space-y-6 animate-fade-in">
              <div className="border border-stone-200 bg-stone-50/50 p-4 space-y-4">
                <div className="flex items-center justify-between border-b pb-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="popup-active"
                      disabled={!isOwner}
                      checked={config.popup.isActive}
                      onChange={(e) => updatePopup({ isActive: e.target.checked })}
                      className="h-4.5 w-4.5 accent-stone-950 cursor-pointer"
                    />
                    <label htmlFor="popup-active" className="text-xs font-bold text-stone-900 uppercase tracking-wider cursor-pointer">
                      Enable Promotional Alert Popup
                    </label>
                  </div>
                </div>

                {config.popup.isActive && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-stone-700 uppercase">Trigger Display Delay (Seconds)</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min={1}
                            max={15}
                            step={1}
                            disabled={!isOwner}
                            value={config.popup.displayDelay || 3}
                            onChange={(e) => updatePopup({ displayDelay: parseInt(e.target.value) })}
                            className="w-full accent-stone-950 cursor-pointer"
                          />
                          <span className="font-mono text-xs font-bold text-stone-600 shrink-0 w-8 text-right">{config.popup.displayDelay || 3}s</span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-stone-700 uppercase">Button Action Target link</label>
                        <select
                          value={config.popup.buttonLink}
                          disabled={!isOwner}
                          onChange={(e) => updatePopup({ buttonLink: e.target.value })}
                          className="w-full border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold focus:outline-none"
                        >
                          <option value="shop">Categories page (Catalog)</option>
                          <option value="register">Create Account Form</option>
                          <option value="favorites">Favorites / Wishlist</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-stone-700 uppercase block">Illustration Image asset URL</label>
                      <input
                        type="url"
                        disabled={!isOwner}
                        value={config.popup.imageUrl || ''}
                        onChange={(e) => updatePopup({ imageUrl: e.target.value })}
                        className="w-full border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-mono focus:outline-none"
                      />
                    </div>

                    {/* Translating Titles and Descriptions */}
                    <div className="space-y-3 bg-white p-3 border">
                      <h4 className="text-[10px] font-bold text-stone-500 uppercase tracking-wide">Alert Slogans override</h4>
                      <div className="grid grid-cols-1 gap-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div className="space-y-1">
                            <span className="text-[9px] font-bold text-stone-400 block uppercase font-mono">Title EN</span>
                            <input
                              type="text"
                              disabled={!isOwner}
                              value={config.popup.title.en || ''}
                              onChange={(e) => updatePopup({ title: { ...config.popup.title, en: e.target.value } })}
                              className="w-full border px-2 py-1 text-xs focus:outline-none"
                            />
                          </div>
                          <div className="space-y-1" dir="rtl">
                            <span className="text-[9px] font-bold text-stone-400 block uppercase font-mono text-right">Title KU</span>
                            <input
                              type="text"
                              disabled={!isOwner}
                              value={config.popup.title.ku || ''}
                              onChange={(e) => updatePopup({ title: { ...config.popup.title, ku: e.target.value } })}
                              className="w-full border px-2 py-1 text-xs text-right focus:outline-none"
                            />
                          </div>
                          <div className="space-y-1" dir="rtl">
                            <span className="text-[9px] font-bold text-stone-400 block uppercase font-mono text-right">Title AR</span>
                            <input
                              type="text"
                              disabled={!isOwner}
                              value={config.popup.title.ar || ''}
                              onChange={(e) => updatePopup({ title: { ...config.popup.title, ar: e.target.value } })}
                              className="w-full border px-2 py-1 text-xs text-right focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-stone-400 block uppercase font-mono">Description English</span>
                          <textarea
                            disabled={!isOwner}
                            value={config.popup.description.en || ''}
                            onChange={(e) => updatePopup({ description: { ...config.popup.description, en: e.target.value } })}
                            className="w-full border px-2.5 py-1.5 text-xs focus:outline-none h-14"
                          />
                        </div>
                        <div className="space-y-1" dir="rtl">
                          <span className="text-[9px] font-bold text-stone-400 block uppercase font-mono text-right">Description Kurdish</span>
                          <textarea
                            disabled={!isOwner}
                            value={config.popup.description.ku || ''}
                            onChange={(e) => updatePopup({ description: { ...config.popup.description, ku: e.target.value } })}
                            className="w-full border px-2.5 py-1.5 text-xs text-right focus:outline-none h-14"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB CONTENT: 9. HOMEPAGE LAYOUT BUILDER */}
          {activeEditorTab === 'homepage' && (
            <div className="space-y-6 animate-fade-in">
              <p className="text-xs text-stone-500 font-serif leading-relaxed bg-stone-50 p-3 border border-stone-200">
                Visual Homepage Builder. Reorder core sections or toggle visual module blocks instantly. Draft configurations dynamically, use arrows to shift elements.
              </p>

              <div className="space-y-2 border border-stone-200 p-4 bg-white">
                <h4 className="text-xs font-bold text-stone-900 uppercase border-b pb-2 mb-3 flex items-center justify-between">
                  <span>Ordered Homepage Section Hierarchy</span>
                  <span className="text-[9px] text-stone-400 font-mono">Live Sync</span>
                </h4>

                <div className="space-y-2.5">
                  {(config.homepageSections || []).map((sectionId, index) => {
                    const labelMap: Record<string, string> = {
                      hero: 'Luxury Hero Banner Carousel',
                      credentials: 'Quality credentials Highlights (Secure COD, Grading, Support)',
                      grading_index: 'Apparel Quality Grading Index'
                    };
                    const name = labelMap[sectionId] || sectionId.toUpperCase();
                    return (
                      <div key={sectionId} className="flex items-center justify-between bg-stone-50 border p-3">
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono font-bold text-stone-400">#{index + 1}</span>
                          <span className="text-xs font-semibold text-stone-800">{name}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {/* Reordering buttons */}
                          <button
                            type="button"
                            disabled={index === 0 || !isOwner}
                            onClick={() => handleReorderSection(index, 'up')}
                            className="p-1 border bg-white hover:border-stone-950 disabled:opacity-20 disabled:pointer-events-none"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={index === (config.homepageSections || []).length - 1 || !isOwner}
                            onClick={() => handleReorderSection(index, 'down')}
                            className="p-1 border bg-white hover:border-stone-950 disabled:opacity-20 disabled:pointer-events-none"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          
                          {/* Visibility toggles */}
                          <button
                            type="button"
                            disabled={!isOwner}
                            onClick={() => handleToggleSectionVisibility(sectionId)}
                            className="text-[10px] px-2 py-1 border bg-white hover:border-stone-950 text-red-600 hover:bg-red-50"
                          >
                            Hide
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Add hidden segments back */}
                  {['hero', 'credentials', 'grading_index'].filter(s => !(config.homepageSections || []).includes(s)).map(hiddenSec => (
                    <div key={hiddenSec} className="flex items-center justify-between bg-stone-100/50 border border-dashed border-stone-300 p-3 opacity-60">
                      <span className="text-xs font-serif italic text-stone-500">{hiddenSec.toUpperCase()} (Hidden Section)</span>
                      <button
                        type="button"
                        disabled={!isOwner}
                        onClick={() => handleToggleSectionVisibility(hiddenSec)}
                        className="text-[10px] px-2 py-1 border bg-white border-stone-400 text-stone-700 hover:border-stone-950"
                      >
                        Show / Inject
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB CONTENT: 10. BACKUPS & HISTORY */}
          {activeEditorTab === 'backups' && (
            <div className="space-y-6 animate-fade-in">
              {/* Form to create manual snapshot */}
              <form onSubmit={handleCreateBackup} className="border border-stone-200 bg-stone-50/50 p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase text-stone-800">Create Manual Theme Snapshot Backup</h4>
                <p className="text-[11px] text-stone-500 font-serif leading-relaxed">
                  Lock down your current colors, backgrounds, and translations into a permanent checkpoint snapshot. This allows you to safely experiment with other presets.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    disabled={!isOwner}
                    placeholder="E.g., Holiday Ramadan Launch Theme..."
                    value={backupDesc}
                    onChange={(e) => setBackupDesc(e.target.value)}
                    className="w-full border border-stone-300 px-3 py-2 text-xs focus:outline-none bg-white"
                  />
                  <button
                    type="submit"
                    disabled={!isOwner}
                    className="bg-stone-950 hover:bg-stone-900 text-white text-xs font-bold uppercase tracking-widest px-4 py-2 whitespace-nowrap"
                  >
                    Backup Snapshot
                  </button>
                </div>
              </form>

              {/* Version History List */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-stone-800 uppercase flex items-center gap-1">
                  <History className="h-4 w-4" />
                  <span>Version History & Rollback System</span>
                </h4>
                <div className="border border-stone-200 divide-y divide-stone-100 max-h-56 overflow-y-auto bg-white text-xs">
                  {history && history.length > 0 ? (
                    history.map((hist) => (
                      <div key={hist.id} className="p-3 flex items-center justify-between hover:bg-stone-50">
                        <div className="space-y-0.5">
                          <p className="font-bold text-stone-800">{hist.description}</p>
                          <div className="flex items-center gap-2 text-[10px] text-stone-400 font-mono">
                            <span>{new Date(hist.timestamp).toLocaleString()}</span>
                            <span>•</span>
                            <span>ID: {hist.id}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!isOwner}
                          onClick={async () => {
                            if (window.confirm(`Are you sure you want to rollback to checkpoint: "${hist.description}"? This will modify your dynamic styles instantly.`)) {
                              const res = await fetch('/api/appearance/restore', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ versionId: hist.id }),
                              });
                              if (res.ok) {
                                alert('Platform rolled back successfully!');
                                window.location.reload();
                              } else {
                                alert('Rollback failure.');
                              }
                            }
                          }}
                          className="px-2.5 py-1.5 border border-stone-300 hover:border-stone-950 text-[10px] font-bold uppercase tracking-wider transition-all bg-white hover:bg-stone-50"
                        >
                          Restore Checkpoint
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center text-stone-400 font-serif italic">
                      No active version checkpoints captured yet on disk.
                    </div>
                  )}
                </div>
              </div>

              {/* Raw JSON Config Import/Export */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowImportArea(!showImportArea)}
                  className="text-xs font-bold uppercase tracking-wide text-stone-600 flex items-center gap-1.5 hover:text-stone-950"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{showImportArea ? 'Hide Advanced Import/Export Schema' : 'Show Advanced Import/Export Schema'}</span>
                </button>

                {showImportArea && (
                  <div className="border border-stone-200 p-3 bg-stone-50 font-mono space-y-3">
                    <textarea
                      value={rawJsonText}
                      onChange={(e) => setRawJsonText(e.target.value)}
                      className="w-full h-48 border bg-white p-2 text-[10px] focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleImportConfig}
                        disabled={!isOwner}
                        className="bg-stone-900 hover:bg-stone-950 text-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest"
                      >
                        Import Configuration
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB CONTENT: 11. SECURITY */}
          {activeEditorTab === 'security' && (
            <div className="space-y-6 animate-fade-in">
              <div className="border border-stone-200 bg-stone-50/50 p-4 space-y-4">
                <h4 className="text-xs font-bold uppercase text-stone-900 border-b pb-2 flex items-center gap-1">
                  <Shield className="h-4 w-4" />
                  <span>Administrative Permission Matrix</span>
                </h4>
                <p className="text-xs text-stone-500 font-serif leading-relaxed">
                  By default, structural layout customizers are restricted strictly to **Owner Admins** (`usr_admin_1`). Lower-tier administrative profiles can be permitted to inspect and read these configurations if allowed.
                </p>

                <div className="flex items-start gap-3 bg-white p-3 border">
                  <input
                    type="checkbox"
                    id="allow-non-owner"
                    disabled={!isOwner}
                    checked={config.security?.allowNonOwnerAdminsToView ?? false}
                    onChange={(e) => updateSecurity({ allowNonOwnerAdminsToView: e.target.checked })}
                    className="h-4.5 w-4.5 accent-stone-950 cursor-pointer mt-0.5 shrink-0"
                  />
                  <div>
                    <label htmlFor="allow-non-owner" className="text-xs font-bold text-stone-800 uppercase tracking-wide block cursor-pointer select-none">
                      Permit lower-tier Admins to View customizer
                    </label>
                    <span className="text-[10px] text-stone-400 font-serif leading-tight">
                      When enabled, secondary managers can view color configurations, active promotions, and custom text overrides, but remain restricted from saving edits.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* RIGHT COLUMN: LIVE RESPONSIVE STOREFRONT PREVIEW (lg:col-span-5) */}
        <div className="lg:col-span-5">
          <div className="sticky top-6 space-y-4">
            
            {/* Live Interactive Preview Device Frame controls */}
            <div className="flex items-center justify-between bg-stone-100 border border-stone-200 p-2 text-xs select-none">
              <div className="flex items-center gap-1 text-stone-900 font-bold uppercase tracking-wider">
                <Eye className="h-4 w-4" />
                <span>Theme Live View</span>
              </div>

              {/* Desktop / Tablet / Mobile Toggle */}
              <div className="flex border bg-white divide-x">
                <button
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 transition-colors ${previewDevice === 'desktop' ? 'bg-stone-950 text-white' : 'text-stone-500 hover:bg-stone-50'}`}
                  title="Desktop (100% View)"
                >
                  <Monitor className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setPreviewDevice('tablet')}
                  className={`p-1.5 transition-colors ${previewDevice === 'tablet' ? 'bg-stone-950 text-white' : 'text-stone-500 hover:bg-stone-50'}`}
                  title="Tablet Mode (768px Width)"
                >
                  <Tablet className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 transition-colors ${previewDevice === 'mobile' ? 'bg-stone-950 text-white' : 'text-stone-500 hover:bg-stone-50'}`}
                  title="Mobile Device (375px Width)"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Quick preview page simulation switcher */}
            <div className="flex border border-stone-200 bg-stone-50 p-2 text-[10px] font-bold uppercase tracking-widest gap-2 items-center">
              <span className="text-stone-400 shrink-0 uppercase">Preview:</span>
              <div className="flex gap-1 overflow-x-auto select-none no-scrollbar">
                {[
                  { id: 'home', label: 'Storefront' },
                  { id: 'categories', label: 'Categories' },
                  { id: 'productDetail', label: 'Product Detail' },
                  { id: 'cart', label: 'Cart Drawer' },
                ].map(page => (
                  <button
                    key={page.id}
                    onClick={() => setPreviewPage(page.id as PageId)}
                    className={`px-2 py-1 border rounded-sm whitespace-nowrap transition-all ${
                      previewPage === page.id ? 'bg-stone-950 border-stone-950 text-white' : 'bg-white text-stone-500 hover:border-stone-400'
                    }`}
                  >
                    {page.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Simulated Frame Canvas viewport container */}
            <div className="flex justify-center items-start bg-stone-100 border border-stone-200 p-2 sm:p-4 min-h-[500px] overflow-hidden relative">
              
              {/* Responsive Sizing container */}
              <div 
                className="bg-white border shadow-2xl transition-all duration-500 flex flex-col relative overflow-hidden"
                style={{
                  width: previewDevice === 'mobile' ? '335px' : previewDevice === 'tablet' ? '500px' : '1000px',
                  maxWidth: '100%',
                  height: '620px',
                }}
              >
                {/* Visual Browser Header line */}
                <div className="bg-stone-100 border-b p-1.5 flex items-center justify-between text-[8px] font-mono select-none">
                  <div className="flex gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                    <span className="h-1.5 w-1.5 rounded-full bg-yellow-400" />
                    <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                  </div>
                  <div className="bg-white px-6 py-0.5 rounded border border-stone-200 text-stone-400 truncate max-w-[200px] text-center">
                    {config.branding.browserTabTitle || 'halbzard.iq'}
                  </div>
                  <div className="w-4" />
                </div>

                {/* Simulated Web View canvas with local overrides */}
                <div 
                  className="flex-1 overflow-y-auto relative flex flex-col"
                  style={{
                    backgroundColor: config.colors.background,
                    color: config.colors.text,
                    fontFamily: `"${config.fonts.body.fontFamily}", sans-serif`
                  }}
                >
                  {/* Absolute Dynamic Custom Background Overlay inside preview */}
                  {config.backgrounds[previewPage] && (
                    <div 
                      className="absolute inset-0 pointer-events-none -z-10"
                      style={{
                        background: config.backgrounds[previewPage].gradient || (config.backgrounds[previewPage].image ? `url(${config.backgrounds[previewPage].image})` : undefined) || config.backgrounds[previewPage].color || 'transparent',
                        backgroundPosition: config.backgrounds[previewPage].position || 'center',
                        backgroundRepeat: config.backgrounds[previewPage].repeat || 'no-repeat',
                        backgroundSize: config.backgrounds[previewPage].size || 'cover',
                        filter: `blur(${config.backgrounds[previewPage].blur || 0}px) brightness(${config.backgrounds[previewPage].brightness ?? 100}%)`,
                        opacity: (config.backgrounds[previewPage].opacity ?? 100) / 100
                      }}
                    />
                  )}

                  {/* Header Ticker line preview */}
                  <div className="bg-stone-950 text-white text-[7px] py-1 px-2 text-center uppercase tracking-widest font-mono select-none">
                    ✨ FREE DELIVERY IN IRAQ FOR ENTIRE RAMADAN SEASON 🚚
                  </div>

                  {/* Header Navigation bar preview */}
                  <header 
                    className="border-b bg-white/90 backdrop-blur-sm px-3 py-2 flex items-center justify-between select-none"
                    style={{ 
                      borderColor: config.colors.border,
                      fontFamily: `"${config.fonts.navbar.fontFamily}", sans-serif`
                    }}
                  >
                    <div className="flex flex-col">
                      {config.branding.lightLogo ? (
                        <img src={config.branding.lightLogo} alt="Logo" className="h-5 w-auto object-contain" />
                      ) : (
                        <span 
                          style={{ color: config.colors.primary, fontFamily: `"${config.fonts.heading.fontFamily}", serif` }} 
                          className="text-xs font-serif italic tracking-tight font-black uppercase"
                        >
                          {config.texts.home_title?.[language as 'en' | 'ku' | 'ar'] || 'HALBZARD'}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2 text-[8px] font-bold text-stone-500 uppercase">
                      <span style={{ color: config.colors.primary }}>HOME</span>
                      <span>CATALOG</span>
                      <span>ABOUT</span>
                    </div>
                    <div className="h-4 w-4 bg-stone-100 rounded-full flex items-center justify-center text-[8px] font-mono">0</div>
                  </header>

                  {/* --- SCREEN VIEW: HOME PAGE --- */}
                  {previewPage === 'home' && (
                    <div className="p-3 space-y-6 flex-1 flex flex-col">
                      {(config.homepageSections || []).map((sectionId) => {
                        if (sectionId === 'hero') {
                          return (
                            <div 
                              key="hero"
                              className="relative border overflow-hidden grid grid-cols-2 bg-white"
                              style={{ borderColor: config.colors.border }}
                            >
                              <div className="p-3 sm:p-4 flex flex-col justify-center space-y-2">
                                <span className="bg-stone-100 text-[6px] font-bold uppercase tracking-wider px-1.5 py-0.5 self-start text-stone-600 font-mono">
                                  COLLECTION 2026
                                </span>
                                <h1 
                                  className="text-xs font-bold leading-tight text-stone-950 uppercase"
                                  style={{ color: config.colors.heading, fontFamily: `"${config.fonts.heading.fontFamily}", serif` }}
                                >
                                  {getTranslation('hero_title')}
                                </h1>
                                <p className="text-[7px] text-stone-400 font-serif leading-tight">
                                  {getTranslation('hero_desc').substring(0, 60)}...
                                </p>
                                <button 
                                  className="px-2.5 py-1 text-[7px] font-bold text-white uppercase self-start"
                                  style={{ backgroundColor: config.colors.button }}
                                >
                                  {getTranslation('btn_shop_now')}
                                </button>
                              </div>
                              <div className="bg-stone-50 relative min-h-[80px]">
                                <img 
                                  src={config.banners.homeBanner?.imageUrl || "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=400"} 
                                  alt="" 
                                  className="absolute inset-0 w-full h-full object-cover grayscale" 
                                />
                              </div>
                            </div>
                          );
                        }

                        if (sectionId === 'credentials') {
                          return (
                            <div key="credentials" className="grid grid-cols-3 gap-2">
                              {[
                                { t: 'Strict Graded', d: 'Premium curated inspections' },
                                { t: 'COD Erbil', d: 'Pay cash on delivery' },
                                { t: 'Local Support', d: 'Dial 07511781674' },
                              ].map((c) => (
                                <div key={c.t} className="bg-white border p-1.5 text-center space-y-0.5" style={{ borderColor: config.colors.border }}>
                                  <h3 className="text-[7px] font-bold text-stone-800 uppercase leading-none">{c.t}</h3>
                                  <p className="text-[5px] text-stone-400 font-serif leading-none">{c.d}</p>
                                </div>
                              ))}
                            </div>
                          );
                        }

                        if (sectionId === 'grading_index') {
                          return (
                            <div key="grading_index" className="bg-white border p-3 space-y-2" style={{ borderColor: config.colors.border }}>
                              <h4 className="text-[7px] font-bold uppercase tracking-wider text-stone-900 border-b pb-1">Quality Grading scale</h4>
                              <div className="grid grid-cols-3 gap-1">
                                <div className="space-y-0.5 text-center">
                                  <span className="text-[5px] font-bold bg-stone-900 text-white px-1">A+ Pristine</span>
                                </div>
                                <div className="space-y-0.5 text-center">
                                  <span className="text-[5px] font-bold bg-stone-700 text-white px-1">A Fine wear</span>
                                </div>
                                <div className="space-y-0.5 text-center">
                                  <span className="text-[5px] font-bold bg-stone-400 text-white px-1 font-mono">B Budget</span>
                                </div>
                              </div>
                            </div>
                          );
                        }

                        return null;
                      })}
                    </div>
                  )}

                  {/* --- SCREEN VIEW: CATEGORIES CATALOG --- */}
                  {previewPage === 'categories' && (
                    <div className="p-3 space-y-4 flex-1">
                      <div className="flex justify-between items-center border-b pb-1">
                        <h2 className="text-xs font-bold uppercase text-stone-900">Apparel Catalog</h2>
                        <span className="text-[7px] text-stone-400 font-mono">6 items shown</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { name: 'Luxury Summer Linen', price: '$45.00', img: 'https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=300' },
                          { name: 'Vintage Wool Coat', price: '$120.00', img: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=300' },
                        ].map((item, idx) => (
                          <div key={idx} className="space-y-1.5 cursor-pointer">
                            <div className="relative aspect-[3/4] bg-stone-100 border border-stone-200">
                              <img src={item.img} alt="" className="w-full h-full object-cover" />
                              <span className="absolute top-1 left-1 text-[5px] bg-stone-950 text-white px-1 font-bold">GRADE A+</span>
                            </div>
                            <div className="flex justify-between items-start text-[8px]">
                              <p className="font-bold text-stone-800 leading-tight truncate max-w-[80px]">{item.name}</p>
                              <p className="font-mono text-stone-500 shrink-0">{item.price}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* --- SCREEN VIEW: PRODUCT DETAIL --- */}
                  {previewPage === 'productDetail' && (
                    <div className="p-3 space-y-4 flex-1 flex flex-col justify-between">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="aspect-[3/4] bg-stone-100 border">
                          <img src="https://images.unsplash.com/photo-1483985988355-763728e1935b?w=300" alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="space-y-2">
                          <span className="text-[5px] bg-stone-100 border px-1 py-0.5 text-stone-600 uppercase font-bold tracking-widest font-mono">Pre-Owned Luxury</span>
                          <h2 className="text-[10px] font-bold text-stone-900 leading-tight">VINTAGE WOOL COAT</h2>
                          <p className="text-xs font-mono font-bold" style={{ color: config.colors.accent }}>$120.00</p>
                          <p className="text-[7px] text-stone-400 font-serif">Original high-fibers woven coat. Gradation A certified, no tears or loose buttons.</p>
                          
                          <div className="pt-2">
                            <button 
                              className="w-full text-white py-1.5 text-[8px] font-bold uppercase tracking-widest"
                              style={{ backgroundColor: config.colors.button }}
                            >
                              {getTranslation('btn_add_to_cart')}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* --- SCREEN VIEW: CART DRAWER --- */}
                  {previewPage === 'cart' && (
                    <div className="p-3 space-y-4 flex-1 flex flex-col justify-between bg-stone-100">
                      <div className="space-y-2">
                        <h3 className="text-xs font-bold uppercase text-stone-900 border-b pb-1">Your Bag</h3>
                        <div className="flex gap-2 bg-white p-1.5 border">
                          <img src="https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=100" alt="" className="h-8 w-6 object-cover" />
                          <div className="text-[8px] space-y-0.5 flex-1">
                            <p className="font-bold text-stone-800 truncate">VINTAGE LINEN TRENCH</p>
                            <p className="font-mono text-stone-400">Qty: 1 • Grade A</p>
                            <p className="font-mono font-bold">$45.00</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white p-2 border space-y-2">
                        <div className="flex justify-between text-[8px] font-mono border-b pb-1.5">
                          <span>Subtotal Bag Amount:</span>
                          <span className="font-bold">$45.00</span>
                        </div>
                        <button 
                          className="w-full text-white py-2 text-[8px] font-bold uppercase tracking-widest text-center"
                          style={{ backgroundColor: config.colors.button }}
                        >
                          {getTranslation('btn_checkout')}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Simulated Promo Popup Trigger preview overlay */}
                  {config.popup.isActive && (
                    <div className="absolute inset-x-3 bottom-3 z-30 bg-white border p-3 shadow-2xl flex gap-2 items-center rounded">
                      {config.popup.imageUrl && (
                        <img src={config.popup.imageUrl} alt="" className="h-10 w-10 object-cover rounded shrink-0" />
                      )}
                      <div className="text-[7px] flex-1 leading-tight">
                        <h4 className="font-bold text-stone-900">{config.popup.title.en || 'EXCLUSIVE OFFER'}</h4>
                        <p className="text-stone-400">{config.popup.description.en.substring(0, 45)}...</p>
                      </div>
                      <X className="h-3 w-3 text-stone-400 cursor-pointer shrink-0" />
                    </div>
                  )}

                  {/* Footer Credits Preview */}
                  <footer 
                    className="mt-auto border-t p-3 bg-white text-[6px] text-stone-400 flex flex-col items-center text-center space-y-1"
                    style={{ borderColor: config.colors.border }}
                  >
                    <p className="font-bold" style={{ color: config.colors.primary }}>
                      {config.texts.home_title?.[language as 'en' | 'ku' | 'ar'] || 'HALBZARD'}
                    </p>
                    <p className="font-serif">
                      {getTranslation('footer_text')}
                    </p>
                    <p className="font-mono">© 2026. SECURED PAYMENTS COD.</p>
                  </footer>

                </div>
              </div>

            </div>

          </div>
        </div>

      </div>
    </div>
  );
}

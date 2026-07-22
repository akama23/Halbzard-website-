import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Plus, Trash2, Edit2, Calendar, Eye, MousePointer, Percent, AlertCircle, Save, Check, X, Film, Image as ImageIcon, Volume2, ArrowUp, BarChart2 } from 'lucide-react';
import { Advertisement } from '../../types';
import { sounds } from '../../lib/soundEffects';

// Mock presets for high-definition marketing campaigns if the user wants to pick pre-configured premium assets
const HD_CAMPAIGN_PRESETS = [
  {
    title: 'Luxury Autumn Knitwear Collection',
    media_type: 'image' as const,
    media_url: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=1200&auto=format&fit=crop&q=80',
    target_url: 'shop',
  },
  {
    title: 'Minimalist Essentials Streetwear Campaign',
    media_type: 'image' as const,
    media_url: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1200&auto=format&fit=crop&q=80',
    target_url: 'shop',
  },
  {
    title: 'Seasonal Winter Coats & Leather Sale',
    media_type: 'image' as const,
    media_url: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&auto=format&fit=crop&q=80',
    target_url: 'shop',
  },
  {
    title: 'Halbzard Silk & Premium Satin Accessories',
    media_type: 'image' as const,
    media_url: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=1200&auto=format&fit=crop&q=80',
    target_url: 'shop',
  },
  {
    title: 'High-Fashion Motion Editorial Loop (Video)',
    media_type: 'video' as const,
    media_url: 'https://assets.mixkit.co/videos/preview/mixkit-girl-in-neon-sign-light-modeling-under-the-rain-40082-large.mp4',
    target_url: 'shop',
  },
  {
    title: 'Street Style Raw Urban Lookbook (Video)',
    media_type: 'video' as const,
    media_url: 'https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-creative-makeup-walking-under-pink-light-40292-large.mp4',
    target_url: 'shop',
  }
];

export default function AdvertisementManager() {
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form State
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [title, setTitle] = useState('');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [mediaUrl, setMediaUrl] = useState('');
  const [placement, setPlacement] = useState<Advertisement['placement']>('homepage_hero');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [priority, setPriority] = useState(0);
  const [targetUrl, setTargetUrl] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchAds();
  }, []);

  const fetchAds = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/advertisements');
      if (res.ok) {
        const data = await res.json();
        setAds(data.advertisements || []);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to pull advertisement campaigns.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNewClick = () => {
    sounds.playClick();
    setIsEditing(true);
    setEditingId(null);
    setTitle('');
    setMediaType('image');
    setMediaUrl(HD_CAMPAIGN_PRESETS[0].media_url);
    setPlacement('homepage_hero');
    
    // Set default dates: start now, end in 7 days
    const now = new Date();
    const future = new Date();
    future.setDate(future.getDate() + 7);
    
    setStartDate(now.toISOString().substring(0, 16));
    setEndDate(future.toISOString().substring(0, 16));
    setIsActive(true);
    setPriority(0);
    setTargetUrl('');
  };

  const handleEditClick = (ad: Advertisement) => {
    sounds.playClick();
    setIsEditing(true);
    setEditingId(ad.id);
    setTitle(ad.title);
    setMediaType(ad.media_type);
    setMediaUrl(ad.media_url);
    setPlacement(ad.placement);
    
    // Convert to datetime-local friendly string (YYYY-MM-DDTHH:MM)
    const start = new Date(ad.start_date);
    const end = new Date(ad.end_date);
    setStartDate(start.toISOString().substring(0, 16));
    setEndDate(end.toISOString().substring(0, 16));
    
    setIsActive(ad.is_active);
    setPriority(ad.priority);
    setTargetUrl(ad.target_url || '');
  };

  const handleDeleteClick = async (id: string) => {
    sounds.playClick();
    if (!window.confirm('Are you sure you want to delete this advertisement campaign?')) return;

    try {
      const res = await fetch(`/api/advertisements/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setSuccess('Advertisement campaign removed.');
        fetchAds();
      } else {
        setError('Failed to delete campaign.');
      }
    } catch (err) {
      console.error(err);
      setError('Network error deleting campaign.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const isVideo = file.type.startsWith('video/');
      setMediaType(isVideo ? 'video' : 'image');

      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setMediaUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    sounds.playClick();
    setError(null);
    setSuccess(null);

    if (!title.trim() || !mediaUrl || !startDate || !endDate) {
      setError('Please complete all required campaign values.');
      return;
    }

    const payload = {
      title,
      media_type: mediaType,
      media_url: mediaUrl,
      placement,
      start_date: new Date(startDate).toISOString(),
      end_date: new Date(endDate).toISOString(),
      is_active: isActive,
      priority: Number(priority),
      target_url: targetUrl,
    };

    try {
      const url = editingId ? `/api/advertisements/${editingId}` : '/api/advertisements';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setSuccess(editingId ? 'Campaign updated successfully.' : 'New campaign launched!');
        setIsEditing(false);
        setEditingId(null);
        fetchAds();
      } else {
        const errorData = await res.json();
        setError(errorData.error || 'Failed to save campaign.');
      }
    } catch (err) {
      console.error(err);
      setError('Network connection error.');
    }
  };

  // Metrics calculations
  const totalCampaigns = ads.length;
  const activeCampaigns = ads.filter(a => {
    const now = new Date();
    const start = new Date(a.start_date);
    const end = new Date(a.end_date);
    return a.is_active && now >= start && now <= end;
  }).length;
  
  const totalViews = ads.reduce((sum, a) => sum + (a.views || 0), 0);
  const totalClicks = ads.reduce((sum, a) => sum + (a.clicks || 0), 0);
  const avgCtr = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(2) : '0.00';

  return (
    <div className="space-y-6">
      {/* Tab Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-stone-200 pb-5">
        <div>
          <h2 className="font-serif text-lg font-bold text-stone-900 tracking-tight flex items-center gap-2">
            <span>📢 Advertisement Management System</span>
          </h2>
          <p className="text-xs text-stone-500 font-sans mt-0.5">
            Design, schedule, and track premium marketing assets across designated sections of the website.
          </p>
        </div>
        {!isEditing && (
          <button
            onClick={handleCreateNewClick}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-stone-950 text-white hover:bg-stone-900 transition-colors cursor-pointer rounded-sm"
          >
            <Plus className="h-4 w-4" />
            <span>LAUNCH NEW AD</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-700 flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Stats Cards */}
      {!isEditing && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          <div className="bg-white p-4 border border-stone-200 rounded shadow-xs">
            <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider block">Total Ads</span>
            <span className="text-xl font-bold font-serif text-stone-900 mt-1 block">{totalCampaigns}</span>
          </div>
          <div className="bg-white p-4 border border-stone-200 rounded shadow-xs">
            <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider block">Live Now</span>
            <span className="text-xl font-bold font-serif text-emerald-600 mt-1 block">{activeCampaigns}</span>
          </div>
          <div className="bg-white p-4 border border-stone-200 rounded shadow-xs">
            <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider block">Total Views</span>
            <span className="text-xl font-bold font-serif text-stone-900 mt-1 block flex items-center gap-1">
              <Eye className="h-4 w-4 text-stone-400" />
              {totalViews.toLocaleString()}
            </span>
          </div>
          <div className="bg-white p-4 border border-stone-200 rounded shadow-xs">
            <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider block">Total Clicks</span>
            <span className="text-xl font-bold font-serif text-stone-900 mt-1 block flex items-center gap-1">
              <MousePointer className="h-4 w-4 text-stone-400" />
              {totalClicks.toLocaleString()}
            </span>
          </div>
          <div className="bg-white p-4 border border-stone-200 rounded shadow-xs">
            <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider block">Average CTR</span>
            <span className="text-xl font-serif text-amber-600 font-bold mt-1 block flex items-center gap-0.5">
              <Percent className="h-4 w-4" />
              {avgCtr}%
            </span>
          </div>
        </div>
      )}

      {/* Editor Form */}
      {isEditing ? (
        <form onSubmit={handleSave} className="bg-white border border-stone-200 rounded p-6 space-y-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-stone-200 pb-3">
            <h3 className="font-serif text-sm font-bold text-stone-900">
              {editingId ? 'Edit Ad Campaign Details' : 'Launch New Marketing Campaign'}
            </h3>
            <button
              type="button"
              onClick={() => { sounds.playClick(); setIsEditing(false); }}
              className="text-xs text-stone-500 hover:text-stone-900"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Inputs */}
            <div className="space-y-4">
              {/* Campaign Title */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-stone-600 block mb-1">
                  Campaign Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 50% Off Luxury Silk Blouses"
                  className="w-full px-3 py-2 text-xs border border-stone-200 rounded focus:border-stone-900 focus:outline-none"
                />
              </div>

              {/* Placement Section */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-stone-600 block mb-1">
                  Placement Area *
                </label>
                <select
                  value={placement}
                  onChange={(e) => setPlacement(e.target.value as Advertisement['placement'])}
                  className="w-full px-3 py-2 text-xs border border-stone-200 rounded focus:border-stone-900 focus:outline-none"
                >
                  <option value="homepage_hero">Homepage Hero Banner</option>
                  <option value="top_banner">Top Sticky Banner</option>
                  <option value="bottom_banner">Bottom Grid Banner</option>
                  <option value="sidebar">Catalog Sidebar Ad</option>
                  <option value="between_products">Between Products in Grid</option>
                  <option value="floating_small">Floating Bottom Left Toast</option>
                  <option value="popup">Main Interaction Splash Popup</option>
                </select>
              </div>

              {/* Media Type Toggles */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-600 block mb-1">
                    Asset Type
                  </label>
                  <div className="flex gap-2 bg-stone-100 p-0.5 rounded border border-stone-200">
                    <button
                      type="button"
                      onClick={() => setMediaType('image')}
                      className={`flex-1 flex items-center justify-center gap-1 py-1.5 text-xs font-bold rounded ${
                        mediaType === 'image' ? 'bg-white text-stone-950 shadow-xs' : 'text-stone-500'
                      }`}
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      Image
                    </button>
                    <button
                      type="button"
                      onClick={() => setMediaType('video')}
                      className={`flex-1 flex items-center justify-center gap-1 py-1.5 text-xs font-bold rounded ${
                        mediaType === 'video' ? 'bg-white text-stone-950 shadow-xs' : 'text-stone-500'
                      }`}
                    >
                      <Film className="h-3.5 w-3.5" />
                      Video
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-600 block mb-1">
                    Priority Score
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={priority}
                    onChange={(e) => setPriority(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded focus:border-stone-900 focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Media URL / Upload Input */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-stone-600 block mb-1">
                  Campaign Asset Source *
                </label>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={mediaUrl}
                      onChange={(e) => setMediaUrl(e.target.value)}
                      placeholder="Enter absolute URL of your asset..."
                      className="flex-1 px-3 py-2 text-xs border border-stone-200 rounded focus:border-stone-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-2 text-xs border border-stone-300 bg-stone-100 font-bold text-stone-700 hover:bg-stone-200 rounded"
                    >
                      Upload File
                    </button>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={mediaType === 'video' ? 'video/mp4,video/webm' : 'image/*'}
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Date Scheduler */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-600 block mb-1">
                    Start Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded focus:border-stone-900 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-600 block mb-1">
                    End Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded focus:border-stone-900 focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Destination Link & Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-600 block mb-1">
                    Target Action Route / Link
                  </label>
                  <input
                    type="text"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="e.g. shop, favorites, usr_admin_1, or exact URL"
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded focus:border-stone-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-600 block mb-1">
                    Publish Status
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsActive(!isActive)}
                    className={`w-full py-2 text-xs font-bold rounded border ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-stone-100 text-stone-500 border-stone-300'
                    }`}
                  >
                    {isActive ? '● ENABLED' : '○ DISABLED'}
                  </button>
                </div>
              </div>

              {/* Campaign STOCK Curated Presets for rapid testing */}
              <div className="space-y-1.5 pt-2">
                <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider block">Choose High-definition Campaign Stock</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {HD_CAMPAIGN_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setTitle(preset.title);
                        setMediaType(preset.media_type);
                        setMediaUrl(preset.media_url);
                        setTargetUrl(preset.target_url);
                      }}
                      className="text-left px-2 py-1.5 rounded border border-stone-200 text-[10px] font-medium text-stone-700 bg-stone-50 hover:bg-stone-100 transition-colors flex items-center gap-1 truncate"
                    >
                      {preset.media_type === 'video' ? <Film className="h-3 w-3 text-stone-400 shrink-0" /> : <ImageIcon className="h-3 w-3 text-stone-400 shrink-0" />}
                      <span className="truncate">{preset.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Live Preview Sandbox */}
            <div className="bg-stone-50 border border-stone-200 rounded p-4 flex flex-col items-center justify-center space-y-4">
              <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <BarChart2 className="h-4 w-4 text-stone-400" />
                Live Publication Sandbox Preview
              </span>

              {/* Simulated Screen */}
              <div className="w-full max-w-sm aspect-video bg-white border border-stone-300 shadow-lg overflow-hidden flex flex-col relative rounded-md">
                {/* Simulated Web Header */}
                <div className="bg-stone-900 px-3 py-1 text-[8px] text-stone-400 font-bold uppercase flex justify-between items-center select-none">
                  <span>HALBZARD EXCLUSIVE AD</span>
                  <div className="flex gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  </div>
                </div>

                {/* Simulated Placement Wrapper */}
                <div className="flex-1 overflow-hidden relative flex flex-col bg-stone-100">
                  {mediaUrl ? (
                    mediaType === 'video' ? (
                      <video
                        src={mediaUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <img
                        src={mediaUrl}
                        alt="Preview campaign"
                        className="h-full w-full object-cover"
                      />
                    )
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-stone-400 gap-1.5">
                      <ImageIcon className="h-8 w-8 stroke-[1]" />
                      <span className="text-[10px] font-sans">No Asset Loaded</span>
                    </div>
                  )}

                  {/* Title and Overlay */}
                  {mediaUrl && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-stone-950/80 via-stone-950/40 to-transparent p-3 text-white flex flex-col justify-end leading-tight select-none">
                      <span className="text-[9px] bg-amber-500 text-stone-950 px-1 font-bold w-max mb-1 uppercase tracking-wider rounded-xs">
                        {placement.replace('_', ' ')}
                      </span>
                      <h4 className="font-serif text-[11px] font-bold tracking-tight text-white line-clamp-1">{title || 'Premium Campaign Title'}</h4>
                    </div>
                  )}
                </div>
              </div>

              {/* Details of Placement rules */}
              <div className="text-[10px] text-stone-500 space-y-1.5 bg-stone-100 p-3 rounded w-full border border-stone-200">
                <p className="font-bold text-stone-800 uppercase tracking-wider">Placement Rendering Guidelines:</p>
                <p>• <strong>Homepage Hero</strong>: Dominates the main entrance screen in visual parallax loops.</p>
                <p>• <strong>Top Sticky Banner</strong>: Highly visible alert banner placed globally at the very top of the website navigation header.</p>
                <p>• <strong>Bottom Grid Banner</strong>: Anchors the catalog footer section to drive conversion.</p>
                <p>• <strong>Between Products</strong>: Native advertising slots blending directly with product grid item boxes.</p>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="border-t border-stone-200 pt-4 flex justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => { sounds.playClick(); setIsEditing(false); }}
              className="px-4 py-2 text-xs border border-stone-300 font-bold text-stone-700 bg-white hover:bg-stone-50 rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-stone-950 text-white hover:bg-stone-900 rounded cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>PUBLISH AD CAMPAIGN</span>
            </button>
          </div>
        </form>
      ) : (
        /* Ads List View */
        <div className="bg-white border border-stone-200 rounded overflow-hidden shadow-xs">
          {ads.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center justify-center text-stone-400 space-y-3">
              <Film className="h-12 w-12 stroke-[1.2] text-stone-300" />
              <div>
                <p className="font-serif text-sm font-bold text-stone-800">No Advertising Campaigns Registered</p>
                <p className="text-xs text-stone-500 mt-0.5">Start driving seasonal and curated apparel sales with target-focused image and video ads.</p>
              </div>
              <button
                onClick={handleCreateNewClick}
                className="mt-2 px-3.5 py-1.5 text-xs font-bold bg-stone-950 text-white hover:bg-stone-900 transition-colors rounded-sm"
              >
                Launch First Campaign
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-stone-100 border-b border-stone-200 text-[10px] font-bold uppercase tracking-wider text-stone-600 select-none">
                    <th className="p-4">Preview</th>
                    <th className="p-4">Campaign Title & Placement</th>
                    <th className="p-4">Schedule (Start ➔ End)</th>
                    <th className="p-4 text-center">Priority</th>
                    <th className="p-4 text-center">Views</th>
                    <th className="p-4 text-center">Clicks</th>
                    <th className="p-4 text-center">CTR %</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs text-stone-700">
                  {ads.map((ad) => {
                    const now = new Date();
                    const start = new Date(ad.start_date);
                    const end = new Date(ad.end_date);
                    const isScheduleActive = now >= start && now <= end;
                    const ctr = ad.views > 0 ? ((ad.clicks / ad.views) * 100).toFixed(2) : '0.00';

                    return (
                      <tr key={ad.id} className="hover:bg-stone-50/50 transition-colors">
                        {/* Preview Asset */}
                        <td className="p-4">
                          <div className="h-11 w-11 rounded border border-stone-200 overflow-hidden bg-stone-50 flex items-center justify-center">
                            {ad.media_type === 'video' ? (
                              <div className="relative h-full w-full">
                                <video src={ad.media_url} muted className="h-full w-full object-cover" />
                                <div className="absolute inset-0 bg-stone-900/30 flex items-center justify-center">
                                  <Play className="h-3.5 w-3.5 text-white fill-white" />
                                </div>
                              </div>
                            ) : (
                              <img src={ad.media_url} alt="" className="h-full w-full object-cover" />
                            )}
                          </div>
                        </td>

                        {/* Title & Placement */}
                        <td className="p-4">
                          <span className="font-bold text-stone-900 block leading-tight">{ad.title}</span>
                          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wide mt-0.5 inline-block">
                            📌 {ad.placement.replace('_', ' ')}
                          </span>
                        </td>

                        {/* Schedule Dates */}
                        <td className="p-4 font-mono text-[10px] leading-relaxed">
                          <span className="text-emerald-600 block">S: {new Date(ad.start_date).toLocaleString()}</span>
                          <span className="text-stone-400 block">E: {new Date(ad.end_date).toLocaleString()}</span>
                        </td>

                        {/* Priority Score */}
                        <td className="p-4 text-center font-mono font-bold text-stone-600">
                          {ad.priority}
                        </td>

                        {/* Views */}
                        <td className="p-4 text-center font-mono text-stone-900">
                          {ad.views || 0}
                        </td>

                        {/* Clicks */}
                        <td className="p-4 text-center font-mono text-stone-900">
                          {ad.clicks || 0}
                        </td>

                        {/* CTR % */}
                        <td className="p-4 text-center font-mono font-bold text-amber-600">
                          {ctr}%
                        </td>

                        {/* Status badges */}
                        <td className="p-4 text-center">
                          {!ad.is_active ? (
                            <span className="px-2 py-0.5 bg-stone-100 text-stone-400 text-[9px] font-bold rounded-full">
                              DISABLED
                            </span>
                          ) : isScheduleActive ? (
                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[9px] font-bold border border-emerald-300 rounded-full">
                              LIVE NOW
                            </span>
                          ) : now < start ? (
                            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[9px] font-bold border border-blue-300 rounded-full">
                              SCHEDULED
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-red-50 text-red-700 text-[9px] font-bold border border-red-300 rounded-full">
                              EXPIRED
                            </span>
                          )}
                        </td>

                        {/* Action buttons */}
                        <td className="p-4 text-right">
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => handleEditClick(ad)}
                              className="p-1 text-stone-400 hover:text-stone-900 transition-colors"
                              title="Edit Campaign"
                            >
                              <Edit2 className="h-4 w-4 stroke-[1.5]" />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(ad.id)}
                              className="p-1 text-stone-400 hover:text-red-600 transition-colors"
                              title="Delete Campaign"
                            >
                              <Trash2 className="h-4 w-4 stroke-[1.5]" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

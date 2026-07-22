import React, { useState, useEffect } from 'react';
import { Advertisement } from '../types';
import { X, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AdPlacementProps {
  placement: Advertisement['placement'];
  className?: string;
}

export default function AdPlacement({ placement, className = '' }: AdPlacementProps) {
  const [activeAd, setActiveAd] = useState<Advertisement | null>(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const fetchActiveAd = async () => {
      try {
        const res = await fetch('/api/advertisements');
        if (!res.ok) return;
        const data = await res.json();
        const list: Advertisement[] = data.advertisements || [];

        // Filter and find the single highest-priority eligible ad for this placement
        const now = new Date();
        const eligible = list
          .filter((ad) => {
            if (!ad.is_active || ad.placement !== placement) return false;
            const start = new Date(ad.start_date);
            const end = new Date(ad.end_date);
            return now >= start && now <= end;
          })
          .sort((a, b) => b.priority - a.priority); // High priority score first

        if (eligible.length > 0) {
          setActiveAd(eligible[0]);
        } else {
          setActiveAd(null);
        }
      } catch (err) {
        console.error('Error fetching ads', err);
      }
    };

    fetchActiveAd();
    
    // Poll every 60 seconds to automatically refresh scheduled ads in long single page sessions
    const interval = setInterval(fetchActiveAd, 60000);
    return () => clearInterval(interval);
  }, [placement]);

  // Log view when the ad is displayed
  useEffect(() => {
    if (activeAd && !closed) {
      fetch(`/api/advertisements/${activeAd.id}/view`, {
        method: 'POST',
      }).catch((err) => console.error('Failed to log view', err));
    }
  }, [activeAd?.id, closed]);

  if (!activeAd || closed) return null;

  const handleClick = () => {
    fetch(`/api/advertisements/${activeAd.id}/click`, {
      method: 'POST',
    }).catch((err) => console.error('Failed to log click', err));
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    handleClick();
    if (!activeAd.target_url) return;
    
    // If target url is an internal route, we can let routing handle it
    const isExternal = activeAd.target_url.startsWith('http://') || activeAd.target_url.startsWith('https://');
    if (!isExternal) {
      e.preventDefault();
      // Handle navigation
      window.location.hash = `#${activeAd.target_url}`;
    }
  };

  const renderMedia = () => {
    if (activeAd.media_type === 'video') {
      return (
        <video
          src={activeAd.media_url}
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        />
      );
    }
    return (
      <img
        src={activeAd.media_url}
        alt={activeAd.title}
        className="w-full h-full object-cover"
      />
    );
  };

  // Render variations based on placement style
  if (placement === 'top_banner') {
    return (
      <div className={`w-full bg-stone-900 border-b border-stone-800 text-stone-300 relative select-none overflow-hidden ${className}`}>
        <a
          href={activeAd.target_url || '#'}
          onClick={handleLinkClick}
          className="flex items-center justify-center py-2 px-8 text-center text-[11px] font-semibold tracking-wide hover:underline text-stone-200"
        >
          <span className="bg-amber-400 text-stone-950 font-sans text-[8px] font-extrabold px-1.5 py-0.5 rounded-sm mr-2 uppercase tracking-widest">
            PROMO
          </span>
          <span className="font-serif leading-none line-clamp-1">{activeAd.title}</span>
          {activeAd.target_url && <ExternalLink className="h-3 w-3 ml-1.5 opacity-60 inline shrink-0" />}
        </a>
        <button
          onClick={() => setClosed(true)}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-stone-500 hover:text-stone-100 transition-colors cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  if (placement === 'floating_small') {
    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 50, scale: 0.9 }}
          className={`fixed bottom-24 right-4 z-40 max-w-xs w-64 bg-white border border-stone-200 rounded-lg overflow-hidden shadow-2xl flex flex-col ${className}`}
        >
          <div className="relative aspect-video bg-stone-150 overflow-hidden">
            <a href={activeAd.target_url || '#'} onClick={handleLinkClick} className="block w-full h-full">
              {renderMedia()}
            </a>
            <button
              onClick={() => setClosed(true)}
              className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white p-1 rounded-full transition-colors cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
          <div className="p-3 bg-white flex flex-col justify-between">
            <span className="text-[8px] font-extrabold text-stone-400 uppercase tracking-widest">Sponsored Campaign</span>
            <a
              href={activeAd.target_url || '#'}
              onClick={handleLinkClick}
              className="font-serif text-xs font-bold text-stone-900 mt-1 hover:underline leading-tight line-clamp-2 block"
            >
              {activeAd.title}
            </a>
          </div>
        </motion.div>
      </AnimatePresence>
    );
  }

  if (placement === 'popup') {
    return (
      <AnimatePresence>
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white border border-stone-200 max-w-md w-full relative shadow-2xl overflow-hidden rounded"
          >
            <div className="relative aspect-video bg-stone-150 overflow-hidden">
              <a href={activeAd.target_url || '#'} onClick={handleLinkClick} className="block w-full h-full">
                {renderMedia()}
              </a>
              <button
                onClick={() => setClosed(true)}
                className="absolute top-3 right-3 bg-black/70 hover:bg-black text-white p-1.5 rounded-full transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 text-center bg-white space-y-3">
              <span className="text-[8px] bg-stone-900 text-stone-100 font-sans font-extrabold px-1.5 py-0.5 rounded-sm uppercase tracking-widest block w-max mx-auto">
                EXCLUSIVE CAMPAIGN
              </span>
              <h4 className="font-serif text-sm font-bold text-stone-900 tracking-tight leading-snug">{activeAd.title}</h4>
              <div className="pt-2">
                <a
                  href={activeAd.target_url || '#'}
                  onClick={handleLinkClick}
                  className="inline-block px-5 py-2 bg-stone-950 text-white hover:bg-stone-900 text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  Discover Campaign
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </AnimatePresence>
    );
  }

  // Fallback / standard embed banner placements: "bottom_banner", "sidebar", "between_products", "homepage_hero"
  return (
    <div className={`w-full relative overflow-hidden bg-stone-100 border border-stone-200 rounded ${className}`}>
      <a href={activeAd.target_url || '#'} onClick={handleLinkClick} className="block w-full h-full relative group">
        <div className="w-full h-full">
          {renderMedia()}
        </div>
        
        {/* Hover info badge */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 text-white flex flex-col justify-end leading-tight select-none opacity-90 group-hover:opacity-100 transition-opacity">
          <span className="text-[8px] font-sans font-extrabold text-amber-400 uppercase tracking-widest mb-1 block">
            Sponsored
          </span>
          <h4 className="font-serif text-xs font-bold text-stone-100 leading-tight">{activeAd.title}</h4>
        </div>
      </a>
    </div>
  );
}

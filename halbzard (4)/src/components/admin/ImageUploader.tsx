/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Upload, X, ArrowRightLeft, Image as ImageIcon, Link as LinkIcon, Loader2, Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { compressImage } from '../../lib/image-compressor';

interface ImageUploaderProps {
  images: string[];
  onChange: (images: string[]) => void;
}

export default function ImageUploader({ images, onChange }: ImageUploaderProps) {
  const { language } = useLanguage();
  const [dragActive, setDragActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [showPresets, setShowPresets] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Preset mock images for testing or when quick samples are needed
  const mockClothingImages = [
    { label: language === 'ku' ? 'کراس' : 'Shirt', url: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&auto=format&fit=crop&q=80' },
    { label: language === 'ku' ? 'هودی' : 'Hoodie', url: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=600&auto=format&fit=crop&q=80' },
    { label: language === 'ku' ? 'پانتۆڵ' : 'Jeans', url: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=600&auto=format&fit=crop&q=80' },
    { label: language === 'ku' ? 'قەتیرە / چاکەت' : 'Jacket', url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&auto=format&fit=crop&q=80' },
    { label: language === 'ku' ? 'تیشێرتی ڕەش' : 'Black Tee', url: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=600&auto=format&fit=crop&q=80' },
  ];

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const processFiles = async (files: FileList) => {
    setError(null);
    const availableSlots = 5 - images.length;
    if (availableSlots <= 0) {
      setError(language === 'ku' ? 'تەنها دەتوانیت تا ٥ وێنە زیاد بکەیت' : 'Maximum of 5 images allowed.');
      return;
    }

    const filesToUpload = Array.from(files).slice(0, availableSlots);
    setIsProcessing(true);

    const uploadedUrls: string[] = [];

    for (let i = 0; i < filesToUpload.length; i++) {
      const file = filesToUpload[i];
      try {
        // Compress client-side
        const compressed = await compressImage(file, 1000, 0.85);

        // Convert the exact compressed image into a base64 Data URL
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              resolve(reader.result);
            } else {
              reject(new Error('Failed to read image content'));
            }
          };
          reader.onerror = () => reject(new Error('Failed to read image file'));
          reader.readAsDataURL(compressed);
        });

        uploadedUrls.push(dataUrl);
      } catch (err) {
        console.error('Error processing image file', err);
        setError(language === 'ku' ? 'خەتایەک لە خوێندنەوەی وێنەکەدا ڕوویدا' : 'Failed to process selected image file.');
      }
    }

    if (uploadedUrls.length > 0) {
      onChange([...images, ...uploadedUrls]);
    }
    setIsProcessing(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
      // Reset input value so re-selecting the same file fires onChange
      e.target.value = '';
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleAddUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (images.length >= 5) {
      setError(language === 'ku' ? 'تەنها دەتوانیت تا ٥ وێنە زیاد بکەیت' : 'Maximum of 5 images allowed.');
      return;
    }
    onChange([...images, trimmed]);
    setUrlInput('');
    setError(null);
  };

  const handleAddPreset = (presetUrl: string) => {
    if (images.length >= 5) {
      setError(language === 'ku' ? 'تەنها دەتوانیت تا ٥ وێنە زیاد بکەیت' : 'Maximum of 5 images allowed.');
      return;
    }
    onChange([...images, presetUrl]);
    setError(null);
  };

  const removeImage = (indexToRemove: number) => {
    const updated = images.filter((_, idx) => idx !== indexToRemove);
    onChange(updated);
  };

  const setAsPrimary = (indexToPrimary: number) => {
    if (indexToPrimary === 0) return;
    const updated = [...images];
    const item = updated[indexToPrimary];
    updated.splice(indexToPrimary, 1);
    updated.unshift(item); // Put at index 0
    onChange(updated);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-stone-200 pb-2">
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-stone-900 flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-stone-700" />
            {language === 'ku' ? 'وێنەکانی کاڵا (تا ٥ وێنە)' : 'Product Images (Up to 5)'}
          </label>
          <p className="text-[10px] text-stone-500 font-serif">
            {language === 'ku'
              ? 'وێنەی دڵخوازی خۆت لەسەر کۆمپیوتەر/مۆبایل هەڵبژێرە يان لینكی وێنەکە دابنێ'
              : 'Upload your exact product photos from your device or paste a direct image URL'}
          </p>
        </div>
        <span className="text-xs font-mono font-bold px-2.5 py-1 bg-stone-100 border text-stone-800">
          {images.length}/5
        </span>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={triggerFileInput}
        className={`relative flex flex-col items-center justify-center border-2 border-dashed p-6 transition-all cursor-pointer ${
          dragActive
            ? 'border-emerald-600 bg-emerald-50/50'
            : 'border-stone-300 bg-white hover:border-stone-950 hover:bg-stone-50/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {isProcessing ? (
          <div className="flex flex-col items-center py-2 space-y-2 text-stone-800">
            <Loader2 className="h-8 w-8 animate-spin text-stone-900" />
            <p className="text-xs font-bold font-mono">
              {language === 'ku' ? 'وێنەکە لە ژێر پرۆسەکردندایە...' : 'Compressing & preparing image...'}
            </p>
          </div>
        ) : (
          <>
            <div className="p-3 bg-stone-100 text-stone-800 rounded-full mb-2">
              <Upload className="h-6 w-6 stroke-[1.5]" />
            </div>
            <p className="text-center text-xs font-bold text-stone-900">
              {language === 'ku'
                ? 'وێنەکە لە کۆمپیوتەر یان مۆبایلەکەتەوە هەڵبژێرە (کلیک بکە يان ڕایبکێشە ئێرە)'
                : 'Click here or drag & drop your product image file'}
            </p>
            <p className="mt-1 text-[10px] text-stone-500 font-mono">
              JPG, PNG, WEBP, GIF — {language === 'ku' ? 'تەقاندنەوەی خۆکار بۆ دڵنیایی خێرایی' : 'Auto-optimized & saved as your exact photo'}
            </p>
          </>
        )}
      </div>

      {/* Alternative URL Input Section */}
      <div className="bg-stone-50 border border-stone-200 p-3 space-y-2">
        <form onSubmit={handleAddUrl} className="flex gap-2">
          <div className="relative flex-1">
            <LinkIcon className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-400" />
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={language === 'ku' ? 'یان لینکی وێنەکە لێرە دابنێ (e.g. https://...)' : 'Or paste direct image URL (e.g. https://...)'}
              className="w-full bg-white border border-stone-300 pl-8 pr-3 py-1.5 text-xs text-stone-900 focus:outline-none focus:border-stone-950 font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={!urlInput.trim() || images.length >= 5}
            className="bg-stone-900 text-white text-xs font-bold px-4 py-1.5 hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {language === 'ku' ? 'زیادکردنی لینک' : 'Add URL'}
          </button>
        </form>

        {/* Sample presets toggle */}
        <div className="flex items-center justify-between text-[11px] pt-1">
          <button
            type="button"
            onClick={() => setShowPresets(!showPresets)}
            className="text-stone-600 hover:text-black font-semibold flex items-center gap-1.5 underline cursor-pointer"
          >
            <Sparkles className="h-3 w-3 text-amber-500" />
            {showPresets
              ? (language === 'ku' ? 'داخستنی وێنە نموونەییەکان' : 'Hide sample preset photos')
              : (language === 'ku' ? 'یان هەڵبژاردن لە وێنەی نموونەیی ئامادەکراو' : 'Or pick from sample clothing photos')}
          </button>
        </div>

        {showPresets && (
          <div className="grid grid-cols-5 gap-2 pt-2 border-t border-stone-200">
            {mockClothingImages.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleAddPreset(preset.url)}
                disabled={images.length >= 5}
                className="group relative border border-stone-200 aspect-[3/4] overflow-hidden bg-white hover:border-stone-900 disabled:opacity-40"
              >
                <img src={preset.url} alt={preset.label} className="h-full w-full object-cover group-hover:scale-105 transition-transform" />
                <span className="absolute inset-x-0 bottom-0 bg-black/80 text-white text-[9px] py-0.5 text-center font-bold truncate px-0.5">
                  + {preset.label}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <p className="text-xs text-red-600 font-bold bg-red-50 p-2 border border-red-200">{error}</p>}

      {/* Selected Images Previews Grid */}
      {images.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-700">
            {language === 'ku' ? 'وێنە هەڵبژێردراوەکانی کاڵاکە:' : 'Selected Product Photos:'}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {images.map((img, idx) => (
              <div
                key={idx}
                className="group relative border-2 border-stone-300 aspect-[3/4] overflow-hidden bg-stone-50 shadow-sm"
              >
                <img src={img} alt={`Product ${idx}`} className="h-full w-full object-cover" />

                {/* Status indicator overlay */}
                <div className="absolute inset-x-0 bottom-0 bg-stone-950/90 p-1 flex justify-between items-center transition-opacity opacity-0 group-hover:opacity-100">
                  {idx === 0 ? (
                    <span className="text-[9px] bg-emerald-500 text-white px-1 font-bold rounded-none">
                      {language === 'ku' ? 'سەرەکی' : 'Primary'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAsPrimary(idx);
                      }}
                      className="text-[9px] text-white hover:text-emerald-300 flex items-center gap-1 font-semibold"
                    >
                      <ArrowRightLeft className="h-2.5 w-2.5" />
                      {language === 'ku' ? 'سەرەکی' : 'Make primary'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeImage(idx);
                    }}
                    className="text-white hover:text-red-400 p-0.5"
                    title="Delete"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Index marker */}
                <div className={`absolute top-1 left-1 text-white text-[9px] font-mono font-bold px-1 py-0.5 flex items-center justify-center ${idx === 0 ? 'bg-emerald-600' : 'bg-stone-900'}`}>
                  {idx + 1} {idx === 0 ? (language === 'ku' ? 'سەرەکی' : 'Primary') : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export const sqlStoragePolicyBlueprint = `
-- Create bucket
insert into storage.buckets (id, name, public) 
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- Enable RLS
alter table storage.objects enable row level security;

-- READ: Public Access Policy
create policy "Allow Public Read Access on Product Images"
on storage.objects for select
using ( bucket_id = 'product-images' );

-- WRITE: Admin Access Policy
create policy "Allow Authorized Admins to Write Product Images"
on storage.objects for insert
with check (
  bucket_id = 'product-images' 
  and auth.uid() in (
    select id from public.profiles where is_admin = true
  )
);

-- DELETE: Admin Access Policy
create policy "Allow Authorized Admins to Delete Product Images"
on storage.objects for delete
using (
  bucket_id = 'product-images' 
  and auth.uid() in (
    select id from public.profiles where is_admin = true
  )
);
`;

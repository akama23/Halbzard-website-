/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';

interface OptimizedImageProps {
  src: string;
  alt: string;
  className?: string;
  aspectRatio?: 'aspect-square' | 'aspect-[3/4]' | 'aspect-video' | 'aspect-[2/3]';
}

export default function OptimizedImage({
  src,
  alt,
  className = '',
  aspectRatio = 'aspect-[3/4]',
}: OptimizedImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(false);

  // Fallback visual background when clothing image is broken or using a placeholder
  const fallbackUrl = 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=600&auto=format&fit=crop&q=80';

  return (
    <div className={`relative overflow-hidden bg-stone-100 ${aspectRatio} ${className}`}>
      {/* Shimmer skeleton loader shown while image is loading */}
      {!isLoaded && !error && (
        <div className="absolute inset-0 animate-pulse bg-stone-200">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 translate-x-[-100%] animate-[shimmer_1.5s_infinite]" />
        </div>
      )}

      <img
        src={error ? fallbackUrl : src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onLoad={() => setIsLoaded(true)}
        onError={() => setError(true)}
        className={`h-full w-full object-cover transition-all duration-700 ease-out ${
          isLoaded ? 'scale-100 blur-0 opacity-100' : 'scale-105 blur-md opacity-0'
        }`}
      />
    </div>
  );
}

import React from 'react';

interface Delivery3DLoaderProps {
  productImages?: string[];
  title?: string;
  subtitle?: string;
}

export default function Delivery3DLoader({
  productImages = [],
  title,
  subtitle,
}: Delivery3DLoaderProps) {
  // If product images are provided, cycle through them for the 8 boxes
  const getImageForBox = (boxIndex: number) => {
    if (!productImages || productImages.length === 0) return null;
    return productImages[boxIndex % productImages.length];
  };

  return (
    <div className="flex flex-col items-center justify-center py-8 sm:py-12 px-4 text-center select-none overflow-hidden">
      {/* 3D Delivery Isometric Animation Stage */}
      <div className="relative my-4 flex items-center justify-center min-h-[300px] w-full max-w-xs">
        <div className="loader scale-90 sm:scale-100">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => {
            const imgSrc = getImageForBox(index);
            return (
              <div key={index} className={`box box${index}`}>
                <div>
                  {imgSrc && (
                    <img
                      src={imgSrc}
                      alt="Purchased item"
                      className="box-product-img object-cover w-full h-full rounded-[2px]"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}
          <div className="ground">
            <div></div>
          </div>
        </div>
      </div>

      {/* Dynamic Titles */}
      {(title || subtitle) && (
        <div className="mt-6 space-y-2 max-w-md mx-auto">
          {title && (
            <h3 className="text-sm sm:text-base font-bold text-stone-900 uppercase tracking-widest font-sans animate-pulse">
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="text-xs text-stone-500 font-serif leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

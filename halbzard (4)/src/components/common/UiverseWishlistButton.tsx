import React, { useId } from 'react';
import { Product } from '../../types';

interface UiverseWishlistButtonProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (product: Product) => void;
  language?: 'en' | 'ku';
  variant?: 'full' | 'compact';
  className?: string;
}

export const UiverseWishlistButton: React.FC<UiverseWishlistButtonProps> = ({
  product,
  isWishlisted,
  onToggleWishlist,
  language = 'ku',
  variant = 'full',
  className = '',
}) => {
  const uniqueId = useId().replace(/:/g, '_');

  const handleToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    onToggleWishlist(product);
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const option1Text = language === 'ku' ? 'زیادکردن بۆ دڵخوازەکان' : 'Add to Wishlist';
  const option2Text = language === 'ku' ? 'لە دڵخوازەکاندایە' : 'In Wishlist';

  if (variant === 'compact') {
    return (
      <div className={`uiverse-wishlist-btn inline-block ${className}`} onClick={handleClick}>
        <input
          type="checkbox"
          id={`uiverse-heart-${uniqueId}`}
          checked={isWishlisted}
          onChange={handleToggle}
        />
        <label
          htmlFor={`uiverse-heart-${uniqueId}`}
          className="!p-2 bg-white/95 hover:bg-white backdrop-blur-[2px] rounded-full shadow-md cursor-pointer border border-stone-200/80 flex items-center justify-center transition-all duration-200 active:scale-95"
          title={isWishlisted ? option2Text : option1Text}
        >
          <svg
            className="w-4 h-4 text-stone-400 stroke-stone-700 transition-colors duration-300"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          </svg>
        </label>
      </div>
    );
  }

  return (
    <div className={`uiverse-wishlist-btn inline-block ${className}`} onClick={handleClick}>
      <input
        type="checkbox"
        id={`uiverse-wishlist-${uniqueId}`}
        checked={isWishlisted}
        onChange={handleToggle}
      />
      <label htmlFor={`uiverse-wishlist-${uniqueId}`}>
        <svg
          className="w-5 h-5 text-stone-700 stroke-stone-700 transition-colors duration-300 shrink-0"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
        <div className="action">
          <span className="option-1 font-semibold text-xs tracking-wide">{option1Text}</span>
          <span className="option-2 font-semibold text-xs tracking-wide text-red-600 font-bold">{option2Text}</span>
        </div>
      </label>
    </div>
  );
};

export default UiverseWishlistButton;

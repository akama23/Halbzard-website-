/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { CartItem, Product } from '../types';
import { sounds } from '../lib/soundEffects';

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: Product, size: string, color: string, quantity?: number) => void;
  removeFromCart: (productId: string, size: string, color: string) => void;
  updateQuantity: (productId: string, size: string, color: string, quantity: number) => void;
  clearCart: () => void;
  getCartCount: () => number;
  getCartSubtotalUsd: () => number;
  setCartUserId: (userId: string | null) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cartUserId, setCartUserIdState] = useState<string>('guest');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Load and merge cart whenever the user ID changes
  useEffect(() => {
    const activeUserId = cartUserId || 'guest';
    const userCartKey = `halbzard_cart_${activeUserId}`;
    const savedUserCart = localStorage.getItem(userCartKey);
    let loadedCart: CartItem[] = [];

    if (savedUserCart) {
      try {
        loadedCart = JSON.parse(savedUserCart);
      } catch (e) {
        console.error('Error loading cart for user', activeUserId, e);
      }
    }

    // If a real user is logging in (changing from 'guest' to a real userId)
    // and there are items in the guest cart, MERGE them!
    if (activeUserId !== 'guest') {
      const guestCartKey = 'halbzard_cart_guest';
      const savedGuestCart = localStorage.getItem(guestCartKey);
      if (savedGuestCart) {
        try {
          const guestCart: CartItem[] = JSON.parse(savedGuestCart);
          if (guestCart && guestCart.length > 0) {
            // Merge guest cart items into loaded user cart
            const mergedCart = [...loadedCart];
            guestCart.forEach((gItem) => {
              const existingIdx = mergedCart.findIndex(
                (uItem) =>
                  uItem.product.id === gItem.product.id &&
                  uItem.selectedSize === gItem.selectedSize &&
                  uItem.selectedColor === gItem.selectedColor
              );
              if (existingIdx > -1) {
                mergedCart[existingIdx].quantity = Math.min(
                  mergedCart[existingIdx].quantity + gItem.quantity,
                  mergedCart[existingIdx].product.stock_quantity
                );
              } else {
                mergedCart.push(gItem);
              }
            });
            loadedCart = mergedCart;
            // Clear guest cart from storage
            localStorage.removeItem(guestCartKey);
          }
        } catch (e) {
          console.error('Error merging guest cart', e);
        }
      }
    }

    setCartItems(loadedCart);
  }, [cartUserId]);

  // Save cart items whenever cartItems or cartUserId changes
  useEffect(() => {
    const activeUserId = cartUserId || 'guest';
    if (cartItems.length > 0 || localStorage.getItem(`halbzard_cart_${activeUserId}`)) {
      localStorage.setItem(`halbzard_cart_${activeUserId}`, JSON.stringify(cartItems));
    }
  }, [cartItems, cartUserId]);

  const setCartUserId = (userId: string | null) => {
    setCartUserIdState(userId || 'guest');
  };

  const addToCart = (product: Product, size: string, color: string, quantity: number = 1) => {
    sounds.playCartAdd();
    setCartItems((prev) => {
      // Find matching item with SAME ID, SIZE, and COLOR
      const existingIndex = prev.findIndex(
        (item) =>
          item.product.id === product.id &&
          item.selectedSize === size &&
          item.selectedColor === color
      );

      if (existingIndex > -1) {
        const updated = [...prev];
        const newQty = updated[existingIndex].quantity + quantity;
        updated[existingIndex].quantity = Math.min(newQty, product.stock_quantity);
        return updated;
      } else {
        return [...prev, { product, selectedSize: size, selectedColor: color, quantity: Math.min(quantity, product.stock_quantity) }];
      }
    });
  };

  const removeFromCart = (productId: string, size: string, color: string) => {
    sounds.playCartRemove();
    setCartItems((prev) =>
      prev.filter(
        (item) =>
          !(
            item.product.id === productId &&
            item.selectedSize === size &&
            item.selectedColor === color
          )
      )
    );
  };

  const updateQuantity = (productId: string, size: string, color: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId, size, color);
      return;
    }

    sounds.playQuantityChange();
    setCartItems((prev) =>
      prev.map((item) => {
        if (
          item.product.id === productId &&
          item.selectedSize === size &&
          item.selectedColor === color
        ) {
          return { ...item, quantity: Math.min(quantity, item.product.stock_quantity) };
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setCartItems([]);
    // Immediately remove from localStorage for the active user
    localStorage.removeItem(`halbzard_cart_${cartUserId || 'guest'}`);
  };

  const getCartCount = () => {
    return cartItems.reduce((acc, item) => acc + item.quantity, 0);
  };

  const getCartSubtotalUsd = () => {
    return cartItems.reduce((acc, item) => {
      const price = item.product.discount_info ? item.product.discount_info.discounted_price_usd : item.product.price_usd;
      return acc + price * item.quantity;
    }, 0);
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getCartCount,
        getCartSubtotalUsd,
        setCartUserId
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

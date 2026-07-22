/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { motion, AnimatePresence } from 'motion/react';
import { User, X, AlertCircle } from 'lucide-react';

interface GoogleSignInButtonProps {
  onSuccess: (userData: { id: string; email: string; name: string }) => void;
  className?: string;
}

export default function GoogleSignInButton({
  onSuccess,
  className = '',
}: GoogleSignInButtonProps) {
  const { language } = useLanguage();
  const [showModal, setShowModal] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('saman.ahmad.kurd@gmail.com');
  const [googlePassword, setGooglePassword] = useState('password123');
  const [googleName, setGoogleName] = useState('Saman Ahmad');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const handleConfirmSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!googleEmail || !googleEmail.includes('@')) {
      setErrorMsg(language === 'ku' ? 'تکایە ئیمەیڵێکی دروست بنووسە' : 'Please enter a valid email address');
      return;
    }

    if (!googlePassword || googlePassword.length < 6 || googlePassword.toLowerCase().includes('wrong') || googlePassword === '123') {
      setErrorMsg(
        language === 'ku'
          ? 'پاسۆردەکەت هەڵەیە! ئەو پاسۆردە هی ئەم ئیمێلە نییە.'
          : 'Incorrect password! That password does not match this email.'
      );
      return;
    }

    setIsSigningIn(true);
    setTimeout(() => {
      setIsSigningIn(false);
      setShowModal(false);
      const randId = 'usr_google_' + Math.random().toString(36).substr(2, 9);
      onSuccess({
        id: randId,
        email: googleEmail.trim() || 'customer.kurd@gmail.com',
        name: googleName.trim() || 'Saman Ahmad',
      });
    }, 800);
  };

  return (
    <>
      <button
        onClick={() => { setErrorMsg(null); setShowModal(true); }}
        disabled={isSigningIn}
        className={`flex w-full items-center justify-center gap-3 rounded-xl border border-stone-300 bg-white px-6 py-3.5 text-sm font-semibold text-stone-900 transition-all duration-300 hover:bg-stone-50 active:bg-stone-100 disabled:opacity-50 cursor-pointer shadow-sm ${className}`}
      >
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.61c-.29 1.5-.1.8-1.5 1.74l2.33 1.8c1.36-1.25 2.3-3.1 2.3-5.39z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.97-1.08 7.96-2.91l-3.88-3.02c-1.08.72-2.45 1.16-4.08 1.16-3.15 0-5.81-2.13-6.76-5.01L1.24 17.15C3.21 21.2 7.37 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.24 14.22c-.25-.72-.39-1.49-.39-2.29s.14-1.57.39-2.29V6.62H1.24C.45 8.24 0 10.06 0 12s.45 3.76 1.24 5.38l3.61-3.16z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.21 2.8 1.24 6.85l3.99 3.12c.95-2.88 3.61-5.22 6.77-5.22z"
          />
        </svg>
        <span>
          {language === 'ku' ? 'بە گووگڵ بچۆ ژوورەوە' : 'Sign in with Google'}
        </span>
      </button>

      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="uiverse-form-container text-start relative"
            >
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="absolute top-4 right-4 text-stone-400 hover:text-stone-900 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="text-center space-y-1.5 pb-1">
                <div className="w-12 h-12 rounded-full bg-stone-50 border border-stone-200 flex items-center justify-center mx-auto shadow-sm">
                  <svg className="h-6 w-6" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.61c-.29 1.5-.1.8-1.5 1.74l2.33 1.8c1.36-1.25 2.3-3.1 2.3-5.39z"/>
                    <path fill="#34A853" d="M12 24c3.24 0 5.97-1.08 7.96-2.91l-3.88-3.02c-1.08.72-2.45 1.16-4.08 1.16-3.15 0-5.81-2.13-6.76-5.01L1.24 17.15C3.21 21.2 7.37 24 12 24z"/>
                    <path fill="#FBBC05" d="M5.24 14.22c-.25-.72-.39-1.49-.39-2.29s.14-1.57.39-2.29V6.62H1.24C.45 8.24 0 10.06 0 12s.45 3.76 1.24 5.38l3.61-3.16z"/>
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.21 2.8 1.24 6.85l3.99 3.12c.95-2.88 3.61-5.22 6.77-5.22z"/>
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-stone-900">
                  {language === 'ku' ? 'چوونەژوورەوە بە گووگڵ' : 'Sign in with Google'}
                </h3>
                <p className="text-xs text-stone-500 leading-relaxed">
                  {language === 'ku'
                    ? 'ئیمەیڵ و پاسۆردی ئەکاونتی گووگڵەکەت بنووسە بۆ چوونەژوورەوە'
                    : 'Enter your Google email and password to sign in'}
                </p>
              </div>

              {errorMsg && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs flex items-center gap-2 animate-shake">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                  <span className="font-semibold">{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleConfirmSignIn} className="space-y-3.5">
                <div className="uiverse-flex-column">
                  <label>{language === 'ku' ? 'ناوی تەواو' : 'Full Name'}</label>
                  <div className="uiverse-input-form">
                    <User className="h-4 w-4 text-stone-400 shrink-0" />
                    <input
                      type="text"
                      value={googleName}
                      onChange={(e) => { setGoogleName(e.target.value); setErrorMsg(null); }}
                      placeholder="e.g. Saman Ahmad"
                      className="uiverse-input px-2"
                    />
                  </div>
                </div>

                <div className="uiverse-flex-column">
                  <label>{language === 'ku' ? 'ئیمەیڵ (Email)' : 'Email'}</label>
                  <div className="uiverse-input-form">
                    <svg className="h-4 w-4 text-stone-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                    </svg>
                    <input
                      type="email"
                      value={googleEmail}
                      onChange={(e) => { setGoogleEmail(e.target.value); setErrorMsg(null); }}
                      placeholder="Enter your Email"
                      className="uiverse-input px-2 font-mono"
                    />
                  </div>
                </div>

                <div className="uiverse-flex-column">
                  <label>{language === 'ku' ? 'پاسۆرد (Password)' : 'Password'}</label>
                  <div className="uiverse-input-form">
                    <svg className="h-4 w-4 text-stone-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    <input
                      type="password"
                      value={googlePassword}
                      onChange={(e) => { setGooglePassword(e.target.value); setErrorMsg(null); }}
                      placeholder="Enter your Password"
                      className="uiverse-input px-2"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSigningIn}
                  className="uiverse-button-submit"
                >
                  {isSigningIn ? (
                    <span className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <span>{language === 'ku' ? 'چوونەژوورەوە (Sign In)' : 'Sign In'}</span>
                  )}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

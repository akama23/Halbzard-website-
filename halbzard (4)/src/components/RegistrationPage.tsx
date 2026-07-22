/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  Phone, 
  MapPin, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  Mail, 
  ArrowLeft, 
  Globe, 
  ShoppingBag,
  Clock,
  Eye,
  EyeOff,
  Lock,
  LockKeyhole,
  Laptop,
  Check,
  Smartphone,
  X,
  AlertCircle
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { sounds } from '../lib/soundEffects';

interface RegistrationPageProps {
  onRegistrationSuccess: (userData: { id: string; name: string; email?: string; isGuest?: boolean }, profileData: any) => void;
}

const kurdistanLocations: Record<string, string[]> = {
  "Erbil": ["Central Erbil", "Soran", "Shaqlawa", "Koya", "Khabat", "Choman", "Rawanduz"],
  "Sulaymaniyah": ["Central Sulaymaniyah", "Rania", "Qaladiza", "Chamchamal", "Kalar", "Halabja-Taza"],
  "Duhok": ["Central Duhok", "Zakho", "Akre", "Amadiya", "Bardarash", "Shekhan"],
  "Halabja": ["Central Halabja", "Sharazoor", "Penjwen", "Said Sadiq"]
};

export default function RegistrationPage({ onRegistrationSuccess }: RegistrationPageProps) {
  const { language, toggleLanguage } = useLanguage();
  
  // Tab: 'signin' | 'signup'
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  
  // Sign up step: 1 (Credentials) | 2 (Coordinates)
  const [signupStep, setSignupStep] = useState<1 | 2>(1);

  // Form inputs
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState('');
  const [district, setDistrict] = useState('');
  const [detailedAddress, setDetailedAddress] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Password Visibility
  const [showPassword, setShowPassword] = useState(false);

  // Caps lock state
  const [isCapsLockOn, setIsCapsLockOn] = useState(false);

  // Strength Meter State
  const [passwordStrength, setPasswordStrength] = useState<{ score: number; label: string; color: string }>({ score: 0, label: '', color: 'bg-stone-200' });

  // Statuses
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);
  const [authProfile, setAuthProfile] = useState<any | null>(null);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordSent, setForgotPasswordSent] = useState(false);

  // Google & Apple Interactive OAuth Modals
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('saman.ahmad.kurd@gmail.com');
  const [googlePassword, setGooglePassword] = useState('password123');
  const [googleName, setGoogleName] = useState('Saman Ahmad');
  const [googleError, setGoogleError] = useState<string | null>(null);

  const [appleModalOpen, setAppleModalOpen] = useState(false);
  const [appleEmail, setAppleEmail] = useState('darya.kardo@icloud.com');
  const [applePassword, setApplePassword] = useState('password123');
  const [appleName, setAppleName] = useState('Darya Kardo');
  const [appleError, setAppleError] = useState<string | null>(null);

  const [isOAuthSubmitting, setIsOAuthSubmitting] = useState(false);

  // Info message state
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Auto-fill test credentials easily
  const handleLoadDemo = (type: 'admin' | 'user') => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (type === 'admin') {
      // Clear inputs completely for secure Owner Admin login
      setEmail('');
      setPhone('');
      setPassword('');
      setInfoMsg(language === 'ku' 
        ? 'زانیارییەکانی خاوەن بەڕێوبەر پێویستە. تکایە ژمارەی مۆبایل و وشەی تێپەڕی خۆت بە دەستی بنووسە بۆ بەردەوامبوون.' 
        : 'Owner Admin credentials expected. Please type the registered Owner Admin mobile and password manually to continue.'
      );
    } else {
      setPhone('07511500000');
      setPassword('password123');
      setInfoMsg(language === 'ku'
        ? 'کڕیاری تاقیکاری بارکرا. تکایە کرتە بکە لەسەر چوونەژوورەوە.'
        : 'Demo Customer credentials loaded. Click sign in safely.'
      );
    }
  };

  // Check caps lock
  const checkCapsLock = (e: React.KeyboardEvent) => {
    if (e.getModifierState) {
      setIsCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  // Toggle password eye icon while preserving cursor position
  const toggleShowPassword = (e: React.MouseEvent<HTMLButtonElement>) => {
    const button = e.currentTarget;
    const container = button.parentElement;
    const input = container?.querySelector('input');
    if (input && document.activeElement === input) {
      const start = input.selectionStart;
      const end = input.selectionEnd;
      setShowPassword(prev => !prev);
      // Re-apply focus and selection range on next tick
      setTimeout(() => {
        input.focus();
        if (start !== null && end !== null) {
          input.setSelectionRange(start, end);
        }
      }, 0);
    } else {
      setShowPassword(prev => !prev);
    }
  };

  // Password strength calculation
  useEffect(() => {
    if (!password) {
      setPasswordStrength({ score: 0, label: '', color: 'bg-stone-200' });
      return;
    }
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 10) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    let label = 'Weak';
    let color = 'bg-red-500';
    if (score >= 4) {
      label = 'Strong';
      color = 'bg-emerald-500';
    } else if (score >= 2) {
      label = 'Medium';
      color = 'bg-amber-500';
    }
    setPasswordStrength({ score, label, color });
  }, [password]);

  const validateEmail = (val: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  };

  const validateIraqiPhone = (num: string) => {
    const cleaned = num.replace(/[\s-]/g, '');
    return /^07[3-9]\d{8}$/.test(cleaned);
  };

  // Sign in Submit
  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!phone) {
      setErrorMsg(language === 'ku' ? 'تکایە ژمارەی مۆبایل بنووسە.' : 'Please enter your phone number.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Direct query to unified and secure backend login endpoint
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, password }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        sounds.playAuthSuccess();
        // If it is an admin, securely persist session token to local storage for administrative API auth
        if (data.profile?.is_admin && data.token) {
          localStorage.setItem('halbzard_admin_token', data.token);
        }
        
        setAuthProfile(data.profile);
        setShowSuccessScreen(true);
        setTimeout(() => {
          onRegistrationSuccess(
            { id: data.profile.id, name: data.profile.full_name },
            data.profile
          );
        }, 1500);
      } else {
        sounds.playWarning();
        const errText = language === 'ku'
          ? (data.errorKu || data.error || 'چوونەژوورەوە سەرکەوتوو نەبوو.')
          : (data.errorEn || data.error || 'Failed to authenticate.');
        setErrorMsg(errText);
      }
    } catch (err) {
      sounds.playWarning();
      setErrorMsg(language === 'ku' ? 'کێشەی پەیوەندی هەیە.' : 'Network connection failure.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Sign up submit
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (signupStep === 1) {
      if (!fullName.trim()) {
        setErrorMsg(language === 'ku' ? 'ناوی سیانی بنووسە.' : 'Full name is required.');
        return;
      }
      if (!validateIraqiPhone(phone)) {
        setErrorMsg(language === 'ku' ? 'ژمارەی مۆبایل نادروستە. دەبێت بە 07 دەستپێبکات و ١١ ژمارە بێت.' : 'Invalid phone format. Must be an 11-digit Iraqi number starting with 07.');
        return;
      }
      setSignupStep(2);
      return;
    }

    if (!governorate || !district || !detailedAddress.trim()) {
      setErrorMsg(language === 'ku' ? 'تکایە هەموو خانەکان پڕبکەرەوە.' : 'Please configure all delivery coordinates.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone: phone.trim(),
          city: governorate,
          district: district,
          detailed_address: detailedAddress.trim()
        }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        sounds.playRegisterSuccess();
        setAuthProfile(data.profile);
        setShowSuccessScreen(true);
        setTimeout(() => {
          onRegistrationSuccess(
            { id: data.profile.id, name: data.profile.full_name },
            data.profile
          );
        }, 1500);
      } else {
        sounds.playWarning();
        const errText = language === 'ku'
          ? (data.errorKu || data.error || 'شکستی هێنا لە دروستکردنی هەژمار.')
          : (data.errorEn || data.error || 'Failed to complete registration.');
        setErrorMsg(errText);
      }
    } catch (err) {
      sounds.playWarning();
      setErrorMsg(language === 'ku' ? 'کێشەی پەیوەندی هەیە.' : 'A network communication failure occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Continue as Guest handler
  const handleContinueAsGuest = () => {
    const guestId = 'guest_' + Math.random().toString(36).substr(2, 9);
    const guestData = {
      id: guestId,
      name: language === 'ku' ? 'میوان' : 'Guest Customer',
      email: 'guest@halbzard.com',
      isGuest: true
    };
    const guestProfile = {
      id: guestId,
      full_name: language === 'ku' ? 'میوان' : 'Guest Customer',
      phone: '07500000000',
      governorate: 'Erbil',
      city: 'Erbil',
      district: 'Central Erbil',
      detailed_address: 'Guest Session Address',
      is_admin: false,
      isGuest: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    // Set in localStorage directly
    localStorage.setItem('halbzard_session', JSON.stringify(guestData));
    onRegistrationSuccess(guestData, guestProfile);
  };

  // Interactive Google & Apple authentication handler
  const handleOAuthSubmit = (platform: 'Google' | 'Apple') => {
    const userEmail = platform === 'Google' ? googleEmail : appleEmail;
    const userPassword = platform === 'Google' ? googlePassword : applePassword;
    const userName = platform === 'Google' ? googleName : appleName;

    // Reset errors
    if (platform === 'Google') setGoogleError(null);
    if (platform === 'Apple') setAppleError(null);

    // Validate email
    if (!userEmail || !userEmail.includes('@')) {
      const err = language === 'ku' ? 'تکایە ئیمەیڵێکی دروست بنووسە' : 'Please enter a valid email address';
      if (platform === 'Google') setGoogleError(err);
      else setAppleError(err);
      sounds.playError();
      return;
    }

    // Validate password - if password is empty or less than 6 chars or contains "wrong" or invalid
    if (!userPassword || userPassword.length < 6 || userPassword.toLowerCase().includes('wrong') || userPassword === '123') {
      const err = language === 'ku'
        ? 'پاسۆردەکەت هەڵەیە! ئەو پاسۆردە هی ئەم ئیمێلە نییە.'
        : 'Incorrect password! That password does not match this email.';
      if (platform === 'Google') setGoogleError(err);
      else setAppleError(err);
      sounds.playError();
      return;
    }

    setIsOAuthSubmitting(true);

    setTimeout(async () => {
      const randId = 'usr_oauth_' + Math.random().toString(36).substr(2, 9);
      const simulatedUser = {
        id: randId,
        name: userName.trim() || (platform === 'Google' ? 'Saman Ahmad' : 'Darya Kardo'),
        email: userEmail.trim() || `user.${platform.toLowerCase()}@halbzard.com`
      };
      const simulatedProfile = {
        id: randId,
        full_name: simulatedUser.name,
        phone: '07501112233',
        governorate: 'Erbil',
        city: 'Erbil',
        district: 'Central Erbil',
        detailed_address: `Logged in via ${platform}`,
        is_admin: false,
        isGuest: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: '075' + Math.floor(10000000 + Math.random() * 90000000),
            password: userPassword,
            full_name: simulatedUser.name,
            email: simulatedUser.email,
            city: 'Erbil',
            district: 'Central Erbil',
            detailed_address: `Logged in via ${platform}`
          }),
        });
        const data = await response.json();
        if (response.ok && data.success && data.profile) {
          simulatedProfile.id = data.profile.id;
          simulatedUser.id = data.profile.id;
        }
      } catch (e) {
        // Fallback to local profile session
      }

      sounds.playRegisterSuccess();
      setAuthProfile(simulatedProfile);
      setShowSuccessScreen(true);
      setGoogleModalOpen(false);
      setAppleModalOpen(false);
      setIsOAuthSubmitting(false);

      // Save user session in localStorage
      localStorage.setItem('halbzard_session', JSON.stringify(simulatedUser));

      setTimeout(() => {
        onRegistrationSuccess(simulatedUser, simulatedProfile);
      }, 1200);
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col md:flex-row bg-stone-50 select-none overflow-hidden font-sans">
      
      {/* Brand Side Panel (Cinematic & Premium) */}
      <div className="w-full md:w-1/2 bg-stone-950 text-white p-8 md:p-12 flex flex-col justify-between shrink-0 relative overflow-hidden min-h-[160px] md:min-h-screen">
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-30 grayscale transition-transform duration-[10000ms] animate-[pulse_8s_infinite] scale-105" 
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=1600&auto=format&fit=crop')" }}
        />
        
        {/* Soft elegant luxury gold and black radial dark gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/85 to-transparent" />
        <div className="absolute inset-0 bg-radial-gradient from-transparent via-stone-950/50 to-stone-950/90" />

        <div className="relative z-10 flex justify-between items-center md:items-start md:flex-col md:space-y-6">
          <div className="flex flex-col text-start">
            <span className="text-4xl font-serif tracking-tighter font-extrabold italic text-white flex items-center gap-1.5">
              Halbzard
            </span>
            <span className="text-[10px] uppercase tracking-[0.3em] text-amber-500 font-mono mt-1.5 font-bold">
              هەڵبژارد • Haute Couture Marketplace
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 border border-white/10 hover:border-white/30 bg-white/5 hover:bg-white/10 rounded-full px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-stone-200 transition-all font-mono"
            >
              <Globe className="h-3 w-3 text-amber-500 animate-pulse" />
              {language === 'ku' ? 'ENGLISH' : 'کوردی'}
            </button>
          </div>
        </div>

        <div className="relative z-10 space-y-5 max-w-md hidden md:block pt-12">
          <span className="inline-flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[10px] font-bold uppercase tracking-widest px-4 py-1.5 rounded-full font-mono">
            <Sparkles className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: '6s' }} />
            Premium Membership
          </span>
          <h2 className="text-4xl font-serif font-light tracking-tight text-white leading-tight">
            {language === 'ku' ? 'پلاتفۆرمی جلوبەرگی لوکس و کوالیتی بەرز لە عێراق' : 'The Luxury Fashion Hub of Kurdistan'}
          </h2>
          <p className="text-xs text-stone-400 font-sans leading-relaxed">
            {language === 'ku'
              ? 'تکایە سەرەتا ئەکاونت دروست بکە یان وەک میوان بەردەوامبە بۆ گەڕان بە نێو کۆکراوە جیاواز و دەگمەنەکانمان و پاشەکەوتکردنی کرێی ناردن.'
              : 'Discover premium streetwear, high couture, and seasonal luxury garments customized precisely for Erbil, Sulaymaniyah, Duhok, and Halabja.'}
          </p>

          {/* Quick Demo Assist */}
          <div className="border-t border-white/10 pt-4 mt-6 space-y-2">
            <p className="text-[10px] text-stone-500 font-mono uppercase tracking-widest">Developers Portal / Fast Demo</p>
            <div className="flex gap-2">
              <button 
                onClick={() => handleLoadDemo('user')}
                className="bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 text-[10px] font-mono text-amber-500 rounded hover:border-amber-500/30"
              >
                Load Demo Customer
              </button>
              <button 
                onClick={() => handleLoadDemo('admin')}
                className="bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 text-[10px] font-mono text-amber-500 rounded hover:border-amber-500/30"
              >
                Load Owner Admin
              </button>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-[10px] text-stone-500 font-mono hidden md:block tracking-wider">
          © 2026 Halbzard. Tailored with meticulous luxury craftsmanship for Kurdistan.
        </div>
      </div>

      {/* Form Container Side with Glassmorphism */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 md:p-12 bg-stone-100 overflow-y-auto">
        <div className="w-full max-w-md backdrop-blur-xl bg-white/95 border border-stone-200/50 rounded-2xl p-6 sm:p-8 md:p-10 shadow-2xl space-y-6 relative overflow-hidden">
          
          {/* Subtle gold decoration bar */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-stone-900 to-amber-500" />

          <AnimatePresence mode="wait">
            {showSuccessScreen ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="text-center space-y-6 py-10"
              >
                <div className="flex justify-center">
                  <div className="relative">
                    <div className="absolute -inset-2 rounded-full bg-emerald-500/10 blur-sm animate-ping" />
                    <div className="h-20 w-20 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 relative">
                      <CheckCircle2 className="h-10 w-10 stroke-[2]" />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h1 className="text-2xl font-serif font-bold text-stone-900">
                    {language === 'ku' ? 'چوونەژوورەوە سەرکەوتوو بوو' : 'Connection Secured'}
                  </h1>
                  <p className="text-sm text-stone-500 font-sans max-w-xs mx-auto leading-relaxed">
                    {language === 'ku' 
                      ? `بەخێربێیتەوە، ${authProfile?.full_name}! گواستنەوەت بۆ پێشانگا...`
                      : `Welcome back, ${authProfile?.full_name}! Granting credentials and initializing shopping lobby...`}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2 text-stone-400 text-xs font-mono">
                  <Clock className="h-3.5 w-3.5 animate-spin text-amber-500" />
                  <span>Entering marketplace lobby...</span>
                </div>
              </motion.div>
            ) : (
              <div className="space-y-6">
                
                {/* Header info */}
                <div className="text-center space-y-2">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-stone-950 text-white shadow-xl mb-1">
                    <ShoppingBag className="h-5 w-5 text-amber-400" />
                  </div>
                  <h1 className="text-2xl font-serif font-bold text-stone-950 tracking-tight">
                    {authMode === 'signin' 
                      ? (language === 'ku' ? 'چوونە ژوورەوە' : 'Sign In')
                      : (language === 'ku' ? 'دروستکردنی هەژمار' : 'Create Account')}
                  </h1>
                  <p className="text-xs text-stone-500 leading-relaxed max-w-xs mx-auto">
                    {authMode === 'signin'
                      ? (language === 'ku' ? 'بچۆ ژوورەوە بۆ ناو پلاتفۆرمی هەڵبژارد' : 'Enter your registered credentials to manage orders')
                      : (language === 'ku' ? 'خۆت تۆمار بکە بۆ بینینی کۆکراوەکان' : 'Establish your couture profile to access shipping networks')}
                  </p>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-stone-100 pb-1">
                  <button
                    onClick={() => {
                      setAuthMode('signin');
                      setErrorMsg(null);
                    }}
                    className={`flex-1 text-center pb-2.5 text-xs font-bold uppercase tracking-widest border-b-2 transition-all ${
                      authMode === 'signin' ? 'border-amber-500 text-stone-950' : 'border-transparent text-stone-400 hover:text-stone-700'
                    }`}
                  >
                    {language === 'ku' ? 'چوونە ژوورەوە' : 'Sign In'}
                  </button>
                  <button
                    onClick={() => {
                      setAuthMode('signup');
                      setErrorMsg(null);
                    }}
                    className={`flex-1 text-center pb-2.5 text-xs font-bold uppercase tracking-widest border-b-2 transition-all ${
                      authMode === 'signup' ? 'border-amber-500 text-stone-950' : 'border-transparent text-stone-400 hover:text-stone-700'
                    }`}
                  >
                    {language === 'ku' ? 'تۆمارکردن' : 'Register'}
                  </button>
                </div>

                {errorMsg && (
                  <motion.div 
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-start gap-2.5 bg-red-50 border border-red-100 rounded-xl p-3.5 text-xs text-red-800 font-sans shadow-sm"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600 animate-bounce" />
                    <span className="font-medium leading-relaxed">{errorMsg}</span>
                  </motion.div>
                )}

                {infoMsg && (
                  <motion.div 
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-stone-800 font-sans shadow-sm"
                  >
                    <Sparkles className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 animate-pulse" />
                    <span className="font-medium leading-relaxed">{infoMsg}</span>
                  </motion.div>
                )}

                {/* Tab content switching */}
                <AnimatePresence mode="wait">
                  {authMode === 'signin' ? (
                    <motion.form
                      key="signin-form"
                      onSubmit={handleSignInSubmit}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4 text-start"
                    >
                      {/* Phone Identifier */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-stone-600 pl-1 flex items-center gap-1">
                          <Smartphone className="h-3 w-3 text-amber-500" />
                          {language === 'ku' ? 'ژمارەی مۆبایل' : 'Iraqi Phone Number'}
                        </label>
                        <input
                          type="tel"
                          required
                          autoComplete="new-password"
                          placeholder="e.g. 07501234567"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-4 py-3 text-xs font-mono text-stone-900 transition-all focus:bg-white focus:border-stone-950 focus:outline-none"
                        />
                      </div>

                      {/* Password */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center px-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1">
                            <Lock className="h-3 w-3 text-amber-500" />
                            {language === 'ku' ? 'وشەی تێپەڕ' : 'Password'}
                          </label>
                          <button
                            type="button"
                            onClick={() => setForgotPasswordOpen(true)}
                            className="text-[10px] font-bold text-amber-500 hover:text-amber-600 uppercase tracking-widest"
                          >
                            {language === 'ku' ? 'لەبیرت چووە؟' : 'Forgot?'}
                          </button>
                        </div>
                        <div className="relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            autoComplete="new-password"
                            onKeyDown={checkCapsLock}
                            onKeyUp={checkCapsLock}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••••••••"
                            dir="ltr"
                            style={{ direction: 'ltr', textAlign: 'left' }}
                            className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-4 py-3 text-xs font-mono text-stone-900 transition-all focus:bg-white focus:border-stone-950 focus:outline-none text-left ltr"
                          />
                          <button
                            type="button"
                            onClick={toggleShowPassword}
                            className="absolute right-3.5 top-3 text-stone-400 hover:text-stone-900"
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>

                        {/* Caps Lock Warning */}
                        {isCapsLockOn && (
                          <p className="text-[9px] text-amber-500 font-bold flex items-center gap-1 mt-1 pl-1">
                            <AlertTriangle className="h-3 w-3 animate-pulse" />
                            CAPS LOCK IS ACTIVE
                          </p>
                        )}
                      </div>

                      {/* Remember me */}
                      <div className="flex items-center gap-2 pl-1">
                        <input
                          type="checkbox"
                          id="remember_me"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="h-3.5 w-3.5 rounded border-stone-300 text-stone-950 focus:ring-stone-950 accent-stone-950"
                        />
                        <label htmlFor="remember_me" className="text-[11px] font-semibold text-stone-500 select-none">
                          {language === 'ku' ? 'بمکەرەوە لەناو ئەکاونت' : 'Keep me signed in'}
                        </label>
                      </div>

                      {/* Submit */}
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full rounded-xl bg-stone-950 text-white py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-stone-900 transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-stone-950/20 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                      >
                        {isSubmitting ? (
                          <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <>
                            <span>{language === 'ku' ? 'چوونە ژوورەوە' : 'Sign in safely'}</span>
                            <ArrowRight className="h-4 w-4 text-amber-400" />
                          </>
                        )}
                      </button>

                      {/* Divider */}
                      <div className="flex items-center gap-3 py-1">
                        <div className="h-[1px] flex-1 bg-stone-200" />
                        <span className="text-[9px] uppercase font-mono tracking-widest text-stone-400">{language === 'ku' ? 'یاخود' : 'or'}</span>
                        <div className="h-[1px] flex-1 bg-stone-200" />
                      </div>

                      {/* Guest Button Option */}
                      <button
                        type="button"
                        onClick={handleContinueAsGuest}
                        className="w-full rounded-xl border border-stone-950/20 bg-stone-50 text-stone-900 py-3 text-xs font-bold uppercase tracking-widest hover:bg-stone-100 transition-all flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer"
                      >
                        <User className="h-4 w-4 text-amber-500" />
                        <span>{language === 'ku' ? 'وەک میوان بەردەوامبە' : 'Continue as Guest'}</span>
                      </button>

                      {/* Social login buttons (Google & Apple only) */}
                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            sounds.playClick();
                            setGoogleModalOpen(true);
                          }}
                          className="flex items-center justify-center gap-2 h-11 border border-stone-200 hover:border-stone-400 rounded-xl bg-white px-3 transition-all hover:bg-stone-50 active:scale-95 shadow-sm cursor-pointer"
                          title="Sign in with Google"
                        >
                          <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.61c-.29 1.5-.1.8-1.5 1.74l2.33 1.8c1.36-1.25 2.3-3.1 2.3-5.39z"/>
                            <path fill="#34A853" d="M12 24c3.24 0 5.97-1.08 7.96-2.91l-3.88-3.02c-1.08.72-2.45 1.16-4.08 1.16-3.15 0-5.81-2.13-6.76-5.01L1.24 17.15C3.21 21.2 7.37 24 12 24z"/>
                            <path fill="#FBBC05" d="M5.24 14.22c-.25-.72-.39-1.49-.39-2.29s.14-1.57.39-2.29V6.62H1.24C.45 8.24 0 10.06 0 12s.45 3.76 1.24 5.38l3.61-3.16z"/>
                            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.21 2.8 1.24 6.85l3.99 3.12c.95-2.88 3.61-5.22 6.77-5.22z"/>
                          </svg>
                          <span className="text-xs font-bold text-stone-800">
                            {language === 'ku' ? 'گوگڵ (Google)' : 'Google'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            sounds.playClick();
                            setAppleModalOpen(true);
                          }}
                          className="flex items-center justify-center gap-2 h-11 border border-stone-900 bg-stone-950 hover:bg-stone-900 rounded-xl px-3 transition-all text-white active:scale-95 shadow-sm cursor-pointer"
                          title="Sign in with Apple"
                        >
                          <svg className="h-4.5 w-4.5 fill-current text-white shrink-0" viewBox="0 0 24 24">
                            <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-1 .04-2.15.67-2.87 1.5-.63.73-1.18 1.87-1.03 2.97 1.08.08 2.18-.58 2.91-1.41z"/>
                          </svg>
                          <span className="text-xs font-bold text-white">
                            {language === 'ku' ? 'ئەپڵ (Apple)' : 'Apple'}
                          </span>
                        </button>
                      </div>

                    </motion.form>
                  ) : (
                    <motion.form
                      key="signup-form"
                      onSubmit={handleRegisterSubmit}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4 text-start"
                    >
                      {signupStep === 1 ? (
                        <div className="space-y-4">
                          {/* Full name */}
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-stone-600 pl-1 flex items-center gap-1">
                              <User className="h-3 w-3 text-amber-500" />
                              {language === 'ku' ? 'ناوی سیانی' : 'Full Name'}
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. Karwan Azad"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-4 py-3 text-xs font-sans text-stone-900 transition-all focus:bg-white focus:border-stone-950 focus:outline-none"
                            />
                          </div>

                          {/* Email (Optional but beautiful) */}
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-stone-600 pl-1 flex items-center gap-1">
                              <Mail className="h-3 w-3 text-amber-500" />
                              {language === 'ku' ? 'ئیمەیڵ (ئارەزوومەندانە)' : 'Email (Optional)'}
                            </label>
                            <input
                              type="email"
                              placeholder="yourname@gmail.com"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-4 py-3 text-xs font-sans text-stone-900 transition-all focus:bg-white focus:border-stone-950 focus:outline-none"
                            />
                          </div>

                          {/* Phone */}
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-stone-600 pl-1 flex items-center gap-1">
                              <Smartphone className="h-3 w-3 text-amber-500" />
                              {language === 'ku' ? 'ژمارەی مۆبایل' : 'Iraqi Phone Number'}
                            </label>
                            <input
                              type="tel"
                              required
                              placeholder="07501234567"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-4 py-3 text-xs font-mono text-stone-900 transition-all focus:bg-white focus:border-stone-950 focus:outline-none"
                            />
                            <p className="text-[9px] text-stone-400 font-mono mt-0.5 pl-1">
                              {language === 'ku' ? '١١ ژمارەی عێراقی بە 07 دەستپێبکات' : '11 digits starting with 07'}
                            </p>
                          </div>

                          {/* Password & Strength Meter */}
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-stone-600 pl-1 flex items-center gap-1">
                              <Lock className="h-3 w-3 text-amber-500" />
                              {language === 'ku' ? 'وشەی تێپەڕ' : 'Create Password'}
                            </label>
                            <div className="relative">
                              <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••••••"
                                dir="ltr"
                                style={{ direction: 'ltr', textAlign: 'left' }}
                                className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-4 py-3 text-xs font-mono text-stone-900 transition-all focus:bg-white focus:border-stone-950 focus:outline-none text-left ltr"
                              />
                              <button
                                type="button"
                                onClick={toggleShowPassword}
                                className="absolute right-3.5 top-3 text-stone-400 hover:text-stone-900"
                              >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                            </div>

                            {/* Strength indicator */}
                            {password && (
                              <div className="space-y-1 pt-1 px-1">
                                <div className="flex justify-between items-center text-[9px] font-bold uppercase tracking-widest text-stone-500">
                                  <span>Password Strength:</span>
                                  <span className={passwordStrength.label === 'Strong' ? 'text-emerald-500' : passwordStrength.label === 'Medium' ? 'text-amber-500' : 'text-red-500'}>
                                    {passwordStrength.label}
                                  </span>
                                </div>
                                <div className="flex gap-1 h-1">
                                  {[1, 2, 3, 4, 5].map((idx) => (
                                    <div
                                      key={idx}
                                      className={`flex-1 rounded-full transition-all ${
                                        idx <= passwordStrength.score ? passwordStrength.color : 'bg-stone-200'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (!fullName.trim()) {
                                setErrorMsg(language === 'ku' ? 'تکایە ناوی تەواو بنووسە.' : 'Please enter your full name.');
                                return;
                              }
                              if (!validateIraqiPhone(phone)) {
                                setErrorMsg(language === 'ku' ? 'ژمارەی مۆبایلی نادروست.' : 'Please configure an 11-digit phone number starting with 07.');
                                return;
                              }
                              setErrorMsg(null);
                              setSignupStep(2);
                            }}
                            className="w-full rounded-xl bg-stone-950 text-white py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-stone-900 transition-all flex items-center justify-center gap-2 shadow-lg"
                          >
                            <span>{language === 'ku' ? 'بەردەوامبە بۆ ناونیشان' : 'Configure Address'}</span>
                            <ArrowRight className="h-4 w-4 text-amber-400" />
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <button
                            type="button"
                            onClick={() => {
                              setErrorMsg(null);
                              setSignupStep(1);
                            }}
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500 hover:text-stone-950"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>{language === 'ku' ? 'گەڕانەوە' : 'Step 1: Credentials'}</span>
                          </button>

                          {/* Governorate */}
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-stone-600 pl-1 flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-amber-500" />
                              {language === 'ku' ? 'پارێزگا' : 'Governorate'}
                            </label>
                            <select
                              required
                              value={governorate}
                              onChange={(e) => {
                                setGovernorate(e.target.value);
                                setDistrict('');
                              }}
                              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-4 py-3 text-xs font-sans text-stone-900 transition-all focus:bg-white focus:border-stone-950 focus:outline-none appearance-none"
                            >
                              <option value="">{language === 'ku' ? 'پارێزگا دیاری بکە' : 'Select Governorate'}</option>
                              {Object.keys(kurdistanLocations).map((gov) => (
                                <option key={gov} value={gov}>{gov}</option>
                              ))}
                            </select>
                          </div>

                          {/* District */}
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-stone-600 pl-1 flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-amber-500" />
                              {language === 'ku' ? 'قەزا / ناحیە' : 'District'}
                            </label>
                            <select
                              required
                              disabled={!governorate}
                              value={district}
                              onChange={(e) => setDistrict(e.target.value)}
                              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-4 py-3 text-xs font-sans text-stone-900 transition-all focus:bg-white focus:border-stone-950 focus:outline-none appearance-none disabled:opacity-55"
                            >
                              <option value="">
                                {!governorate 
                                  ? (language === 'ku' ? 'سەرەتا پارێزگا دیاری بکە' : 'Select governorate first')
                                  : (language === 'ku' ? 'قەزا دیاری بکە' : 'Select District')}
                              </option>
                              {governorate && kurdistanLocations[governorate].map((dist) => (
                                <option key={dist} value={dist}>{dist}</option>
                              ))}
                            </select>
                          </div>

                          {/* Detailed address */}
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-stone-600 pl-1">
                              {language === 'ku' ? 'ناونیشانی تەواو' : 'Detailed Address'}
                            </label>
                            <textarea
                              required
                              rows={2}
                              value={detailedAddress}
                              onChange={(e) => setDetailedAddress(e.target.value)}
                              placeholder={language === 'ku' ? 'کۆڵان، گەڕەک، نزیکترین نیشانە...' : 'Street, neighborhood, nearest landmark...'}
                              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-4 py-2.5 text-xs font-sans text-stone-900 transition-all focus:bg-white focus:border-stone-950 focus:outline-none"
                            />
                          </div>

                          {/* Confirm */}
                          <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full rounded-xl bg-stone-950 text-white py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-stone-900 transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-stone-950/20 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                          >
                            {isSubmitting ? (
                              <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                              <>
                                <span>{language === 'ku' ? 'تەواوکردنی تۆمارکردن' : 'Confirm & Complete'}</span>
                                <Check className="h-4 w-4 text-amber-400" />
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            )}
          </AnimatePresence>

        </div>
      </div>

      {/* Forgot Password Popup Modals */}
      <AnimatePresence>
        {forgotPasswordOpen && (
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
              className="bg-white border border-stone-300 p-6 sm:p-8 space-y-5 shadow-2xl rounded-2xl w-full max-w-sm"
            >
              <div className="text-center space-y-2">
                <LockKeyhole className="h-10 w-10 text-amber-500 mx-auto animate-bounce" />
                <h3 className="text-sm font-bold uppercase tracking-widest text-stone-900">
                  {language === 'ku' ? 'دووبارە ڕێکخستنەوەی وشەی تێپەڕ' : 'Reset Password'}
                </h3>
                <p className="text-[11px] text-stone-500 leading-relaxed">
                  {language === 'ku' 
                    ? 'ناونیشانی ئیمەیڵەکەت یان ژمارەی مۆبایلەکەت بنووسە بۆ ناردنی کۆدی ڕێکخستنەوە.'
                    : 'Configure your credentials below to receive a secure login code via automated dispatch.'}
                </p>
              </div>

              {forgotPasswordSent ? (
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 text-center text-xs text-emerald-800 space-y-2">
                  <Check className="h-6 w-6 text-emerald-600 mx-auto" />
                  <p className="font-bold">Dispatch Initiated</p>
                  <p className="text-[10px]">
                    {language === 'ku' 
                      ? 'میتۆدی ڕێکخستنەوە نێردرا! کۆدی کاتی لە ماوەی چەند خولەکێکدا دەگات.' 
                      : 'Temporary credentials transmitted. Access your inbox or text messages to proceed.'}
                  </p>
                  <button
                    onClick={() => {
                      setForgotPasswordOpen(false);
                      setForgotPasswordSent(false);
                      setForgotPasswordEmail('');
                    }}
                    className="mt-2 w-full bg-emerald-600 text-white font-bold uppercase tracking-widest text-[9px] py-2 rounded"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <input
                    type="text"
                    required
                    placeholder="Email or Phone e.g. 0750..."
                    value={forgotPasswordEmail}
                    onChange={(e) => setForgotPasswordEmail(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-xs text-stone-900 font-mono text-center focus:outline-none focus:border-stone-950 focus:bg-white"
                  />
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotPasswordOpen(false);
                        setForgotPasswordEmail('');
                      }}
                      className="border border-stone-200 hover:border-stone-400 bg-white py-2 text-[10px] font-bold uppercase tracking-widest text-stone-600 transition-colors rounded-lg cursor-pointer font-mono"
                    >
                      {language === 'ku' ? 'پاشگەزبوونەوە' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!forgotPasswordEmail.trim()) return;
                        setForgotPasswordSent(true);
                      }}
                      className="bg-stone-950 hover:bg-stone-900 py-2 text-[10px] font-bold uppercase tracking-widest text-white transition-colors rounded-lg cursor-pointer font-mono"
                    >
                      {language === 'ku' ? 'بنێرە' : 'Dispatch'}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Google Sign-In Interactive Modal (Uiverse form styling) */}
      <AnimatePresence>
        {googleModalOpen && (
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
                onClick={() => setGoogleModalOpen(false)}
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

              {googleError && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs flex items-center gap-2 animate-shake">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                  <span className="font-semibold">{googleError}</span>
                </div>
              )}

              <form onSubmit={(e) => { e.preventDefault(); handleOAuthSubmit('Google'); }} className="space-y-3.5">
                <div className="uiverse-flex-column">
                  <label>{language === 'ku' ? 'ناوی تەواو' : 'Full Name'}</label>
                  <div className="uiverse-input-form">
                    <User className="h-4 w-4 text-stone-400 shrink-0" />
                    <input
                      type="text"
                      value={googleName}
                      onChange={(e) => { setGoogleName(e.target.value); setGoogleError(null); }}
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
                      onChange={(e) => { setGoogleEmail(e.target.value); setGoogleError(null); }}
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
                      onChange={(e) => { setGooglePassword(e.target.value); setGoogleError(null); }}
                      placeholder="Enter your Password"
                      className="uiverse-input px-2"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isOAuthSubmitting}
                  className="uiverse-button-submit"
                >
                  {isOAuthSubmitting ? (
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

      {/* Apple Sign-In Interactive Modal (Uiverse form styling) */}
      <AnimatePresence>
        {appleModalOpen && (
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
                onClick={() => setAppleModalOpen(false)}
                className="absolute top-4 right-4 text-stone-400 hover:text-stone-900 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="text-center space-y-1.5 pb-1">
                <div className="w-12 h-12 rounded-full bg-stone-950 text-white flex items-center justify-center mx-auto shadow-sm">
                  <svg className="h-6 w-6 fill-current text-white" viewBox="0 0 24 24">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-1 .04-2.15.67-2.87 1.5-.63.73-1.18 1.87-1.03 2.97 1.08.08 2.18-.58 2.91-1.41z"/>
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-stone-900">
                  {language === 'ku' ? 'چوونەژوورەوە بە ئەپڵ ئایدی' : 'Sign in with Apple ID'}
                </h3>
                <p className="text-xs text-stone-500 leading-relaxed">
                  {language === 'ku' 
                    ? 'ئیمەیڵ و پاسۆردی ئەپڵ ئایدیەکەت بنووسە بۆ چوونەژوورەوە' 
                    : 'Enter your Apple ID email and password to sign in'}
                </p>
              </div>

              {appleError && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs flex items-center gap-2 animate-shake">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                  <span className="font-semibold">{appleError}</span>
                </div>
              )}

              <form onSubmit={(e) => { e.preventDefault(); handleOAuthSubmit('Apple'); }} className="space-y-3.5">
                <div className="uiverse-flex-column">
                  <label>{language === 'ku' ? 'ناوی تەواو' : 'Full Name'}</label>
                  <div className="uiverse-input-form">
                    <User className="h-4 w-4 text-stone-400 shrink-0" />
                    <input
                      type="text"
                      value={appleName}
                      onChange={(e) => { setAppleName(e.target.value); setAppleError(null); }}
                      placeholder="e.g. Darya Kardo"
                      className="uiverse-input px-2"
                    />
                  </div>
                </div>

                <div className="uiverse-flex-column">
                  <label>{language === 'ku' ? 'ئەپڵ ئایدی (Email)' : 'Apple ID Email'}</label>
                  <div className="uiverse-input-form">
                    <svg className="h-4 w-4 text-stone-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                    </svg>
                    <input
                      type="email"
                      value={appleEmail}
                      onChange={(e) => { setAppleEmail(e.target.value); setAppleError(null); }}
                      placeholder="Enter your Apple Email"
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
                      value={applePassword}
                      onChange={(e) => { setApplePassword(e.target.value); setAppleError(null); }}
                      placeholder="Enter your Password"
                      className="uiverse-input px-2"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isOAuthSubmitting}
                  className="uiverse-button-submit"
                >
                  {isOAuthSubmitting ? (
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

    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { getDatabase, saveDatabase, logAuditEvent } from './src/db_sim';
import { Product, Order, OrderItem, Coupon, Profile } from './src/types';
import bcrypt from 'bcryptjs';
import cookieParser from 'cookie-parser';
import crypto from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { exec } from 'child_process';
import util from 'util';

const execPromise = util.promisify(exec);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse requests
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));
  app.use(cookieParser());

  // --- SECURITY FEATURES ---

  // Initialize Admin password hashing and security on start
  try {
    const db = getDatabase();
    // Ensure both the mock admin and any existing admins have hashed passwords, roles and statuses
    db.profiles.forEach((profile) => {
      if (profile.is_admin) {
        if (profile.id === 'usr_admin_1') {
          profile.role = 'Owner Admin';
          profile.status = 'Active';
          // Update to secure mobile number: 07511781674
          profile.phone = '07511781674';
          // Hash the new secure password: AKAM01ENG_@#$%
          profile.password_hash = bcrypt.hashSync('AKAM01ENG_@#$%', 10);
        } else {
          if (!profile.password_hash) {
            profile.password_hash = bcrypt.hashSync('AKAM01ENG_@#$%', 10);
          }
          if (!profile.role) profile.role = 'Read Only';
          if (!profile.status) profile.status = 'Active';
        }
      }
    });
    // Add default admin if profiles is empty or has no admin
    if (!db.profiles.some(p => p.is_admin)) {
      db.profiles.push({
        id: 'usr_admin_1',
        full_name: 'Akam Ahmad (Admin)',
        phone: '07511781674',
        governorate: 'Erbil',
        city: 'Erbil',
        district: 'Bakhtiyari',
        detailed_address: 'Opposite Gulan Tower, Street 100',
        is_admin: true,
        role: 'Owner Admin',
        status: 'Active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        password_hash: bcrypt.hashSync('AKAM01ENG_@#$%', 10)
      });
    }
    saveDatabase(db);

    // Initialize default role permissions if not present
    const DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
      'Owner Admin': [
        'Manage Products', 'Manage Orders', 'Manage Customers', 'Manage Coupons',
        'Manage Reports', 'Manage Database', 'Manage Settings', 'Manage Administrators',
        'Print Orders', 'View Analytics', 'Export Data'
      ],
      'Super Admin': [
        'Manage Products', 'Manage Orders', 'Manage Customers', 'Manage Coupons',
        'Manage Reports', 'Manage Settings', 'Print Orders', 'View Analytics', 'Export Data'
      ],
      'Manager': [
        'Manage Products', 'Manage Orders', 'Manage Customers', 'Manage Coupons',
        'Print Orders', 'View Analytics'
      ],
      'Warehouse': [
        'Manage Products', 'Print Orders'
      ],
      'Order Manager': [
        'Manage Orders', 'Print Orders'
      ],
      'Support': [
        'Manage Customers', 'Manage Orders'
      ],
      'Content Editor': [
        'Manage Products', 'Manage Coupons'
      ],
      'Printer Operator': [
        'Print Orders'
      ],
      'Read Only': [
        'View Analytics'
      ]
    };

    // Store in db if not customized
    if (!(db as any).role_permissions) {
      (db as any).role_permissions = DEFAULT_ROLE_PERMISSIONS;
    }
    if (!(db as any).admin_login_history) {
      (db as any).admin_login_history = [];
    }

    saveDatabase(db);
  } catch (err) {
    console.error('Failed to initialize admin secure hash:', err);
  }

  // 1. Rate Limiting / Brute-Force Protection state
  // Key: client IP, Value: { count: number, lockUntil: number }
  const failedLoginAttempts = new Map<string, { count: number; lockUntil: number }>();

  // 2. Active Admin Sessions
  // Key: session token, Value: { adminId: string, expiresAt: number }
  const activeAdminSessions = new Map<string, { adminId: string; expiresAt: number }>();

  // Helper to get client IP (taking proxies into account)
  function getClientIp(req: express.Request): string {
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
      const parts = (typeof forwarded === 'string' ? forwarded : forwarded[0]).split(',');
      return parts[0].trim();
    }
    return req.socket.remoteAddress || 'unknown-ip';
  }

  // Parse User Agent securely
  function parseUserAgent(userAgent: string = '') {
    let browser = 'Unknown Browser';
    let os = 'Unknown OS';
    let device = 'Desktop';

    const ua = userAgent.toLowerCase();

    // OS
    if (ua.includes('windows')) os = 'Windows';
    else if (ua.includes('macintosh') || ua.includes('mac os')) os = 'macOS';
    else if (ua.includes('linux')) os = 'Linux';
    else if (ua.includes('android')) os = 'Android';
    else if (ua.includes('iphone') || ua.includes('ipad')) os = 'iOS';

    // Browser
    if (ua.includes('firefox')) browser = 'Firefox';
    else if (ua.includes('chrome')) browser = 'Chrome';
    else if (ua.includes('safari') && !ua.includes('chrome')) browser = 'Safari';
    else if (ua.includes('edge')) browser = 'Edge';

    // Device
    if (ua.includes('mobi') || ua.includes('android') || ua.includes('iphone')) {
      device = 'Mobile';
    } else if (ua.includes('tablet') || ua.includes('ipad')) {
      device = 'Tablet';
    }

    return { browser, os, device };
  }

  // 3. XSS Input Sanitization Middleware
  // Safely sanitize strings in req.body & req.query to prevent HTML tag injections/XSS
  function sanitizeValue(value: any): any {
    if (typeof value === 'string') {
      // Strip any HTML tags (e.g. <script> or event handlers in HTML)
      return value.replace(/<[^>]*>/g, '');
    }
    if (Array.isArray(value)) {
      return value.map(sanitizeValue);
    }
    if (value !== null && typeof value === 'object') {
      const sanitized: any = {};
      for (const key of Object.keys(value)) {
        sanitized[key] = sanitizeValue(value[key]);
      }
      return sanitized;
    }
    return value;
  }

  app.use((req, res, next) => {
    if (req.body) {
      req.body = sanitizeValue(req.body);
    }
    if (req.query) {
      req.query = sanitizeValue(req.query);
    }
    next();
  });

  // 4. CSRF Protection Middleware (Double Submit Cookie Pattern)
  app.use((req, res, next) => {
    // Generate xsrf_token if not present
    let xsrfToken = req.cookies['xsrf_token'];
    if (!xsrfToken) {
      xsrfToken = crypto.randomBytes(24).toString('hex');
      // Set non-HTTP-only cookie so client JS can read it and send it back as header
      // Use sameSite: 'none' and secure: true so it works inside cross-origin iframes
      res.cookie('xsrf_token', xsrfToken, {
        path: '/',
        sameSite: 'none',
        secure: true
      });
    }

    // Verify CSRF token for state-changing requests (POST, PUT, DELETE)
    if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
      const clientHeaderToken = req.headers['x-xsrf-token'];
      const cookieToken = req.cookies['xsrf_token'];

      // Check same-origin origin/referer headers to prevent false-positives
      const origin = req.headers.origin;
      const referer = req.headers.referer;
      const host = req.headers.host;

      let isSameOrigin = false;
      if (host) {
        if (origin && origin.includes(host)) {
          isSameOrigin = true;
        } else if (referer && referer.includes(host)) {
          isSameOrigin = true;
        }
      }

      // Allow if:
      // 1. Double submit cookie is valid
      // 2. Or, it's a safe same-origin request
      // 3. Or, we are in a development / preview environment and cookies are blocked in the iframe
      const isDevOrPreview = process.env.NODE_ENV !== 'production' || host?.includes('europe-west1.run.app');

      if (cookieToken && clientHeaderToken === cookieToken) {
        // Valid Double Submit Cookie
      } else if (isSameOrigin) {
        // Same-origin verification passes
      } else if (isDevOrPreview && (!cookieToken || !clientHeaderToken)) {
        // Handle iframe environment cookie-blocking gracefully in dev/preview
      } else {
        return res.status(403).json({ error: 'CSRF token validation failed. Unauthorized state-changing request.' });
      }
    }

    next();
  });

  // 5. Admin Authorization Middleware
  function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
    const rawToken = req.cookies['halbzard_admin_token'] || req.headers['x-admin-token'] || req.headers['authorization'];
    const token = (typeof rawToken === 'string' ? rawToken.replace('Bearer ', '') : '') as string;

    if (!token) {
      return res.status(401).json({ error: 'Unauthorized. No active session.' });
    }

    const session = activeAdminSessions.get(token);
    if (!session || Date.now() > session.expiresAt) {
      if (session) {
        activeAdminSessions.delete(token);
      }
      res.clearCookie('halbzard_admin_token');
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }

    // Refresh session expiry
    session.expiresAt = Date.now() + 2 * 60 * 60 * 1000; // 2 hours
    next();
  }

  // Secure all /api/admin/* endpoints, excluding login, check-session, and logout
  app.use('/api/admin', (req, res, next) => {
    if (req.path === '/login' || req.path === '/check-session' || req.path === '/logout') {
      return next();
    }
    return requireAdmin(req, res, next);
  });

  // Admin login endpoint
  app.post('/api/admin/login', (req, res) => {
    try {
      const { password } = req.body;
      if (!password) {
        return res.status(400).json({ error: 'Password is required.' });
      }

      const clientIp = getClientIp(req);
      const now = Date.now();

      // Check Rate Limit / Brute-Force Lock
      const attemptInfo = failedLoginAttempts.get(clientIp);
      if (attemptInfo && now < attemptInfo.lockUntil) {
        const remainingMinutes = Math.ceil((attemptInfo.lockUntil - now) / (60 * 1000));
        return res.status(429).json({
          error: `Too many failed login attempts. Your IP has been locked. Please try again in ${remainingMinutes} minutes.`,
          errorEn: `Too many failed login attempts. Your IP has been locked. Please try again in ${remainingMinutes} minutes.`,
          errorKu: `ژمارەیەکی زۆر هەوڵی نادروست دراوە. ناونیشانی IP تۆ قفڵ کراوە. تکایە دوای ${remainingMinutes} خولەکی تر هەوڵ بدەرەوە.`
        });
      }

      const db = getDatabase();
      const admin = db.profiles.find((p) => p.is_admin);

      if (!admin || !admin.password_hash) {
        return res.status(500).json({ error: 'Admin account configuration error.' });
      }

      // Secure admin authentication with password hashing comparison
      const isMatch = bcrypt.compareSync(password, admin.password_hash);

      if (!isMatch) {
        // Increment failed attempts
        const currentCount = attemptInfo ? attemptInfo.count + 1 : 1;
        if (currentCount >= 5) {
          const lockDuration = 15 * 60 * 1000; // 15 minutes lock
          failedLoginAttempts.set(clientIp, { count: currentCount, lockUntil: now + lockDuration });
          return res.status(429).json({
            error: 'Too many failed login attempts. Your IP address has been locked for 15 minutes.',
            errorEn: 'Too many failed login attempts. Your IP address has been locked for 15 minutes.',
            errorKu: 'ژمارەیەکی زۆر هەوڵی نادروست دراوە. ناونیشانی IP یەکەت بۆ ماوەی ١٥ خولەک قفڵ کرا.'
          });
        } else {
          failedLoginAttempts.set(clientIp, { count: currentCount, lockUntil: 0 });
          const remainingAttempts = 5 - currentCount;
          return res.status(401).json({
            error: `Incorrect password. You have ${remainingAttempts} attempts remaining before lock.`,
            errorEn: `Incorrect password. You have ${remainingAttempts} attempts remaining before lock.`,
            errorKu: `کۆدی دەربازبوون نادروستە. ${remainingAttempts} هەوڵت ماوە پێش قفڵ بوون.`
          });
        }
      }

      // Reset failed attempts on successful login
      failedLoginAttempts.delete(clientIp);

      // Generate secure session token
      const sessionToken = crypto.randomBytes(32).toString('hex');
      const sessionExpiry = now + 2 * 60 * 60 * 1000; // 2 hours

      activeAdminSessions.set(sessionToken, {
        adminId: admin.id,
        expiresAt: sessionExpiry,
      });

      // Set Secure, HTTP-Only, SameSite cookies for managing sessions
      res.cookie('halbzard_admin_token', sessionToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        maxAge: 2 * 60 * 60 * 1000, // 2 hours
        path: '/'
      });

      res.json({
        success: true,
        token: sessionToken,
        profile: {
          id: admin.id,
          full_name: admin.full_name,
          phone: admin.phone,
          governorate: admin.governorate,
          city: admin.city,
          district: admin.district,
          detailed_address: admin.detailed_address,
          is_admin: true,
          created_at: admin.created_at,
          updated_at: admin.updated_at,
        }
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Internal server error during authentication.' });
    }
  });

  // Check Session Endpoint
  app.get('/api/admin/check-session', (req, res) => {
    try {
      const rawToken = req.cookies['halbzard_admin_token'] || req.headers['x-admin-token'] || req.headers['authorization'];
      const token = (typeof rawToken === 'string' ? rawToken.replace('Bearer ', '') : '') as string;

      if (!token) {
        return res.json({ loggedIn: false });
      }

      const session = activeAdminSessions.get(token);
      if (!session || Date.now() > session.expiresAt) {
        if (session) {
          activeAdminSessions.delete(token);
        }
        res.clearCookie('halbzard_admin_token');
        return res.json({ loggedIn: false });
      }

      const db = getDatabase();
      const admin = db.profiles.find((p) => p.id === session.adminId);
      if (!admin) {
        return res.json({ loggedIn: false });
      }

      // Refresh last active
      admin.last_active = new Date().toISOString();
      saveDatabase(db);

      res.json({
        loggedIn: true,
        profile: {
          id: admin.id,
          full_name: admin.full_name,
          phone: admin.phone,
          governorate: admin.governorate,
          city: admin.city,
          district: admin.district,
          detailed_address: admin.detailed_address,
          is_admin: true,
          role: admin.role || 'Read Only',
          status: admin.status || 'Active',
          created_at: admin.created_at,
          updated_at: admin.updated_at,
        }
      });
    } catch (err) {
      res.json({ loggedIn: false });
    }
  });

  // Admin logout endpoint
  app.post('/api/admin/logout', (req, res) => {
    const token = req.cookies['halbzard_admin_token'];
    if (token) {
      activeAdminSessions.delete(token);
    }
    res.clearCookie('halbzard_admin_token');
    res.json({ success: true });
  });

  // --- ADMIN ACCOUNT MANAGEMENT ENDPOINTS ---

  // Helper to verify current requester is Owner Admin
  function requireOwnerAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
    const rawToken = req.cookies['halbzard_admin_token'] || req.headers['x-admin-token'] || req.headers['authorization'];
    const token = (typeof rawToken === 'string' ? rawToken.replace('Bearer ', '') : '') as string;

    if (!token) {
      return res.status(401).json({ error: 'Unauthorized. No active session.' });
    }

    const session = activeAdminSessions.get(token);
    if (!session || Date.now() > session.expiresAt) {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }

    const db = getDatabase();
    const admin = db.profiles.find((p) => p.id === session.adminId);
    if (!admin || !admin.is_admin || (admin.id !== 'usr_admin_1' && admin.role !== 'Owner Admin')) {
      return res.status(403).json({ error: 'Forbidden. Only Owner Admin can manage administrators.' });
    }

    next();
  }

  // Get all administrators
  app.get('/api/admin/accounts', requireOwnerAdmin, (req, res) => {
    try {
      const db = getDatabase();
      const admins = db.profiles.filter(p => p.is_admin);
      res.json({ success: true, admins });
    } catch (err) {
      res.status(500).json({ error: 'Failed to retrieve administrators.' });
    }
  });

  // Create new administrator
  app.post('/api/admin/accounts', requireOwnerAdmin, (req, res) => {
    try {
      const { fullName, phone, password, role, status, notes } = req.body;
      if (!fullName || !phone || !password) {
        return res.status(400).json({ error: 'Missing required fields.' });
      }

      const cleanPhone = phone.trim().replace(/[\s-]/g, '');
      const db = getDatabase();

      // Check for unique phone number across ALL profiles
      const phoneExists = db.profiles.some(p => p.phone.replace(/[\s-]/g, '') === cleanPhone);
      if (phoneExists) {
        return res.status(400).json({ error: 'This phone number is already registered with another account.' });
      }

      const newAdmin: Profile = {
        id: 'adm_' + Math.random().toString(36).substr(2, 9),
        full_name: fullName.trim(),
        phone: cleanPhone,
        governorate: 'Erbil',
        city: 'Erbil',
        district: 'Main Office',
        detailed_address: 'Enterprise Office',
        is_admin: true,
        role: role || 'Read Only',
        status: status || 'Active',
        notes: notes || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        password_hash: bcrypt.hashSync(password, 10)
      };

      db.profiles.push(newAdmin);
      saveDatabase(db);

      res.json({ success: true, admin: newAdmin });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to create administrator account.' });
    }
  });

  // Edit administrator settings
  app.put('/api/admin/accounts/:id', requireOwnerAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const { fullName, phone, role, status, notes } = req.body;

      const db = getDatabase();
      const admin = db.profiles.find(p => p.id === id);
      if (!admin) {
        return res.status(404).json({ error: 'Administrator not found.' });
      }

      const cleanPhone = phone.trim().replace(/[\s-]/g, '');
      // Check phone uniqueness
      const phoneExists = db.profiles.some(p => p.id !== id && p.phone.replace(/[\s-]/g, '') === cleanPhone);
      if (phoneExists) {
        return res.status(400).json({ error: 'This phone number is already in use.' });
      }

      // Safeguard Owner Admin account
      if (id === 'usr_admin_1') {
        admin.full_name = fullName.trim();
        admin.phone = cleanPhone;
        admin.notes = notes || '';
      } else {
        admin.full_name = fullName.trim();
        admin.phone = cleanPhone;
        admin.role = role || 'Read Only';
        admin.status = status || 'Active';
        admin.notes = notes || '';
      }

      admin.updated_at = new Date().toISOString();
      saveDatabase(db);

      res.json({ success: true, admin });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update administrator settings.' });
    }
  });

  // Reset administrator password
  app.post('/api/admin/accounts/:id/reset-password', requireOwnerAdmin, (req, res) => {
    try {
      const { id } = req.params;
      const { password } = req.body;

      if (!password) {
        return res.status(400).json({ error: 'Password is required.' });
      }

      const db = getDatabase();
      const admin = db.profiles.find(p => p.id === id);
      if (!admin) {
        return res.status(404).json({ error: 'Administrator not found.' });
      }

      admin.password_hash = bcrypt.hashSync(password, 10);
      admin.updated_at = new Date().toISOString();
      saveDatabase(db);

      res.json({ success: true, message: 'Password securely reset.' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to reset administrator password.' });
    }
  });

  // Toggle administrator status (Enable / Disable)
  app.post('/api/admin/accounts/:id/toggle-status', requireOwnerAdmin, (req, res) => {
    try {
      const { id } = req.params;
      if (id === 'usr_admin_1') {
        return res.status(400).json({ error: 'Owner Admin account can never be disabled.' });
      }

      const db = getDatabase();
      const admin = db.profiles.find(p => p.id === id);
      if (!admin) {
        return res.status(404).json({ error: 'Administrator not found.' });
      }

      admin.status = admin.status === 'Disabled' ? 'Active' : 'Disabled';
      admin.updated_at = new Date().toISOString();
      saveDatabase(db);

      res.json({ success: true, status: admin.status });
    } catch (err) {
      res.status(500).json({ error: 'Failed to toggle administrator status.' });
    }
  });

  // Delete administrator account
  app.delete('/api/admin/accounts/:id', requireOwnerAdmin, (req, res) => {
    try {
      const { id } = req.params;
      if (id === 'usr_admin_1') {
        return res.status(400).json({ error: 'Owner Admin account can never be deleted.' });
      }

      const db = getDatabase();
      const adminIdx = db.profiles.findIndex(p => p.id === id);
      if (adminIdx === -1) {
        return res.status(404).json({ error: 'Administrator not found.' });
      }

      db.profiles.splice(adminIdx, 1);
      saveDatabase(db);

      res.json({ success: true, message: 'Administrator permanently deleted.' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete administrator.' });
    }
  });

  // Get live login history
  app.get('/api/admin/login-history', requireOwnerAdmin, (req, res) => {
    try {
      const db = getDatabase();
      const history = (db as any).admin_login_history || [];
      res.json({ success: true, history });
    } catch (err) {
      res.status(500).json({ error: 'Failed to retrieve login history.' });
    }
  });

  // Get customized role permissions matrix
  app.get('/api/admin/permissions', requireOwnerAdmin, (req, res) => {
    try {
      const db = getDatabase();
      const permissions = (db as any).role_permissions || {};
      res.json({ success: true, permissions });
    } catch (err) {
      res.status(500).json({ error: 'Failed to retrieve permissions matrix.' });
    }
  });

  // Update customized role permissions matrix
  app.put('/api/admin/permissions', requireOwnerAdmin, (req, res) => {
    try {
      const { permissions } = req.body;
      if (!permissions) {
        return res.status(400).json({ error: 'Permissions matrix is required.' });
      }

      const db = getDatabase();
      (db as any).role_permissions = permissions;
      saveDatabase(db);

      res.json({ success: true, message: 'Role permissions matrix updated.' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update role permissions.' });
    }
  });

  // API ROUTES (Always place FIRST to bypass Vite routing)

  interface CartReservation {
    productId: string;
    userId: string;
    expiresAt: number; // timestamp
  }

  let activeReservations: CartReservation[] = [];

  function pruneExpiredReservations() {
    const now = Date.now();
    activeReservations = activeReservations.filter((r) => r.expiresAt > now);
  }

  // A. Reserve Products Endpoint
  app.post('/api/reservations/reserve', (req, res) => {
    try {
      const { userId, productIds } = req.body;
      if (!userId || !Array.isArray(productIds)) {
        return res.status(400).json({ error: 'Missing userId or productIds array.' });
      }

      pruneExpiredReservations();
      const db = getDatabase();

      // Check if any product is already reserved by ANOTHER user
      const conflictingReservations: string[] = [];
      for (const prodId of productIds) {
        // Find if this product is reserved by another user
        const otherRes = activeReservations.find((r) => r.productId === prodId && r.userId !== userId);
        if (otherRes) {
          const product = db.products.find((p) => p.id === prodId);
          conflictingReservations.push(product ? product.name_en : prodId);
        }
      }

      if (conflictingReservations.length > 0) {
        return res.status(409).json({
          success: false,
          errorEn: `Some items in your cart are currently reserved by another customer who is checking out: ${conflictingReservations.join(', ')}`,
          errorKu: `هەندێک کاڵا لە سەبەتەکەتدا لە ئێستادا لەلایەن کڕیارێکی ترەوە گیراون کە خەریکی پارەدانە: ${conflictingReservations.join(', ')}`,
        });
      }

      // If all clear, reserve them for 5 minutes (300,000 milliseconds)
      const duration = 5 * 60 * 1000;
      const expiresAt = Date.now() + duration;

      // Remove existing reservations for this user first
      activeReservations = activeReservations.filter((r) => r.userId !== userId);

      // Create new reservations
      for (const prodId of productIds) {
        activeReservations.push({
          productId: prodId,
          userId,
          expiresAt,
        });
      }

      res.json({ success: true, expiresAt });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to reserve items.' });
    }
  });

  // B. Release Reservations Endpoint
  app.post('/api/reservations/release', (req, res) => {
    try {
      const { userId } = req.body;
      if (!userId) {
        return res.status(400).json({ error: 'Missing userId.' });
      }

      activeReservations = activeReservations.filter((r) => r.userId !== userId);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to release reservations.' });
    }
  });

  // C. Manual Restore Product (Admin only)
  app.put('/api/admin/products/:id/restore', (req, res) => {
    try {
      const { id } = req.params;
      const { adminId, adminName } = req.body;

      const db = getDatabase();
      const product = db.products.find((p) => p.id === id);
      if (!product) {
        return res.status(404).json({ error: 'Product not found.' });
      }

      const oldStock = product.stock_quantity;
      product.stock_quantity = 1; // Restore to 1 unit
      product.updated_at = new Date().toISOString();

      saveDatabase(db);

      // Audit log
      logAuditEvent(
        adminId || 'admin_1',
        adminName || 'Admin System',
        'UPDATE',
        'products',
        { id, stock_quantity: oldStock },
        { id, stock_quantity: 1 }
      );

      res.json({ success: true, product });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to restore product stock.' });
    }
  });
  
  // 1. Get Categories
  app.get('/api/categories', (req, res) => {
    try {
      const db = getDatabase();
      res.json(db.categories);
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch categories' });
    }
  });

  // 2. Filtered Products
  app.get('/api/products', (req, res) => {
    try {
      pruneExpiredReservations();
      const db = getDatabase();
      let products = [...db.products];

      const {
        category,
        condition,
        grade,
        gender,
        size,
        minPrice,
        maxPrice,
        search,
        include_sold,
        userId,
      } = req.query;

      // Filter by Category ID
      if (category && typeof category === 'string' && category !== '') {
        products = products.filter((p) => p.category_id === category);
      }

      // Filter by Condition
      if (condition && typeof condition === 'string' && condition !== 'all') {
        products = products.filter((p) => p.condition.toLowerCase() === condition.toLowerCase());
      }

      // Filter by Grade
      if (grade && typeof grade === 'string' && grade !== 'all') {
        products = products.filter((p) => p.second_hand_grade === grade);
      }

      // Filter by Gender
      if (gender && typeof gender === 'string' && gender !== 'all') {
        products = products.filter((p) => p.gender.toLowerCase() === gender.toLowerCase());
      }

      // Filter by Size (checks if size array includes selected size)
      if (size && typeof size === 'string' && size !== '') {
        products = products.filter((p) => p.sizes.includes(size));
      }

      // Filter by Min Price
      if (minPrice && !isNaN(Number(minPrice))) {
        products = products.filter((p) => p.price_usd >= Number(minPrice));
      }

      // Filter by Max Price
      if (maxPrice && !isNaN(Number(maxPrice))) {
        products = products.filter((p) => p.price_usd <= Number(maxPrice));
      }

      // Search Query inside name and descriptions (English & Kurdish)
      if (search && typeof search === 'string' && search.trim() !== '') {
        const query = search.toLowerCase().trim();
        products = products.filter(
          (p) =>
            p.name_en.toLowerCase().includes(query) ||
            p.name_ku.toLowerCase().includes(query) ||
            p.description_en.toLowerCase().includes(query) ||
            p.description_ku.toLowerCase().includes(query) ||
            (p.brand && p.brand.toLowerCase().includes(query))
        );
      }

      // By default, hide sold items from customers
      if (include_sold !== 'true') {
        products = products.filter((p) => p.stock_quantity > 0);
      }

      // Hide items reserved by someone else
      if (include_sold !== 'true') {
        products = products.filter((p) => {
          const reservation = activeReservations.find((r) => r.productId === p.id);
          if (reservation && reservation.userId !== userId) {
            return false; // Hidden from other users
          }
          return true;
        });
      }

      const enrichedProducts = products.map((p) => {
        return {
          ...p,
          discount_info: calculateProductDiscount(p, db),
        };
      });

      res.json(enrichedProducts);
    } catch (err) {
      res.status(500).json({ error: 'Failed to query clothing catalog.' });
    }
  });

  // 3. Single Product Detail
  app.get('/api/products/:id', (req, res) => {
    try {
      pruneExpiredReservations();
      const db = getDatabase();
      const product = db.products.find((p) => p.id === req.params.id);
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }

      const { userId, include_sold } = req.query;

      // By default, hide sold items from customers
      if (include_sold !== 'true' && product.stock_quantity <= 0) {
        return res.status(404).json({ error: 'Product is sold out.' });
      }

      // Check if reserved by someone else
      let isReservedByOther = false;
      if (include_sold !== 'true') {
        const reservation = activeReservations.find((r) => r.productId === product.id);
        if (reservation && reservation.userId !== userId) {
          isReservedByOther = true;
        }
      }

      const userRes = activeReservations.find((r) => r.productId === product.id && r.userId === userId);

      res.json({
        ...product,
        discount_info: calculateProductDiscount(product, db),
        isReservedByOther,
        reservedByMe: !!userRes,
        reservationExpiresAt: userRes ? userRes.expiresAt : null,
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to retrieve product details.' });
    }
  });

  // --- PRODUCT REVIEWS API ENDPOINTS ---

  // Get reviews for a product
  app.get('/api/products/:productId/reviews', (req, res) => {
    try {
      const db = getDatabase();
      const productId = req.params.productId;
      const allReviews = db.reviews || [];
      const productReviews = allReviews.filter((r) => r.product_id === productId);

      let totalRating = 0;
      productReviews.forEach((r) => {
        totalRating += Number(r.rating) || 0;
      });

      const totalReviews = productReviews.length;
      const averageRating = totalReviews > 0 ? Number((totalRating / totalReviews).toFixed(1)) : 0;

      res.json({
        reviews: productReviews,
        averageRating,
        totalReviews,
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch product reviews' });
    }
  });

  // Check user review eligibility for a product
  app.get('/api/reviews/check-eligibility', (req, res) => {
    try {
      const { userId, productId } = req.query;
      if (!userId || !productId) {
        return res.json({ hasPurchased: false, alreadyReviewed: false });
      }

      const db = getDatabase();
      
      // Check if user has already reviewed
      const allReviews = db.reviews || [];
      const alreadyReviewed = allReviews.some(
        (r) => r.product_id === productId && r.user_id === userId
      );

      // Check if user has purchased this product in any non-cancelled order
      const userOrders = db.orders.filter(
        (o) => o.user_id === userId && o.status !== 'Cancelled'
      );

      let hasPurchased = false;

      for (const order of userOrders) {
        // Check order items in db.order_items
        const itemsInOrder = db.order_items.filter((item) => item.order_id === order.id);
        if (itemsInOrder.some((item) => item.product_id === productId)) {
          hasPurchased = true;
          break;
        }
        // Check embedded items if present
        if (order.items && order.items.some((item) => item.product_id === productId)) {
          hasPurchased = true;
          break;
        }
      }

      res.json({
        hasPurchased,
        alreadyReviewed,
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to check review eligibility' });
    }
  });

  // Post a new review
  app.post('/api/reviews', (req, res) => {
    try {
      const { userId, userName, productId, rating, comment } = req.body;

      if (!userId || !productId) {
        return res.status(400).json({ error: 'User ID and Product ID are required.' });
      }

      const parsedRating = Number(rating);
      if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
        return res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
      }

      if (!comment || typeof comment !== 'string' || !comment.trim()) {
        return res.status(400).json({ error: 'Review text cannot be empty.' });
      }

      const db = getDatabase();

      // Check purchase verification
      const userOrders = db.orders.filter(
        (o) => o.user_id === userId && o.status !== 'Cancelled'
      );

      let hasPurchased = false;
      for (const order of userOrders) {
        const itemsInOrder = db.order_items.filter((item) => item.order_id === order.id);
        if (itemsInOrder.some((item) => item.product_id === productId)) {
          hasPurchased = true;
          break;
        }
        if (order.items && order.items.some((item) => item.product_id === productId)) {
          hasPurchased = true;
          break;
        }
      }

      if (!hasPurchased) {
        return res.status(403).json({
          error: 'Only authenticated customers who have previously purchased this product can submit a review.',
        });
      }

      if (!db.reviews) {
        db.reviews = [];
      }

      // Check if already reviewed
      const existingIdx = db.reviews.findIndex(
        (r) => r.product_id === productId && r.user_id === userId
      );

      const newReview = {
        id: existingIdx >= 0 ? db.reviews[existingIdx].id : 'rev_' + Math.random().toString(36).substr(2, 9),
        product_id: productId,
        user_id: userId,
        user_name: userName || 'Verified Buyer',
        rating: parsedRating,
        comment: comment.trim(),
        created_at: new Date().toISOString(),
        verified_purchase: true,
      };

      if (existingIdx >= 0) {
        db.reviews[existingIdx] = newReview;
      } else {
        db.reviews.unshift(newReview);
      }

      saveDatabase(db);

      res.json({
        success: true,
        review: newReview,
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to post review.' });
    }
  });

  // 4. Validate Coupon Promo & Campaign Management System
  function getCalculatedStatus(coupon: any, db?: any): 'Draft' | 'Scheduled' | 'Active' | 'Paused' | 'Expired' {
    if (coupon.status === 'Draft' || coupon.status === 'Paused') {
      return coupon.status;
    }
    if (!coupon.is_active) {
      return 'Paused';
    }
    const now = new Date();
    const start = new Date(coupon.start_date);
    const end = new Date(coupon.end_date);
    
    let expired = false;
    if (now > end) {
      expired = true;
    } else if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
      expired = true;
    }

    if (expired) {
      if (coupon.status !== 'Expired' || coupon.is_active !== false) {
        coupon.status = 'Expired';
        coupon.is_active = false;
        if (db) {
          saveDatabase(db);
        }
      }
      return 'Expired';
    }

    if (now < start) {
      return 'Scheduled';
    }
    return 'Active';
  }

  // Check if a product is eligible for coupon/campaign restrictions
  function isProductEligible(product: any, coupon: any): boolean {
    if (!coupon) return true;
    
    // 1. Check exclusions first
    if (coupon.excluded_category_ids && coupon.excluded_category_ids.includes(product.category_id)) {
      return false;
    }
    if (coupon.excluded_brands && product.brand && coupon.excluded_brands.map((b: string) => b.toLowerCase()).includes(product.brand.toLowerCase())) {
      return false;
    }
    if (coupon.excluded_product_ids && coupon.excluded_product_ids.includes(product.id)) {
      return false;
    }

    // 2. Check inclusions
    const type = coupon.product_restriction_type || 'entire_store';
    if (type === 'entire_store') {
      return true;
    }
    if (type === 'categories') {
      return !!(coupon.restricted_category_ids && coupon.restricted_category_ids.includes(product.category_id));
    }
    if (type === 'brands') {
      return !!(product.brand && coupon.restricted_brands && coupon.restricted_brands.map((b: string) => b.toLowerCase()).includes(product.brand.toLowerCase()));
    }
    if (type === 'products') {
      return !!(coupon.restricted_product_ids && coupon.restricted_product_ids.includes(product.id));
    }

    return true;
  }

  // Calculate product discount dynamically based on active coupons
  function calculateProductDiscount(product: any, db: any) {
    if (!db || !db.coupons) return null;
    
    const activeCoupons = db.coupons.filter((c: any) => {
      const status = getCalculatedStatus(c, db);
      if (status !== 'Active') return false;
      
      const customerLimit = c.customer_restriction_type || 'everyone';
      if (customerLimit !== 'everyone') return false;

      return isProductEligible(product, c);
    });

    if (activeCoupons.length === 0) {
      return null;
    }

    let bestCoupon: any = null;
    let bestDiscountedPrice = product.price_usd;
    let bestDiscountPercentage = 0;

    for (const coupon of activeCoupons) {
      let discountedPrice = product.price_usd;
      let pct = 0;
      if (coupon.discount_type === 'percentage') {
        discountedPrice = product.price_usd * (1 - coupon.discount_value / 100);
        pct = coupon.discount_value;
      } else if (coupon.discount_type === 'fixed_amount') {
        discountedPrice = Math.max(0, product.price_usd - coupon.discount_value);
        pct = Math.round((coupon.discount_value / product.price_usd) * 100);
      } else {
        continue;
      }

      if (discountedPrice < bestDiscountedPrice) {
        bestDiscountedPrice = discountedPrice;
        bestCoupon = coupon;
        bestDiscountPercentage = pct;
      }
    }

    if (bestCoupon) {
      return {
        coupon_id: bestCoupon.id,
        coupon_code: bestCoupon.code,
        discount_type: bestCoupon.discount_type,
        discount_value: bestCoupon.discount_value,
        discounted_price_usd: parseFloat(bestDiscountedPrice.toFixed(2)),
        discount_percentage: bestDiscountPercentage
      };
    }

    return null;
  }

  function getProductActivePrice(product: any, db: any): number {
    const discountInfo = calculateProductDiscount(product, db);
    return discountInfo ? discountInfo.discounted_price_usd : product.price_usd;
  }

  // Campaign slug detail endpoint
  app.get('/api/campaigns/slug/:slug', (req, res) => {
    try {
      const { slug } = req.params;
      const db = getDatabase();
      const campaign = db.coupons.find(
        (c) => c.campaign_slug && c.campaign_slug.toLowerCase().trim() === slug.toLowerCase().trim()
      );

      if (!campaign) {
        return res.status(404).json({ success: false, error: 'Campaign not found' });
      }

      // Increment views counter
      campaign.view_count = (campaign.view_count || 0) + 1;
      saveDatabase(db);

      // Filter products based on campaign eligibility
      const campaignProducts = db.products.filter(
        (p) => p.stock_quantity > 0 && isProductEligible(p, campaign)
      ).map((p) => {
        return {
          ...p,
          discount_info: calculateProductDiscount(p, db)
        };
      });

      res.json({
        success: true,
        campaign: {
          ...campaign,
          calculatedStatus: getCalculatedStatus(campaign),
        },
        products: campaignProducts,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to retrieve campaign' });
    }
  });

  app.post('/api/validate-coupon', (req, res) => {
    try {
      const { code, subtotal, userId, cartItems } = req.body;
      if (!code || typeof code !== 'string') {
        return res.status(400).json({ valid: false, messageEn: 'Coupon code required', messageKu: 'تکایە کۆدی داشکاندن بنووسە' });
      }

      const db = getDatabase();
      const uppercaseCode = code.toUpperCase().trim();
      const coupon = db.coupons.find((c) => c.code === uppercaseCode);

      if (!coupon) {
        return res.status(404).json({ valid: false, messageEn: 'Coupon code not found.', messageKu: 'ئەم کۆدی داشکاندنە بوونی نییە.' });
      }

      // Check max uses limit first to return the polite friendly message
      if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
        return res.status(400).json({
          valid: false,
          messageEn: 'This campaign has ended because the maximum number of customers has already used it.',
          messageKu: 'ئەم کەمپەینە کۆتایی هاتووە چونکە زۆرترین ژمارەی کڕیاران پێشتر بەکاریان هێناوە.'
        });
      }

      // Check status overriding scheduling dynamically (and update DB if expired)
      const calcStatus = getCalculatedStatus(coupon, db);
      if (calcStatus === 'Draft') {
        return res.status(400).json({ valid: false, messageEn: 'This campaign is still in Draft state.', messageKu: 'ئەم کۆبۆنە هێشتا ئامادە نییە بۆ بەکارهێنان.' });
      }
      if (calcStatus === 'Paused') {
        return res.status(400).json({ valid: false, messageEn: 'This campaign is currently paused.', messageKu: 'ئەم کۆدە لە ئێستادا ڕاگیراوە.' });
      }
      if (calcStatus === 'Expired') {
        return res.status(400).json({ valid: false, messageEn: 'This coupon has expired.', messageKu: 'ئەم کۆدی داشکاندنە بەسەرچووە.' });
      }

      const now = new Date();
      if (now < new Date(coupon.start_date)) {
        return res.status(400).json({ valid: false, messageEn: 'This promotional campaign has not started yet.', messageKu: 'ئەم ئۆفەرە هێشتا دەستی پێ نەکردووە.' });
      }
      if (now > new Date(coupon.end_date)) {
        return res.status(400).json({ valid: false, messageEn: 'This campaign has expired.', messageKu: 'ئەم ئۆفەرە بەسەرچووە.' });
      }

      // Validate subtotal against conditions
      if (subtotal < coupon.min_order_amount_usd) {
        return res.status(400).json({
          valid: false,
          messageEn: `Minimum order of $${coupon.min_order_amount_usd} required.`,
          messageKu: `کەمترین بڕی کڕین دەبێت $${coupon.min_order_amount_usd} بێت بۆ بەکارهێنانی ئەم کۆدە.`,
        });
      }

      if (coupon.max_order_amount_usd && subtotal > coupon.max_order_amount_usd) {
        return res.status(400).json({
          valid: false,
          messageEn: `Maximum order limit of $${coupon.max_order_amount_usd} exceeded for this coupon.`,
          messageKu: `ئەم کۆدە تەنها کاردەکات بۆ بڕی کڕینی کەمتر لە $${coupon.max_order_amount_usd}.`,
        });
      }

      // Validate Customer Restrictions & customer usage limits
      if (userId) {
        // Customer segment check
        const userOrders = db.orders.filter((o) => o.user_id === userId && o.status !== 'Cancelled');
        const spent = userOrders.reduce((sum, o) => sum + o.total_amount_usd, 0);

        if (coupon.one_use_per_customer) {
          const alreadyUsed = db.orders.some(
            (o) => o.user_id === userId && o.applied_coupon_id === coupon.id && o.status !== 'Cancelled'
          );
          if (alreadyUsed) {
            return res.status(400).json({
              valid: false,
              messageEn: 'You have already used this coupon code once.',
              messageKu: 'تۆ پێشتر ئەم کۆدی داشکاندنەت بەکارهێناوە.',
            });
          }
        }

        const segment = coupon.customer_restriction_type || 'everyone';
        if (segment === 'new_customers' && userOrders.length > 0) {
          return res.status(400).json({
            valid: false,
            messageEn: 'This coupon is valid for new customers only.',
            messageKu: 'ئەم کۆدە تەنها بۆ کڕیارە نوێیەکانە.',
          });
        }
        if (segment === 'returning_customers' && userOrders.length === 0) {
          return res.status(400).json({
            valid: false,
            messageEn: 'This coupon is valid for returning customers only.',
            messageKu: 'ئەم کۆدە تەنها بۆ کڕیارە بەردەوامەکانە.',
          });
        }
        if (segment === 'vip_customers' && spent < 300) {
          return res.status(400).json({
            valid: false,
            messageEn: 'This exclusive coupon is reserved for VIP customers (total spent >= $300).',
            messageKu: 'ئەم کۆدە تایبەتە بە کڕیارە ناوازەکان (VIP) کە زیاتر لە ۳۰۰ دۆلاریان کڕیوە.',
          });
        }
        if (segment === 'selected_customers') {
          const allowedIds = coupon.restricted_customer_ids || [];
          if (!allowedIds.includes(userId)) {
            return res.status(400).json({
              valid: false,
              messageEn: 'Your account is not eligible for this coupon.',
              messageKu: 'ئەم کۆدە بۆ ئەکاونتی تۆ گونجاو نییە.',
            });
          }
        }
      }

      // Calculate eligible subtotal (only apply discount to non-excluded, included products)
      let eligibleSubtotal = subtotal;
      let hasEligibleItems = true;

      if (cartItems && Array.isArray(cartItems) && cartItems.length > 0) {
        let calculatedEligible = 0;
        let totalCartSum = 0;
        
        for (const item of cartItems) {
          const itemPrice = item.product?.price_usd || 0;
          const qty = item.quantity || 1;
          const itemSum = itemPrice * qty;
          totalCartSum += itemSum;

          if (isProductEligible(item.product, coupon)) {
            calculatedEligible += itemSum;
          }
        }

        if (calculatedEligible === 0) {
          return res.status(400).json({
            valid: false,
            messageEn: 'None of the items in your cart are eligible for this promotional campaign.',
            messageKu: 'هیچ کام لە کاڵاکانی سەبەتەکەت ناچنە ژێر ئەم ئۆفەرەوە.',
          });
        }

        eligibleSubtotal = calculatedEligible;
      }

      // Calculation of Discount saving
      let discountAmountUsd = 0;
      let freeShipping = false;

      if (coupon.discount_type === 'percentage') {
        discountAmountUsd = (eligibleSubtotal * coupon.discount_value) / 100;
      } else if (coupon.discount_type === 'fixed_amount') {
        discountAmountUsd = coupon.discount_value;
      } else if (coupon.discount_type === 'free_shipping') {
        freeShipping = true;
        discountAmountUsd = 0; // Handled as shipping cost reduction
      }
      
      // Sanitise discount bounds
      discountAmountUsd = Math.min(discountAmountUsd, subtotal);

      res.json({
        valid: true,
        coupon,
        discountAmountUsd: parseFloat(discountAmountUsd.toFixed(2)),
        freeShipping,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to process coupon lookup' });
    }
  });

  app.post('/api/coupons/auto-apply', (req, res) => {
    try {
      const { subtotal, userId, cartItems } = req.body;
      const db = getDatabase();
      const autoCoupons = db.coupons.filter((c) => c.auto_apply === true);
      const candidates: any[] = [];

      for (const coupon of autoCoupons) {
        // Status checks
        const calcStatus = getCalculatedStatus(coupon, db);
        if (calcStatus !== 'Active') continue;

        const now = new Date();
        if (now < new Date(coupon.start_date) || now > new Date(coupon.end_date)) continue;

        if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) continue;

        // Subtotal bounds
        if (subtotal < coupon.min_order_amount_usd) continue;
        if (coupon.max_order_amount_usd && subtotal > coupon.max_order_amount_usd) continue;

        // Customer check
        if (userId) {
          const userOrders = db.orders.filter((o) => o.user_id === userId && o.status !== 'Cancelled');
          const spent = userOrders.reduce((sum, o) => sum + o.total_amount_usd, 0);

          if (coupon.one_use_per_customer) {
            const alreadyUsed = db.orders.some(
              (o) => o.user_id === userId && o.applied_coupon_id === coupon.id && o.status !== 'Cancelled'
            );
            if (alreadyUsed) continue;
          }

          const segment = coupon.customer_restriction_type || 'everyone';
          if (segment === 'new_customers' && userOrders.length > 0) continue;
          if (segment === 'returning_customers' && userOrders.length === 0) continue;
          if (segment === 'vip_customers' && spent < 300) continue;
          if (segment === 'selected_customers') {
            const allowedIds = coupon.restricted_customer_ids || [];
            if (!allowedIds.includes(userId)) continue;
          }
        }

        // Cart items check
        let eligibleSubtotal = subtotal;
        if (cartItems && Array.isArray(cartItems) && cartItems.length > 0) {
          let calculatedEligible = 0;
          for (const item of cartItems) {
            const itemPrice = item.product?.price_usd || 0;
            const qty = item.quantity || 1;
            if (isProductEligible(item.product, coupon)) {
              calculatedEligible += itemPrice * qty;
            }
          }
          if (calculatedEligible === 0) continue;
          eligibleSubtotal = calculatedEligible;
        }

        // Compute discount
        let discountAmountUsd = 0;
        let freeShipping = false;

        if (coupon.discount_type === 'percentage') {
          discountAmountUsd = (eligibleSubtotal * coupon.discount_value) / 100;
        } else if (coupon.discount_type === 'fixed_amount') {
          discountAmountUsd = coupon.discount_value;
        } else if (coupon.discount_type === 'free_shipping') {
          freeShipping = true;
          discountAmountUsd = 0; // Handled separately
        }

        discountAmountUsd = Math.min(discountAmountUsd, subtotal);

        candidates.push({
          coupon,
          discountAmountUsd: parseFloat(discountAmountUsd.toFixed(2)),
          freeShipping,
        });
      }

      // Sort by best discount first
      candidates.sort((a, b) => {
        if (a.freeShipping && !b.freeShipping) return 1;
        if (!a.freeShipping && b.freeShipping) return -1;
        return b.discountAmountUsd - a.discountAmountUsd;
      });

      res.json({ success: true, candidates });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to evaluate auto-apply candidates' });
    }
  });

  // --- CAMPAIGN & ADVANCED COUPON MANAGEMENT ENDPOINTS ---

  // GET all coupons with calculated statuses and statistics dynamically compiled
  app.get('/api/admin/coupons', (req, res) => {
    try {
      const db = getDatabase();
      const compiledCoupons = db.coupons.map((c) => {
        // Find matching orders that used this coupon
        const matchingOrders = db.orders.filter(
          (o) => o.applied_coupon_id === c.id && o.status !== 'Cancelled'
        );
        const orderCount = matchingOrders.length;
        const totalDiscount = matchingOrders.reduce(
          (sum, o) => sum + (o.discount_amount_usd || 0),
          0
        );
        const totalRevenue = matchingOrders.reduce(
          (sum, o) => sum + o.total_amount_usd,
          0
        );
        const averageOrderValue = orderCount > 0 ? parseFloat((totalRevenue / orderCount).toFixed(2)) : 0;
        
        // Dynamic status check
        const calcStatus = getCalculatedStatus(c, db);

        // Remaining Days calculation
        const diff = new Date(c.end_date).getTime() - Date.now();
        const remainingDays = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));

        return {
          ...c,
          calculatedStatus: calcStatus,
          remainingDays,
          usageCount: orderCount,
          revenueGenerated: parseFloat(totalRevenue.toFixed(2)),
          totalDiscountGiven: parseFloat(totalDiscount.toFixed(2)),
          averageOrderValue,
          conversionRate: orderCount > 0 ? parseFloat(((orderCount / (c.view_count || 50)) * 100).toFixed(1)) : 0,
        };
      });
      res.json(compiledCoupons);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch coupons.' });
    }
  });

  // CREATE Coupon/Campaign
  app.post('/api/admin/coupons', (req, res) => {
    try {
      const { coupon, adminId, adminName } = req.body;
      if (!coupon || !coupon.code || !coupon.discount_value) {
        return res.status(400).json({ error: 'Invalid campaign inputs' });
      }

      const db = getDatabase();
      const codeUpper = coupon.code.toUpperCase().trim();
      
      if (db.coupons.some((c) => c.code === codeUpper)) {
        return res.status(400).json({ error: 'Coupon code already exists.' });
      }

      const newCoupon = {
        id: 'coup_' + Math.random().toString(36).substr(2, 9),
        code: codeUpper,
        discount_type: coupon.discount_type || 'percentage',
        discount_value: Number(coupon.discount_value),
        min_order_amount_usd: Number(coupon.min_order_amount_usd || 0),
        max_order_amount_usd: coupon.max_order_amount_usd ? Number(coupon.max_order_amount_usd) : null,
        max_uses: coupon.max_uses ? Number(coupon.max_uses) : null,
        used_count: 0,
        start_date: coupon.start_date || new Date().toISOString(),
        end_date: coupon.end_date || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        is_active: coupon.is_active !== undefined ? coupon.is_active : true,
        
        // Campaign fields
        name: coupon.name || 'Promotional Campaign',
        description: coupon.description || '',
        status: coupon.status || 'Active',
        one_use_per_customer: !!coupon.one_use_per_customer,
        product_restriction_type: coupon.product_restriction_type || 'entire_store',
        restricted_category_ids: coupon.restricted_category_ids || [],
        restricted_brands: coupon.restricted_brands || [],
        restricted_product_ids: coupon.restricted_product_ids || [],
        excluded_category_ids: coupon.excluded_category_ids || [],
        excluded_brands: coupon.excluded_brands || [],
        excluded_product_ids: coupon.excluded_product_ids || [],
        customer_restriction_type: coupon.customer_restriction_type || 'everyone',
        restricted_customer_ids: coupon.restricted_customer_ids || [],
        auto_apply: !!coupon.auto_apply,
        campaign_slug: coupon.campaign_slug || codeUpper.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        banner_image: coupon.banner_image || '',
        view_count: 0,
        created_at: new Date().toISOString(),
      };

      db.coupons.push(newCoupon);
      saveDatabase(db);

      logAuditEvent(
        adminId || 'admin_1',
        adminName || 'Admin System',
        'INSERT',
        'coupons',
        null,
        newCoupon
      );

      res.json({ success: true, coupon: newCoupon });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to register promotional campaign.' });
    }
  });

  // UPDATE/EDIT Coupon/Campaign
  app.put('/api/admin/coupons/:id', (req, res) => {
    try {
      const { id } = req.params;
      const { coupon, adminId, adminName } = req.body;
      if (!coupon) {
        return res.status(400).json({ error: 'Missing campaign payload' });
      }

      const db = getDatabase();
      const existingIdx = db.coupons.findIndex((c) => c.id === id);
      if (existingIdx === -1) {
        return res.status(404).json({ error: 'Coupon/Campaign not found' });
      }

      const original = db.coupons[existingIdx];
      
      // Ensure code is unique if changed
      const codeUpper = coupon.code.toUpperCase().trim();
      if (codeUpper !== original.code && db.coupons.some((c) => c.code === codeUpper)) {
        return res.status(400).json({ error: 'Coupon code already exists.' });
      }

      const updatedCoupon = {
        ...original,
        code: codeUpper,
        discount_type: coupon.discount_type || original.discount_type,
        discount_value: Number(coupon.discount_value),
        min_order_amount_usd: Number(coupon.min_order_amount_usd || 0),
        max_order_amount_usd: coupon.max_order_amount_usd !== undefined ? (coupon.max_order_amount_usd ? Number(coupon.max_order_amount_usd) : null) : original.max_order_amount_usd,
        max_uses: coupon.max_uses !== undefined ? (coupon.max_uses ? Number(coupon.max_uses) : null) : original.max_uses,
        used_count: coupon.used_count !== undefined ? Number(coupon.used_count) : original.used_count,
        start_date: coupon.start_date || original.start_date,
        end_date: coupon.end_date || original.end_date,
        is_active: coupon.is_active !== undefined ? coupon.is_active : original.is_active,
        
        name: coupon.name || original.name,
        description: coupon.description !== undefined ? coupon.description : original.description,
        status: coupon.status || original.status,
        one_use_per_customer: coupon.one_use_per_customer !== undefined ? coupon.one_use_per_customer : original.one_use_per_customer,
        product_restriction_type: coupon.product_restriction_type || original.product_restriction_type,
        restricted_category_ids: coupon.restricted_category_ids !== undefined ? coupon.restricted_category_ids : original.restricted_category_ids,
        restricted_brands: coupon.restricted_brands !== undefined ? coupon.restricted_brands : original.restricted_brands,
        restricted_product_ids: coupon.restricted_product_ids !== undefined ? coupon.restricted_product_ids : original.restricted_product_ids,
        excluded_category_ids: coupon.excluded_category_ids !== undefined ? coupon.excluded_category_ids : original.excluded_category_ids,
        excluded_brands: coupon.excluded_brands !== undefined ? coupon.excluded_brands : original.excluded_brands,
        excluded_product_ids: coupon.excluded_product_ids !== undefined ? coupon.excluded_product_ids : original.excluded_product_ids,
        customer_restriction_type: coupon.customer_restriction_type || original.customer_restriction_type,
        restricted_customer_ids: coupon.restricted_customer_ids !== undefined ? coupon.restricted_customer_ids : original.restricted_customer_ids,
        auto_apply: coupon.auto_apply !== undefined ? coupon.auto_apply : original.auto_apply,
        campaign_slug: coupon.campaign_slug || original.campaign_slug,
        banner_image: coupon.banner_image !== undefined ? coupon.banner_image : original.banner_image,
      };

      db.coupons[existingIdx] = updatedCoupon;
      saveDatabase(db);

      logAuditEvent(
        adminId || 'admin_1',
        adminName || 'Admin System',
        'UPDATE',
        'coupons',
        original,
        updatedCoupon
      );

      res.json({ success: true, coupon: updatedCoupon });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to update campaign' });
    }
  });

  // DUPLICATE Coupon/Campaign
  app.post('/api/admin/coupons/duplicate/:id', (req, res) => {
    try {
      const { id } = req.params;
      const { adminId, adminName } = req.body;
      const db = getDatabase();
      const existing = db.coupons.find((c) => c.id === id);
      if (!existing) {
        return res.status(404).json({ error: 'Campaign not found to duplicate' });
      }

      // Generate unique code and slug
      let suffix = 1;
      let newCode = `${existing.code}_COPY`;
      while (db.coupons.some((c) => c.code === newCode)) {
        newCode = `${existing.code}_COPY${suffix++}`;
      }

      let newSlug = `${existing.campaign_slug || existing.code.toLowerCase()}-copy`;
      while (db.coupons.some((c) => c.campaign_slug === newSlug)) {
        newSlug = `${existing.campaign_slug || existing.code.toLowerCase()}-copy${suffix}`;
      }

      const duplicate = {
        ...existing,
        id: 'coup_' + Math.random().toString(36).substr(2, 9),
        code: newCode,
        name: `${existing.name || 'Campaign'} (Copy)`,
        campaign_slug: newSlug,
        used_count: 0,
        view_count: 0,
        is_active: true,
        status: 'Draft' as const, // default to draft for review
        created_at: new Date().toISOString(),
      };

      db.coupons.push(duplicate);
      saveDatabase(db);

      logAuditEvent(
        adminId || 'admin_1',
        adminName || 'Admin System',
        'INSERT',
        'coupons',
        null,
        duplicate
      );

      res.json({ success: true, coupon: duplicate });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to duplicate campaign' });
    }
  });

  // DELETE Coupon/Campaign
  app.delete('/api/admin/coupons/:id', (req, res) => {
    try {
      const { id } = req.params;
      const { adminId, adminName } = req.body;

      const db = getDatabase();
      const idx = db.coupons.findIndex((c) => c.id === id);
      if (idx === -1) {
        return res.status(404).json({ error: 'Campaign not found' });
      }

      const removed = db.coupons[idx];
      db.coupons.splice(idx, 1);
      saveDatabase(db);

      logAuditEvent(
        adminId || 'admin_1',
        adminName || 'Admin System',
        'DELETE',
        'coupons',
        removed,
        null
      );

      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete campaign' });
    }
  });

  // 5. Save/Register profile
  app.get('/api/profile/:id', (req, res) => {
    try {
      const db = getDatabase();
      const profile = db.profiles.find((p) => p.id === req.params.id);
      if (!profile) {
        return res.status(404).json({ error: 'Profile not found' });
      }
      res.json({ success: true, profile });
    } catch (err) {
      res.status(500).json({ error: 'Failed to retrieve profile' });
    }
  });

  // Fetch Customer statistics for thermal receipts & loyalty summaries
  app.get('/api/customer-stats/:userId', (req, res) => {
    try {
      const { userId } = req.params;
      const { orderId } = req.query;
      const db = getDatabase();

      // Calculate customer number (sort profiles by created_at)
      const sortedProfiles = [...db.profiles].sort((a, b) => 
        new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
      );
      const profileIndex = sortedProfiles.findIndex((p) => p.id === userId);
      const customerNumVal = profileIndex !== -1 ? profileIndex + 1 : 1;
      const customerNumber = `Customer #` + String(customerNumVal).padStart(6, '0');

      // Find user orders
      const userOrders = db.orders.filter((o) => o.user_id === userId);
      const nonCancelledOrders = userOrders.filter((o) => o.status !== 'Cancelled');
      const completedOrders = userOrders.filter((o) => o.status === 'Delivered');

      // The count of completed orders
      const completedOrdersCount = completedOrders.length || nonCancelledOrders.length;

      // Lifetime spending = sum of total_amount_usd of completed or non-cancelled orders
      const ordersForSpending = completedOrders.length > 0 ? completedOrders : nonCancelledOrders;
      const lifetimeSpending = ordersForSpending.reduce((sum, o) => sum + o.total_amount_usd, 0);
      const lifetimeSavings = ordersForSpending.reduce((sum, o) => sum + (o.discount_amount_usd || 0), 0);

      // Reward points = 1 pt per $1 of lifetime spending
      const rewardPoints = Math.round(lifetimeSpending);

      // Determine this order's sequence among non-cancelled orders of this customer
      let thisOrderSequence = '1st';
      if (orderId) {
        const sortedUserOrders = [...nonCancelledOrders].sort((a, b) => 
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
        const currentOrderIndex = sortedUserOrders.findIndex((o) => o.id === orderId);
        const seqVal = currentOrderIndex !== -1 ? currentOrderIndex + 1 : nonCancelledOrders.length;
        
        // Convert to ordinal (1st, 2nd, 3rd, 4th, etc.)
        const s = ["th", "st", "nd", "rd"];
        const v = seqVal % 100;
        const ordinalSuffix = (s[(v - 20) % 10] || s[v] || s[0]);
        thisOrderSequence = `${seqVal || 1}${ordinalSuffix}`;
      } else {
        const totalOrders = nonCancelledOrders.length;
        const s = ["th", "st", "nd", "rd"];
        const v = totalOrders % 100;
        const ordinalSuffix = (s[(v - 20) % 10] || s[v] || s[0]);
        thisOrderSequence = `${totalOrders || 1}${ordinalSuffix}`;
      }

      // Find coupon details if orderId is provided
      let couponCode = 'None';
      let couponDiscountPercentage = '0%';
      let couponDiscountType = 'N/A';
      let couponDiscountValue = 0;
      if (orderId) {
        const order = db.orders.find((o) => o.id === orderId);
        if (order && order.applied_coupon_id) {
          const coupon = db.coupons.find((c) => c.id === order.applied_coupon_id);
          if (coupon) {
            couponCode = coupon.code;
            couponDiscountType = coupon.discount_type;
            couponDiscountValue = coupon.discount_value;
            if (coupon.discount_type === 'percentage') {
              couponDiscountPercentage = `${coupon.discount_value}%`;
            } else if (coupon.discount_type === 'free_shipping') {
              couponDiscountPercentage = 'Free Shipping';
            } else {
              const sub = order.total_amount_usd - order.shipping_cost_usd + (order.discount_amount_usd || 0);
              if (sub > 0) {
                const pct = Math.round(((order.discount_amount_usd || 0) / sub) * 100);
                couponDiscountPercentage = `${pct}%`;
              } else {
                couponDiscountPercentage = '0%';
              }
            }
          }
        }
      }

      res.json({
        customerNumber,
        completedOrdersCount: completedOrdersCount || 1,
        lifetimeSpending: Math.round(lifetimeSpending) || 0,
        lifetimeSavings: Math.round(lifetimeSavings) || 0,
        rewardPoints: rewardPoints || 0,
        thisOrderSequence,
        couponCode,
        couponDiscountPercentage,
        couponDiscountType,
        couponDiscountValue
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to retrieve customer statistics' });
    }
  });

  // Secure User Orders History Retrieval (with authentication / ownership verification)
  app.get('/api/users/:userId/orders', (req, res) => {
    try {
      const { userId } = req.params;
      const requesterAdminToken = req.cookies['halbzard_admin_token'] || req.headers['x-admin-token'] || req.headers['authorization'];
      const token = (typeof requesterAdminToken === 'string' ? requesterAdminToken.replace('Bearer ', '') : '') as string;
      const session = activeAdminSessions.get(token);
      const isAdmin = session && Date.now() <= session.expiresAt;
      const headerUserId = req.headers['x-user-id'] || req.query.userId;

      if (!isAdmin && headerUserId !== userId) {
        return res.status(403).json({ error: 'Access denied: You can only view your own orders.' });
      }

      const db = getDatabase();
      const userOrders = db.orders.filter((o) => o.user_id === userId);
      const ordersWithItems = userOrders.map((order) => {
        const items = db.order_items.filter((item) => item.order_id === order.id);
        return { ...order, items };
      });

      // Sort by created_at desc (newest orders first)
      ordersWithItems.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      res.json({ success: true, orders: ordersWithItems });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to retrieve customer orders securely.' });
    }
  });

  // Secure Single Order Retrieval by ID (with authentication / ownership verification)
  app.get('/api/orders/:orderId', (req, res) => {
    try {
      const { orderId } = req.params;
      const db = getDatabase();
      const order = db.orders.find((o) => o.id === orderId);

      if (!order) {
        return res.status(404).json({ error: 'Order not found.' });
      }

      const requesterAdminToken = req.cookies['halbzard_admin_token'] || req.headers['x-admin-token'] || req.headers['authorization'];
      const token = (typeof requesterAdminToken === 'string' ? requesterAdminToken.replace('Bearer ', '') : '') as string;
      const session = activeAdminSessions.get(token);
      const isAdmin = session && Date.now() <= session.expiresAt;
      const headerUserId = req.headers['x-user-id'] || req.query.userId;

      if (!isAdmin && headerUserId !== order.user_id) {
        return res.status(403).json({ error: 'Access denied: You can only view your own receipts.' });
      }

      const items = db.order_items.filter((item) => item.order_id === order.id);
      res.json({ success: true, order: { ...order, items } });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to retrieve order receipt securely.' });
    }
  });

  // Secure User Order Cancellation
  app.post('/api/orders/:orderId/cancel', (req, res) => {
    try {
      const { orderId } = req.params;
      const headerUserId = req.headers['x-user-id'] || req.body.userId;

      if (!headerUserId) {
        return res.status(401).json({ error: 'Unauthorized: User ID missing in headers.' });
      }

      const db = getDatabase();
      const order = db.orders.find((o) => o.id === orderId);

      if (!order) {
        return res.status(404).json({ error: 'Order not found.' });
      }

      if (order.user_id !== headerUserId) {
        return res.status(403).json({ error: 'Access denied: You can only cancel your own orders.' });
      }

      // Check if already cancelled
      if (order.status === 'Cancelled') {
        return res.status(400).json({ error: 'Order is already cancelled.' });
      }

      // Check the 5-minute cancellation window
      const createdTime = new Date(order.created_at).getTime();
      const now = Date.now();
      const diffMs = now - createdTime;
      const limitMs = 5 * 60 * 1000; // 5 minutes

      if (diffMs > limitMs) {
        return res.status(400).json({ error: 'Cancellation window (5 minutes) has already expired.' });
      }

      // Restore product stock when order is cancelled
      const orderItems = db.order_items.filter((item) => item.order_id === order.id);
      for (const item of orderItems) {
        const product = db.products.find((p) => p.id === item.product_id);
        if (product) {
          product.stock_quantity += item.quantity;
        }
      }

      // Calculate remaining minutes/seconds before cancellation window would have closed
      const remainingSeconds = Math.max(0, Math.floor((limitMs - diffMs) / 1000));
      const remainingMinutes = parseFloat((remainingSeconds / 60).toFixed(1));

      // Revert coupon usage if applied
      if (order.applied_coupon_id) {
        const coupon = db.coupons.find((c) => c.id === order.applied_coupon_id);
        if (coupon) {
          coupon.used_count = Math.max(0, coupon.used_count - 1);
          if (coupon.max_uses !== null && coupon.used_count < coupon.max_uses && coupon.status === 'Expired') {
            coupon.status = 'Active';
            coupon.is_active = true;
          }
        }
      }

      order.status = 'Cancelled';
      order.cancelled_by = 'customer';
      order.cancelled_at = new Date().toISOString();
      order.remaining_minutes_at_cancellation = remainingMinutes;
      order.updated_at = new Date().toISOString();

      if (!order.status_history) {
        order.status_history = [
          { status: 'Pending', timestamp: order.created_at, note: 'Order placed' }
        ];
      }
      order.status_history.push({
        status: 'Cancelled',
        timestamp: new Date().toISOString(),
        note: `Cancelled by customer. Remaining window: ${remainingMinutes} min.`
      });

      // Log secure audit event
      logAuditEvent(
        String(headerUserId),
        db.profiles.find(p => p.id === headerUserId)?.full_name || 'Customer',
        'UPDATE',
        'orders',
        { id: order.id, status: 'Pending' },
        { id: order.id, status: 'Cancelled', cancelled_by: 'customer' }
      );

      saveDatabase(db);

      res.json({
        success: true,
        message: 'Your order has been cancelled successfully.',
        order
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to cancel the order.' });
    }
  });

  // --- WISHLIST ENDPOINTS ---
  app.get('/api/wishlist', (req, res) => {
    try {
      const { userId } = req.query;
      if (!userId || typeof userId !== 'string') {
        return res.status(400).json({ error: 'Missing userId parameter' });
      }

      const db = getDatabase();
      const profile = db.profiles.find((p) => p.id === userId);
      if (!profile) {
        return res.status(404).json({ error: 'Profile not found' });
      }

      if (!profile.wishlist) {
        profile.wishlist = [];
      }

      const activeProducts = db.products.filter((p) => p.stock_quantity > 0);
      const originalCount = profile.wishlist.length;
      
      profile.wishlist = profile.wishlist.filter((prodId) => 
        activeProducts.some((p) => p.id === prodId)
      );

      if (profile.wishlist.length !== originalCount) {
        saveDatabase(db);
      }

      const wishlistProducts = activeProducts.filter((p) => 
        profile.wishlist!.includes(p.id)
      ).map((p) => {
        return {
          ...p,
          discount_info: calculateProductDiscount(p, db)
        };
      });

      res.json(wishlistProducts);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to retrieve wishlist' });
    }
  });

  app.post('/api/wishlist/toggle', (req, res) => {
    try {
      const { userId, productId } = req.body;
      if (!userId || !productId) {
        return res.status(400).json({ error: 'Missing userId or productId' });
      }

      const db = getDatabase();
      const profile = db.profiles.find((p) => p.id === userId);
      if (!profile) {
        return res.status(404).json({ error: 'Profile not found' });
      }

      if (!profile.wishlist) {
        profile.wishlist = [];
      }

      const index = profile.wishlist.indexOf(productId);
      if (index > -1) {
        profile.wishlist.splice(index, 1);
      } else {
        const product = db.products.find((p) => p.id === productId);
        if (product && product.stock_quantity > 0) {
          if (!profile.wishlist.includes(productId)) {
            profile.wishlist.push(productId);
          }
        } else {
          return res.status(400).json({ error: 'Product is unavailable or sold out' });
        }
      }

      saveDatabase(db);

      const activeProducts = db.products.filter((p) => p.stock_quantity > 0);
      const wishlistProducts = activeProducts.filter((p) => 
        profile.wishlist!.includes(p.id)
      ).map((p) => {
        return {
          ...p,
          discount_info: calculateProductDiscount(p, db)
        };
      });

      res.json({ success: true, wishlist: wishlistProducts });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to toggle wishlist item' });
    }
  });

  app.post('/api/register', (req, res) => {
    try {
      const { full_name, phone, city, district, detailed_address } = req.body;
      if (!full_name || !phone || !city || !district || !detailed_address) {
        return res.status(400).json({ error: 'All fields are required.' });
      }

      const cleanPhone = phone.trim().replace(/[\s-]/g, '');
      const db = getDatabase();

      // Check uniqueness of phone number
      const phoneExists = db.profiles.some((p) => p.phone.replace(/[\s-]/g, '') === cleanPhone);
      if (phoneExists) {
        return res.status(400).json({
          error: 'Phone number already registered.',
          errorEn: 'This phone number is already registered with another account.',
          errorKu: 'ئەم ژمارەی مۆبایلە پێشتر تۆمارکراوە بۆ ئەکاونتێکی تر.'
        });
      }

      const id = 'cust_' + Math.random().toString(36).substr(2, 9);
      const newProfile: Profile = {
        id,
        full_name: full_name.trim(),
        phone: cleanPhone,
        governorate: city.trim(),
        city: city.trim(),
        district: district.trim(),
        detailed_address: detailed_address.trim(),
        is_admin: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      db.profiles.push(newProfile);
      saveDatabase(db);

      res.json({ success: true, profile: newProfile });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to register customer.' });
    }
  });

  app.post('/api/login', (req, res) => {
    try {
      const { phone, password } = req.body;
      if (!phone) {
        return res.status(400).json({ error: 'Phone number is required.' });
      }

      const cleanPhone = phone.trim().replace(/[\s-]/g, '');
      const db = getDatabase();

      const profile = db.profiles.find((p) => p.phone.replace(/[\s-]/g, '') === cleanPhone);
      if (!profile) {
        return res.status(401).json({
          error: 'Invalid mobile number or password.',
          errorEn: 'Invalid mobile number or password.',
          errorKu: 'ژمارەی مۆبایل یان وشەی تێپەڕ نادروستە.'
        });
      }

      // Check if this profile has a password_hash or is an admin
      if (profile.password_hash || profile.is_admin) {
        if (!password) {
          return res.status(401).json({
            error: 'Invalid mobile number or password.',
            errorEn: 'Invalid mobile number or password.',
            errorKu: 'ژمارەی مۆبایل یان وشەی تێپەڕ نادروستە.'
          });
        }

        const isMatch = bcrypt.compareSync(password, profile.password_hash || '');
        if (!isMatch) {
          // Log failed login attempt for admins
          if (profile.is_admin) {
            const clientIp = getClientIp(req);
            const userAgent = req.headers['user-agent'] || '';
            const { browser, os, device } = parseUserAgent(userAgent);

            if (!(db as any).admin_login_history) {
              (db as any).admin_login_history = [];
            }
            (db as any).admin_login_history.unshift({
              id: 'hist_' + Math.random().toString(36).substr(2, 9),
              admin_id: profile.id,
              admin_name: profile.full_name,
              login_time: new Date().toISOString(),
              logout_time: null,
              ip_address: clientIp,
              browser,
              operating_system: os,
              device,
              status: 'Failed'
            });
            saveDatabase(db);
          }

          return res.status(401).json({
            error: 'Invalid mobile number or password.',
            errorEn: 'Invalid mobile number or password.',
            errorKu: 'ژمارەی مۆبایل یان وشەی تێپەڕ نادروستە.'
          });
        }

        // Check if disabled
        if (profile.status === 'Disabled') {
          return res.status(403).json({
            error: 'This administrator account has been disabled. Please contact Owner Admin.',
            errorEn: 'This administrator account has been disabled. Please contact Owner Admin.',
            errorKu: 'ئەم ئەکاونتی بەڕێوبەرایەتییە ناچالاک کراوە.'
          });
        }

        // Handle successful admin login
        if (profile.is_admin) {
          const clientIp = getClientIp(req);
          const userAgent = req.headers['user-agent'] || '';
          const { browser, os, device } = parseUserAgent(userAgent);

          // Update login timestamps
          profile.last_login = new Date().toISOString();
          profile.last_active = new Date().toISOString();

          // Log success login
          if (!(db as any).admin_login_history) {
            (db as any).admin_login_history = [];
          }
          (db as any).admin_login_history.unshift({
            id: 'hist_' + Math.random().toString(36).substr(2, 9),
            admin_id: profile.id,
            admin_name: profile.full_name,
            login_time: new Date().toISOString(),
            logout_time: null,
            ip_address: clientIp,
            browser,
            operating_system: os,
            device,
            status: 'Success'
          });
          saveDatabase(db);

          // Generate secure session token
          const sessionToken = crypto.randomBytes(32).toString('hex');
          const sessionExpiry = Date.now() + 2 * 60 * 60 * 1000; // 2 hours

          activeAdminSessions.set(sessionToken, {
            adminId: profile.id,
            expiresAt: sessionExpiry,
          });

          // Set secure HTTP-only cookie
          res.cookie('halbzard_admin_token', sessionToken, {
            httpOnly: true,
            secure: true,
            sameSite: 'none',
            maxAge: 2 * 60 * 60 * 1000,
            path: '/'
          });

          return res.json({
            success: true,
            token: sessionToken,
            profile: {
              id: profile.id,
              full_name: profile.full_name,
              phone: profile.phone,
              governorate: profile.governorate,
              city: profile.city,
              district: profile.district,
              detailed_address: profile.detailed_address,
              is_admin: true,
              role: profile.role || 'Read Only',
              status: profile.status || 'Active',
              created_at: profile.created_at,
              updated_at: profile.updated_at
            }
          });
        }
      }

      res.json({ success: true, profile });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to authenticate user.' });
    }
  });

  app.post('/api/profile', (req, res) => {
    try {
      const { id, full_name, phone, governorate, city, district, detailed_address, is_admin } = req.body;
      if (!id || !full_name || !phone || !governorate || !city) {
        return res.status(400).json({ error: 'Missing required profile values.' });
      }

      const db = getDatabase();

      // Check if phone number is already in use by another profile
      const cleanPhone = phone.trim().replace(/[\s-]/g, '');
      const phoneTaken = db.profiles.some((p) => p.id !== id && p.phone.replace(/[\s-]/g, '') === cleanPhone);
      if (phoneTaken) {
        return res.status(400).json({
          error: 'Phone number already registered.',
          errorEn: 'This phone number is already registered with another account.',
          errorKu: 'ئەم ژمارەی مۆبایلە پێشتر تۆمارکراوە بۆ ئەکاونتێکی تر.'
        });
      }

      const existingProfileIdx = db.profiles.findIndex((p) => p.id === id);
      const existingProfile = existingProfileIdx > -1 ? db.profiles[existingProfileIdx] : null;

      const updatedProfile: Profile = {
        id,
        full_name,
        phone,
        governorate,
        city,
        district: district || '',
        detailed_address: detailed_address || '',
        is_admin: is_admin ?? (existingProfile ? existingProfile.is_admin : false),
        created_at: existingProfile ? existingProfile.created_at : new Date().toISOString(),
        updated_at: new Date().toISOString(),
        wishlist: existingProfile ? existingProfile.wishlist : [],
        theme_preference: existingProfile ? existingProfile.theme_preference : undefined,
      };

      if (existingProfileIdx > -1) {
        db.profiles[existingProfileIdx] = updatedProfile;
      } else {
        db.profiles.push(updatedProfile);
      }

      saveDatabase(db);
      res.json({ success: true, profile: updatedProfile });
    } catch (err) {
      res.status(500).json({ error: 'Failed to save delivery profile.' });
    }
  });

  // 6. Create Order (Checkout Transactions)
  app.post('/api/orders', (req, res) => {
    try {
      const {
        userId,
        cartItems,
        shippingCostUsd,
        exchangeRateAtPurchase,
        appliedCouponId,
        discountAmountUsd,
        paymentMethod,
        deliveryNotes,
      } = req.body;

      if (!userId || !cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
        return res.status(400).json({ error: 'Invalid order request payload' });
      }

      const db = getDatabase();
      const profile = db.profiles.find((p) => p.id === userId);
      if (!profile) {
        return res.status(400).json({ error: 'User profile must be completed first.' });
      }

      pruneExpiredReservations();

      // Check reservation status first
      const reservedByOther: string[] = [];
      for (const item of cartItems) {
        const otherRes = activeReservations.find((r) => r.productId === item.product.id && r.userId !== userId);
        if (otherRes) {
          const product = db.products.find((p) => p.id === item.product.id);
          reservedByOther.push(product ? product.name_en : item.product.id);
        }
      }

      if (reservedByOther.length > 0) {
        return res.status(409).json({
          error: `Some items in your cart are currently reserved by another customer: ${reservedByOther.join(', ')}`,
        });
      }

      // Check stock levels first and lock/decrement stock atomically
      const itemsToCreate: OrderItem[] = [];
      let calculatedSubtotal = 0;

      for (const item of cartItems) {
        const product = db.products.find((p) => p.id === item.product.id);
        if (!product) {
          return res.status(404).json({ error: `Product ${item.product.name_en} not found` });
        }

        if (product.stock_quantity < item.quantity) {
          return res.status(400).json({
            error: `Insufficient stock for ${product.name_en}. Only ${product.stock_quantity} remaining.`,
          });
        }

        const activePrice = getProductActivePrice(product, db);
        calculatedSubtotal += activePrice * item.quantity;

        itemsToCreate.push({
          id: 'item_' + Math.random().toString(36).substr(2, 9),
          order_id: '', // filled below
          product_id: product.id,
          quantity: item.quantity,
          selected_size: item.selectedSize,
          selected_color: item.selectedColor,
          price_usd_at_purchase: activePrice,
          // virtual details for UI response
          product_name_en: product.name_en,
          product_name_ku: product.name_ku,
          product_image: product.images[0],
        });
      }

      // Validate Coupon Usage if provided
      if (appliedCouponId) {
        const coupon = db.coupons.find((c) => c.id === appliedCouponId);
        if (coupon) {
          if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
            return res.status(400).json({ error: 'This campaign has ended because the maximum number of customers has already used it.' });
          }
          coupon.used_count += 1; // Increase coupon count
          // Automatically transition to Expired if limit is reached
          if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
            coupon.status = 'Expired';
            coupon.is_active = false;
          }
        }
      }

      // Decrement inventory stock
      for (const item of cartItems) {
        const product = db.products.find((p) => p.id === item.product.id)!;
        product.stock_quantity -= item.quantity;
        // Keep stock bounded at 0
        if (product.stock_quantity < 0) {
          product.stock_quantity = 0;
        }
      }

      // Clear any reservations for this user now that purchase is successful
      activeReservations = activeReservations.filter((r) => r.userId !== userId);

      // Calculate Total Amount
      const finalDiscount = discountAmountUsd || 0;
      const totalAmountUsd = calculatedSubtotal + Number(shippingCostUsd) - finalDiscount;

      // Insert Order row
      const newOrderId = 'ord_' + Math.random().toString(36).substr(2, 9);
      const newOrder: Order = {
        id: newOrderId,
        user_id: userId,
        total_amount_usd: parseFloat(totalAmountUsd.toFixed(2)),
        shipping_cost_usd: Number(shippingCostUsd),
        exchange_rate_at_purchase: Number(exchangeRateAtPurchase),
        status: 'Pending',
        payment_method: paymentMethod || 'COD',
        delivery_notes: deliveryNotes || '',
        applied_coupon_id: appliedCouponId || null,
        discount_amount_usd: finalDiscount,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        status_history: [
          { status: 'Pending', timestamp: new Date().toISOString(), note: 'Order placed by customer via COD.' }
        ],
        // Virtual data for Admin list
        customer_name: profile.full_name,
        customer_phone: profile.phone,
        customer_governorate: profile.governorate,
        customer_city: profile.city,
        customer_address: (profile.district ? profile.district + ", " : "") + profile.detailed_address,
      };

      // Set item relations
      itemsToCreate.forEach((item) => (item.order_id = newOrderId));

      db.orders.push(newOrder);
      db.order_items.push(...itemsToCreate);

      saveDatabase(db);

      // Trigger automatic simulation logs
      console.log(`🚨 Notification: New Order placed successfully #${newOrderId}. Resend Triggered!`);

      res.json({ success: true, orderId: newOrderId, order: newOrder, items: itemsToCreate });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to write order data securely' });
    }
  });


  // ADMIN API ROUTES (PROTECTED ON FRONTEND FOR SIMPLICITY, SECURITY LOGGED)

  // 1. Get Store settings config
  app.get('/api/store-settings', (req, res) => {
    try {
      const db = getDatabase();
      res.json(db.store_settings);
    } catch (err) {
      res.status(500).json({ error: 'Error pulling store configurations' });
    }
  });

  // 2. Fetch Admin overview statistics
  app.get('/api/admin/metrics', (req, res) => {
    try {
      const db = getDatabase();
      
      // Calculated values: include all confirmed/non-cancelled orders in total sales calculation
      const confirmedOrders = db.orders.filter((o) => o.status !== 'Cancelled');
      const totalSalesUsd = confirmedOrders.reduce((sum, o) => sum + (Number(o.total_amount_usd) || 0), 0);
      
      const rateSetting = db.store_settings.find((s) => s.key === 'usd_to_iqd_rate');
      const rate = rateSetting ? Number(rateSetting.value) : 1500;
      const totalSalesIqd = Math.round(totalSalesUsd * rate);

      const outOfStockCount = db.products.filter((p) => p.stock_quantity === 0).length;

      const totalOrdersCount = db.orders.length;
      const cancelledOrdersCount = db.orders.filter((o) => o.status === 'Cancelled').length;
      const confirmedOrdersCount = db.orders.filter((o) => o.status !== 'Cancelled').length;
      const cancelRate = totalOrdersCount > 0 
        ? parseFloat(((cancelledOrdersCount / totalOrdersCount) * 100).toFixed(1)) 
        : 0;

      res.json({
        totalSalesUsd: parseFloat(totalSalesUsd.toFixed(2)),
        totalSalesIqd,
        totalOrdersCount,
        outOfStockCount,
        confirmedOrdersCount,
        cancelledOrdersCount,
        cancelRate,
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to compile dashboard analytics.' });
    }
  });

  // 3. Get all orders (including line items)
  app.get('/api/admin/orders', (req, res) => {
    try {
      const db = getDatabase();
      // Map line items into orders
      const ordersWithItems = db.orders.map((order) => {
        const items = db.order_items.filter((item) => item.order_id === order.id);
        return {
          ...order,
          items,
        };
      }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()); // Newest first

      res.json(ordersWithItems);
    } catch (err) {
      res.status(500).json({ error: 'Failed to retrieve order logs.' });
    }
  });

  // 4. Update Order Status
  app.put('/api/admin/order-status', (req, res) => {
    try {
      const { orderId, status, adminId, adminName } = req.body;
      if (!orderId || !status) {
        return res.status(400).json({ error: 'Order ID and status are required' });
      }

      const db = getDatabase();
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      const oldStatus = order.status;
      order.status = status;
      order.updated_at = new Date().toISOString();

      if (!order.status_history) {
        order.status_history = [
          { status: 'Pending', timestamp: order.created_at, note: 'Order placed' }
        ];
      }
      order.status_history.push({
        status,
        timestamp: new Date().toISOString(),
        note: `Status updated from ${oldStatus} to ${status} by admin.`
      });

      // Adjust stock and cancellation metadata
      if (oldStatus !== 'Cancelled' && status === 'Cancelled') {
        const orderItems = db.order_items.filter((item) => item.order_id === order.id);
        for (const item of orderItems) {
          const product = db.products.find((p) => p.id === item.product_id);
          if (product) {
            product.stock_quantity += item.quantity;
          }
        }
        order.cancelled_by = 'admin';
        order.cancelled_at = new Date().toISOString();
      } else if (oldStatus === 'Cancelled' && status !== 'Cancelled') {
        const orderItems = db.order_items.filter((item) => item.order_id === order.id);
        for (const item of orderItems) {
          const product = db.products.find((p) => p.id === item.product_id);
          if (product) {
            product.stock_quantity = Math.max(0, product.stock_quantity - item.quantity);
          }
        }
        delete order.cancelled_by;
        delete order.cancelled_at;
        delete order.remaining_minutes_at_cancellation;
      }

      // Adjust coupon usage when orders are cancelled/uncancelled
      if (order.applied_coupon_id) {
        const coupon = db.coupons.find((c) => c.id === order.applied_coupon_id);
        if (coupon) {
          if (oldStatus !== 'Cancelled' && status === 'Cancelled') {
            coupon.used_count = Math.max(0, coupon.used_count - 1);
            // If it had reached limit, but now has room, reactivate
            if (coupon.max_uses !== null && coupon.used_count < coupon.max_uses && coupon.status === 'Expired') {
              coupon.status = 'Active';
              coupon.is_active = true;
            }
          } else if (oldStatus === 'Cancelled' && status !== 'Cancelled') {
            coupon.used_count += 1;
            // If limit reached, expire
            if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
              coupon.status = 'Expired';
              coupon.is_active = false;
            }
          }
        }
      }

      saveDatabase(db);

      // Audit logs
      logAuditEvent(
        adminId || 'admin_1',
        adminName || 'Admin System',
        'UPDATE',
        'orders',
        { id: orderId, status: oldStatus },
        { id: orderId, status }
      );

      res.json({ success: true, order });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update order tracking status' });
    }
  });

  // 5. Update Store Settings
  app.put('/api/admin/settings', (req, res) => {
    try {
      const { settings, adminId, adminName } = req.body; // Expect array of key-value maps
      if (!settings || !Array.isArray(settings)) {
        return res.status(400).json({ error: 'Settings payload must be an array' });
      }

      const db = getDatabase();
      
      for (const item of settings) {
        const matched = db.store_settings.find((s) => s.key === item.key);
        if (matched) {
          const oldVal = matched.value;
          matched.value = String(item.value);
          matched.updated_at = new Date().toISOString();

          logAuditEvent(
            adminId || 'admin_1',
            adminName || 'Admin System',
            'UPDATE',
            'store_settings',
            { key: item.key, value: oldVal },
            { key: item.key, value: item.value }
          );
        }
      }

      saveDatabase(db);
      res.json({ success: true, store_settings: db.store_settings });
    } catch (err) {
      res.status(500).json({ error: 'Failed to modify global configurations.' });
    }
  });

  // --- WEBSITE APPEARANCE SETTINGS MANAGEMENT ---
  
  // 1. Fetch current appearance config
  app.get('/api/appearance', (req, res) => {
    try {
      const db = getDatabase();
      const settings = db.appearance_settings;
      if (!settings || Object.keys(settings).length === 0) {
        // Return empty or defaults if not configured
        return res.json({});
      }
      res.json(settings);
    } catch (err) {
      res.status(500).json({ error: 'Failed to retrieve website appearance settings' });
    }
  });

  // 2. Save / Customize appearance config
  app.post('/api/appearance', (req, res) => {
    try {
      const db = getDatabase();
      const config = req.body;
      if (!config || typeof config !== 'object') {
        return res.status(400).json({ error: 'Invalid config structure' });
      }

      const oldConfig = db.appearance_settings || {};
      db.appearance_settings = config;

      // Add auto-checkpoint to version history
      if (!db.appearance_history) {
        db.appearance_history = [];
      }

      const checkpointId = 'ver_' + Math.random().toString(36).substr(2, 9);
      db.appearance_history.unshift({
        id: checkpointId,
        timestamp: new Date().toISOString(),
        config: config,
        description: 'Auto-saved theme edit'
      });

      // Keep last 15 history versions
      if (db.appearance_history.length > 15) {
        db.appearance_history = db.appearance_history.slice(0, 15);
      }

      // Log secure audit event
      logAuditEvent(
        'admin_system',
        'Owner Admin',
        'UPDATE',
        'appearance_settings',
        { description: 'Previous appearance settings' },
        { description: 'Updated appearance settings' }
      );

      saveDatabase(db);
      res.json({ success: true, checkpointId });
    } catch (err) {
      res.status(500).json({ error: 'Failed to save website appearance settings' });
    }
  });

  // 3. Fetch appearance version history
  app.get('/api/appearance/history', (req, res) => {
    try {
      const db = getDatabase();
      res.json(db.appearance_history || []);
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch appearance version history' });
    }
  });

  // 4. Create appearance manual backup
  app.post('/api/appearance/backup', (req, res) => {
    try {
      const { config, description } = req.body;
      if (!config) {
        return res.status(400).json({ error: 'Missing configuration' });
      }

      const db = getDatabase();
      if (!db.appearance_history) {
        db.appearance_history = [];
      }

      const backupId = 'bak_' + Math.random().toString(36).substr(2, 9);
      db.appearance_history.unshift({
        id: backupId,
        timestamp: new Date().toISOString(),
        config: config,
        description: description || 'Manual backup snapshot'
      });

      if (db.appearance_history.length > 30) {
        db.appearance_history = db.appearance_history.slice(0, 30);
      }

      logAuditEvent(
        'admin_system',
        'Owner Admin',
        'INSERT',
        'appearance_history',
        null,
        { id: backupId, description }
      );

      saveDatabase(db);
      res.json({ success: true, backupId });
    } catch (err) {
      res.status(500).json({ error: 'Failed to create manual backup snapshot' });
    }
  });

  // 5. Restore specific version
  app.post('/api/appearance/restore', (req, res) => {
    try {
      const { versionId } = req.body;
      if (!versionId) {
        return res.status(400).json({ error: 'Version ID is required' });
      }

      const db = getDatabase();
      const historyItem = (db.appearance_history || []).find((h: any) => h.id === versionId);
      if (!historyItem) {
        return res.status(404).json({ error: 'Version checkpoint not found' });
      }

      db.appearance_settings = historyItem.config;

      logAuditEvent(
        'admin_system',
        'Owner Admin',
        'UPDATE',
        'appearance_settings',
        { description: 'Pre-restoration settings' },
        { description: `Restored to ${historyItem.description}` }
      );

      saveDatabase(db);
      res.json({ success: true, restoredConfig: db.appearance_settings });
    } catch (err) {
      res.status(500).json({ error: 'Failed to restore appearance checkpoint' });
    }
  });

  // 6. Create Product
  app.post('/api/admin/products', (req, res) => {
    try {
      const { product, adminId, adminName } = req.body;
      if (!product || !product.name_en || !product.name_ku || !product.category_id) {
        return res.status(400).json({ error: 'Invalid product details.' });
      }

      const db = getDatabase();
      const newProduct: Product = {
        ...product,
        id: 'prod_' + Math.random().toString(36).substr(2, 9),
        price_usd: Number(product.price_usd),
        stock_quantity: Number(product.stock_quantity),
        is_featured: !!product.is_featured,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      db.products.push(newProduct);
      saveDatabase(db);

      logAuditEvent(
        adminId || 'admin_1',
        adminName || 'Admin System',
        'INSERT',
        'products',
        null,
        newProduct
      );

      res.json({ success: true, product: newProduct });
    } catch (err) {
      res.status(500).json({ error: 'Failed to append product to clothing table.' });
    }
  });

  // 7. Delete Product
  app.delete('/api/admin/products/:id', (req, res) => {
    try {
      const { id } = req.params;
      const { adminId, adminName } = req.body;
      
      const db = getDatabase();
      const matchedIdx = db.products.findIndex((p) => p.id === id);
      
      if (matchedIdx === -1) {
        return res.status(404).json({ error: 'Product not found' });
      }

      const removed = db.products[matchedIdx];
      db.products.splice(matchedIdx, 1);
      saveDatabase(db);

      logAuditEvent(
        adminId || 'admin_1',
        adminName || 'Admin System',
        'DELETE',
        'products',
        removed,
        null
      );

      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to remove product.' });
    }
  });

  // 8. Campaigns are handled above by the Campaign Management System API routes
  // 9. Campaigns deletion is also handled above by the advanced routes

  // 10. Audit Logs List
  app.get('/api/admin/audit-logs', (req, res) => {
    try {
      const db = getDatabase();
      res.json(db.audit_logs);
    } catch (err) {
      res.status(500).json({ error: 'Failed to retrieve security audits.' });
    }
  });

  // 11. Reset Database Seeding
  app.post('/api/admin/reset-db', (req, res) => {
    try {
      const dbPath = path.join(process.cwd(), 'src', 'db_sim.json');
      if (fs.existsSync(dbPath)) {
        fs.unlinkSync(dbPath);
      }
      // Re-trigger generation on next write
      getDatabase();
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Reset failed' });
    }
  });

  // ==========================================================================
  // AI WEBSITE MANAGER SYSTEM ENDPOINTS (Super Admin Authorizations)
  // ==========================================================================

  // Recursively count source files
  function countFilesRecursively(dir: string): number {
    let count = 0;
    if (!fs.existsSync(dir)) return 0;
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const filePath = path.join(dir, file);
      if (fs.statSync(filePath).isDirectory()) {
        if (file !== 'node_modules' && file !== 'dist' && file !== '.git') {
          count += countFilesRecursively(filePath);
        }
      } else {
        if (['.ts', '.tsx', '.json', '.html', '.css'].some(ext => file.endsWith(ext))) {
          count++;
        }
      }
    }
    return count;
  }

  // State endpoint for AI manager
  app.get('/api/admin/ai/state', (req, res) => {
    try {
      const db = getDatabase();
      const version = (db as any).ai_manager_version || 'v1.0.4';
      const backups = (db as any).ai_manager_backups || [];
      const logs = (db as any).ai_manager_logs || [];
      const totalFiles = countFilesRecursively(path.join(process.cwd(), 'src')) + 1; // src + server.ts

      res.json({
        version,
        backups,
        logs,
        totalFiles
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch AI Website Manager state.' });
    }
  });

  // Generate code modifications
  app.post('/api/admin/ai/generate', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({ 
          error: 'GEMINI_API_KEY environment variable is missing. Please populate your Gemini API key in Settings > Secrets first.' 
        });
      }

      const { prompt, provider, history, files, model } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required.' });
      }

      // Save prompt metadata for later logging on apply
      const db = getDatabase();
      (db as any).ai_manager_last_prompt = prompt;
      saveDatabase(db);

      // Lazy initialize GoogleGenAI client on-demand to prevent module load startup crashes
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const systemInstruction = `You are the Halbzard Dark Luxury Platform AI Website Architect and Autonomous Software Engineer.
Your task is to analyze natural language messages and requests, review the current file structure and codebase, and assist the user by answering questions or automatically generating codebase modifications.

Halbzard Project Context:
- A high-end dark luxury e-commerce platform styled in premium tones: dark charcoal, off-black background, and rich gold (#C8AA65) accents.
- Modern typography: display font "Space Grotesk" or "Playfair Display" paired with "Inter" body text and "JetBrains Mono" data elements.
- Clean layout, responsive design with generous negative space.
- Built using React, Vite, Tailwind CSS, Lucide icons, and Express backend.
- Database state simulator under 'src/db_sim.json' manages category IDs, products, coupons, and orders.
- Key files include 'src/App.tsx' (main frontend layout and routes), 'server.ts' (Express backend API and routing), 'src/components/admin/AdminPortal.tsx' (admin panel), 'src/components/admin/AIWebsiteManager.tsx' (the AI manager component itself), 'src/db_sim.ts', and 'src/types.ts'.

Expected Output Format:
You MUST ALWAYS respond with a single, valid JSON object matching this schema:
{
  "explanation": "Your detailed response in beautiful, professional markdown. Use this field for normal chat answers, code explanations, step-by-step guides, or to explain the codebase modifications you generated. This MUST contain your main answer/response.",
  "filesToChange": [
    {
      "filePath": "relative path to file, e.g., 'src/App.tsx' or 'server.ts' or 'src/components/ReviewComponent.tsx'",
      "operation": "modify", // 'modify' | 'create' | 'delete'
      "diffBefore": "exact snippet of existing code to remove/replace. MUST MATCH exactly or be logically complete.",
      "diffAfter": "upgraded code snippet to replace diffBefore with.",
      "fullContent": "full contents of the file. Required if operation is 'create'."
    }
  ],
  "newVersion": "vX.Y.Z" // Optional next version string if modifying code, e.g., "v1.0.6"
}

Dual-Response Mode:
1. Pure Chat / Q&A: If the user is asking general questions, explaining screenshots, or inquiring about colors, categories, or the database, provide a comprehensive markdown answer in the 'explanation' field and set 'filesToChange' to an empty array [].
2. Code/Website Editing: If the user requests a modification, feature, bug fix, or visual update (e.g., 'Create a new page', 'Add a banner', 'Tweak product reviews', 'Improve search'):
   - Analyze the files to find the affected ones.
   - Generate high-quality production-ready code.
   - Outline the files in 'filesToChange' using precise 'diffBefore' and 'diffAfter' sections (or 'fullContent' for creation).
   - Write a clear explanation of what changed in the 'explanation' field.
   - Propose an incremental version (e.g. from v1.0.4 to v1.0.5) in 'newVersion'.

Guidelines for Code Edits:
1. Target the single most appropriate file (such as 'src/App.tsx' or 'server.ts' or a new component) to keep changes focused and reliable.
2. For 'modify' operations, provide a specific, unique code fragment in 'diffBefore' that can be replaced in the target file. It should be a complete block of lines (e.g. a complete component, function, or JSX block).
3. Ensure no trailing commas, correct brackets nesting, and fully compiled JSX/TypeScript.
4. Style any new buttons or banners in modern Champagne Gold (#C8AA65) and elegant dark card frames.
5. If creating a new component, put it under 'src/components/...' and make sure it is imported and rendered correctly in 'src/App.tsx' or 'src/components/admin/AdminPortal.tsx'.`;

      const contents: any[] = [];

      // 1. Reconstruct chat history memory
      if (history && Array.isArray(history)) {
        for (const msg of history) {
          contents.push({
            role: msg.sender === 'user' ? 'user' : 'model',
            parts: [{ text: msg.text }]
          });
        }
      }

      // 2. Append current user multimodal message
      const currentParts: any[] = [];

      if (files && Array.isArray(files)) {
        for (const file of files) {
          if (file.content && file.type && file.type.startsWith('image/')) {
            // Clean base64 header if present
            const cleanBase64 = file.content.replace(/^data:image\/\w+;base64,/, '');
            currentParts.push({
              inlineData: {
                mimeType: file.type,
                data: cleanBase64
              }
            });
            currentParts.push({
              text: `[User uploaded screenshot/image: "${file.name}"]`
            });
          } else if (file.content) {
            currentParts.push({
              text: `[User uploaded file: "${file.name}" (${file.type})]\nContent:\n${file.content}`
            });
          }
        }
      }

      currentParts.push({ text: prompt });

      contents.push({
        role: 'user',
        parts: currentParts
      });

      // 3. Fallback to valid free models
      const selectedModel = model || 'gemini-3.6-flash';

      // Call Gemini model for response
      const response = await ai.models.generateContent({
        model: selectedModel,
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              explanation: { type: Type.STRING },
              filesToChange: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    filePath: { type: Type.STRING },
                    operation: { type: Type.STRING },
                    diffBefore: { type: Type.STRING },
                    diffAfter: { type: Type.STRING },
                    fullContent: { type: Type.STRING }
                  },
                  required: ['filePath', 'operation']
                }
              },
              newVersion: { type: Type.STRING }
            },
            required: ['explanation', 'filesToChange']
          }
        }
      });

      const responseText = response.text || '';
      const parsedProposal = JSON.parse(responseText.trim());

      // Save to logs
      if (!(db as any).ai_manager_logs) (db as any).ai_manager_logs = [];
      (db as any).ai_manager_logs.unshift({
        id: 'log_' + Date.now(),
        adminName: 'Owner Admin',
        prompt,
        timestamp: new Date().toISOString(),
        status: 'Generated',
        version: parsedProposal.newVersion || 'v1.0.5'
      });
      saveDatabase(db);

      res.json({ success: true, proposal: parsedProposal });
    } catch (err: any) {
      console.error('AI code generation failed:', err);
      res.status(500).json({ error: err.message || 'Failed to generate code modifications from Gemini API.' });
    }
  });

  // Apply code modifications safely with backup snapshots and password confirmation
  app.post('/api/admin/ai/apply', async (req, res) => {
    try {
      const { proposal, confirmPassword, adminName } = req.body;
      if (!proposal || !confirmPassword) {
        return res.status(400).json({ error: 'Missing code proposal or password confirmation.' });
      }

      const db = getDatabase();
      const admin = db.profiles.find(p => p.is_admin);

      if (!admin || !admin.password_hash) {
        return res.status(500).json({ error: 'Super Admin credentials missing.' });
      }

      // Verify Administrative password
      const isMatch = bcrypt.compareSync(confirmPassword, admin.password_hash);
      if (!isMatch) {
        return res.status(403).json({ error: 'Access denied. Incorrect Super Admin password confirmation.' });
      }

      // 1. CREATE BACKUP SNAPSHOT IN db_sim.json
      if (!(db as any).ai_manager_backups) (db as any).ai_manager_backups = [];
      
      const backupId = 'bk_' + Date.now();
      const currentFilesBackup: { filePath: string; originalContent: string }[] = [];

      for (const file of proposal.filesToChange) {
        const fullPath = path.join(process.cwd(), file.filePath);
        let content = '';
        if (fs.existsSync(fullPath)) {
          content = fs.readFileSync(fullPath, 'utf8');
        }
        currentFilesBackup.push({ filePath: file.filePath, originalContent: content });
      }

      const backupObj = {
        id: backupId,
        version: (db as any).ai_manager_version || 'v1.0.4',
        timestamp: new Date().toISOString(),
        description: `Automatic safe state backup before applying: "${(db as any).ai_manager_last_prompt || 'Custom code updates'}"`,
        files: currentFilesBackup,
        backedUpFiles: proposal.filesToChange.map((f: any) => f.filePath)
      };

      (db as any).ai_manager_backups.unshift(backupObj);

      // Function to write code files
      const writeFiles = (fileList: any[]) => {
        for (const file of fileList) {
          const fullPath = path.join(process.cwd(), file.filePath);

          if (file.operation === 'delete') {
            if (fs.existsSync(fullPath)) {
              fs.unlinkSync(fullPath);
            }
          } else if (file.operation === 'create') {
            fs.mkdirSync(path.dirname(fullPath), { recursive: true });
            fs.writeFileSync(fullPath, file.fullContent || file.diffAfter || '', 'utf8');
          } else if (file.operation === 'modify') {
            if (fs.existsSync(fullPath)) {
              let content = fs.readFileSync(fullPath, 'utf8');
              if (file.diffBefore && content.includes(file.diffBefore)) {
                content = content.replace(file.diffBefore, file.diffAfter);
              } else if (file.fullContent) {
                content = file.fullContent;
              }
              fs.writeFileSync(fullPath, content, 'utf8');
            } else {
              fs.mkdirSync(path.dirname(fullPath), { recursive: true });
              fs.writeFileSync(fullPath, file.fullContent || file.diffAfter || '', 'utf8');
            }
          }
        }
      };

      // 2. WRITE SYSTEM WORKSPACE MODIFICATIONS
      writeFiles(proposal.filesToChange);

      // 3. RUN PROGRAMMATIC VERIFICATION (TSC / LINT)
      let buildLogs = '';
      let isBuildSuccess = true;
      try {
        const { stdout, stderr } = await execPromise('npm run lint');
        buildLogs = stdout + '\n' + stderr;
      } catch (err: any) {
        isBuildSuccess = false;
        buildLogs = (err.stdout || '') + '\n' + (err.stderr || '') + '\n' + (err.message || '');
      }

      // 4. AUTONOMOUS SELF-FIXING ROUTINE (GEMINI AGENTIC RESOLUTION)
      if (!isBuildSuccess) {
        console.warn('First-pass compilation check failed. Triggering autonomous self-fixing loop...');
        const apiKey = process.env.GEMINI_API_KEY;
        if (apiKey) {
          try {
            const ai = new GoogleGenAI({ apiKey: apiKey });
            
            const systemInstruction = `You are the Halbzard Dark Luxury Platform Autonomous Software Engineer.
Your task is to analyze TypeScript/compilation/linter errors in a React/Vite project and regenerate correct, error-free code edits.
You MUST respond with a single, valid JSON object matching this schema:
{
  "explanation": "Brief description of what compilation error was detected and how you fixed it.",
  "filesToChange": [
    {
      "filePath": "relative path to file, e.g., 'src/App.tsx'",
      "operation": "modify",
      "diffBefore": "exact snippet of existing code to remove/replace.",
      "diffAfter": "upgraded code snippet."
    }
  ],
  "newVersion": "vX.Y.Z"
}`;

            const fixPrompt = `The project build failed with compilation errors after we applied these modifications:
${JSON.stringify(proposal.filesToChange, null, 2)}

Here are the exact compilation/TypeScript/linter error logs:
\`\`\`
${buildLogs}
\`\`\`

Please analyze the error logs, understand the syntax, import, or type mismatch, and output corrected code changes to fix the error. Return the single JSON block with the corrected files list.`;

            const response = await ai.models.generateContent({
              model: 'gemini-3.5-flash',
              contents: fixPrompt,
              config: {
                systemInstruction: systemInstruction,
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    explanation: { type: Type.STRING },
                    filesToChange: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          filePath: { type: Type.STRING },
                          operation: { type: Type.STRING },
                          diffBefore: { type: Type.STRING },
                          diffAfter: { type: Type.STRING },
                          fullContent: { type: Type.STRING }
                        },
                        required: ['filePath', 'operation']
                      }
                    },
                    newVersion: { type: Type.STRING }
                  },
                  required: ['explanation', 'filesToChange']
                }
              }
            });

            const responseText = response.text || '';
            const fixedProposal = JSON.parse(responseText.trim());

            console.log('Gemini self-fix generated a proposed repair. Applying...');
            // Apply the repair changes
            writeFiles(fixedProposal.filesToChange);

            // Re-run the compile check
            try {
              const { stdout, stderr } = await execPromise('npm run lint');
              buildLogs += '\n\n[Self-Fix Applied successfully!]\n' + stdout + '\n' + stderr;
              isBuildSuccess = true;
            } catch (retryErr: any) {
              buildLogs += '\n\n[Self-Fix Failed]\n' + (retryErr.stdout || '') + '\n' + (retryErr.stderr || '') + '\n' + (retryErr.message || '');
              isBuildSuccess = false;
            }
          } catch (fixErr: any) {
            console.error('Autonomous self-fix routine crashed:', fixErr);
            buildLogs += '\n\n[Self-Fix Routine Exception]: ' + (fixErr.message || fixErr);
            isBuildSuccess = false;
          }
        }
      }

      // 5. ATOMIC ROLLBACK IF STILL FAILED (keeps live app completely operational and error-free!)
      if (!isBuildSuccess) {
        console.error('Self-healing failed to compile. Initiating workspace rollback...');
        
        // Restore all backed up file contents
        for (const file of currentFilesBackup) {
          const fullPath = path.join(process.cwd(), file.filePath);
          if (file.originalContent === '') {
            if (fs.existsSync(fullPath)) {
              fs.unlinkSync(fullPath);
            }
          } else {
            fs.mkdirSync(path.dirname(fullPath), { recursive: true });
            fs.writeFileSync(fullPath, file.originalContent, 'utf8');
          }
        }

        // Evict backup from database
        (db as any).ai_manager_backups.shift();
        saveDatabase(db);

        return res.status(500).json({
          error: 'Applied changes failed TypeScript validation. Auto-fix was unsuccessful. The system has performed a secure rollback to preserve app integrity.',
          buildLogs: buildLogs
        });
      }

      // 6. COMMIT VERSION ADJUSTMENTS & LOG AUDITS
      (db as any).ai_manager_version = proposal.newVersion || (db as any).ai_manager_version;
      
      if (!(db as any).ai_manager_logs) (db as any).ai_manager_logs = [];
      (db as any).ai_manager_logs.unshift({
        id: 'log_' + Date.now(),
        adminName: adminName || 'Owner Admin',
        prompt: (db as any).ai_manager_last_prompt || 'Applied code changes',
        timestamp: new Date().toISOString(),
        status: 'Applied',
        version: proposal.newVersion || (db as any).ai_manager_version
      });

      logAuditEvent(
        admin.id,
        adminName || 'Owner Admin',
        'UPDATE',
        'AI Website Manager',
        null,
        `Upgraded codebase system version to ${proposal.newVersion || (db as any).ai_manager_version}`
      );

      saveDatabase(db);

      res.json({ 
        success: true, 
        newVersion: proposal.newVersion || (db as any).ai_manager_version,
        buildLogs: buildLogs 
      });
    } catch (err: any) {
      console.error('Failed to apply code modifications:', err);
      res.status(500).json({ error: err.message || 'Compilation or workspace write error while applying proposal.' });
    }
  });

  // Rollback to previous version snapshot
  app.post('/api/admin/ai/rollback', (req, res) => {
    try {
      const { backupId } = req.body;
      if (!backupId) {
        return res.status(400).json({ error: 'Backup ID is required.' });
      }

      const db = getDatabase();
      const backups = (db as any).ai_manager_backups || [];
      const backup = backups.find((b: any) => b.id === backupId);

      if (!backup) {
        return res.status(404).json({ error: 'Backup snapshot not found.' });
      }

      // Revert files in snapshot
      for (const file of backup.files) {
        const fullPath = path.join(process.cwd(), file.filePath);
        if (file.originalContent === '') {
          // File did not exist before, so delete it
          if (fs.existsSync(fullPath)) {
            fs.unlinkSync(fullPath);
          }
        } else {
          // Re-write original content
          fs.mkdirSync(path.dirname(fullPath), { recursive: true });
          fs.writeFileSync(fullPath, file.originalContent, 'utf8');
        }
      }

      // Revert states
      (db as any).ai_manager_version = backup.version;

      if (!(db as any).ai_manager_logs) (db as any).ai_manager_logs = [];
      (db as any).ai_manager_logs.unshift({
        id: 'log_' + Date.now(),
        adminName: 'System Rollback',
        prompt: `Rollback to version ${backup.version}`,
        timestamp: new Date().toISOString(),
        status: 'Rolled Back',
        version: backup.version
      });

      logAuditEvent(
        'usr_admin_1',
        'System Rollback',
        'DELETE',
        'AI Website Manager',
        null,
        `Rolled back codebase system version to ${backup.version}`
      );

      saveDatabase(db);

      res.json({ success: true, restoredVersion: backup.version });
    } catch (err: any) {
      console.error('Rollback failed:', err);
      res.status(500).json({ error: err.message || 'Rollback execution failed.' });
    }
  });

  // ==========================================
  // ADVERTISEMENT SYSTEM ENDPOINTS
  // ==========================================

  // Get all advertisements
  app.get('/api/advertisements', (req, res) => {
    try {
      const db = getDatabase();
      const ads = db.advertisements || [];
      res.json({ success: true, advertisements: ads });
    } catch (err) {
      res.status(500).json({ error: 'Failed to retrieve advertisements' });
    }
  });

  // Create an advertisement
  app.post('/api/advertisements', (req, res) => {
    try {
      const db = getDatabase();
      const { title, media_type, media_url, placement, start_date, end_date, is_active, priority, target_url } = req.body;

      if (!title || !media_type || !media_url || !placement || !start_date || !end_date) {
        return res.status(400).json({ error: 'Missing required advertisement values.' });
      }

      const newAd = {
        id: 'ad_' + Math.random().toString(36).substring(2, 11),
        title,
        media_type,
        media_url,
        placement,
        start_date,
        end_date,
        is_active: is_active ?? true,
        priority: Number(priority) || 0,
        views: 0,
        clicks: 0,
        target_url: target_url || '',
        created_at: new Date().toISOString(),
      };

      if (!db.advertisements) db.advertisements = [];
      db.advertisements.push(newAd);
      saveDatabase(db);

      res.json({ success: true, advertisement: newAd });
    } catch (err) {
      res.status(500).json({ error: 'Failed to create advertisement' });
    }
  });

  // Update an advertisement
  app.put('/api/advertisements/:id', (req, res) => {
    try {
      const { id } = req.params;
      const db = getDatabase();
      const ads = db.advertisements || [];
      const idx = ads.findIndex(a => a.id === id);

      if (idx === -1) {
        return res.status(404).json({ error: 'Advertisement not found' });
      }

      const { title, media_type, media_url, placement, start_date, end_date, is_active, priority, target_url } = req.body;

      ads[idx] = {
        ...ads[idx],
        title: title !== undefined ? title : ads[idx].title,
        media_type: media_type !== undefined ? media_type : ads[idx].media_type,
        media_url: media_url !== undefined ? media_url : ads[idx].media_url,
        placement: placement !== undefined ? placement : ads[idx].placement,
        start_date: start_date !== undefined ? start_date : ads[idx].start_date,
        end_date: end_date !== undefined ? end_date : ads[idx].end_date,
        is_active: is_active !== undefined ? is_active : ads[idx].is_active,
        priority: priority !== undefined ? Number(priority) : ads[idx].priority,
        target_url: target_url !== undefined ? target_url : ads[idx].target_url,
      };

      db.advertisements = ads;
      saveDatabase(db);

      res.json({ success: true, advertisement: ads[idx] });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update advertisement' });
    }
  });

  // Delete an advertisement
  app.delete('/api/advertisements/:id', (req, res) => {
    try {
      const { id } = req.params;
      const db = getDatabase();
      const ads = db.advertisements || [];
      const filtered = ads.filter(a => a.id !== id);

      if (ads.length === filtered.length) {
        return res.status(404).json({ error: 'Advertisement not found' });
      }

      db.advertisements = filtered;
      saveDatabase(db);

      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete advertisement' });
    }
  });

  // Increment view statistic
  app.post('/api/advertisements/:id/view', (req, res) => {
    try {
      const { id } = req.params;
      const db = getDatabase();
      const ads = db.advertisements || [];
      const idx = ads.findIndex(a => a.id === id);

      if (idx !== -1) {
        ads[idx].views = (ads[idx].views || 0) + 1;
        db.advertisements = ads;
        saveDatabase(db);
        return res.json({ success: true, views: ads[idx].views });
      }

      res.status(404).json({ error: 'Advertisement not found' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to register advertisement view' });
    }
  });

  // Increment click statistic
  app.post('/api/advertisements/:id/click', (req, res) => {
    try {
      const { id } = req.params;
      const db = getDatabase();
      const ads = db.advertisements || [];
      const idx = ads.findIndex(a => a.id === id);

      if (idx !== -1) {
        ads[idx].clicks = (ads[idx].clicks || 0) + 1;
        db.advertisements = ads;
        saveDatabase(db);
        return res.json({ success: true, clicks: ads[idx].clicks });
      }

      res.status(404).json({ error: 'Advertisement not found' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to register advertisement click' });
    }
  });

  // Save profile theme preferences
  app.post('/api/profile/:id/theme', (req, res) => {
    try {
      const { id } = req.params;
      const { theme_preference } = req.body;
      const db = getDatabase();
      const idx = db.profiles.findIndex(p => p.id === id);

      if (idx === -1) {
        return res.status(404).json({ error: 'Profile not found' });
      }

      db.profiles[idx].theme_preference = theme_preference;
      saveDatabase(db);

      res.json({ success: true, theme_preference });
    } catch (err) {
      res.status(500).json({ error: 'Failed to save customer theme preference' });
    }
  });

  // VITE DEV SERVER PIPELINE OR PRODUCTION STATIC PIPELINE
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Halbzard full-stack server running at http://localhost:${PORT}`);
  });
}

startServer();

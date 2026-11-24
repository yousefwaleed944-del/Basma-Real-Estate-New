'use strict';

const express = require('express');
const crypto = require('node:crypto');
const { promisify } = require('node:util');

const scryptAsync = promisify(crypto.scrypt);
const COOKIE_NAME = 'basma_erp_session';
const SESSION_HOURS = 8;

function parseCookies(header = '') {
  const result = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    try { result[key] = decodeURIComponent(value); } catch { result[key] = value; }
  }
  return result;
}

function cookieOptions() {
  const secure = process.env.NODE_ENV === 'production';
  return `Path=/api/erp; HttpOnly; SameSite=Lax; Max-Age=${SESSION_HOURS * 60 * 60}${secure ? '; Secure' : ''}`;
}

function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production';
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/api/erp; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`);
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function verifyPassword(password, encoded) {
  if (typeof encoded !== 'string') return false;
  const parts = encoded.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;

  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const saltHex = parts[4];
  const expectedHex = parts[5];

  if (N !== 16384 || r !== 8 || p !== 1 ||
      !/^[a-f0-9]{32}$/i.test(saltHex) ||
      !/^[a-f0-9]{128}$/i.test(expectedHex)) return false;

  const expected = Buffer.from(expectedHex, 'hex');
  const actual = await scryptAsync(password, Buffer.from(saltHex, 'hex'), expected.length, {
    N, r, p, maxmem: 64 * 1024 * 1024
  });
  return crypto.timingSafeEqual(Buffer.from(actual), expected);
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 14 ||
      !/[a-z]/.test(password) || !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) || /\s/.test(password)) {
    return 'كلمة المرور يجب أن تكون 14 حرفًا على الأقل، وتحتوي على حرف صغير وحرف كبير ورقم، وبدون مسافات.';
  }
  return null;
}

async function makePasswordHash(password) {
  const salt = crypto.randomBytes(16);
  const derived = await scryptAsync(password, salt, 64, {
    N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024
  });
  return `scrypt$16384$8$1$${salt.toString('hex')}$${Buffer.from(derived).toString('hex')}`;
}

function makeErpAuthRouter({ prisma }) {
  const router = express.Router();
  const loginLimiter = require('express-rate-limit')({
    windowMs: 15 * 60 * 1000,
    limit: 8,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'محاولات تسجيل الدخول كثيرة. حاول مرة أخرى بعد قليل.' }
  });

  async function loadSession(req) {
    const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
    if (!token || token.length > 256) return null;
    const session = await prisma.erpSession.findUnique({
      where: { tokenHash: hashToken(token) },
      include: {
        user: {
          include: {
            roles: {
              include: {
                role: {
                  include: {
                    permissions: { include: { permission: true } }
                  }
                }
              }
            }
          }
        }
      }
    });
    if (!session || session.revokedAt || session.expiresAt <= new Date() ||
        !session.user.isActive) return null;

    const roles = session.user.roles.map(x => x.role.code);
    const permissions = [...new Set(session.user.roles.flatMap(x =>
      x.role.permissions.map(p => p.permission.code)
    ))];

    return { token, session, user: session.user, roles, permissions };
  }

  router.post('/login', loginLimiter, async (req, res) => {
    try {
      const username = String(req.body?.username || '').trim().toLowerCase();
      const password = req.body?.password;
      if (!username || typeof password !== 'string' || password.length > 256) {
        return res.status(400).json({ message: 'أدخل اسم المستخدم وكلمة المرور.' });
      }

      const user = await prisma.erpUser.findUnique({
        where: { username },
        select: {
          id: true, username: true, email: true, displayName: true,
          passwordHash: true, isActive: true, mustChangePassword: true
        }
      });

      const valid = user && user.isActive
        ? await verifyPassword(password, user.passwordHash)
        : false;

      if (!valid) return res.status(401).json({ message: 'بيانات تسجيل الدخول غير صحيحة.' });

      const token = crypto.randomBytes(32).toString('base64url');
      const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);
      const ipAddress = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim().slice(0, 64) || null;
      const userAgent = String(req.headers['user-agent'] || '').slice(0, 500) || null;

      await prisma.$transaction(async tx => {
        await tx.erpSession.create({
          data: { userId: user.id, tokenHash: hashToken(token), expiresAt, ipAddress, userAgent }
        });
        await tx.erpUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
        await tx.erpAuditLog.create({
          data: {
            actorUserId: user.id, action: 'LOGIN', module: 'security',
            entityType: 'ErpSession', metadata: { method: 'password' }, ipAddress, userAgent
          }
        });
      });

      res.setHeader('Set-Cookie', `${COOKIE_NAME}=${encodeURIComponent(token)}; ${cookieOptions()}`);
      return res.json({
        authenticated: true,
        mustChangePassword: user.mustChangePassword,
        user: { id: user.id, username: user.username, email: user.email, displayName: user.displayName }
      });
    } catch (error) {
      console.error('[erp-login]', error?.message || error);
      return res.status(500).json({ message: 'تعذر تسجيل الدخول حاليًا.' });
    }
  });

  router.get('/me', async (req, res) => {
    try {
      const auth = await loadSession(req);
      if (!auth) {
        clearSessionCookie(res);
        return res.status(401).json({ authenticated: false, message: 'جلسة الدخول غير صالحة أو انتهت.' });
      }
      await prisma.erpSession.update({
        where: { id: auth.session.id }, data: { lastSeenAt: new Date() }
      });
      return res.json({
        authenticated: true,
        mustChangePassword: auth.user.mustChangePassword,
        user: {
          id: auth.user.id, username: auth.user.username,
          email: auth.user.email, displayName: auth.user.displayName
        },
        roles: auth.roles,
        permissions: auth.permissions
      });
    } catch (error) {
      console.error('[erp-me]', error?.message || error);
      return res.status(500).json({ message: 'تعذر التحقق من الجلسة.' });
    }
  });

  router.post('/change-password', async (req, res) => {
    try {
      const auth = await loadSession(req);
      if (!auth) return res.status(401).json({ message: 'سجّل الدخول مرة أخرى.' });

      const currentPassword = req.body?.currentPassword;
      const newPassword = req.body?.newPassword;
      if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
        return res.status(400).json({ message: 'أدخل كلمة المرور الحالية والجديدة.' });
      }
      const validCurrent = await verifyPassword(currentPassword, auth.user.passwordHash);
      if (!validCurrent) return res.status(401).json({ message: 'كلمة المرور الحالية غير صحيحة.' });

      const passwordError = validatePassword(newPassword);
      if (passwordError) return res.status(400).json({ message: passwordError });
      if (currentPassword === newPassword) return res.status(400).json({ message: 'اختر كلمة مرور مختلفة.' });

      const passwordHash = await makePasswordHash(newPassword);
      await prisma.$transaction(async tx => {
        await tx.erpUser.update({
          where: { id: auth.user.id },
          data: { passwordHash, mustChangePassword: false }
        });
        await tx.erpSession.updateMany({
          where: { userId: auth.user.id, id: { not: auth.session.id }, revokedAt: null },
          data: { revokedAt: new Date() }
        });
        await tx.erpAuditLog.create({
          data: {
            actorUserId: auth.user.id, action: 'PASSWORD_CHANGED', module: 'security',
            entityType: 'ErpUser', entityId: auth.user.id,
            ipAddress: auth.session.ipAddress, userAgent: auth.session.userAgent
          }
        });
      });
      return res.json({ changed: true, mustChangePassword: false, message: 'تم تغيير كلمة المرور بنجاح.' });
    } catch (error) {
      console.error('[erp-password-change]', error?.message || error);
      return res.status(500).json({ message: 'تعذر تغيير كلمة المرور.' });
    }
  });

  router.post('/logout', async (req, res) => {
    try {
      const auth = await loadSession(req);
      if (auth) {
        await prisma.$transaction([
          prisma.erpSession.update({ where: { id: auth.session.id }, data: { revokedAt: new Date() } }),
          prisma.erpAuditLog.create({
            data: {
              actorUserId: auth.user.id, action: 'LOGOUT', module: 'security',
              entityType: 'ErpSession', entityId: auth.session.id
            }
          })
        ]);
      }
      clearSessionCookie(res);
      return res.json({ loggedOut: true });
    } catch (error) {
      console.error('[erp-logout]', error?.message || error);
      clearSessionCookie(res);
      return res.status(500).json({ message: 'تعذر إنهاء الجلسة.' });
    }
  });

  return router;
}

module.exports = { makeErpAuthRouter };

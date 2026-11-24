'use strict';

const express = require('express');
const crypto = require('node:crypto');

const COOKIE_NAME = 'basma_erp_session';
const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');

function parseCookies(header = '') {
  const result = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    try { result[key] = decodeURIComponent(value); } catch { result[key] = value; }
  }
  return result;
}

function makeErpContractsRouter({ prisma }) {
  const router = express.Router();

  async function auth(req, res, permission) {
    const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
    if (!token || token.length > 256) {
      res.status(401).json({ message: 'سجّل الدخول إلى ERP مرة أخرى.' });
      return null;
    }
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
    if (!session || session.revokedAt || session.expiresAt <= new Date() || !session.user.isActive) {
      res.status(401).json({ message: 'جلسة ERP غير صالحة أو انتهت.' });
      return null;
    }
    if (session.user.mustChangePassword) {
      res.status(403).json({ message: 'يجب تغيير كلمة المرور قبل استخدام وحدات النظام.' });
      return null;
    }
    const roles = session.user.roles.map(x => x.role.code);
    const permissions = [...new Set(session.user.roles.flatMap(x => x.role.permissions.map(p => p.permission.code)))];
    if (!roles.includes('SUPER_ADMIN') && !permissions.includes(permission)) {
      res.status(403).json({ message: 'ليس لديك صلاحية تنفيذ هذا الإجراء.' });
      return null;
    }
    req.erpAuth = { user: session.user, roles, permissions, session };
    return req.erpAuth;
  }

  const bookingInclude = { unit: { select: { id: true, code: true, title: true, city: true, address: true, price: true, currency: true, status: true, available: true } }, createdBy: { select: { displayName: true } }, contract: { select: { id: true, contractNumber: true, status: true } } };
  const contractInclude = { unit: { select: { id: true, code: true, title: true, city: true, address: true, price: true, currency: true, status: true } }, createdBy: { select: { displayName: true } }, booking: { select: { id: true, bookingNumber: true, status: true } } };
  const makeNumber = prefix => `${prefix}-${new Date().toISOString().slice(0,10).replaceAll('-','')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const cleanText = (value, max = 160) => typeof value === 'string' ? value.trim().slice(0, max) : '';
  const validDate = value => value ? new Date(value) : null;
  const validMoney = value => value === '' || value == null ? null : Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : NaN;

  router.get('/overview', async (req, res) => {
    try {
      const a = await auth(req, res, 'contracts.view'); if (!a) return;
      const [bookings, contracts, units] = await Promise.all([
        prisma.erpBooking.count(),
        prisma.erpContract.count(),
        prisma.unit.count({ where: { available: true, status: 'AVAILABLE' } })
      ]);
      return res.json({ bookings, contracts, availableUnits: units });
    } catch (e) { console.error('[erp-contracts-overview]', e?.message || e); return res.status(500).json({ message: 'تعذر تحميل ملخص العقود والحجوزات.' }); }
  });

  router.get('/units', async (req, res) => {
    try {
      const a = await auth(req, res, 'contracts.view'); if (!a) return;
      const units = await prisma.unit.findMany({
        where: { available: true, status: 'AVAILABLE' },
        orderBy: { createdAt: 'desc' }, take: 500,
        select: { id: true, code: true, title: true, city: true, address: true, price: true, currency: true, status: true, areaSqm: true, type: true }
      });
      return res.json({ items: units });
    } catch (e) { console.error('[erp-contract-units]', e?.message || e); return res.status(500).json({ message: 'تعذر تحميل الوحدات المتاحة.' }); }
  });

  router.get('/bookings', async (req, res) => {
    try {
      const a = await auth(req, res, 'contracts.view'); if (!a) return;
      const items = await prisma.erpBooking.findMany({ include: bookingInclude, orderBy: { bookedAt: 'desc' }, take: 300 });
      return res.json({ items });
    } catch (e) { console.error('[erp-bookings-list]', e?.message || e); return res.status(500).json({ message: 'تعذر تحميل الحجوزات.' }); }
  });

  router.post('/bookings', async (req, res) => {
    try {
      const a = await auth(req, res, 'contracts.create'); if (!a) return;
      const unitId = cleanText(req.body?.unitId, 80);
      const customerName = cleanText(req.body?.customerName);
      const customerPhone = cleanText(req.body?.customerPhone, 40);
      const customerEmail = cleanText(req.body?.customerEmail, 180) || null;
      const nationalId = cleanText(req.body?.nationalId, 40) || null;
      const fee = validMoney(req.body?.reservationFee);
      if (!unitId || !customerName || !customerPhone || fee !== null && Number.isNaN(fee)) {
        return res.status(400).json({ message: 'اختر الوحدة وأدخل اسم العميل ورقم هاتف صحيحًا وقيمة حجز صحيحة.' });
      }
      const result = await prisma.$transaction(async tx => {
        const unit = await tx.unit.findUnique({ where: { id: unitId } });
        if (!unit || !unit.available || unit.status !== 'AVAILABLE') throw Object.assign(new Error('الوحدة غير متاحة للحجز حاليًا.'), { status: 409 });
        const booking = await tx.erpBooking.create({
          data: {
            bookingNumber: makeNumber('BKG'), unitId, customerName, customerPhone, customerEmail, nationalId,
            reservationFee: fee, currency: cleanText(req.body?.currency, 3) || unit.currency || 'EGP',
            expiresAt: validDate(req.body?.expiresAt), notes: cleanText(req.body?.notes, 4000) || null,
            createdById: a.user.id
          }, include: bookingInclude
        });
        await tx.unit.update({ where: { id: unitId }, data: { status: 'RESERVED', available: false } });
        await tx.erpAuditLog.create({ data: { actorUserId: a.user.id, action: 'BOOKING_CREATED', module: 'contracts', entityType: 'ErpBooking', entityId: booking.id, afterData: { bookingNumber: booking.bookingNumber, unitId, customerName, customerPhone } } });
        return booking;
      });
      return res.status(201).json({ created: true, item: result });
    } catch (e) { if (e.status) return res.status(e.status).json({ message: e.message }); if (e?.code === 'P2002') return res.status(409).json({ message: 'تعذر إنشاء رقم حجز فريد، حاول مرة أخرى.' }); console.error('[erp-booking-create]', e?.message || e); return res.status(500).json({ message: 'تعذر إنشاء الحجز.' }); }
  });

  router.patch('/bookings/:id', async (req, res) => {
    try {
      const a = await auth(req, res, 'contracts.update'); if (!a) return;
      const id = cleanText(req.params.id, 80);
      const existing = await prisma.erpBooking.findUnique({ where: { id }, include: bookingInclude });
      if (!existing) return res.status(404).json({ message: 'الحجز غير موجود.' });
      const status = req.body?.status;
      if (!['PENDING','CONFIRMED','CANCELLED'].includes(status)) return res.status(400).json({ message: 'حالة الحجز غير صالحة.' });
      if (existing.status === 'CONVERTED') return res.status(409).json({ message: 'تم تحويل الحجز إلى عقد ولا يمكن تغيير حالته.' });
      const updated = await prisma.$transaction(async tx => {
        const item = await tx.erpBooking.update({ where: { id }, data: { status }, include: bookingInclude });
        if (status === 'CANCELLED') await tx.unit.update({ where: { id: existing.unitId }, data: { status: 'AVAILABLE', available: true } });
        else await tx.unit.update({ where: { id: existing.unitId }, data: { status: 'RESERVED', available: false } });
        await tx.erpAuditLog.create({ data: { actorUserId: a.user.id, action: 'BOOKING_STATUS_CHANGED', module: 'contracts', entityType: 'ErpBooking', entityId: id, beforeData: { status: existing.status }, afterData: { status } } });
        return item;
      });
      return res.json({ updated: true, item: updated });
    } catch (e) { console.error('[erp-booking-update]', e?.message || e); return res.status(500).json({ message: 'تعذر تحديث الحجز.' }); }
  });

  router.get('/contracts', async (req, res) => {
    try {
      const a = await auth(req, res, 'contracts.view'); if (!a) return;
      const items = await prisma.erpContract.findMany({ include: contractInclude, orderBy: { createdAt: 'desc' }, take: 300 });
      return res.json({ items });
    } catch (e) { console.error('[erp-contracts-list]', e?.message || e); return res.status(500).json({ message: 'تعذر تحميل العقود.' }); }
  });

  router.post('/contracts/from-booking/:bookingId', async (req, res) => {
    try {
      const a = await auth(req, res, 'contracts.create'); if (!a) return;
      const bookingId = cleanText(req.params.bookingId, 80);
      const booking = await prisma.erpBooking.findUnique({ where: { id: bookingId } });
      if (!booking) return res.status(404).json({ message: 'الحجز غير موجود.' });
      if (booking.status === 'CANCELLED' || booking.status === 'CONVERTED') return res.status(409).json({ message: 'لا يمكن تحويل هذا الحجز إلى عقد.' });
      const value = validMoney(req.body?.contractValue);
      if (value === null || Number.isNaN(value) || value <= 0) return res.status(400).json({ message: 'أدخل قيمة عقد صحيحة.' });
      const contract = await prisma.$transaction(async tx => {
        const created = await tx.erpContract.create({
          data: {
            contractNumber: makeNumber('CTR'), bookingId, unitId: booking.unitId,
            customerName: booking.customerName, customerPhone: booking.customerPhone,
            customerEmail: booking.customerEmail, nationalId: booking.nationalId,
            contractValue: value, currency: booking.currency,
            startDate: validDate(req.body?.startDate), endDate: validDate(req.body?.endDate),
            notes: cleanText(req.body?.notes, 4000) || null, createdById: a.user.id
          }, include: contractInclude
        });
        await tx.erpBooking.update({ where: { id: bookingId }, data: { status: 'CONVERTED' } });
        await tx.unit.update({ where: { id: booking.unitId }, data: { status: 'RESERVED', available: false } });
        await tx.erpAuditLog.create({ data: { actorUserId: a.user.id, action: 'CONTRACT_CREATED_FROM_BOOKING', module: 'contracts', entityType: 'ErpContract', entityId: created.id, afterData: { contractNumber: created.contractNumber, bookingId, contractValue: value } } });
        return created;
      });
      return res.status(201).json({ created: true, item: contract });
    } catch (e) { if (e?.code === 'P2002') return res.status(409).json({ message: 'تم إنشاء عقد لهذا الحجز بالفعل.' }); console.error('[erp-contract-create]', e?.message || e); return res.status(500).json({ message: 'تعذر إنشاء العقد.' }); }
  });

  router.patch('/contracts/:id', async (req, res) => {
    try {
      const a = await auth(req, res, 'contracts.update'); if (!a) return;
      const id = cleanText(req.params.id, 80);
      const existing = await prisma.erpContract.findUnique({ where: { id } });
      if (!existing) return res.status(404).json({ message: 'العقد غير موجود.' });
      const status = req.body?.status;
      if (!['DRAFT','UNDER_REVIEW','SIGNED','CANCELLED','COMPLETED'].includes(status)) return res.status(400).json({ message: 'حالة العقد غير صالحة.' });
      const updated = await prisma.$transaction(async tx => {
        const item = await tx.erpContract.update({ where: { id }, data: { status, ...(status === 'SIGNED' && !existing.signedAt ? { signedAt: new Date() } : {}) }, include: contractInclude });
        if (status === 'SIGNED' || status === 'COMPLETED') await tx.unit.update({ where: { id: existing.unitId }, data: { status: 'SOLD', available: false } });
        if (status === 'CANCELLED') await tx.unit.update({ where: { id: existing.unitId }, data: { status: 'AVAILABLE', available: true } });
        await tx.erpAuditLog.create({ data: { actorUserId: a.user.id, action: 'CONTRACT_STATUS_CHANGED', module: 'contracts', entityType: 'ErpContract', entityId: id, beforeData: { status: existing.status }, afterData: { status } } });
        return item;
      });
      return res.json({ updated: true, item: updated });
    } catch (e) { console.error('[erp-contract-update]', e?.message || e); return res.status(500).json({ message: 'تعذر تحديث العقد.' }); }
  });

  return router;
}

module.exports = { makeErpContractsRouter };

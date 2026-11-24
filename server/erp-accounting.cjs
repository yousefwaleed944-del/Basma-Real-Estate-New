'use strict';

const express = require('express');
const crypto = require('node:crypto');
const COOKIE_NAME = 'basma_erp_session';
const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    try { out[key] = decodeURIComponent(value); } catch { out[key] = value; }
  }
  return out;
}

function makeErpAccountingRouter({ prisma }) {
  const router = express.Router();
  const clean = (v, max = 180) => typeof v === 'string' ? v.trim().slice(0, max) : '';
  const validDate = value => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
  };
  const accountTypes = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'];
  const balances = ['DEBIT', 'CREDIT'];

  async function auth(req, res, permission) {
    const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
    if (!token || token.length > 256) { res.status(401).json({ message: 'سجّل الدخول إلى ERP مرة أخرى.' }); return null; }
    const session = await prisma.erpSession.findUnique({
      where: { tokenHash: hashToken(token) },
      include: {
        user: {
          include: {
            roles: {
              include: {
                role: { include: { permissions: { include: { permission: true } } } }
              }
            }
          }
        }
      }
    });
    if (!session || session.revokedAt || session.expiresAt <= new Date() || !session.user.isActive) {
      res.status(401).json({ message: 'جلسة ERP غير صالحة أو انتهت.' }); return null;
    }
    if (session.user.mustChangePassword) { res.status(403).json({ message: 'يجب تغيير كلمة المرور قبل استخدام وحدات النظام.' }); return null; }
    const roles = session.user.roles.map(x => x.role.code);
    const permissions = [...new Set(session.user.roles.flatMap(x => x.role.permissions.map(p => p.permission.code)))];
    if (!roles.includes('SUPER_ADMIN') && !permissions.includes(permission)) { res.status(403).json({ message: 'ليس لديك صلاحية تنفيذ هذا الإجراء.' }); return null; }
    return { user: session.user, roles, permissions };
  }

  async function audit(tx, actor, action, entityType, entityId, afterData) {
    await tx.erpAuditLog.create({ data: { actorUserId: actor.id, action, module: 'finance', entityType, entityId, afterData } });
  }

  router.get('/overview', async (req, res) => {
    try {
      const a = await auth(req, res, 'finance.view'); if (!a) return;
      const [accounts, years, openPeriods] = await Promise.all([
        prisma.erpChartAccount.count(), prisma.erpFiscalYear.count(), prisma.erpFiscalPeriod.count({ where: { status: 'OPEN' } })
      ]);
      res.json({ accounts, fiscalYears: years, openPeriods });
    } catch (e) { console.error('[erp-finance-overview]', e?.message || e); res.status(500).json({ message: 'تعذر تحميل ملخص النظام المالي.' }); }
  });

  router.get('/accounts', async (req, res) => {
    try {
      const a = await auth(req, res, 'finance.view'); if (!a) return;
      const items = await prisma.erpChartAccount.findMany({
        include: { parent: { select: { id: true, code: true, nameAr: true } }, _count: { select: { children: true } } },
        orderBy: { code: 'asc' }, take: 2000
      });
      res.json({ items });
    } catch (e) { console.error('[erp-finance-accounts]', e?.message || e); res.status(500).json({ message: 'تعذر تحميل دليل الحسابات.' }); }
  });

  router.post('/accounts', async (req, res) => {
    try {
      const a = await auth(req, res, 'finance.accounts.manage'); if (!a) return;
      const code = clean(req.body?.code, 30);
      const nameAr = clean(req.body?.nameAr);
      const nameEn = clean(req.body?.nameEn) || null;
      const accountType = clean(req.body?.accountType, 20);
      const normalBalance = clean(req.body?.normalBalance, 10);
      const parentId = clean(req.body?.parentId, 80) || null;
      if (!/^[0-9A-Za-z.-]{2,30}$/.test(code) || !nameAr || !accountTypes.includes(accountType) || !balances.includes(normalBalance)) {
        return res.status(400).json({ message: 'أدخل كود الحساب واسمه ونوعه وطبيعته بشكل صحيح.' });
      }
      const result = await prisma.$transaction(async tx => {
        if (parentId) {
          const parent = await tx.erpChartAccount.findUnique({ where: { id: parentId } });
          if (!parent || !parent.isActive || parent.isPosting) throw Object.assign(new Error('الحساب الأب غير صالح أو لا يسمح بإضافة حسابات فرعية.'), { status: 400 });
          if (parent.accountType !== accountType) throw Object.assign(new Error('يجب أن يكون نوع الحساب الفرعي مطابقًا لنوع الحساب الأب.'), { status: 400 });
        }
        const item = await tx.erpChartAccount.create({ data: {
          code, nameAr, nameEn, accountType, normalBalance, parentId,
          isPosting: req.body?.isPosting !== false, isActive: req.body?.isActive !== false,
          description: clean(req.body?.description, 2000) || null
        } });
        await audit(tx, a.user, 'ACCOUNT_CREATED', 'ErpChartAccount', item.id, { code, nameAr, accountType, normalBalance });
        return item;
      });
      res.status(201).json({ item: result });
    } catch (e) {
      if (e.status) return res.status(e.status).json({ message: e.message });
      if (e.code === 'P2002') return res.status(409).json({ message: 'كود الحساب مستخدم بالفعل.' });
      console.error('[erp-finance-account-create]', e?.message || e); res.status(500).json({ message: 'تعذر إنشاء الحساب.' });
    }
  });

  router.patch('/accounts/:id', async (req, res) => {
    try {
      const a = await auth(req, res, 'finance.accounts.manage'); if (!a) return;
      const id = clean(req.params.id, 80);
      const existing = await prisma.erpChartAccount.findUnique({ where: { id }, include: { _count: { select: { children: true } } } });
      if (!existing) return res.status(404).json({ message: 'الحساب غير موجود.' });
      const data = {};
      if (req.body?.nameAr !== undefined) data.nameAr = clean(req.body.nameAr);
      if (req.body?.nameEn !== undefined) data.nameEn = clean(req.body.nameEn) || null;
      if (req.body?.description !== undefined) data.description = clean(req.body.description, 2000) || null;
      if (req.body?.isActive !== undefined) data.isActive = Boolean(req.body.isActive);
      if (req.body?.isPosting !== undefined) {
        if (req.body.isPosting && existing._count.children > 0) return res.status(400).json({ message: 'لا يمكن جعل حساب أب يحتوي على حسابات فرعية حسابًا نهائيًا.' });
        data.isPosting = Boolean(req.body.isPosting);
      }
      if (req.body?.normalBalance !== undefined) {
        if (!balances.includes(req.body.normalBalance)) return res.status(400).json({ message: 'طبيعة الرصيد غير صحيحة.' });
        data.normalBalance = req.body.normalBalance;
      }
      const item = await prisma.$transaction(async tx => {
        const updated = await tx.erpChartAccount.update({ where: { id }, data });
        await audit(tx, a.user, 'ACCOUNT_UPDATED', 'ErpChartAccount', id, data);
        return updated;
      });
      res.json({ item });
    } catch (e) { console.error('[erp-finance-account-update]', e?.message || e); res.status(500).json({ message: 'تعذر تحديث الحساب.' }); }
  });

  router.get('/fiscal-years', async (req, res) => {
    try {
      const a = await auth(req, res, 'finance.view'); if (!a) return;
      const items = await prisma.erpFiscalYear.findMany({ include: { periods: { orderBy: { periodNumber: 'asc' } } }, orderBy: { startDate: 'desc' }, take: 100 });
      res.json({ items });
    } catch (e) { console.error('[erp-fiscal-years]', e?.message || e); res.status(500).json({ message: 'تعذر تحميل السنوات المالية.' }); }
  });

  router.post('/fiscal-years', async (req, res) => {
    try {
      const a = await auth(req, res, 'finance.periods.manage'); if (!a) return;
      const name = clean(req.body?.name, 100);
      const startDate = validDate(req.body?.startDate);
      const endDate = validDate(req.body?.endDate);
      if (!name || !startDate || !endDate || endDate < startDate) return res.status(400).json({ message: 'أدخل اسم السنة وتاريخ بداية ونهاية صحيحين.' });
      const result = await prisma.$transaction(async tx => {
        const overlap = await tx.erpFiscalYear.findFirst({ where: { startDate: { lte: endDate }, endDate: { gte: startDate } } });
        if (overlap) throw Object.assign(new Error('الفترة تتداخل مع سنة مالية موجودة بالفعل.'), { status: 409 });
        const year = await tx.erpFiscalYear.create({ data: { name, startDate, endDate } });
        const periods = [];
        let cursor = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1));
        let number = 1;
        while (cursor <= endDate && number <= 24) {
          const monthStart = new Date(cursor);
          const monthEnd = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 0));
          const pStart = monthStart < startDate ? startDate : monthStart;
          const pEnd = monthEnd > endDate ? endDate : monthEnd;
          periods.push({ fiscalYearId: year.id, periodNumber: number, name: `${monthStart.getUTCFullYear()}-${String(monthStart.getUTCMonth() + 1).padStart(2, '0')}`, startDate: pStart, endDate: pEnd });
          cursor = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
          number += 1;
        }
        await tx.erpFiscalPeriod.createMany({ data: periods });
        await audit(tx, a.user, 'FISCAL_YEAR_CREATED', 'ErpFiscalYear', year.id, { name, startDate: req.body.startDate, endDate: req.body.endDate, periods: periods.length });
        return tx.erpFiscalYear.findUnique({ where: { id: year.id }, include: { periods: { orderBy: { periodNumber: 'asc' } } } });
      });
      res.status(201).json({ item: result });
    } catch (e) {
      if (e.status) return res.status(e.status).json({ message: e.message });
      if (e.code === 'P2002') return res.status(409).json({ message: 'السنة المالية موجودة بالفعل.' });
      console.error('[erp-fiscal-year-create]', e?.message || e); res.status(500).json({ message: 'تعذر إنشاء السنة المالية.' });
    }
  });

  router.patch('/periods/:id', async (req, res) => {
    try {
      const a = await auth(req, res, 'finance.periods.manage'); if (!a) return;
      const id = clean(req.params.id, 80);
      const status = clean(req.body?.status, 10);
      if (!['OPEN', 'CLOSED'].includes(status)) return res.status(400).json({ message: 'حالة الفترة غير صحيحة.' });
      const period = await prisma.erpFiscalPeriod.findUnique({ where: { id }, include: { fiscalYear: true } });
      if (!period) return res.status(404).json({ message: 'الفترة المالية غير موجودة.' });
      if (period.fiscalYear.status === 'CLOSED' && status === 'OPEN') return res.status(409).json({ message: 'السنة المالية مغلقة، لا يمكن فتح فترة بداخلها.' });
      const updated = await prisma.$transaction(async tx => {
        const item = await tx.erpFiscalPeriod.update({ where: { id }, data: { status } });
        await audit(tx, a.user, status === 'CLOSED' ? 'FISCAL_PERIOD_CLOSED' : 'FISCAL_PERIOD_OPENED', 'ErpFiscalPeriod', id, { status });
        return item;
      });
      res.json({ item: updated });
    } catch (e) { console.error('[erp-fiscal-period-update]', e?.message || e); res.status(500).json({ message: 'تعذر تحديث الفترة المالية.' }); }
  });

  router.patch('/fiscal-years/:id', async (req, res) => {
    try {
      const a = await auth(req, res, 'finance.periods.manage'); if (!a) return;
      const id = clean(req.params.id, 80);
      const status = clean(req.body?.status, 10);
      if (!['OPEN', 'CLOSED'].includes(status)) return res.status(400).json({ message: 'حالة السنة المالية غير صحيحة.' });
      const year = await prisma.erpFiscalYear.findUnique({ where: { id } });
      if (!year) return res.status(404).json({ message: 'السنة المالية غير موجودة.' });
      const item = await prisma.$transaction(async tx => {
        const updated = await tx.erpFiscalYear.update({ where: { id }, data: { status } });
        if (status === 'CLOSED') await tx.erpFiscalPeriod.updateMany({ where: { fiscalYearId: id }, data: { status: 'CLOSED' } });
        await audit(tx, a.user, status === 'CLOSED' ? 'FISCAL_YEAR_CLOSED' : 'FISCAL_YEAR_OPENED', 'ErpFiscalYear', id, { status });
        return updated;
      });
      res.json({ item });
    } catch (e) { console.error('[erp-fiscal-year-update]', e?.message || e); res.status(500).json({ message: 'تعذر تحديث السنة المالية.' }); }
  });

  return router;
}

module.exports = { makeErpAccountingRouter };

const express = require('express');
const { Prisma } = require('@prisma/client');

function makeProjectsRouter({ prisma, requireAdmin }) {
  const router = express.Router();
  const statuses = new Set(['DRAFT', 'PUBLISHED', 'ARCHIVED']);
  const unitTypes = new Set(['APARTMENT','VILLA','TOWNHOUSE','TWIN_HOUSE','DUPLEX','PENTHOUSE','STUDIO','OFFICE','RETAIL','CLINIC','LAND','OTHER']);
  const str = (v, max = 5000) => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;
  const list = v => Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 100).map(x => x.trim()).filter(Boolean) : undefined;
  const decimal = (v) => v === '' || v === null || v === undefined ? undefined : (Number.isFinite(Number(v)) && Number(v) >= 0 ? String(v) : null);
  const slugify = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\u0600-\u06ff]+/g, '-').replace(/^-|-$/g, '').slice(0, 100);
  const projectData = (body, partial = false) => {
    const data = {};
    if (!partial || body.name !== undefined) { data.name = str(body.name, 180); if (!data.name) throw new Error('Project name is required.'); }
    if (!partial || body.city !== undefined) { data.city = str(body.city, 120); if (!data.city) throw new Error('City is required.'); }
    for (const key of ['summary','description','country','area','address','paymentPlan','brochureUrl','seoTitle','seoDescription','currency']) if (body[key] !== undefined) data[key] = str(body[key], key === 'description' || key === 'paymentPlan' ? 15000 : 500);
    if (body.slug !== undefined || body.name !== undefined) data.slug = slugify(body.slug || body.name || '');
    if (body.status !== undefined) { if (!statuses.has(body.status)) throw new Error('Invalid project status.'); data.status = body.status; if (body.status === 'PUBLISHED') data.publishedAt = new Date(); }
    if (body.featured !== undefined) data.featured = Boolean(body.featured);
    if (body.developerId !== undefined) data.developerId = body.developerId || null;
    if (body.startingPrice !== undefined) { const n = decimal(body.startingPrice); if (n === null) throw new Error('Starting price must be a non-negative number.'); data.startingPrice = n === undefined ? null : new Prisma.Decimal(n); }
    if (body.latitude !== undefined) { if (body.latitude === '' || body.latitude === null) data.latitude = null; else if (Number.isFinite(Number(body.latitude)) && Math.abs(Number(body.latitude)) <= 90) data.latitude = new Prisma.Decimal(String(body.latitude)); else throw new Error('Invalid latitude.'); }
    if (body.longitude !== undefined) { if (body.longitude === '' || body.longitude === null) data.longitude = null; else if (Number.isFinite(Number(body.longitude)) && Math.abs(Number(body.longitude)) <= 180) data.longitude = new Prisma.Decimal(String(body.longitude)); else throw new Error('Invalid longitude.'); }
    if (body.deliveryDate !== undefined) { const d = body.deliveryDate ? new Date(body.deliveryDate) : null; if (d && Number.isNaN(d.getTime())) throw new Error('Invalid delivery date.'); data.deliveryDate = d; }
    for (const key of ['amenities','images']) if (body[key] !== undefined) data[key] = list(body[key]) || [];
    return data;
  };
  const unitData = (body, partial = false) => {
    const data = {};
    if (body.type !== undefined || !partial) { const t = body.type || 'APARTMENT'; if (!unitTypes.has(t)) throw new Error('Invalid unit type.'); data.type = t; }
    for (const key of ['code','title','installmentText','finishing','currency','city','address','description']) if (body[key] !== undefined) data[key] = str(body[key], key === 'description' ? 15000 : 2000);
    if (body.purpose !== undefined) {
      const purpose = String(body.purpose).trim().toUpperCase();
      if (!['SALE', 'RENT'].includes(purpose)) throw new Error('Invalid listing purpose.');
      data.purpose = purpose;
    }
    if (!partial && !data.city) data.city = 'القاهرة الجديدة';
    if (body.featured !== undefined) data.featured = Boolean(body.featured);
    for (const key of ['bedrooms','bathrooms','floor']) if (body[key] !== undefined) { if (body[key] === null || body[key] === '') data[key] = null; else if (Number.isInteger(Number(body[key])) && Number(body[key]) >= 0) data[key] = Number(body[key]); else throw new Error(`${key} must be a non-negative integer.`); }
    for (const key of ['areaSqm','gardenSqm','roofSqm','price','downPayment']) if (body[key] !== undefined || (!partial && ['areaSqm','price'].includes(key))) { const n = decimal(body[key]); if (n === null) throw new Error(`${key} must be a non-negative number.`); if (n === undefined && ['areaSqm','price'].includes(key)) throw new Error(`${key} is required.`); data[key] = n === undefined ? null : new Prisma.Decimal(n); }
    if (body.available !== undefined) data.available = Boolean(body.available);
    if (body.images !== undefined) data.images = list(body.images) || [];
    return data;
  };

  // Standalone public property listings: units are independent from projects.
  // Diagnose DB connection latency separately from the units query.
  router.get('/units', async (req, res, next) => {
    const startedAt = Date.now();

    try {
      const pingStartedAt = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      const pingMs = Date.now() - pingStartedAt;

      const queryStartedAt = Date.now();

      const items = await prisma.unit.findMany({
        where: { available: true },
        orderBy: [
          { featured: 'desc' },
          { createdAt: 'desc' },
        ],
      });

      const unitsQueryMs = Date.now() - queryStartedAt;

      const responseItems = items.map((unit) => ({
        ...unit,
        areaSqm: Number(unit.areaSqm),
        price: Number(unit.price),
        downPayment: unit.downPayment == null ? null : Number(unit.downPayment),
        bedrooms: unit.bedrooms || 0,
        bathrooms: unit.bathrooms || 0,
      }));

      const totalMs = Date.now() - startedAt;

      console.info('[DB DIAGNOSTIC]', {
        pingMs,
        unitsQueryMs,
        count: responseItems.length,
        totalMs,
      });

      // Briefly cache this public listing to reduce repeated browser requests.
      // Updates may take up to 15 seconds to appear in a browser cache.
      res.set('Cache-Control', 'public, max-age=15, stale-while-revalidate=30');
      res.set(
        'Server-Timing',
        `db-ping;dur=${pingMs}, units-query;dur=${unitsQueryMs}, app;dur=${totalMs}`
      );
      res.json({ items: responseItems });
    } catch (e) {
      console.error('[GET /units] failed:', e);
      next(e);
    }
  });

  // Public project list is paginated; drafts and archived projects are never exposed.
  router.get('/projects', async (req, res, next) => {
    try {
      const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
      const limit = Math.max(1, Math.min(48, Number.parseInt(req.query.limit, 10) || 12));
      const where = { status: 'PUBLISHED' };
      if (typeof req.query.q === 'string' && req.query.q.trim()) where.OR = [{ name: { contains: req.query.q.trim(), mode: 'insensitive' } }, { city: { contains: req.query.q.trim(), mode: 'insensitive' } }, { area: { contains: req.query.q.trim(), mode: 'insensitive' } }];
      if (typeof req.query.city === 'string' && req.query.city.trim()) where.city = { equals: req.query.city.trim(), mode: 'insensitive' };
      const [items, total] = await Promise.all([prisma.project.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }], include: { developer: true } }), prisma.project.count({ where })]);
      res.json({ items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
    } catch (e) { next(e); }
  });

  router.get('/projects/:idOrSlug', async (req, res, next) => {
    try {
      const key = req.params.idOrSlug;
      const project = await prisma.project.findFirst({ where: { OR: [{ id: key }, { slug: key }], status: 'PUBLISHED' }, include: { developer: true } });
      if (!project) return res.status(404).json({ message: 'Project not found.' });
      res.json(project);
    } catch (e) { next(e); }
  });

  router.use('/admin', requireAdmin);
  router.get('/admin/projects', async (req, res, next) => {
    try {
      const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
      const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 25));
      const where = {};
      if (statuses.has(req.query.status)) where.status = req.query.status;
      if (typeof req.query.q === 'string' && req.query.q.trim()) where.OR = [{ name: { contains: req.query.q.trim(), mode: 'insensitive' } }, { city: { contains: req.query.q.trim(), mode: 'insensitive' } }, { area: { contains: req.query.q.trim(), mode: 'insensitive' } }];
      const [items, total] = await Promise.all([prisma.project.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { updatedAt: 'desc' }, include: { developer: true } }), prisma.project.count({ where })]);
      res.json({ items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
    } catch (e) { next(e); }
  });
  router.post('/admin/projects', async (req, res, next) => {
    try {
      const data = projectData(req.body || {});
      const project = await prisma.project.create({ data });
      // Return the successful save immediately; audit logging runs independently.
      res.status(201).json(project);
      void prisma.auditLog.create({ data: { actor: req.admin.username, action: 'CREATE', entityType: 'Project', entityId: project.id, details: { name: project.name } } })
        .catch(error => console.error('[audit-log:create-project]', error.message));
    } catch (e) { if (e.code === 'P2002') return res.status(409).json({ message: 'A project with this slug already exists. Change the slug.' }); if (e.message && !e.code) return res.status(400).json({ message: e.message }); next(e); }
  });
  router.patch('/admin/projects/:id', async (req, res, next) => {
    try {
      const data = projectData(req.body || {}, true);
      const project = await prisma.project.update({ where: { id: req.params.id }, data });
      await prisma.auditLog.create({ data: { actor: req.admin.username, action: 'UPDATE', entityType: 'Project', entityId: project.id, details: { changedFields: Object.keys(data) } } });
      res.json(project);
    } catch (e) { if (e.code === 'P2025') return res.status(404).json({ message: 'Project not found.' }); if (e.code === 'P2002') return res.status(409).json({ message: 'Project slug already exists.' }); if (e.message && !e.code) return res.status(400).json({ message: e.message }); next(e); }
  });
  router.delete('/admin/projects/:id', async (req, res, next) => {
    try {
      const project = await prisma.project.delete({ where: { id: req.params.id } });
      await prisma.auditLog.create({ data: { actor: req.admin.username, action: 'DELETE', entityType: 'Project', entityId: project.id, details: { name: project.name } } });
      res.json({ deleted: true, id: project.id });
    } catch (e) { if (e.code === 'P2025') return res.status(404).json({ message: 'Project not found.' }); next(e); }
  });
  router.get('/admin/units', async (req, res, next) => {
    try { const items = await prisma.unit.findMany({ orderBy: { updatedAt: 'desc' } }); res.json({ items }); } catch (e) { next(e); }
  });
  router.post('/admin/units', async (req, res, next) => {
    try {
      const data = unitData(req.body || {});
      if (!data.city) throw new Error('City is required.');
      const unit = await prisma.unit.create({ data });
      res.status(201).json(unit);
      void prisma.auditLog.create({ data: { actor: req.admin.username, action: 'CREATE', entityType: 'Unit', entityId: unit.id, details: { city: unit.city } } }).catch(error => console.error('[audit-log:create-unit]', error.message));
    } catch (e) { if (e.message && !e.code) return res.status(400).json({ message: e.message }); next(e); }
  });
  router.patch('/admin/units/:id', async (req, res, next) => {
    try { const unit = await prisma.unit.update({ where: { id: req.params.id }, data: unitData(req.body || {}, true) }); await prisma.auditLog.create({ data: { actor: req.admin.username, action: 'UPDATE', entityType: 'Unit', entityId: unit.id } }); res.json(unit); }
    catch (e) { if (e.code === 'P2025') return res.status(404).json({ message: 'Unit not found.' }); if (e.message && !e.code) return res.status(400).json({ message: e.message }); next(e); }
  });
  router.delete('/admin/units/:id', async (req, res, next) => {
    try { const unit = await prisma.unit.delete({ where: { id: req.params.id } }); await prisma.auditLog.create({ data: { actor: req.admin.username, action: 'DELETE', entityType: 'Unit', entityId: unit.id } }); res.json({ deleted: true, id: unit.id }); }
    catch (e) { if (e.code === 'P2025') return res.status(404).json({ message: 'Unit not found.' }); next(e); }
  });
  return router;
}
module.exports = { makeProjectsRouter };

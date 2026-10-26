const express = require('express');

function makeNewsRouter({ prisma, requireAdmin }) {
  const router = express.Router();
  const statuses = new Set(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED']);
  const text = (value, max = 5000) =>
    typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : undefined;
  const slugify = (value) => String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);

  function newsData(body, partial = false) {
    const data = {};
    const requiredFields = ['titleAr', 'titleEn', 'contentAr', 'contentEn'];
    for (const key of requiredFields) {
      if (!partial || body[key] !== undefined) {
        const max = key.startsWith('content') ? 50000 : 240;
        data[key] = text(body[key], max);
        if (!data[key]) throw new Error(`${key} is required.`);
      }
    }
    for (const key of [
      'excerptAr', 'excerptEn', 'coverImageUrl', 'imageAltAr', 'imageAltEn',
      'seoTitleAr', 'seoTitleEn', 'seoDescriptionAr', 'seoDescriptionEn'
    ]) {
      if (body[key] !== undefined) {
        data[key] = body[key] === null || body[key] === '' ? null : text(body[key], key.startsWith('seoDescription') ? 320 : 1000);
        if (body[key] && !data[key]) throw new Error(`${key} must be a non-empty string.`);
      }
    }
    if (body.slug !== undefined || body.titleEn !== undefined || body.titleAr !== undefined) {
      const slug = slugify(body.slug || body.titleEn || body.titleAr || '');
      if (!slug) throw new Error('A valid slug is required.');
      data.slug = slug;
    }
    if (body.status !== undefined || !partial) {
      const status = body.status || 'DRAFT';
      if (!statuses.has(status)) throw new Error('Invalid news status.');
      data.status = status;
      if (status === 'PUBLISHED') {
        data.publishedAt = body.publishedAt ? new Date(body.publishedAt) : new Date();
        if (Number.isNaN(data.publishedAt.getTime())) throw new Error('Invalid publishedAt date.');
        data.scheduledAt = null;
      } else if (status === 'SCHEDULED') {
        if (!body.scheduledAt) throw new Error('scheduledAt is required for scheduled news.');
        data.scheduledAt = new Date(body.scheduledAt);
        if (Number.isNaN(data.scheduledAt.getTime())) throw new Error('Invalid scheduledAt date.');
        if (data.scheduledAt <= new Date()) throw new Error('scheduledAt must be in the future.');
        data.publishedAt = null;
      } else {
        if (body.publishedAt !== undefined) data.publishedAt = body.publishedAt ? new Date(body.publishedAt) : null;
        if (body.scheduledAt !== undefined) data.scheduledAt = body.scheduledAt ? new Date(body.scheduledAt) : null;
      }
    } else {
      if (body.publishedAt !== undefined) {
        const date = body.publishedAt ? new Date(body.publishedAt) : null;
        if (date && Number.isNaN(date.getTime())) throw new Error('Invalid publishedAt date.');
        data.publishedAt = date;
      }
      if (body.scheduledAt !== undefined) {
        const date = body.scheduledAt ? new Date(body.scheduledAt) : null;
        if (date && Number.isNaN(date.getTime())) throw new Error('Invalid scheduledAt date.');
        data.scheduledAt = date;
      }
    }
    if (body.contentBlocks !== undefined) {
      if (!Array.isArray(body.contentBlocks) || body.contentBlocks.length > 40) throw new Error('contentBlocks must be an array with at most 40 sections.');
      data.contentBlocks = body.contentBlocks.map((block, index) => {
        if (!block || typeof block !== 'object') throw new Error(`Invalid content block ${index + 1}.`);
        const textAr = typeof block.textAr === 'string' ? block.textAr.trim().slice(0, 12000) : '';
        const textEn = typeof block.textEn === 'string' ? block.textEn.trim().slice(0, 12000) : '';
        const imageUrl = typeof block.imageUrl === 'string' && block.imageUrl.trim() ? block.imageUrl.trim().slice(0, 2000) : null;
        if (!textAr && !textEn && !imageUrl) throw new Error(`Content block ${index + 1} must contain text or an image.`);
        if (imageUrl && !/^https:\/\//i.test(imageUrl)) throw new Error(`Content block ${index + 1} image must be an HTTPS URL.`);
        return { textAr, textEn, imageUrl };
      });
    }
    if (body.featured !== undefined) data.featured = Boolean(body.featured);
    if (body.categoryId !== undefined) data.categoryId = body.categoryId || null;
    return data;
  }

  const publicNewsWhere = () => ({
    status: 'PUBLISHED',
    publishedAt: { lte: new Date() }
  });

  // Public routes: only published stories are visible.
  router.get('/news/categories', async (_req, res, next) => {
    try {
      const items = await prisma.newsCategory.findMany({
        where: { news: { some: publicNewsWhere() } },
        orderBy: { nameEn: 'asc' }
      });
      res.json({ items });
    } catch (error) { next(error); }
  });

  router.get('/news', async (req, res, next) => {
    try {
      const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
      const limit = Math.max(1, Math.min(48, Number.parseInt(req.query.limit, 10) || 12));
      const where = { ...publicNewsWhere() };
      if (typeof req.query.q === 'string' && req.query.q.trim()) {
        const q = req.query.q.trim();
        where.OR = [
          { titleAr: { contains: q, mode: 'insensitive' } },
          { titleEn: { contains: q, mode: 'insensitive' } },
          { excerptAr: { contains: q, mode: 'insensitive' } },
          { excerptEn: { contains: q, mode: 'insensitive' } },
          { contentAr: { contains: q, mode: 'insensitive' } },
          { contentEn: { contains: q, mode: 'insensitive' } }
        ];
      }
      if (req.query.category && typeof req.query.category === 'string') {
        where.category = { slug: req.query.category };
      }
      const [items, total] = await Promise.all([
        prisma.news.findMany({
          where, skip: (page - 1) * limit, take: limit,
          orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }],
          include: { category: true }
        }),
        prisma.news.count({ where })
      ]);
      res.json({ items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
    } catch (error) { next(error); }
  });

  router.get('/news/:slug', async (req, res, next) => {
    try {
      const item = await prisma.news.findFirst({
        where: { slug: req.params.slug, ...publicNewsWhere() },
        include: { category: true }
      });
      if (!item) return res.status(404).json({ message: 'News article not found.' });
      res.json(item);
    } catch (error) { next(error); }
  });

  // All routes below this point require an authenticated administrator.
  router.use('/admin/news', requireAdmin);
  router.get('/admin/news/categories', async (_req, res, next) => {
    try {
      const items = await prisma.newsCategory.findMany({ orderBy: { nameEn: 'asc' } });
      res.json({ items });
    } catch (error) { next(error); }
  });

  router.post('/admin/news/categories', async (req, res, next) => {
    try {
      const body = req.body || {};
      const nameAr = text(body.nameAr, 120);
      const nameEn = text(body.nameEn, 120);
      const slug = slugify(body.slug || nameEn || nameAr);
      if (!nameAr || !nameEn || !slug) return res.status(400).json({ message: 'nameAr, nameEn and a valid slug are required.' });
      const item = await prisma.newsCategory.create({ data: { nameAr, nameEn, slug } });
      await prisma.auditLog.create({ data: { actor: req.admin.username, action: 'CREATE', entityType: 'NewsCategory', entityId: item.id, details: { nameAr, nameEn } } });
      res.status(201).json(item);
    } catch (error) {
      if (error.code === 'P2002') return res.status(409).json({ message: 'A category with this slug already exists.' });
      next(error);
    }
  });

  router.delete('/admin/news/categories/:id', async (req, res, next) => {
    try {
      const item = await prisma.newsCategory.delete({ where: { id: req.params.id } });
      await prisma.auditLog.create({ data: { actor: req.admin.username, action: 'DELETE', entityType: 'NewsCategory', entityId: item.id, details: { nameAr: item.nameAr, nameEn: item.nameEn } } });
      res.json({ deleted: true, id: item.id });
    } catch (error) {
      if (error.code === 'P2025') return res.status(404).json({ message: 'Category not found.' });
      next(error);
    }
  });

  router.get('/admin/news', async (req, res, next) => {
    try {
      const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
      const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 25));
      const where = {};
      if (statuses.has(req.query.status)) where.status = req.query.status;
      if (typeof req.query.q === 'string' && req.query.q.trim()) {
        const q = req.query.q.trim();
        where.OR = [
          { titleAr: { contains: q, mode: 'insensitive' } },
          { titleEn: { contains: q, mode: 'insensitive' } },
          { slug: { contains: q, mode: 'insensitive' } }
        ];
      }
      const [items, total] = await Promise.all([
        prisma.news.findMany({
          where, skip: (page - 1) * limit, take: limit,
          orderBy: { updatedAt: 'desc' }, include: { category: true }
        }),
        prisma.news.count({ where })
      ]);
      res.json({ items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
    } catch (error) { next(error); }
  });

  router.post('/admin/news', async (req, res, next) => {
    try {
      const data = newsData(req.body || {});
      data.createdBy = req.admin.username;
      data.updatedBy = req.admin.username;
      const item = await prisma.news.create({ data, include: { category: true } });
      await prisma.auditLog.create({ data: { actor: req.admin.username, action: 'CREATE', entityType: 'News', entityId: item.id, details: { titleEn: item.titleEn, slug: item.slug, status: item.status } } });
      res.status(201).json(item);
    } catch (error) {
      if (error.code === 'P2002') return res.status(409).json({ message: 'A news article with this slug already exists.' });
      if (error.code === 'P2003') return res.status(400).json({ message: 'Selected category does not exist.' });
      if (error.message && !error.code) return res.status(400).json({ message: error.message });
      next(error);
    }
  });

  router.patch('/admin/news/:id', async (req, res, next) => {
    try {
      const data = newsData(req.body || {}, true);
      data.updatedBy = req.admin.username;
      const item = await prisma.news.update({ where: { id: req.params.id }, data, include: { category: true } });
      await prisma.auditLog.create({ data: { actor: req.admin.username, action: 'UPDATE', entityType: 'News', entityId: item.id, details: { changedFields: Object.keys(data), status: item.status } } });
      res.json(item);
    } catch (error) {
      if (error.code === 'P2025') return res.status(404).json({ message: 'News article not found.' });
      if (error.code === 'P2002') return res.status(409).json({ message: 'A news article with this slug already exists.' });
      if (error.code === 'P2003') return res.status(400).json({ message: 'Selected category does not exist.' });
      if (error.message && !error.code) return res.status(400).json({ message: error.message });
      next(error);
    }
  });

  router.delete('/admin/news/:id', async (req, res, next) => {
    try {
      const item = await prisma.news.delete({ where: { id: req.params.id } });
      await prisma.auditLog.create({ data: { actor: req.admin.username, action: 'DELETE', entityType: 'News', entityId: item.id, details: { titleEn: item.titleEn, slug: item.slug } } });
      res.json({ deleted: true, id: item.id });
    } catch (error) {
      if (error.code === 'P2025') return res.status(404).json({ message: 'News article not found.' });
      next(error);
    }
  });

  return router;
}

module.exports = { makeNewsRouter };

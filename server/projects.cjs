
const express = require('express');
const { Prisma } = require('@prisma/client');

function makeProjectsRouter({ prisma, requireAdmin }) {
  const router = express.Router();

  const statuses = new Set(['DRAFT', 'PUBLISHED', 'ARCHIVED']);

  const unitTypes = new Set([
    'APARTMENT', 'VILLA', 'TOWNHOUSE', 'TWIN_HOUSE',
    'DUPLEX', 'PENTHOUSE', 'STUDIO', 'OFFICE',
    'RETAIL', 'CLINIC', 'LAND', 'OTHER',
  ]);

  const str = (v, max = 5000) =>
    typeof v === 'string' && v.trim()
      ? v.trim().slice(0, max)
      : undefined;

  const list = (v) =>
    Array.isArray(v)
      ? v
          .filter((x) => typeof x === 'string')
          .slice(0, 100)
          .map((x) => x.trim())
          .filter(Boolean)
      : undefined;

  const decimal = (v) =>
    v === '' || v === null || v === undefined
      ? undefined
      : Number.isFinite(Number(v)) && Number(v) >= 0
        ? String(v)
        : null;

  const slugify = (s) =>
    String(s)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 100);

  const projectData = (body, partial = false) => {
    const data = {};

    if (!partial || body.name !== undefined) {
      data.name = str(body.name, 180);
      if (!data.name) throw new Error('Project name is required.');
    }

    if (!partial || body.city !== undefined) {
      data.city = str(body.city, 120);
      if (!data.city) throw new Error('City is required.');
    }

    for (const key of [
      'summary', 'description', 'country', 'area', 'address',
      'paymentPlan', 'brochureUrl', 'seoTitle',
      'seoDescription', 'currency',
    ]) {
      if (body[key] !== undefined) {
        data[key] = str(
          body[key],
          key === 'description' || key === 'paymentPlan'
            ? 15000
            : 500
        );
      }
    }

    if (body.slug !== undefined || body.name !== undefined) {
      data.slug = slugify(body.slug || body.name || '');
    }

    if (body.status !== undefined) {
      if (!statuses.has(body.status)) {
        throw new Error('Invalid project status.');
      }

      data.status = body.status;

      if (body.status === 'PUBLISHED') {
        data.publishedAt = new Date();
      }
    }

    if (body.featured !== undefined) {
      data.featured = Boolean(body.featured);
    }

    if (body.developerId !== undefined) {
      data.developer = body.developerId
        ? { connect: { id: body.developerId } }
        : { disconnect: true };
    }

    if (body.unitTypes !== undefined) {
      if (!Array.isArray(body.unitTypes)) {
        throw new Error('Unit types must be an array.');
      }

      data.unitTypes = body.unitTypes.slice(0, 100).map((item) => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) {
          throw new Error('Invalid unit type entry.');
        }

        const type = str(item.type, 60);
        const bedrooms = Number(item.bedrooms ?? 0);
        const areaMin = Number(item.areaMin);
        const areaMax = Number(item.areaMax);

        if (!type) throw new Error('Unit type is required.');
        if (!Number.isInteger(bedrooms) || bedrooms < 0) {
          throw new Error('Bedrooms must be a non-negative integer.');
        }
        if (!Number.isFinite(areaMin) || areaMin < 0 ||
            !Number.isFinite(areaMax) || areaMax < areaMin) {
          throw new Error('Unit area range is invalid.');
        }

        return { type, bedrooms, areaMin, areaMax };
      });
    }

    if (body.startingPrice !== undefined) {
      const n = decimal(body.startingPrice);

      if (n === null) {
        throw new Error('Starting price must be a non-negative number.');
      }

      data.startingPrice =
        n === undefined ? null : new Prisma.Decimal(n);
    }

    if (body.latitude !== undefined) {
      if (body.latitude === '' || body.latitude === null) {
        data.latitude = null;
      } else if (
        Number.isFinite(Number(body.latitude)) &&
        Math.abs(Number(body.latitude)) <= 90
      ) {
        data.latitude = new Prisma.Decimal(String(body.latitude));
      } else {
        throw new Error('Invalid latitude.');
      }
    }

    if (body.longitude !== undefined) {
      if (body.longitude === '' || body.longitude === null) {
        data.longitude = null;
      } else if (
        Number.isFinite(Number(body.longitude)) &&
        Math.abs(Number(body.longitude)) <= 180
      ) {
        data.longitude = new Prisma.Decimal(String(body.longitude));
      } else {
        throw new Error('Invalid longitude.');
      }
    }

    if (body.deliveryDate !== undefined) {
      const d = body.deliveryDate
        ? new Date(body.deliveryDate)
        : null;

      if (d && Number.isNaN(d.getTime())) {
        throw new Error('Invalid delivery date.');
      }

      data.deliveryDate = d;
    }

    for (const key of ['amenities', 'images']) {
      if (body[key] !== undefined) {
        data[key] = list(body[key]) || [];
      }
    }

    return data;
  };

  const unitData = (body, partial = false) => {
    const data = {};

    if (body.type !== undefined || !partial) {
      const type = body.type || 'APARTMENT';

      if (!unitTypes.has(type)) {
        throw new Error('Invalid unit type.');
      }

      data.type = type;
    }

    for (const key of [
      'code', 'title', 'installmentText', 'installmentFrequency', 'paymentSystem', 'finishing',
      'currency', 'city', 'address', 'description',
    ]) {
      if (body[key] !== undefined) {
        data[key] = str(
          body[key],
          key === 'description' ? 15000 : 2000
        );
      }
    }

    if (body.projectId !== undefined) {
      const projectId = body.projectId == null || body.projectId === ''
        ? null
        : String(body.projectId).trim();
      data.projectId = projectId;
    }

    if (body.purpose !== undefined) {
      const purpose = String(body.purpose).trim().toUpperCase();

      if (!['SALE', 'RENT'].includes(purpose)) {
        throw new Error('Invalid listing purpose.');
      }

      data.purpose = purpose;
    }

    if (body.rentalType !== undefined) {
      const rentalType = body.rentalType == null || body.rentalType === ''
        ? null
        : String(body.rentalType).trim().toUpperCase();

      if (rentalType !== null && !['FURNISHED', 'NEW_LAW'].includes(rentalType)) {
        throw new Error('Invalid rental type.');
      }

      data.rentalType = rentalType;
    }

    if (data.purpose === 'SALE') {
      data.rentalType = null;
    } else if (data.purpose === 'RENT' && data.rentalType === undefined && !partial) {
      throw new Error('Rental type is required for rental units.');
    } else if (data.purpose === 'RENT' && data.rentalType === undefined && partial) {
      // Preserve the existing rental type when editing unrelated fields.
    }

    if (!partial && !data.city) {
      data.city = 'القاهرة الجديدة';
    }

    if (body.featured !== undefined) {
      data.featured = body.featured === true ||
        ['true', '1', 'yes', 'نعم'].includes(
          String(body.featured).trim().toLowerCase()
        );
    }

    for (const key of ['bedrooms', 'bathrooms', 'floor']) {
      if (body[key] !== undefined) {
        if (body[key] === null || body[key] === '') {
          data[key] = null;
        } else if (
          Number.isInteger(Number(body[key])) &&
          Number(body[key]) >= 0
        ) {
          data[key] = Number(body[key]);
        } else {
          throw new Error(`${key} must be a non-negative integer.`);
        }
      }
    }

    for (const key of [
      'areaSqm', 'gardenSqm', 'roofSqm', 'price', 'downPayment',
      'installmentAmount', 'maintenanceFee', 'garageFee', 'clubFee',
    ]) {
      if (
        body[key] !== undefined ||
        (!partial && ['areaSqm', 'price'].includes(key))
      ) {
        const n = decimal(body[key]);

        if (n === null) {
          throw new Error(`${key} must be a non-negative number.`);
        }

        if (
          n === undefined &&
          ['areaSqm', 'price'].includes(key)
        ) {
          throw new Error(`${key} is required.`);
        }

        data[key] =
          n === undefined ? null : new Prisma.Decimal(n);
      }
    }

    if (body.installmentDurationMonths !== undefined || body.installmentMonths !== undefined) {
      const value = body.installmentDurationMonths ?? body.installmentMonths;
      if (value === null || value === '') data.installmentDurationMonths = null;
      else if (Number.isInteger(Number(value)) && Number(value) >= 0) data.installmentDurationMonths = Number(value);
      else throw new Error('installmentDurationMonths must be a non-negative integer.');
    }

    if (body.deliveryDate !== undefined) {
      const date = body.deliveryDate ? new Date(body.deliveryDate) : null;
      if (date && Number.isNaN(date.getTime())) throw new Error('Invalid unit delivery date.');
      data.deliveryDate = date;
    }

    if (body.installmentCount !== undefined) {
      if (body.installmentCount === null || body.installmentCount === '') {
        data.installmentCount = null;
      } else if (Number.isInteger(Number(body.installmentCount)) && Number(body.installmentCount) >= 0) {
        data.installmentCount = Number(body.installmentCount);
      } else {
        throw new Error('installmentCount must be a non-negative integer.');
      }
    }

    if (body.contacts !== undefined) {
      let contacts = body.contacts;
      if (typeof contacts === 'string') {
        try { contacts = JSON.parse(contacts); }
        catch { throw new Error('contacts must be a JSON array or object.'); }
      }
      if (!Array.isArray(contacts)) {
        throw new Error('contacts must be an array.');
      }
      data.contacts = contacts.slice(0, 10).map((contact) => ({
        name: str(contact?.name, 200) || '',
        phone: str(contact?.phone, 50) || '',
      })).filter((contact) => contact.name || contact.phone);
    }

    if (body.available !== undefined) {
      data.available = body.available === true ||
        ['true', '1', 'yes', 'نعم', 'متاح'].includes(
          String(body.available).trim().toLowerCase()
        );
    }

    if (body.images !== undefined) {
      data.images = list(body.images) || [];
    }

if (body.contacts !== undefined) {
  let contacts = body.contacts;

  if (typeof contacts === 'string') {
    try {
      contacts = JSON.parse(contacts);
    } catch {
      throw new Error('بيانات جهات التواصل ليست بصيغة JSON صحيحة.');
    }
  }

  if (!Array.isArray(contacts)) {
    throw new Error('جهات التواصل يجب أن تكون قائمة.');
  }

  data.contacts = contacts
    .filter((contact) =>
      contact && typeof contact === 'object' && !Array.isArray(contact)
    )
    .map((contact) => ({
      name: String(contact.name || '').trim(),
      phone: String(contact.phone || '').trim(),
      role: String(contact.role || contact.title || '').trim(),
      ...(contact.email ? { email: String(contact.email).trim() } : {}),
    }))
    .filter((contact) => contact.name || contact.phone);
}

    return data;
  };

  // Public units list
  router.get('/units', async (req, res, next) => {
    try {
      const items = await prisma.unit.findMany({
        where: { available: true },
        orderBy: [
          { featured: 'desc' },
          { createdAt: 'desc' },
        ],
      });

      res.set(
        'Cache-Control',
        'public, max-age=15, stale-while-revalidate=30'
      );

      res.json({
        items: items.map((unit) => ({
          ...unit,
          areaSqm: Number(unit.areaSqm),
          price: Number(unit.price),
          downPayment:
            unit.downPayment == null
              ? null
              : Number(unit.downPayment),
          bedrooms: unit.bedrooms || 0,
          bathrooms: unit.bathrooms || 0,
        })),
      });
    } catch (error) {
      next(error);
    }
  });

  // Public details for one available unit
  router.get('/units/:id', async (req, res, next) => {
    try {
      const unit = await prisma.unit.findFirst({
        where: {
          id: req.params.id,
          available: true,
        },
      });

      if (!unit) {
        return res.status(404).json({
          message: 'العقار غير موجود أو غير متاح حاليًا.',
        });
      }

      return res.json({
        ...unit,
        areaSqm: Number(unit.areaSqm),
        price: Number(unit.price),
        downPayment:
          unit.downPayment == null
            ? null
            : Number(unit.downPayment),
        bedrooms: unit.bedrooms || 0,
        bathrooms: unit.bathrooms || 0,
      });
    } catch (error) {
      next(error);
    }
  });

  // Public projects
  router.get('/projects', async (req, res, next) => {
    try {
      const page = Math.max(
        1,
        Number.parseInt(req.query.page, 10) || 1
      );

      const limit = Math.max(
        1,
        Math.min(48, Number.parseInt(req.query.limit, 10) || 12)
      );

      const where = { status: 'PUBLISHED' };

      if (typeof req.query.q === 'string' && req.query.q.trim()) {
        const q = req.query.q.trim();

        where.OR = [
          { name: { contains: q, mode: 'insensitive' } },
          { city: { contains: q, mode: 'insensitive' } },
          { area: { contains: q, mode: 'insensitive' } },
        ];
      }

      if (typeof req.query.city === 'string' && req.query.city.trim()) {
        where.city = {
          equals: req.query.city.trim(),
          mode: 'insensitive',
        };
      }

      const [items, total] = await Promise.all([
        prisma.project.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: [
            { featured: 'desc' },
            { publishedAt: 'desc' },
          ],
          include: { developer: true },
        }),
        prisma.project.count({ where }),
      ]);

      res.json({
        items,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/projects/:idOrSlug', async (req, res, next) => {
    try {
      const key = req.params.idOrSlug;

      const project = await prisma.project.findFirst({
        where: {
          OR: [
            { id: key },
            { slug: key },
          ],
          status: 'PUBLISHED',
        },
        include: { developer: true },
      });

      if (!project) {
        return res.status(404).json({
          message: 'Project not found.',
        });
      }

      res.json(project);
    } catch (error) {
      next(error);
    }
  });

  // All routes below require admin authentication.
  router.use('/admin', requireAdmin);

  // Admin developers: list and create reusable developer records.
  router.get('/admin/developers', async (req, res, next) => {
    try {
      const items = await prisma.developer.findMany({ orderBy: { name: 'asc' } });
      res.json({ items });
    } catch (error) { next(error); }
  });

  router.post('/admin/developers', async (req, res, next) => {
    try {
      const name = str(req.body?.name, 180);
      if (!name) return res.status(400).json({ message: 'اسم المطور مطلوب.' });
      const slug = slugify(req.body?.slug || name) || `developer-${Date.now()}`;
      const developer = await prisma.developer.create({ data: {
        name, slug,
        website: str(req.body?.website, 500) || null,
        phone: str(req.body?.phone, 80) || null,
      } });
      res.status(201).json(developer);
    } catch (error) {
      if (error.code === 'P2002') return res.status(409).json({ message: 'اسم الرابط للمطور مستخدم بالفعل.' });
      next(error);
    }
  });

  // Admin projects list
  router.get('/admin/projects', async (req, res, next) => {
    try {
      const page = Math.max(
        1,
        Number.parseInt(req.query.page, 10) || 1
      );

      const limit = Math.max(
        1,
        Math.min(100, Number.parseInt(req.query.limit, 10) || 25)
      );

      const where = {};

      if (statuses.has(req.query.status)) {
        where.status = req.query.status;
      }

      if (typeof req.query.q === 'string' && req.query.q.trim()) {
        const q = req.query.q.trim();

        where.OR = [
          { name: { contains: q, mode: 'insensitive' } },
          { city: { contains: q, mode: 'insensitive' } },
          { area: { contains: q, mode: 'insensitive' } },
        ];
      }

      const [items, total] = await Promise.all([
        prisma.project.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { updatedAt: 'desc' },
          include: { developer: true },
        }),
        prisma.project.count({ where }),
      ]);

      res.json({
        items,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/admin/projects', async (req, res, next) => {
    try {
      const data = projectData(req.body || {});
      const project = await prisma.project.create({ data });

      res.status(201).json(project);

      void prisma.auditLog.create({
        data: {
          actor: req.admin?.username || 'admin',
          action: 'CREATE',
          entityType: 'Project',
          entityId: project.id,
          details: { name: project.name },
        },
      }).catch((error) =>
        console.error('[audit-log:create-project]', error.message)
      );
    } catch (error) {
      if (error.code === 'P2002') {
        return res.status(409).json({
          message: 'A project with this slug already exists. Change the slug.',
        });
      }

      if (error.message && !error.code) {
        return res.status(400).json({ message: error.message });
      }

      next(error);
    }
  });

  router.patch('/admin/projects/:id', async (req, res, next) => {
    try {
      const data = projectData(req.body || {}, true);

      const project = await prisma.project.update({
        where: { id: req.params.id },
        data,
      });

      await prisma.auditLog.create({
        data: {
          actor: req.admin?.username || 'admin',
          action: 'UPDATE',
          entityType: 'Project',
          entityId: project.id,
          details: { changedFields: Object.keys(data) },
        },
      });

      res.json(project);
    } catch (error) {
      if (error.code === 'P2025') {
        return res.status(404).json({ message: 'Project not found.' });
      }

      if (error.code === 'P2002') {
        return res.status(409).json({
          message: 'Project slug already exists.',
        });
      }

      if (error.message && !error.code) {
        return res.status(400).json({ message: error.message });
      }

      next(error);
    }
  });

  router.delete('/admin/projects/:id', async (req, res, next) => {
    try {
      const project = await prisma.project.delete({
        where: { id: req.params.id },
      });

      await prisma.auditLog.create({
        data: {
          actor: req.admin?.username || 'admin',
          action: 'DELETE',
          entityType: 'Project',
          entityId: project.id,
          details: { name: project.name },
        },
      });

      res.json({ deleted: true, id: project.id });
    } catch (error) {
      if (error.code === 'P2025') {
        return res.status(404).json({ message: 'Project not found.' });
      }

      next(error);
    }
  });

  // Admin units list
  router.get('/admin/units', async (req, res, next) => {
    try {
      const items = await prisma.unit.findMany({
        orderBy: { updatedAt: 'desc' },
      });

      res.json({ items });
    } catch (error) {
      next(error);
    }
  });

  // Create one unit
  router.post('/admin/units', async (req, res, next) => {
    try {
      const data = unitData(req.body || {});
      const unit = await prisma.unit.create({ data });

      res.status(201).json(unit);

      void prisma.auditLog.create({
        data: {
          actor: req.admin?.username || 'admin',
          action: 'CREATE',
          entityType: 'Unit',
          entityId: unit.id,
          details: { city: unit.city },
        },
      }).catch((error) =>
        console.error('[audit-log:create-unit]', error.message)
      );
    } catch (error) {
      if (error.code === 'P2002') {
        return res.status(409).json({
          message: 'يوجد تعارض مع بيانات عقار موجودة.',
        });
      }

      if (error.message && !error.code) {
        return res.status(400).json({ message: error.message });
      }

      next(error);
    }
  });

  // Update one unit
  router.patch('/admin/units/:id', async (req, res, next) => {
    try {
      const data = unitData(req.body || {}, true);
      if (data.projectId) {
        const project = await prisma.project.findUnique({ where: { id: data.projectId }, select: { id: true } });
        if (!project) return res.status(400).json({ message: 'المشروع المحدد غير موجود.' });
      }
      const unit = await prisma.unit.update({
        where: { id: req.params.id },
        data,
      });

      await prisma.auditLog.create({
        data: {
          actor: req.admin?.username || 'admin',
          action: 'UPDATE',
          entityType: 'Unit',
          entityId: unit.id,
        },
      });

      res.json(unit);
    } catch (error) {
      if (error.code === 'P2025') {
        return res.status(404).json({ message: 'Unit not found.' });
      }

      if (error.message && !error.code) {
        return res.status(400).json({ message: error.message });
      }

      next(error);
    }
  });

  // Delete one unit
  router.delete('/admin/units/:id', async (req, res, next) => {
    try {
      const unit = await prisma.unit.delete({
        where: { id: req.params.id },
      });

      await prisma.auditLog.create({
        data: {
          actor: req.admin?.username || 'admin',
          action: 'DELETE',
          entityType: 'Unit',
          entityId: unit.id,
        },
      });

      res.json({ deleted: true, id: unit.id });
    } catch (error) {
      if (error.code === 'P2025') {
        return res.status(404).json({ message: 'Unit not found.' });
      }

      next(error);
    }
  });

  // Bulk delete selected units
  router.post('/admin/units/bulk-delete', async (req, res, next) => {
    try {
      const rawIds = Array.isArray(req.body?.ids) ? req.body.ids : [];
      const ids = [...new Set(rawIds.map((id) => String(id || '').trim()).filter(Boolean))];

      if (!ids.length) {
        return res.status(400).json({ message: 'حدد وحدة واحدة على الأقل للحذف.' });
      }
      if (ids.length > 500) {
        return res.status(400).json({ message: 'الحد الأقصى 500 وحدة في عملية الحذف الواحدة.' });
      }

      const result = await prisma.unit.deleteMany({
        where: { id: { in: ids } },
      });

      void prisma.auditLog.create({
        data: {
          actor: req.admin?.username || 'admin',
          action: 'BULK_DELETE',
          entityType: 'Unit',
          entityId: 'bulk',
          details: { requestedIds: ids, deletedCount: result.count },
        },
      }).catch((error) =>
        console.error('[audit-log:bulk-delete-units]', error.message)
      );

      return res.json({
        deleted: result.count,
        message: `تم حذف ${result.count} وحدة.`,
      });
    } catch (error) {
      // Related bookings/contracts may intentionally prevent deletion.
      if (error.code === 'P2003' || error.code === 'P2014') {
        return res.status(409).json({
          message: 'تعذر حذف بعض الوحدات لوجود حجوزات أو عقود مرتبطة بها. راجعها أولًا.',
        });
      }
      next(error);
    }
  });

  // Import units from Excel/CSV
  router.post('/admin/units/import', async (req, res, next) => {
    try {
      const body = req.body || {};
      const items = body.items;

      const sourceName =
        typeof body.sourceName === 'string' && body.sourceName.trim()
          ? body.sourceName.trim().slice(0, 255)
          : 'excel-csv-import';

      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          message: 'لم يتم إرسال عقارات للاستيراد.',
        });
      }

      if (items.length > 100) {
        return res.status(400).json({
          message: 'الحد الأقصى 100 عقار في العملية الواحدة.',
        });
      }

      const prepared = [];
      const seenCodes = new Set();

      for (let i = 0; i < items.length; i++) {
        const item = items[i] || {};
        const code = str(item.code, 200);

        if (!code) {
          return res.status(400).json({
            message: `كود العقار مطلوب في الصف ${i + 2}.`,
          });
        }

        if (seenCodes.has(code)) {
          return res.status(400).json({
            message: `كود العقار مكرر داخل الملف: ${code}`,
          });
        }

        seenCodes.add(code);

        if (!str(item.title, 2000)) {
          return res.status(400).json({
            message: `اسم العقار مطلوب في الصف ${i + 2}.`,
          });
        }

        const data = unitData(item);
        data.code = code;
        data.title = str(item.title, 2000);

        // Normalize spreadsheet boolean values.
        if (item.available !== undefined) {
          data.available =
            item.available === true ||
            ['true', '1', 'yes', 'نعم', 'متاح'].includes(
              String(item.available).trim().toLowerCase()
            );
        }

        if (item.featured !== undefined) {
          data.featured =
            item.featured === true ||
            ['true', '1', 'yes', 'نعم'].includes(
              String(item.featured).trim().toLowerCase()
            );
        }

        if (item.images !== undefined && !Array.isArray(item.images)) {
          return res.status(400).json({
            message: `قائمة الصور غير صحيحة في الصف ${i + 2}.`,
          });
        }

        data.images = list(item.images) || [];
        prepared.push(data);
      }

      // Existing codes are skipped; never overwrite existing units during import.
      const existing = await prisma.unit.findMany({
        where: { code: { in: [...seenCodes] } },
        select: { code: true },
      });
      const existingCodes = new Set(existing.map((item) => item.code));
      const toCreate = prepared.filter((item) => !existingCodes.has(item.code));
      const skippedCodes = prepared
        .filter((item) => existingCodes.has(item.code))
        .map((item) => item.code);

      if (toCreate.length === 0) {
        return res.status(200).json({
          message: `لم تتم إضافة عقارات جديدة؛ كل الأكواد الـ${prepared.length} موجودة بالفعل. لم يتم تعديل أي عقار.`,
          imported: 0,
          skipped: skippedCodes.length,
          skippedCodes,
        });
      }

      // Bulk insert avoids 56 sequential writes inside Prisma's default 5s
      // interactive-transaction window. Keep the import job atomic with units.
      const importedCodes = toCreate.map((item) => item.code).filter(Boolean);
      const importedCount = await prisma.$transaction(
        async (tx) => {
          const result = await tx.unit.createMany({
            data: toCreate,
          });

          await tx.importJob.create({
            data: {
              sourceName,
              status: 'COMPLETED',
              totalRows: prepared.length,
              importedRows: result.count,
              failedRows: skippedCodes.length,
              report: {
                codes: importedCodes,
                skippedCodes,
              },
            },
          });

          return result.count;
        },
        {
          maxWait: 10000,
          timeout: 30000,
        }
      );

      const message = skippedCodes.length
        ? `تم حفظ ${importedCount} عقار جديد، وتخطي ${skippedCodes.length} عقار لأن أكوادها موجودة بالفعل. لم يتم تعديل العقارات الموجودة.`
        : `تم حفظ ${importedCount} عقار بنجاح.`;

      res.status(201).json({
        message,
        imported: importedCount,
        skipped: skippedCodes.length,
        skippedCodes,
      });

      void prisma.auditLog.create({
        data: {
          actor: req.admin?.username || 'admin',
          action: 'IMPORT',
          entityType: 'Unit',
          details: {
            sourceName,
            imported: importedCount,
            skipped: skippedCodes.length,
            skippedCodes,
          },
        },
      }).catch((error) =>
        console.error('[audit-log:import-units]', error.message)
      );
    } catch (error) {
      if (error.code === 'P2002') {
        return res.status(409).json({
          message: 'يوجد تعارض مع بيانات موجودة. راجع أكواد العقارات قبل إعادة الاستيراد.',
        });
      }

      if (error.message && !error.code) {
        return res.status(400).json({ message: error.message });
      }

      next(error);
    }
  });

  // Export units as CSV
  router.get('/admin/units/export.csv', async (req, res, next) => {
    try {
      const items = await prisma.unit.findMany({
        orderBy: { createdAt: 'desc' },
      });

      const headers = [
        'code', 'title', 'type', 'purpose', 'rentalType', 'city', 'address',
        'areaSqm', 'price', 'bedrooms', 'bathrooms', 'floor',
        'gardenSqm', 'roofSqm', 'downPayment', 'installmentText',
        'finishing', 'currency', 'description', 'available',
        'featured', 'images',
      ];

      const csvCell = (value) => {
        let text =
          value == null
            ? ''
            : Array.isArray(value)
              ? value.join('|')
              : value instanceof Prisma.Decimal
                ? value.toString()
                : typeof value === 'object'
                  ? JSON.stringify(value)
                  : String(value);

        if (/^[=+@]/.test(text)) {
          text = "'" + text;
        }

        return `"${text.replace(/"/g, '""')}"`;
      };

      const csv =
        '\uFEFF' +
        [
          headers.map(csvCell).join(','),
          ...items.map((unit) =>
            headers.map((key) => csvCell(unit[key])).join(',')
          ),
        ].join('\r\n');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="basma-properties.csv"'
      );

      return res.send(csv);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = { makeProjectsRouter };

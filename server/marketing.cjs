const express = require('express');

const ENUMS = {
  campaignStatus: ['PLANNED', 'ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED'],
  contentType: ['POST', 'STORY', 'REEL', 'AD', 'EMAIL', 'WHATSAPP', 'LANDING_PAGE', 'OTHER'],
  platform: ['FACEBOOK', 'INSTAGRAM', 'TIKTOK', 'LINKEDIN', 'GOOGLE', 'WHATSAPP', 'WEBSITE', 'OTHER'],
  contentStatus: ['DRAFT', 'READY', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED'],
  offerStatus: ['DRAFT', 'ACTIVE', 'EXPIRED', 'ARCHIVED']
};

const DEFINITIONS = {
  campaigns: {
    model: 'marketingCampaign',
    fields: ['name', 'objective', 'description', 'channels', 'budget', 'currency', 'startDate', 'endDate', 'status', 'utmSource', 'utmMedium', 'utmCampaign', 'createdBy'],
    required: ['name'],
    strings: { name: 180, objective: 500, description: 10000, currency: 10, utmSource: 160, utmMedium: 160, utmCampaign: 160, createdBy: 160 },
    arrays: ['channels'],
    dates: ['startDate', 'endDate'],
    decimals: ['budget'],
    enums: { status: ENUMS.campaignStatus },
    orderBy: [{ createdAt: 'desc' }]
  },
  contents: {
    model: 'marketingContent',
    fields: ['title', 'contentType', 'platform', 'bodyAr', 'bodyEn', 'callToAction', 'hashtags', 'targetAudience', 'status', 'scheduledAt', 'publishedAt', 'campaignId', 'projectId', 'unitId', 'createdBy', 'assetIds'],
    required: ['title'],
    strings: { title: 200, bodyAr: 20000, bodyEn: 20000, callToAction: 300, targetAudience: 180, campaignId: 64, projectId: 64, unitId: 64, createdBy: 160 },
    arrays: ['hashtags'],
    dates: ['scheduledAt', 'publishedAt'],
    enums: { contentType: ENUMS.contentType, platform: ENUMS.platform, status: ENUMS.contentStatus },
    orderBy: [{ updatedAt: 'desc' }]
  },
  assets: {
    model: 'marketingAsset',
    fields: ['title', 'fileUrl', 'mediaType', 'altText', 'tags', 'notes', 'uploadedBy'],
    required: ['title', 'fileUrl', 'mediaType'],
    strings: { title: 180, fileUrl: 1000, mediaType: 40, altText: 300, notes: 10000, uploadedBy: 160 },
    arrays: ['tags'],
    orderBy: [{ createdAt: 'desc' }]
  },
  audiences: {
    model: 'marketingAudience',
    fields: ['name', 'description', 'ageMin', 'ageMax', 'locations', 'interests', 'behaviors', 'painPoints', 'goals', 'platforms', 'isActive'],
    required: ['name'],
    strings: { name: 160, description: 10000 },
    arrays: ['locations', 'interests', 'behaviors', 'painPoints', 'goals', 'platforms'],
    integers: ['ageMin', 'ageMax'],
    booleans: ['isActive'],
    orderBy: [{ name: 'asc' }]
  },
  offers: {
    model: 'marketingOffer',
    fields: ['title', 'descriptionAr', 'descriptionEn', 'projectId', 'unitId', 'price', 'oldPrice', 'discountPercent', 'paymentPlan', 'validFrom', 'validUntil', 'status', 'campaignId', 'createdBy'],
    required: ['title'],
    strings: { title: 180, descriptionAr: 10000, descriptionEn: 10000, projectId: 64, unitId: 64, paymentPlan: 10000, campaignId: 64, createdBy: 160 },
    dates: ['validFrom', 'validUntil'],
    decimals: ['price', 'oldPrice', 'discountPercent'],
    enums: { status: ENUMS.offerStatus },
    orderBy: [{ createdAt: 'desc' }]
  },
  faqs: {
    model: 'marketingFAQ',
    fields: ['questionAr', 'questionEn', 'answerAr', 'answerEn', 'category', 'projectId', 'sortOrder', 'isActive'],
    required: ['questionAr', 'answerAr'],
    strings: { questionAr: 500, questionEn: 500, answerAr: 20000, answerEn: 20000, category: 100, projectId: 64 },
    integers: ['sortOrder'],
    booleans: ['isActive'],
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }]
  }
};

function bad(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function normalizePayload(def, input, isCreate) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw bad('بيانات الطلب غير صحيحة.');
  const data = {};
  for (const field of def.fields) {
    if (!Object.prototype.hasOwnProperty.call(input, field)) continue;
    const value = input[field];
    if (field === 'assetIds') {
      if (!Array.isArray(value) || value.length > 100 || value.some(x => typeof x !== 'string' || !x.trim() || x.length > 64)) throw bad('قائمة الملفات المرتبطة غير صحيحة.');
      data.assetIds = [...new Set(value.map(x => x.trim()))];
      continue;
    }
    if (value === null || value === '') {
      if (def.arrays?.includes(field) || def.enums?.[field] || def.booleans?.includes(field) || def.integers?.includes(field)) {
        throw bad(`الحقل ${field} لا يقبل قيمة فارغة.`);
      }
      data[field] = null;
      continue;
    }
    if (def.strings?.[field]) {
      if (typeof value !== 'string' || value.length > def.strings[field]) throw bad(`قيمة ${field} غير صحيحة أو أطول من المسموح.`);
      data[field] = value.trim();
    } else if (def.arrays?.includes(field)) {
      if (!Array.isArray(value) || value.length > 100 || value.some(x => typeof x !== 'string' || x.length > 200)) throw bad(`قائمة ${field} غير صحيحة.`);
      data[field] = value.map(x => x.trim()).filter(Boolean);
    } else if (def.dates?.includes(field)) {
      const date = new Date(value);
      if (!Number.isFinite(date.getTime())) throw bad(`التاريخ ${field} غير صحيح.`);
      data[field] = date;
    } else if (def.decimals?.includes(field)) {
      const number = Number(value);
      if (!Number.isFinite(number) || number < 0) throw bad(`القيمة الرقمية ${field} غير صحيحة.`);
      data[field] = number;
    } else if (def.integers?.includes(field)) {
      const number = Number(value);
      if (!Number.isInteger(number) || number < 0 || number > 1000000) throw bad(`القيمة ${field} يجب أن تكون رقمًا صحيحًا موجبًا.`);
      data[field] = number;
    } else if (def.booleans?.includes(field)) {
      if (typeof value !== 'boolean') throw bad(`قيمة ${field} يجب أن تكون true أو false.`);
      data[field] = value;
    } else if (def.enums?.[field]) {
      if (!def.enums[field].includes(value)) throw bad(`قيمة ${field} غير مدعومة.`);
      data[field] = value;
    } else {
      throw bad(`الحقل ${field} غير مدعوم.`);
    }
  }
  if (isCreate) {
    for (const field of def.required) {
      if (typeof data[field] !== 'string' || !data[field].trim()) throw bad(`الحقل ${field} مطلوب.`);
    }
  }
  if (data.ageMin != null && data.ageMax != null && data.ageMin > data.ageMax) throw bad('الحد الأدنى للعمر أكبر من الحد الأقصى.');
  if (data.startDate && data.endDate && data.startDate > data.endDate) throw bad('تاريخ نهاية الحملة يجب أن يكون بعد تاريخ بدايتها.');
  if (data.validFrom && data.validUntil && data.validFrom > data.validUntil) throw bad('تاريخ انتهاء العرض يجب أن يكون بعد تاريخ بدايته.');
  return data;
}

function parsePagination(query) {
  const page = Math.max(1, Math.min(100000, Number.parseInt(query.page || '1', 10) || 1));
  const pageSize = Math.max(1, Math.min(100, Number.parseInt(query.pageSize || '20', 10) || 20));
  return { page, pageSize, skip: (page - 1) * pageSize };
}

function makeMarketingRouter({ prisma, requireAdmin }) {
  const router = express.Router();
  router.use('/admin/marketing', requireAdmin);

  for (const [resource, def] of Object.entries(DEFINITIONS)) {
    const base = `/admin/marketing/${resource}`;

    router.get(base, async (req, res) => {
      try {
        const { page, pageSize, skip } = parsePagination(req.query);
        const where = {};
        if (req.query.status && ['campaigns', 'contents', 'offers'].includes(resource)) where.status = String(req.query.status);
        if (req.query.search && ['campaigns', 'contents', 'assets', 'audiences', 'offers'].includes(resource)) {
          const search = String(req.query.search).trim().slice(0, 100);
          if (search) {
            const searchField = resource === 'campaigns' ? 'name' : resource === 'contents' || resource === 'offers' || resource === 'assets' ? 'title' : 'name';
            where[searchField] = { contains: search, mode: 'insensitive' };
          }
        }
        if (req.query.active === 'true' && resource === 'faqs') where.isActive = true;
        if (req.query.active === 'false' && resource === 'faqs') where.isActive = false;
        const [items, total] = await Promise.all([
          prisma[def.model].findMany({ where, orderBy: def.orderBy, skip, take: pageSize }),
          prisma[def.model].count({ where })
        ]);
        return res.json({ items, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } });
      } catch (error) {
        console.error(`[marketing-${resource}-list]`, error?.message || error);
        return res.status(500).json({ message: 'تعذر تحميل البيانات التسويقية.' });
      }
    });

    router.get(`${base}/:id`, async (req, res) => {
      try {
        const item = await prisma[def.model].findUnique({ where: { id: String(req.params.id) } });
        if (!item) return res.status(404).json({ message: 'العنصر غير موجود.' });
        return res.json({ item });
      } catch (error) {
        console.error(`[marketing-${resource}-get]`, error?.message || error);
        return res.status(500).json({ message: 'تعذر تحميل العنصر.' });
      }
    });

    router.post(base, async (req, res) => {
      try {
        const data = normalizePayload(def, req.body, true);
        if (data.campaignId && !await prisma.marketingCampaign.findUnique({ where: { id: data.campaignId }, select: { id: true } })) throw bad('الحملة المحددة غير موجودة.');
        if (data.assetIds) {
          const assets = await prisma.marketingAsset.findMany({ where: { id: { in: data.assetIds } }, select: { id: true } });
          if (assets.length !== data.assetIds.length) throw bad('واحد أو أكثر من الملفات المحددة غير موجود.');
          data.assets = { connect: data.assetIds.map(id => ({ id })) };
          delete data.assetIds;
        }
        const item = await prisma[def.model].create({ data });
        return res.status(201).json({ item, message: 'تمت الإضافة بنجاح.' });
      } catch (error) {
        if (error.status === 400) return res.status(400).json({ message: error.message });
        console.error(`[marketing-${resource}-create]`, error?.message || error);
        return res.status(500).json({ message: 'تعذرت إضافة العنصر.' });
      }
    });

    router.patch(`${base}/:id`, async (req, res) => {
      try {
        const data = normalizePayload(def, req.body, false);
        if (!Object.keys(data).length) throw bad('لا توجد تغييرات لحفظها.');
        if (data.campaignId && !await prisma.marketingCampaign.findUnique({ where: { id: data.campaignId }, select: { id: true } })) throw bad('الحملة المحددة غير موجودة.');
        if (data.assetIds) {
          const assets = await prisma.marketingAsset.findMany({ where: { id: { in: data.assetIds } }, select: { id: true } });
          if (assets.length !== data.assetIds.length) throw bad('واحد أو أكثر من الملفات المحددة غير موجود.');
          data.assets = { set: data.assetIds.map(id => ({ id })) };
          delete data.assetIds;
        }
        const item = await prisma[def.model].update({ where: { id: String(req.params.id) }, data });
        return res.json({ item, message: 'تم تحديث البيانات بنجاح.' });
      } catch (error) {
        if (error.status === 400) return res.status(400).json({ message: error.message });
        if (error?.code === 'P2025') return res.status(404).json({ message: 'العنصر غير موجود.' });
        console.error(`[marketing-${resource}-update]`, error?.message || error);
        return res.status(500).json({ message: 'تعذر تحديث العنصر.' });
      }
    });

    router.delete(`${base}/:id`, async (req, res) => {
      try {
        await prisma[def.model].delete({ where: { id: String(req.params.id) } });
        return res.json({ message: 'تم حذف العنصر بنجاح.' });
      } catch (error) {
        if (error?.code === 'P2025') return res.status(404).json({ message: 'العنصر غير موجود.' });
        console.error(`[marketing-${resource}-delete]`, error?.message || error);
        return res.status(500).json({ message: 'تعذر حذف العنصر.' });
      }
    });
  }

  return router;
}

module.exports = { makeMarketingRouter };

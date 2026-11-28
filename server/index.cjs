require('dotenv').config({
  path: require('path').join(__dirname, '.env')
});
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const { makeProjectsRouter } = require('./projects.cjs');
const { makeNewsRouter } = require('./news.cjs');
const { makeMarketingRouter } = require('./marketing.cjs');
const { makeErpAuthRouter } = require('./erp-auth.cjs');
const { makeErpContractsRouter } = require('./erp-contracts.cjs');
const { makeErpAccountingRouter } = require('./erp-accounting.cjs');

const prisma = new PrismaClient();

const app = express();
const PORT = Number(process.env.PORT || process.env.API_PORT || 4000);
const JWT_SECRET = process.env.ADMIN_JWT_SECRET;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_SHA256;
const allowedOrigins = (process.env.FRONTEND_ORIGINS || 'http://localhost:5173').split(',').map(x => x.trim());

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin(origin, cb) { if (!origin || allowedOrigins.includes(origin)) return cb(null, true); return cb(new Error('Origin not allowed')); }, credentials: true, methods: ['GET','POST','PATCH','DELETE','OPTIONS'], allowedHeaders: ['Content-Type','Authorization','X-File-Name'] }));
app.use(express.json({ limit: '1mb' }));
app.use('/api/admin/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false }));

function safeEqual(a, b) {
  const aa = Buffer.from(String(a)); const bb = Buffer.from(String(b));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}
function requireConfigured(req, res, next) {
  if (!JWT_SECRET || !ADMIN_USERNAME || !ADMIN_PASSWORD_HASH) return res.status(503).json({ message: 'Admin backend is not configured. Set ADMIN_JWT_SECRET, ADMIN_USERNAME and ADMIN_PASSWORD_SHA256 in server/.env.' });
  next();
}
function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ message: 'Admin sign-in required.' });
  try {
    const payload = jwt.verify(token, JWT_SECRET, { issuer: 'basma-smart-share', audience: 'basma-admin' });
    if (payload.role !== 'admin' || payload.sub !== ADMIN_USERNAME) return res.status(403).json({ message: 'Admin access only.' });
    req.admin = { username: payload.sub, role: payload.role };
    next();
  } catch { return res.status(401).json({ message: 'Admin session is invalid or expired. Sign in again.' }); }
}

// ERP authentication is isolated from the legacy /api/admin authentication.
app.use('/api/erp/auth', makeErpAuthRouter({ prisma }));
app.use('/api/erp/contracts', makeErpContractsRouter({ prisma }));
app.use('/api/erp/accounting', makeErpAccountingRouter({ prisma }));
app.use('/api/erp/accounting', makeErpAccountingRouter({ prisma }));

app.get('/api/health', async (_req, res) => {
  let database = 'not-configured';
  try { await prisma.$queryRaw`SELECT 1`; database = 'connected'; } catch { database = 'disconnected'; }
  res.status(database === 'connected' ? 200 : 503).json({ ok: database === 'connected', service: 'basma-real-estate-api', database });
}); 
const publicLeadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'وصلت للحد الأقصى من المحاولات. حاول مرة أخرى بعد قليل.'
  }
});
app.post('/api/admin/login', requireConfigured, (req, res) => {
  const { username, password } = req.body || {};
  const submittedHash = crypto.createHash('sha256').update(String(password || '')).digest('hex');
  if (!safeEqual(username || '', ADMIN_USERNAME) || !safeEqual(submittedHash, ADMIN_PASSWORD_HASH)) return res.status(401).json({ message: 'Incorrect admin credentials.' });
  const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { subject: ADMIN_USERNAME, issuer: 'basma-smart-share', audience: 'basma-admin', expiresIn: '8h' });
  return res.json({ token, expiresIn: 28800, admin: { username: ADMIN_USERNAME, role: 'admin' } });
});
app.get('/api/admin/session', requireConfigured, requireAdmin, (req, res) => res.json({ authenticated: true, admin: req.admin }));

// 8X CRM helpers: normalize Egyptian phone numbers and search before creating.
function normalizeEgyptPhone(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.startsWith('0020')) digits = digits.slice(2);
  if (digits.startsWith('20') && digits.length >= 12) digits = `0${digits.slice(2)}`;
  return digits;
}

function collectCrmPhones(value, output = []) {
  if (!value || typeof value !== 'object') return output;
  if (Array.isArray(value)) {
    for (const entry of value) collectCrmPhones(entry, output);
    return output;
  }
  for (const [key, child] of Object.entries(value)) {
    if (/^(phone|mobile|mobile_number|phone_number)$/i.test(key) && (typeof child === 'string' || typeof child === 'number')) {
      output.push(String(child));
    } else if (child && typeof child === 'object') {
      collectCrmPhones(child, output);
    }
  }
  return output;
}

async function search8xLeadByPhone(phone, token) {
  const url = new URL('https://fic-re.8xcrm.com/api/v1/leads/leads/normal_lead_search');
  url.searchParams.set('needle', phone);
  url.searchParams.set('limit', '20');
  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(12000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.status !== true) {
    throw new Error(`8X lead search failed (${response.status}): ${String(data?.message || 'Unknown response').slice(0, 250)}`);
  }
  const rows = Array.isArray(data?.data) ? data.data : (data?.data ? [data.data] : []);
  const target = normalizeEgyptPhone(phone);
  return rows.find(row => collectCrmPhones(row).some(candidate => normalizeEgyptPhone(candidate) === target)) || null;
}

// Public lead capture. Never expose admin-only inquiry data through this endpoint.
app.post('/api/inquiries', publicLeadLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const clean = (value, max = 500) => typeof value === 'string' ? value.trim().slice(0, max) : '';
    const name = clean(body.name, 160);
    const phone = clean(body.phone, 40);
    const intent = clean(body.intent, 20);
    const propertyType = clean(body.propertyType, 40);
    const preferredArea = clean(body.preferredArea, 180);
    if (!name || !phone || !/^[0-9+()\s-]{8,20}$/.test(phone) || !['buy','rent','invest'].includes(intent) || !propertyType || !preferredArea) {
      return res.status(400).json({ message: 'راجع الاسم ورقم الهاتف والبيانات العقارية المطلوبة.' });
    }
    const numberOrNull = (value) => {
      if (value === undefined || value === null || value === '') return null;
      const n = Number(value);
      return Number.isFinite(n) && n >= 0 ? n : null;
    };
    const bedroomsValue = numberOrNull(body.bedrooms);
    const email = clean(body.email, 180);
    const notes = clean(body.notes, 4000);
    const source = clean(body.source, 80) || 'website';
    const campaign = clean(body.campaign, 160);
    const landingPage = clean(body.landingPage, 500);
    const referrer = clean(body.referrer, 500);
    const utmSource = clean(body.utmSource, 160);
    const utmMedium = clean(body.utmMedium, 160);
    const utmCampaign = clean(body.utmCampaign, 160);
    const item = await prisma.propertyInquiry.create({ data: {
      name, phone, email: email || null, intent, propertyType, preferredArea,
      budgetMax: numberOrNull(body.budgetMax), areaMin: numberOrNull(body.areaMin), areaMax: numberOrNull(body.areaMax),
      bedrooms: bedroomsValue === null ? null : Math.min(20, Math.floor(bedroomsValue)),
      payment: clean(body.payment, 40) || null, notes: notes || null,
      source, campaign: campaign || null, landingPage: landingPage || null, referrer: referrer || null,
      utmSource: utmSource || null, utmMedium: utmMedium || null, utmCampaign: utmCampaign || null,
      trackingSessionId: clean(body.trackingSessionId, 80) || null
    }, select: { id: true, createdAt: true } });

    // Sync to 8X after saving locally. Search first to avoid creating duplicate leads.
    let crmStatus = 'not_configured';
    let crmLeadId = null;
    if (process.env.EIGHTX_API_TOKEN?.trim()) {
      const token = process.env.EIGHTX_API_TOKEN.trim();
      const attemptAt = new Date();
      try {
        await prisma.propertyInquiry.update({
          where: { id: item.id },
          data: { crmStatus: 'PENDING', crmLastAttemptAt: attemptAt, crmError: null }
        });

        const existingLead = await search8xLeadByPhone(phone, token);
        if (existingLead?.id) {
          crmLeadId = Number(existingLead.id);
          if (!Number.isInteger(crmLeadId) || crmLeadId <= 0) {
            throw new Error('8X search returned an invalid Lead ID.');
          }
          // Link to the existing CRM lead. Do not create a duplicate.
          // A separate 8X note endpoint is intentionally not guessed here.
          crmStatus = 'existing';
          await prisma.propertyInquiry.update({
            where: { id: item.id },
            data: {
              crmLeadId,
              crmStatus: 'EXISTING',
              crmSyncedAt: new Date(),
              crmLastAttemptAt: attemptAt,
              crmError: null
            }
          });
          console.log(`[8x-lead-sync] Inquiry ${item.id} matched existing CRM lead ${crmLeadId}`);
        } else {
          const nameParts = name.split(/\s+/).filter(Boolean);
          const firstName = nameParts[0] || name;
          const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
          const middleName = nameParts.length > 2 ? nameParts.slice(1, -1).join(' ') : '';
          const crmDescription = [
            `Website inquiry #${item.id}`,
            `Intent: ${intent}`,
            `Property type: ${propertyType}`,
            `Preferred area: ${preferredArea}`,
            body.budgetMax ? `Budget max: ${body.budgetMax}` : '',
            body.payment ? `Payment: ${clean(body.payment, 40)}` : '',
            notes ? `Notes: ${notes}` : '',
            `Source: ${source}`,
            campaign ? `Campaign: ${campaign}` : '',
            utmSource ? `UTM source: ${utmSource}` : '',
            utmMedium ? `UTM medium: ${utmMedium}` : '',
            utmCampaign ? `UTM campaign: ${utmCampaign}` : '',
            landingPage ? `Landing page: ${landingPage}` : '',
            referrer ? `Referrer: ${referrer}` : ''
          ].filter(Boolean).join('\n');

          const crmPayload = {
            title: '', first_name: firstName, middle_name: middleName,
            last_name: lastName, full_name: name,
            description: Array.from(crmDescription).slice(0, 191).join(''), company: '',
            address: preferredArea, zip_code: '', birthdate: '',
            phones: [{ phone, country_code: process.env.EIGHTX_COUNTRY_CODE || 'EG' }],
            social_accounts: email ? [{ social_account: email, account_type_id: 22 }] : [],
            form_id: process.env.EIGHTX_FORM_ID || '000001'
          };

          const crmResponse = await fetch(
            'https://fic-re.8xcrm.com/api/v1/lead_generation/web_form_routings/storeLead',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json', Accept: 'application/json',
                'User-Agent': 'BasmaMostaqbal/Website',
                Authorization: `Bearer ${token}`
              },
              body: JSON.stringify(crmPayload),
              signal: AbortSignal.timeout(12000)
            }
          );
          const crmData = await crmResponse.json().catch(() => ({}));
          if (!crmResponse.ok || crmData?.status !== true || !crmData?.data?.id) {
            throw new Error(`8X Store Lead failed (${crmResponse.status}): ${String(crmData?.message || 'Lead ID missing').slice(0, 250)}`);
          }

          crmLeadId = Number(crmData.data.id);
          if (!Number.isInteger(crmLeadId) || crmLeadId <= 0) {
            throw new Error('8X Store Lead returned an invalid Lead ID.');
          }
          crmStatus = 'sent';
          await prisma.propertyInquiry.update({
            where: { id: item.id },
            data: {
              crmLeadId,
              crmStatus: 'SENT',
              crmSyncedAt: new Date(),
              crmLastAttemptAt: attemptAt,
              crmError: null
            }
          });
          console.log(`[8x-lead-sync] Inquiry ${item.id} created CRM lead ${crmLeadId}`);
        }
      } catch (crmError) {
        crmStatus = 'failed';
        const message = String(crmError?.message || crmError).slice(0, 2000);
        await prisma.propertyInquiry.update({
          where: { id: item.id },
          data: {
            crmStatus: 'FAILED',
            crmLastAttemptAt: attemptAt,
            crmError: message
          }
        }).catch(dbError => console.error('[8x-lead-sync-db]', dbError?.message || dbError));
        console.error('[8x-lead-sync]', message);
      }
    } else {
      console.warn('[8x-lead-sync] EIGHTX_API_TOKEN is not configured; inquiry saved locally only.');
    }

    return res.status(201).json({
      message: 'تم استلام طلبك بنجاح. سيتواصل معك فريقنا قريبًا.',
      inquiryId: item.id,
      createdAt: item.createdAt,
      crmStatus,
      crmLeadId
    });
  } catch (error) {
    console.error('[lead-create]', error?.message || error);
    return res.status(500).json({ message: 'تعذر حفظ الطلب حاليًا. حاول مرة أخرى.' });
  }
});

// First-party website tracking. Store behavioral events only; never accept visitor PII here.
const trackingLimiter = rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false });
app.post('/api/tracking/events', trackingLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const clean = (value, max = 1000) => typeof value === 'string' ? value.trim().slice(0, max) : null;
    const sessionId = clean(body.sessionId, 80);
    const eventName = clean(body.eventName, 80);
    const allowedEvents = new Set(['PageView','ViewContent','Search','Contact','Lead','FormStart','CTA_Click']);
    if (!sessionId || !/^[a-zA-Z0-9_-]{8,80}$/.test(sessionId) || !allowedEvents.has(eventName)) {
      return res.status(400).json({ message: 'Invalid tracking event.' });
    }
    const utm = body.utm && typeof body.utm === 'object' ? body.utm : {};
    const sessionData = {
      landingPage: clean(body.landingPage), referrer: clean(body.referrer),
      utmSource: clean(utm.utm_source, 300), utmMedium: clean(utm.utm_medium, 300),
      utmCampaign: clean(utm.utm_campaign, 300), utmTerm: clean(utm.utm_term, 300),
      utmContent: clean(utm.utm_content, 300), fbclid: clean(utm.fbclid, 500), lastSeenAt: new Date()
    };
    await prisma.trackingSession.upsert({ where: { id: sessionId }, create: { id: sessionId, ...sessionData }, update: sessionData });
    const metadata = body.metadata && typeof body.metadata === 'object' ? JSON.parse(JSON.stringify(body.metadata).slice(0, 3000)) : undefined;
    await prisma.trackingEvent.create({ data: {
      sessionId, eventName, pageUrl: clean(body.pageUrl), pageTitle: clean(body.pageTitle, 300),
      entityType: clean(body.entityType, 60), entityId: clean(body.entityId, 120), metadata
    }});
    return res.status(202).json({ ok: true });
  } catch (error) {
    console.error('[tracking-event]', error?.message || error);
    return res.status(202).json({ ok: false });
  }
});

// Heartbeat updates lastSeenAt without creating a TrackingEvent.
app.post('/api/tracking/heartbeat', trackingLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const clean = (value, max = 1000) => typeof value === 'string' ? value.trim().slice(0, max) : null;
    const sessionId = clean(body.sessionId, 80);
    if (!sessionId || !/^[a-zA-Z0-9_-]{8,80}$/.test(sessionId)) {
      return res.status(400).json({ message: 'Invalid tracking session.' });
    }
    const utm = body.utm && typeof body.utm === 'object' ? body.utm : {};
    const now = new Date();
    await prisma.trackingSession.upsert({
      where: { id: sessionId },
      create: {
        id: sessionId,
        landingPage: clean(body.landingPage),
        referrer: clean(body.referrer),
        utmSource: clean(utm.utm_source, 300),
        utmMedium: clean(utm.utm_medium, 300),
        utmCampaign: clean(utm.utm_campaign, 300),
        utmTerm: clean(utm.utm_term, 300),
        utmContent: clean(utm.utm_content, 300),
        fbclid: clean(utm.fbclid, 500),
        lastSeenAt: now
      },
      update: { lastSeenAt: now }
    });
    return res.status(204).end();
  } catch (error) {
    console.error('[tracking-heartbeat]', error?.message || error);
    return res.status(204).end();
  }
});

app.get('/api/admin/marketing/tracking', requireConfigured, requireAdmin, async (req, res) => {
  try {
    const days = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const from = new Date(); from.setDate(from.getDate() - days);
    const activeSince = new Date(Date.now() - 5 * 60 * 1000);
    const eventWhere = { createdAt: { gte: from } };
    const [sessions, events, pageViews, leads, sources, activeVisitors, viewContents, contacts, formStarts, ctaClicks, topPages, leadSessions, contentGroups, latestContentEvents, latestPageViews] = await Promise.all([
      prisma.trackingSession.count({ where: { firstSeenAt: { gte: from } } }),
      prisma.trackingEvent.count({ where: eventWhere }),
      prisma.trackingEvent.count({ where: { ...eventWhere, eventName: 'PageView' } }),
      prisma.trackingEvent.count({ where: { ...eventWhere, eventName: 'Lead' } }),
      prisma.trackingSession.groupBy({ by: ['utmSource'], where: { firstSeenAt: { gte: from } }, _count: { _all: true }, orderBy: { _count: { utmSource: 'desc' } }, take: 10 }),
      prisma.trackingSession.count({ where: { lastSeenAt: { gte: activeSince } } }),
      prisma.trackingEvent.count({ where: { ...eventWhere, eventName: 'ViewContent' } }),
      prisma.trackingEvent.count({ where: { ...eventWhere, eventName: 'Contact' } }),
      prisma.trackingEvent.count({ where: { ...eventWhere, eventName: 'FormStart' } }),
      prisma.trackingEvent.count({ where: { ...eventWhere, eventName: 'CTA_Click' } }),
      prisma.trackingEvent.groupBy({ by: ['pageUrl'], where: { ...eventWhere, eventName: 'PageView', pageUrl: { not: null } }, _count: { _all: true }, orderBy: { _count: { pageUrl: 'desc' } }, take: 8 }),
      prisma.trackingEvent.findMany({ where: { ...eventWhere, eventName: 'Lead' }, distinct: ['sessionId'], select: { sessionId: true } }),
      prisma.trackingEvent.groupBy({ by: ['entityType', 'entityId'], where: { ...eventWhere, eventName: 'ViewContent', entityId: { not: null }, entityType: { in: ['property', 'project', 'PROPERTY', 'PROJECT'] } }, _count: { _all: true }, orderBy: { _count: { entityId: 'desc' } }, take: 10 }),
      prisma.trackingEvent.findMany({ where: { ...eventWhere, eventName: 'ViewContent', entityId: { not: null } }, orderBy: { createdAt: 'desc' }, distinct: ['entityType', 'entityId'], select: { entityType: true, entityId: true, pageTitle: true, metadata: true } }),
      prisma.trackingEvent.findMany({ where: { ...eventWhere, eventName: 'PageView', pageUrl: { not: null } }, orderBy: [{ sessionId: 'asc' }, { createdAt: 'desc' }], distinct: ['sessionId'], select: { sessionId: true, pageUrl: true } })
    ]);
    // Resolve tracked content IDs to real catalog records instead of showing the generic page title.
    const propertyIds = [...new Set(contentGroups.filter(x => ['property', 'PROPERTY'].includes(x.entityType)).map(x => x.entityId))];
    const projectIds = [...new Set(contentGroups.filter(x => ['project', 'PROJECT'].includes(x.entityType)).map(x => x.entityId))];
    const [trackedUnits, trackedProjects] = await Promise.all([
      propertyIds.length ? prisma.unit.findMany({
        where: { id: { in: propertyIds } },
        select: { id: true, title: true, code: true, projectId: true, type: true }
      }) : Promise.resolve([]),
      projectIds.length ? prisma.project.findMany({
        where: { id: { in: projectIds } },
        select: { id: true, name: true, slug: true }
      }) : Promise.resolve([])
    ]);
    const projectIdsForUnits = [...new Set(trackedUnits.map(x => x.projectId).filter(Boolean))];
    const unitProjects = projectIdsForUnits.length ? await prisma.project.findMany({
      where: { id: { in: projectIdsForUnits } },
      select: { id: true, name: true }
    }) : [];
    const projectsById = new Map([...trackedProjects, ...unitProjects].map(x => [x.id, x]));
    const unitsById = new Map(trackedUnits.map(x => [x.id, x]));
    const latestContentByKey = new Map(latestContentEvents.map(x => [`${x.entityType}:${x.entityId}`, x]));
    const contentTitles = new Map();
    for (const item of contentGroups) {
      const key = `${item.entityType}:${item.entityId}`;
      const event = latestContentByKey.get(key);
      const metadataCode = typeof event?.metadata?.code === 'string' ? event.metadata.code : null;
      if (['property', 'PROPERTY'].includes(item.entityType)) {
        const unit = unitsById.get(item.entityId);
        const project = unit?.projectId ? projectsById.get(unit.projectId) : null;
        const unitName = unit?.title || metadataCode || unit?.code || event?.pageTitle || `عقار ${item.entityId.slice(0, 8)}`;
        contentTitles.set(key, {
          title: unitName,
          code: unit?.code || metadataCode || null,
          projectName: project?.name || null,
          entityLabel: 'عقار'
        });
      } else {
        const project = projectsById.get(item.entityId);
        contentTitles.set(key, {
          title: project?.name || event?.pageTitle || `مشروع ${item.entityId.slice(0, 8)}`,
          code: null,
          projectName: project?.name || null,
          entityLabel: 'مشروع'
        });
      }
    }
    const exitPageCounts = new Map();
    for (const row of latestPageViews) { exitPageCounts.set(row.pageUrl, (exitPageCounts.get(row.pageUrl) || 0) + 1); }
    const topExitPages = [...exitPageCounts.entries()].map(([pageUrl, exits]) => ({ pageUrl, exits })).sort((a, b) => b.exits - a.exits).slice(0, 8);
    const sessionsWithLeads = leadSessions.length;
    const sessionConversionRate = sessions ? Number(((sessionsWithLeads / sessions) * 100).toFixed(1)) : 0;
    return res.json({
      days, sessions, events, pageViews, trackedLeads: leads, activeVisitors, activeWindowMinutes: 5,
      journey: { sessions, pageViews, viewContents, contacts, formStarts, ctaClicks, leads },
      conversion: { sessionsWithLeads, rate: sessionConversionRate },
      topContent: contentGroups.map(x => {
        const resolved = contentTitles.get(`${x.entityType}:${x.entityId}`) || {};
        return {
          entityType: x.entityType,
          entityId: x.entityId,
          title: resolved.title || `عنصر ${String(x.entityId).slice(0, 8)}`,
          code: resolved.code || null,
          projectName: resolved.projectName || null,
          entityLabel: resolved.entityLabel || x.entityType,
          views: x._count._all
        };
      }),
      topExitPages,
      topPages: topPages.map(x => ({ pageUrl: x.pageUrl, views: x._count._all })),
      sources: sources.map(x => ({ source: x.utmSource || 'direct / unknown', sessions: x._count._all }))
    });
  } catch (error) {
    console.error('[marketing-tracking-analytics]', error?.message || error);
    return res.status(500).json({ message: 'تعذر تحميل تحليلات التتبع.' });
  }
});

// Admin-only inquiry inbox.
app.get('/api/admin/inquiries', requireConfigured, requireAdmin, async (req, res) => {
  try {
    const allowed = ['NEW','CONTACTED','QUALIFIED','CLOSED'];
    const status = String(req.query.status || '');
    const where = status && status !== 'all' && allowed.includes(status) ? { status } : {};
    const items = await prisma.propertyInquiry.findMany({ where, orderBy: { createdAt: 'desc' }, take: 300 });
    return res.json({ items });
  } catch (error) {
    console.error('[admin-inquiries-list]', error?.message || error);
    return res.status(500).json({ message: 'تعذر تحميل طلبات العملاء.' });
  }
});


// Admin-only marketing analytics based on saved property inquiries and their attribution fields.
app.get('/api/admin/marketing/analytics', requireConfigured, requireAdmin, async (req, res) => {
  try {
    const requestedDays = Number.parseInt(String(req.query.days || '30'), 10);
    const days = [7, 30, 90].includes(requestedDays) ? requestedDays : 30;
    const now = new Date();
    const from = new Date(now);
    from.setDate(from.getDate() - (days - 1));
    from.setHours(0, 0, 0, 0);
    const where = { createdAt: { gte: from, lte: now } };

    const [totalLeads, allTimeLeads, byStatus, bySource, byUtmCampaign, byUtmSource, dailyRows] = await Promise.all([
      prisma.propertyInquiry.count({ where }),
      prisma.propertyInquiry.count(),
      prisma.propertyInquiry.groupBy({
        by: ['status'],
        where,
        _count: { _all: true },
        orderBy: { status: 'asc' }
      }),
      prisma.propertyInquiry.groupBy({
        by: ['source'],
        where,
        _count: { _all: true },
        orderBy: { _count: { source: 'desc' } }
      }),
      prisma.propertyInquiry.groupBy({
        by: ['utmCampaign'],
        where: { ...where, utmCampaign: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { utmCampaign: 'desc' } },
        take: 10
      }),
      prisma.propertyInquiry.groupBy({
        by: ['utmSource'],
        where: { ...where, utmSource: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { utmSource: 'desc' } },
        take: 10
      }),
      prisma.propertyInquiry.findMany({
        where,
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
        take: 20000
      })
    ]);

    const dailyMap = new Map();
    for (const row of dailyRows) {
      const day = row.createdAt.toISOString().slice(0, 10);
      dailyMap.set(day, (dailyMap.get(day) || 0) + 1);
    }
    const daily = [];
    for (let offset = 0; offset < days; offset += 1) {
      const date = new Date(from);
      date.setDate(from.getDate() + offset);
      const key = date.toISOString().slice(0, 10);
      daily.push({ date: key, leads: dailyMap.get(key) || 0 });
    }

    const countRows = (rows, key) => rows.map(row => ({
      name: row[key] || 'غير محدد',
      leads: row._count._all
    }));

    return res.json({
      periodDays: days,
      generatedAt: now.toISOString(),
      summary: {
        leads: totalLeads,
        allTimeLeads,
        new: byStatus.find(row => row.status === 'NEW')?._count._all || 0,
        contacted: byStatus.find(row => row.status === 'CONTACTED')?._count._all || 0,
        qualified: byStatus.find(row => row.status === 'QUALIFIED')?._count._all || 0,
        closed: byStatus.find(row => row.status === 'CLOSED')?._count._all || 0
      },
      daily,
      sources: countRows(bySource, 'source'),
      campaigns: countRows(byUtmCampaign, 'utmCampaign'),
      utmSources: countRows(byUtmSource, 'utmSource'),
      dataLimitations: {
        dailyRowsCapped: dailyRows.length === 20000,
        note: 'الإحصائيات مبنية على استفسارات الموقع المحفوظة وحقول الإسناد المتاحة. لا تتضمن إنفاق Meta أو مرات الظهور أو النقرات.'
      }
    });
  } catch (error) {
    console.error('[marketing-analytics]', error?.message || error);
    return res.status(500).json({ message: 'تعذر تحميل تحليلات التسويق.' });
  }
});

app.patch('/api/admin/inquiries/:id', requireConfigured, requireAdmin, async (req, res) => {
  try {
    const status = String(req.body?.status || '');
    if (!['NEW','CONTACTED','QUALIFIED','CLOSED'].includes(status)) return res.status(400).json({ message: 'حالة الطلب غير صحيحة.' });
    const updated = await prisma.propertyInquiry.update({ where: { id: String(req.params.id) }, data: { status }, select: { id: true, status: true, updatedAt: true } });
    return res.json({ item: updated });
  } catch (error) {
    if (error?.code === 'P2025') return res.status(404).json({ message: 'الطلب غير موجود.' });
    console.error('[admin-inquiry-update]', error?.message || error);
    return res.status(500).json({ message: 'تعذر تحديث حالة الطلب.' });
  }
});



// Admin-only image upload to the public Supabase Storage bucket.
app.post(
  '/api/admin/storage/project-image',
  requireConfigured,
  requireAdmin,
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '5mb' }),
  async (req, res) => {
    try {
      const supabaseUrl = process.env.SUPABASE_URL;
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'property-images';
      const contentType = req.headers['content-type'];
      const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

      if (!supabaseUrl || !serviceKey) {
        return res.status(503).json({
          message: 'Supabase upload is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env.'
        });
      }
      if (!extensions[contentType]) {
        return res.status(415).json({ message: 'الصيغ المسموحة هي JPG وPNG وWEBP فقط.' });
      }
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ message: 'لم يتم استلام ملف الصورة.' });
      }
      if (req.body.length > 5 * 1024 * 1024) {
        return res.status(413).json({ message: 'حجم الصورة يجب ألا يتجاوز 5 ميجابايت.' });
      }

      const objectPath = `projects/${crypto.randomUUID()}.${extensions[contentType]}`;
      const encodedPath = objectPath.split('/').map(encodeURIComponent).join('/');
      const baseUrl = supabaseUrl.replace(/\/+$/, '');
      const uploadUrl = `${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${encodedPath}`;
      const uploaded = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': contentType,
          'x-upsert': 'false'
        },
        body: req.body
      });
      const uploadData = await uploaded.json().catch(() => ({}));
      if (!uploaded.ok) {
        console.error('[supabase-upload]', uploaded.status, uploadData?.message || uploadData?.error || 'Upload failed');
        return res.status(502).json({ message: uploadData?.message || uploadData?.error || 'فشل رفع الصورة إلى Supabase.' });
      }

      const publicUrl = `${baseUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}/${encodedPath}`;
      return res.status(201).json({ url: publicUrl, path: objectPath });
    } catch (error) {
      console.error('[supabase-upload]', error.message);
      return res.status(500).json({ message: 'حدث خطأ أثناء رفع الصورة.' });
    }
  }
);


// Admin PDF text preview. The client sends the PDF bytes directly.
app.post(
  '/api/admin/units/import/preview',
  requireConfigured,
  requireAdmin,
  express.raw({ type: 'application/pdf', limit: '20mb' }),
  async (req, res) => {
    try {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ message: 'ملف PDF فارغ أو لم يصل إلى السيرفر.' });
      }
      if (req.body.length > 20 * 1024 * 1024) {
        return res.status(413).json({ message: 'الحد الأقصى لحجم PDF هو 20 ميجابايت.' });
      }
      if (req.body.subarray(0, 5).toString() !== '%PDF-') {
        return res.status(415).json({ message: 'الملف المرفوع ليس PDF صالحًا.' });
      }
      let pdfParse;
      try { pdfParse = require('pdf-parse'); }
      catch {
        return res.status(503).json({ message: 'مكتبة قراءة PDF غير مثبتة. شغّل npm install ثم أعد تشغيل السيرفر.' });
      }
      const parsed = await pdfParse(req.body, { max: 20 });
      const rawName = String(req.headers['x-file-name'] || 'document.pdf');
      let sourceName = rawName;
      try { sourceName = decodeURIComponent(rawName); } catch {}
      const text = String(parsed.text || '').slice(0, 150000);
      if (!text.trim()) {
        return res.status(422).json({ message: 'لم يتم العثور على نص قابل للاستخراج. قد يكون الملف ممسوحًا ضوئيًا ويحتاج OCR.' });
      }
      return res.json({ text, sourceName: sourceName.slice(0, 255), pages: parsed.numpages || 0, truncated: String(parsed.text || '').length > 150000 });
    } catch (error) {
      console.error('[pdf-preview]', error?.message || error);
      return res.status(422).json({ message: 'تعذر قراءة PDF. تأكد أن الملف غير تالف وغير محمي بكلمة مرور.' });
    }
  }
);

// Dynamic XML sitemap: public, available units and published projects only.
app.get('/sitemap.xml', async (_req, res, next) => {
  try {
    const [units, projects] = await Promise.all([
      prisma.unit.findMany({
        where: { available: true },
        select: { id: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.project.findMany({
        where: { status: 'PUBLISHED' },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      }),
    ]);

    const escapeXml = (value) => String(value).replace(/[<>&'"]/g, (char) => ({
      '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;',
    })[char]);

    const entries = [
      { loc: 'https://fic-g.com/', lastmod: new Date() },
      { loc: 'https://fic-g.com/properties', lastmod: new Date() },
      { loc: 'https://fic-g.com/projects', lastmod: new Date() },
      ...units.map((unit) => ({
        loc: `https://fic-g.com/properties/${encodeURIComponent(unit.id)}`,
        lastmod: unit.updatedAt,
      })),
      ...projects.map((project) => ({
        loc: `https://fic-g.com/projects/${encodeURIComponent(project.slug)}`,
        lastmod: project.updatedAt,
      })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      entries.map(({ loc, lastmod }) =>
        `  <url><loc>${escapeXml(loc)}</loc><lastmod>${new Date(lastmod).toISOString().slice(0, 10)}</lastmod></url>`
      ).join('\n') +
      `\n</urlset>`;

    res.status(200);
    res.set({
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
    });
    return res.send(xml);
  } catch (error) {
    return next(error);
  }
});

// Database-backed project and unit management. Public routes expose published projects only.
app.use('/api', makeProjectsRouter({ prisma, requireAdmin: (req, res, next) => {
  if (!JWT_SECRET || !ADMIN_USERNAME || !ADMIN_PASSWORD_HASH) return res.status(503).json({ message: 'Admin backend is not configured.' });
  return requireAdmin(req, res, next);
} }));

// News API: public visitors see published articles only; all management routes require admin auth.
const adminGuard = (req, res, next) => {
  if (!JWT_SECRET || !ADMIN_USERNAME || !ADMIN_PASSWORD_HASH) {
    return res.status(503).json({ message: 'Admin backend is not configured.' });
  }
  return requireAdmin(req, res, next);
};
app.use('/api', makeNewsRouter({ prisma, requireAdmin: adminGuard }));
app.use('/api', makeMarketingRouter({ prisma, requireAdmin: adminGuard }));

// Publish scheduled news automatically once its scheduled time has passed.
const publishDueNews = async () => {
  try {
    const now = new Date();
    await prisma.news.updateMany({
      where: { status: 'SCHEDULED', scheduledAt: { lte: now } },
      data: { status: 'PUBLISHED', publishedAt: now, scheduledAt: null }
    });
  } catch (error) {
    console.error('[news-scheduler]', error.message);
  }
};
const newsScheduler = setInterval(publishDueNews, 60 * 1000);
if (typeof newsScheduler.unref === 'function') newsScheduler.unref();
publishDueNews();

// Social publishing integrations. Secrets stay on the server; the client receives status only.
const graphVersion = (process.env.META_GRAPH_API_VERSION || 'v26.0').replace(/^\/?/, '');
const graphBase = `https://graph.facebook.com/${graphVersion}`;
const socialPlatforms = ['Facebook', 'Instagram', 'WhatsApp', 'Telegram'];
const socialConfigured = () => ({
  Facebook: Boolean(process.env.META_PAGE_ID && process.env.META_PAGE_ACCESS_TOKEN),
  Instagram: Boolean(process.env.META_INSTAGRAM_ACCOUNT_ID && process.env.META_PAGE_ACCESS_TOKEN),
  WhatsApp: Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN),
  Telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
});
async function fetchJson(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(20000) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error || data.ok === false) {
    const message = data?.error?.message || data?.description || data?.message || `Platform request failed (${response.status})`;
    throw new Error(String(message).slice(0, 500));
  }
  return data;
}
function publicSocialStatus() {
  const configured = socialConfigured();
  return socialPlatforms.map(platform => ({
    platform,
    configured: configured[platform],
    mode: platform === 'WhatsApp' ? 'direct-message' : 'publish',
    note: platform === 'WhatsApp'
      ? 'WhatsApp Business sends to a specified recipient; it is not a public social feed.'
      : configured[platform] ? 'Credentials are present. Run a connection test.' : 'Required server environment variables are missing.'
  }));
}

app.get('/api/social/status', requireConfigured, requireAdmin, (_req, res) => {
  res.json({ platforms: publicSocialStatus(), graphVersion });
});

app.post('/api/social/test-connections', requireConfigured, requireAdmin, async (_req, res) => {
  const configured = socialConfigured();
  const results = [];
  for (const platform of socialPlatforms) {
    if (!configured[platform]) {
      results.push({ platform, configured: false, connected: false, message: 'بيانات الربط المطلوبة غير مكتملة.' });
      continue;
    }
    try {
      if (platform === 'Facebook') {
        const data = await fetchJson(`${graphBase}/${encodeURIComponent(process.env.META_PAGE_ID)}?fields=id,name&access_token=${encodeURIComponent(process.env.META_PAGE_ACCESS_TOKEN)}`);
        results.push({ platform, configured: true, connected: true, accountName: data.name || data.id, message: 'تم الاتصال بصفحة Facebook.' });
      } else if (platform === 'Instagram') {
        const data = await fetchJson(`${graphBase}/${encodeURIComponent(process.env.META_INSTAGRAM_ACCOUNT_ID)}?fields=id,username&access_token=${encodeURIComponent(process.env.META_PAGE_ACCESS_TOKEN)}`);
        results.push({ platform, configured: true, connected: true, accountName: data.username || data.id, message: 'تم الاتصال بحساب Instagram.' });
      } else if (platform === 'WhatsApp') {
        const data = await fetchJson(`${graphBase}/${encodeURIComponent(process.env.WHATSAPP_PHONE_NUMBER_ID)}?fields=id,display_phone_number,verified_name&access_token=${encodeURIComponent(process.env.WHATSAPP_ACCESS_TOKEN)}`);
        results.push({ platform, configured: true, connected: true, accountName: data.display_phone_number || data.verified_name || data.id, message: 'تم الاتصال برقم WhatsApp Business.' });
      } else {
        const bot = await fetchJson(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/getMe`);
        const chat = await fetchJson(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/getChat?chat_id=${encodeURIComponent(process.env.TELEGRAM_CHAT_ID)}`);
        results.push({ platform, configured: true, connected: true, accountName: bot.result?.username ? `@${bot.result.username}` : (chat.result?.title || 'Telegram'), message: 'تم الاتصال ببوت Telegram والوجهة المحددة.' });
      }
    } catch (error) {
      results.push({ platform, configured: true, connected: false, message: String(error?.message || 'فشل اختبار الاتصال.').slice(0, 500) });
    }
  }
  res.json({ results });
});

app.post('/api/social/publish', requireConfigured, requireAdmin, async (req, res) => {
  const { platforms, caption, imageUrl, contentUrl, whatsappTo } = req.body || {};
  if (!Array.isArray(platforms) || !platforms.length || platforms.some(p => !socialPlatforms.includes(p)) || new Set(platforms).size !== platforms.length) {
    return res.status(400).json({ message: 'اختر منصة واحدة على الأقل من المنصات المتاحة.' });
  }
  if (typeof caption !== 'string' || !caption.trim() || caption.length > 5000) return res.status(400).json({ message: 'نص المنشور مطلوب وبحد أقصى 5000 حرف.' });
  for (const [name, value] of [['imageUrl', imageUrl], ['contentUrl', contentUrl]]) {
    if (value && (typeof value !== 'string' || !/^https:\/\//i.test(value))) return res.status(400).json({ message: `${name} must be a public HTTPS URL.` });
  }
  const configured = socialConfigured();
  const unavailable = platforms.filter(platform => !configured[platform]);
  if (unavailable.length) return res.status(503).json({ message: `بيانات الربط غير مكتملة للمنصات: ${unavailable.join(', ')}.`, results: unavailable.map(platform => ({ platform, success: false, message: 'بيانات الربط غير مكتملة.' })) });
  if (platforms.includes('Instagram') && !imageUrl) return res.status(400).json({ message: 'Instagram يتطلب رابط صورة عامًّا بصيغة HTTPS.' });
  if (platforms.includes('WhatsApp') && (!whatsappTo || !/^\+?[1-9]\d{7,14}$/.test(String(whatsappTo).replace(/[\s()-]/g, '')))) {
    return res.status(400).json({ message: 'أدخل رقم المستلم بصيغة دولية لاستخدام WhatsApp Business.' });
  }

  const results = [];
  for (const platform of platforms) {
    try {
      let data;
      const message = [caption.trim(), contentUrl].filter(Boolean).join('\n\n');
      if (platform === 'Facebook') {
        const pageId = encodeURIComponent(process.env.META_PAGE_ID);
        const token = process.env.META_PAGE_ACCESS_TOKEN;
        const fields = imageUrl
          ? { url: imageUrl, caption: message, access_token: token }
          : { message, ...(contentUrl ? { link: contentUrl } : {}), access_token: token };
        const endpoint = imageUrl ? `${graphBase}/${pageId}/photos` : `${graphBase}/${pageId}/feed`;
        data = await fetchJson(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fields) });
      } else if (platform === 'Instagram') {
        const igId = encodeURIComponent(process.env.META_INSTAGRAM_ACCOUNT_ID);
        const token = process.env.META_PAGE_ACCESS_TOKEN;
        const container = await fetchJson(`${graphBase}/${igId}/media`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ image_url: imageUrl, caption: message, access_token: token }) });
        if (!container.id) throw new Error('Instagram لم يُرجع معرّف تجهيز المنشور.');
        data = await fetchJson(`${graphBase}/${igId}/media_publish`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ creation_id: container.id, access_token: token }) });
      } else if (platform === 'WhatsApp') {
        const to = String(whatsappTo).replace(/[\s()-]/g, '').replace(/^\+/, '');
        const body = imageUrl
          ? { messaging_product: 'whatsapp', recipient_type: 'individual', to, type: 'image', image: { link: imageUrl, caption: message.slice(0, 1024) } }
          : { messaging_product: 'whatsapp', recipient_type: 'individual', to, type: 'text', text: { preview_url: true, body: message.slice(0, 4096) } };
        data = await fetchJson(`${graphBase}/${encodeURIComponent(process.env.WHATSAPP_PHONE_NUMBER_ID)}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      } else {
        const base = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;
        if (imageUrl) {
          const params = new URLSearchParams({ chat_id: process.env.TELEGRAM_CHAT_ID, photo: imageUrl, caption: message.slice(0, 1024) });
          data = await fetchJson(`${base}/sendPhoto`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: params });
        } else {
          const params = new URLSearchParams({ chat_id: process.env.TELEGRAM_CHAT_ID, text: message.slice(0, 4096), ...(contentUrl ? { link_preview_options: JSON.stringify({ is_disabled: false }) } : {}) });
          data = await fetchJson(`${base}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: params });
        }
      }
      results.push({ platform, success: true, message: platform === 'WhatsApp' ? 'تم إرسال الرسالة عبر WhatsApp Business.' : 'تم إرسال المنشور بنجاح.', postId: data?.id || data?.message_id || data?.message?.message_id || data?.messages?.[0]?.id || null });
    } catch (error) {
      results.push({ platform, success: false, message: String(error?.message || 'فشلت عملية النشر.').slice(0, 500) });
    }
  }
  const succeeded = results.filter(result => result.success).length;
  res.status(succeeded === results.length ? 200 : succeeded ? 207 : 502).json({
    message: succeeded === results.length ? 'اكتمل النشر على كل المنصات المحددة.' : succeeded ? 'تم النشر على بعض المنصات فقط. راجع نتيجة كل منصة.' : 'لم ينجح النشر. راجع أخطاء المنصات وإعداداتها.',
    results
  });
});

app.use((err, req, res, _next) => {
  console.error('[api]', req.method, req.originalUrl, err);

  res.status(500).json({
    message: 'Internal server error.',
  });
});
const server = app.listen(PORT, () => console.log(`Basma Real Estate API listening on http://localhost:${PORT}`));
async function shutdown() { clearInterval(newsScheduler); server.close(); await prisma.$disconnect(); process.exit(0); }
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

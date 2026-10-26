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
const prisma = new PrismaClient();

const app = express();
const PORT = Number(process.env.API_PORT || 4000);
const JWT_SECRET = process.env.ADMIN_JWT_SECRET;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_SHA256;
const allowedOrigins = (process.env.FRONTEND_ORIGINS || 'http://localhost:5173').split(',').map(x => x.trim());

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin(origin, cb) { if (!origin || allowedOrigins.includes(origin)) return cb(null, true); return cb(new Error('Origin not allowed')); }, methods: ['GET','POST','PATCH','DELETE','OPTIONS'], allowedHeaders: ['Content-Type','Authorization','X-File-Name'] }));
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

app.get('/api/health', async (_req, res) => {
  let database = 'not-configured';
  try { await prisma.$queryRaw`SELECT 1`; database = 'connected'; } catch { database = 'disconnected'; }
  res.status(database === 'connected' ? 200 : 503).json({ ok: database === 'connected', service: 'basma-real-estate-api', database });
});
app.post('/api/admin/login', requireConfigured, (req, res) => {
  const { username, password } = req.body || {};
  const submittedHash = crypto.createHash('sha256').update(String(password || '')).digest('hex');
  if (!safeEqual(username || '', ADMIN_USERNAME) || !safeEqual(submittedHash, ADMIN_PASSWORD_HASH)) return res.status(401).json({ message: 'Incorrect admin credentials.' });
  const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { subject: ADMIN_USERNAME, issuer: 'basma-smart-share', audience: 'basma-admin', expiresIn: '8h' });
  return res.json({ token, expiresIn: 28800, admin: { username: ADMIN_USERNAME, role: 'admin' } });
});
app.get('/api/admin/session', requireConfigured, requireAdmin, (req, res) => res.json({ authenticated: true, admin: req.admin }));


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

// The endpoint is admin-only. Platform adapters deliberately fail closed until real API credentials are configured.
app.post('/api/social/publish', requireConfigured, requireAdmin, async (req, res) => {
  const { platforms, caption, imageUrl, contentUrl } = req.body || {};
  const allowed = new Set(['Facebook', 'Instagram', 'WhatsApp', 'Telegram']);
  if (!Array.isArray(platforms) || !platforms.length || platforms.some(p => !allowed.has(p))) return res.status(400).json({ message: 'Choose one or more supported platforms.' });
  if (typeof caption !== 'string' || !caption.trim() || caption.length > 5000) return res.status(400).json({ message: 'Caption is required and must be under 5000 characters.' });
  for (const [name, value] of [['imageUrl', imageUrl], ['contentUrl', contentUrl]]) {
    if (value && (typeof value !== 'string' || !/^https:\/\//i.test(value))) return res.status(400).json({ message: `${name} must be a public HTTPS URL.` });
  }
  const required = {
    Facebook: ['META_PAGE_ID', 'META_PAGE_ACCESS_TOKEN'],
    Instagram: ['META_INSTAGRAM_ACCOUNT_ID', 'META_PAGE_ACCESS_TOKEN'],
    WhatsApp: ['WHATSAPP_PHONE_NUMBER_ID', 'WHATSAPP_ACCESS_TOKEN'],
    Telegram: ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'],
  };
  const unavailable = platforms.filter(p => required[p].some(key => !process.env[key]));
  if (unavailable.length) return res.status(503).json({ message: `Backend is protected and ready, but API credentials are missing for: ${unavailable.join(', ')}. Configure the platform variables in server/.env before publishing.` });
  // Publishing is intentionally not reported as successful until official platform adapters are configured/implemented.
  return res.status(501).json({ message: 'Credentials are present, but platform publishing adapters must be enabled and tested before this server can publish. No post was sent.' });
});
app.use((err, req, res, _next) => {
  console.error('[api]', req.method, req.originalUrl, err);

  res.status(500).json({
    message: 'Internal server error.',
  });
});app.use((err, _req, res, _next) => { console.error('[api]', err.message); res.status(500).json({ message: 'Internal server error.' }); });
const server = app.listen(PORT, () => console.log(`Basma Real Estate API listening on http://localhost:${PORT}`));
async function shutdown() { clearInterval(newsScheduler); server.close(); await prisma.$disconnect(); process.exit(0); }
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

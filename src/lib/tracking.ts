const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:4000';
const SESSION_KEY = 'basma_tracking_session_v1';

type TrackingPayload = {
  eventName: string;
  pageUrl?: string;
  pageTitle?: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
};

type SessionData = { id: string; startedAt: string; landingPage: string; referrer: string; utm: Record<string, string> };

function getSession(): SessionData {
  try {
    const saved = localStorage.getItem(SESSION_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as SessionData;
      if (parsed.id && Date.now() - new Date(parsed.startedAt).getTime() < 30 * 60 * 1000) return parsed;
    }
  } catch { /* start a fresh session */ }
  const params = new URLSearchParams(window.location.search);
  const utm: Record<string, string> = {};
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid'].forEach((key) => {
    const value = params.get(key);
    if (value) utm[key] = value.slice(0, 300);
  });
  const session: SessionData = {
    id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    startedAt: new Date().toISOString(),
    landingPage: window.location.href.slice(0, 1000),
    referrer: document.referrer.slice(0, 1000),
    utm,
  };
  try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* storage may be unavailable */ }
  return session;
}

export function getTrackingSessionId() { return getSession().id; }

export function trackEvent(payload: TrackingPayload) {
  if (typeof window === 'undefined') return;
  const session = getSession();
  const event = {
    sessionId: session.id,
    eventName: payload.eventName,
    pageUrl: (payload.pageUrl || window.location.href).slice(0, 1000),
    pageTitle: (payload.pageTitle || document.title).slice(0, 300),
    entityType: payload.entityType?.slice(0, 60),
    entityId: payload.entityId?.slice(0, 120),
    metadata: payload.metadata || {},
    landingPage: session.landingPage,
    referrer: session.referrer,
    utm: session.utm,
  };
  try {
    void fetch(`${API_BASE}/api/tracking/events`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event), keepalive: true,
    }).catch(() => undefined);
  } catch { /* tracking must never block the website */ }
}

// Keep the current session active without creating extra behavioral events.
export function sendTrackingHeartbeat() {
  if (typeof window === 'undefined' || document.visibilityState === 'hidden') return;
  const session = getSession();
  const payload = {
    sessionId: session.id,
    landingPage: session.landingPage,
    referrer: session.referrer,
    utm: session.utm,
    pageUrl: window.location.href,
    pageTitle: document.title,
  };
  try {
    void fetch(`${API_BASE}/api/tracking/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => undefined);
  } catch { /* heartbeat must never block the website */ }
}

export function startTrackingHeartbeat() {
  if (typeof window === 'undefined') return () => undefined;
  let lastSentAt = 0;
  const send = () => {
    if (document.visibilityState === 'hidden') return;
    const now = Date.now();
    if (now - lastSentAt < 15000) return;
    lastSentAt = now;
    sendTrackingHeartbeat();
  };
  send();
  const interval = window.setInterval(send, 60 * 1000);
  const onVisibility = () => { if (document.visibilityState === 'visible') send(); };
  window.addEventListener('focus', send);
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    window.clearInterval(interval);
    window.removeEventListener('focus', send);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}

export function trackMetaEvent(name: string, data?: Record<string, unknown>) {
  const fbq = (window as any).fbq;
  if (typeof fbq === 'function') fbq('track', name, data || {});
}

export function trackLeadSuccess(data?: Record<string, unknown>) {
  trackEvent({ eventName: 'Lead', metadata: data });
  trackMetaEvent('Lead');
}

export function trackContact(method: 'phone' | 'whatsapp') {
  trackEvent({ eventName: 'Contact', metadata: { method } });
  trackMetaEvent('Contact', { method });
}

import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { PORTAL_DATA } from './server/portalData.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const CENTRAL_API_URL = process.env.CENTRAL_API_URL || 'http://localhost:8000';

app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));

// ============================================================
// Mapping des IDs de mention/niveau : portail (string) <-> backend central (int DB)
// ============================================================

interface RefMapping {
  mentionPortalToDb: Record<string, number>;
  mentionDbToPortal: Record<number, string>;
  niveauPortalToDb: Record<string, number>;
  niveauDbToPortal: Record<number, string>;
}

let refMapping: RefMapping = {
  mentionPortalToDb: {},
  mentionDbToPortal: {},
  niveauPortalToDb: {},
  niveauDbToPortal: {},
};

const mentionPortalAliases: Record<string, string[]> = {
  btp: ['btp', 'bâtiment', 'travaux publics'],
  gestion: ['gestion', 'management', 'gm'],
  info: ['info', 'informatique'],
  droit: ['droit'],
  icj: ['icj', 'information', 'communication', 'journalisme'],
};

const niveauPortalAliases: Record<string, string[]> = {
  L1: ['l1', 'licence 1'],
  L2: ['l2', 'licence 2'],
  L3: ['l3', 'licence 3'],
  M1: ['m1', 'master 1'],
  M2: ['m2', 'master 2'],
};

async function loadReferences(): Promise<void> {
  try {
    const res = await fetch(`${CENTRAL_API_URL}/api/public-access/references`);
    if (!res.ok) throw new Error(`References ${res.status}`);
    const data = await res.json() as {
      mentions: { id: number; nom: string }[];
      niveaux: { id: number; intitule: string }[];
    };

    for (const m of data.mentions) {
      const nomLower = m.nom.toLowerCase();
      for (const [portalId, aliases] of Object.entries(mentionPortalAliases)) {
        if (aliases.some((a) => nomLower.includes(a))) {
          refMapping.mentionPortalToDb[portalId] = m.id;
          refMapping.mentionDbToPortal[m.id] = portalId;
          break;
        }
      }
    }

    for (const n of data.niveaux) {
      const intituleLower = n.intitule.toLowerCase();
      for (const [portalId, aliases] of Object.entries(niveauPortalAliases)) {
        if (aliases.some((a) => intituleLower.includes(a))) {
          refMapping.niveauPortalToDb[portalId] = n.id;
          refMapping.niveauDbToPortal[n.id] = portalId;
          break;
        }
      }
    }

    console.log('Références backend central chargées:', refMapping);
  } catch (err) {
    console.error('Impossible de charger les références depuis le backend central:', err);
  }
}

void loadReferences();

// ============================================================
// Helpers
// ============================================================

function extractBearerToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function getCookie(req: express.Request, name: string): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const match = cookieHeader.match(new RegExp(`(?:^|; )${encodeURIComponent(name)}=([^;]*)`));
  return match ? match[1] : null;
}

async function verifySessionWithCentral(token: string) {
  try {
    const res = await fetch(`${CENTRAL_API_URL}/api/public-access/session/verify`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { estValide: false, message: 'Session invalide ou expirée.' };
    return (await res.json()) as {
      estValide: boolean;
      mentionId?: number;
      niveauId?: number;
      mentionNom?: string;
      niveauIntitule?: string;
      message?: string;
    };
  } catch {
    return { estValide: false, message: 'Erreur de communication avec le serveur central.' };
  }
}

async function requirePortalSession(req: express.Request, res: express.Response) {
  const token = extractBearerToken(req) ?? getCookie(req, 'access_session');
  if (!token) {
    res.status(401).json({ error: 'Authentification requise.' });
    return null;
  }
  const session = await verifySessionWithCentral(token);
  if (!session.estValide) {
    res.status(401).json({ error: session.message });
    return null;
  }
  return session;
}

// ============================================================
// Routes d'authentification (délégation au backend central)
// ============================================================

app.get('/api/auth/status', async (_req, res) => {
  res.json({
    configured: true,
    needsSetup: false,
    authenticated: false,
    canGenerateTestCode: false,
  });
});

app.post('/api/auth/verify', async (req, res) => {
  const { mentionId, niveauId, accessCode } = req.body as {
    mentionId?: string;
    niveauId?: string;
    accessCode?: string;
  };
  if (!mentionId || !niveauId || !accessCode) {
    return res.status(400).json({ error: 'Mention, niveau et code d’accès requis.' });
  }

  const mentionDbId = refMapping.mentionPortalToDb[mentionId];
  const niveauDbId = refMapping.niveauPortalToDb[niveauId];
  if (mentionDbId === undefined || niveauDbId === undefined) {
    return res.status(400).json({ error: 'Mention ou niveau inconnu.' });
  }

  try {
    const centralRes = await fetch(`${CENTRAL_API_URL}/api/public-access/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mentionId: mentionDbId,
        niveauId: niveauDbId,
        accessCode: accessCode.trim(),
      }),
    });
    const data = await centralRes.json() as {
      estValide: boolean;
      token?: string;
      mentionId?: number;
      niveauId?: number;
      mentionNom?: string;
      niveauIntitule?: string;
      expiration?: string;
      message?: string;
    };
    if (!centralRes.ok || !data.estValide || !data.token) {
      return res.status(centralRes.ok ? 400 : centralRes.status).json({
        error: data.message || 'Code d’accès invalide.',
      });
    }

    res.json({
      token: data.token,
      mentionId: data.mentionId,
      niveauId: data.niveauId,
      mentionNom: data.mentionNom,
      niveauIntitule: data.niveauIntitule,
      expiration: data.expiration,
    });
  } catch {
    res.status(502).json({ error: 'Erreur de communication avec le serveur central.' });
  }
});

app.get('/api/auth/session/verify', async (req, res) => {
  const token = extractBearerToken(req) ?? getCookie(req, 'access_session');
  if (!token) return res.status(401).json({ estValide: false, message: 'Aucune session.' });
  const session = await verifySessionWithCentral(token);
  res.json(session);
});

app.post('/api/auth/session/revoke', async (req, res) => {
  const token = extractBearerToken(req) ?? getCookie(req, 'access_session');
  if (!token) return res.status(204).end();
  try {
    await fetch(`${CENTRAL_API_URL}/api/public-access/session/revoke`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {}
  res.status(204).end();
});

// ============================================================
// Route publique : informations institutionnelles (toujours accessibles)
// ============================================================

app.get('/api/public/institution', (_req, res) => {
  res.json({
    institutionName: PORTAL_DATA.institutionName,
    institutionInfo: PORTAL_DATA.institutionInfo,
    academicYear: PORTAL_DATA.academicYear,
    mentions: PORTAL_DATA.mentions,
    admissions: PORTAL_DATA.admissions,
    events: PORTAL_DATA.events,
    rooms: PORTAL_DATA.rooms,
    helpArticles: PORTAL_DATA.helpArticles,
  });
});

// ============================================================
// Routes protégées : données académiques filtrées par mention/niveau
// ============================================================

app.get('/api/portal/bootstrap', async (req, res) => {
  const session = await requirePortalSession(req, res);
  if (!session) return;

  const mentionPortalId =
    session.mentionId !== undefined ? refMapping.mentionDbToPortal[session.mentionId] : undefined;
  const niveauPortalId =
    session.niveauId !== undefined ? refMapping.niveauDbToPortal[session.niveauId] : undefined;

  const filteredSessions = PORTAL_DATA.sessions.filter((s) => {
    if (mentionPortalId && s.mentionId !== mentionPortalId) return false;
    if (niveauPortalId && s.levelId !== niveauPortalId) return false;
    return true;
  });

  res.json({
    ...PORTAL_DATA,
    sessions: filteredSessions,
    access: {
      mentionId: mentionPortalId,
      niveauId: niveauPortalId,
      mentionNom: session.mentionNom,
      niveauIntitule: session.niveauIntitule,
    },
  });
});

app.get('/api/portal/schedules', async (req, res) => {
  const session = await requirePortalSession(req, res);
  if (!session) return;

  const mentionPortalId =
    session.mentionId !== undefined ? refMapping.mentionDbToPortal[session.mentionId] : undefined;
  const niveauPortalId =
    session.niveauId !== undefined ? refMapping.niveauDbToPortal[session.niveauId] : undefined;

  const weekId = typeof req.query.weekId === 'string' ? req.query.weekId : '';
  const type = typeof req.query.type === 'string' ? req.query.type : '';

  const filtered = PORTAL_DATA.sessions.filter((sessionItem) => {
    if (mentionPortalId && sessionItem.mentionId !== mentionPortalId) return false;
    if (niveauPortalId && sessionItem.levelId !== niveauPortalId) return false;
    if (weekId && sessionItem.weekId !== weekId) return false;
    if (type && type !== 'ALL' && sessionItem.type !== type) return false;
    return true;
  });

  res.json({ sessions: filtered });
});

app.get('/api/portal/announcements', async (req, res) => {
  const session = await requirePortalSession(req, res);
  if (!session) return;

  try {
    const centralRes = await fetch(`${CENTRAL_API_URL}/api/publication/published`);
    if (!centralRes.ok) throw new Error(`Annonces ${centralRes.status}`);
    const publications = await centralRes.json() as Array<{
      idPublication: string;
      semaine: string;
      pdfPath?: string;
      created_at?: string;
      published_at?: string;
      mentionIds: string;
      niveauIds: string;
    }>;

    const announcements = publications.map((p) => ({
      id: p.idPublication,
      title: `Annonce · ${p.semaine}`,
      excerpt: `Nouvelle annonce publiée pour la semaine ${p.semaine}.`,
      content: [
        `Une nouvelle annonce est disponible pour la semaine ${p.semaine}.`,
        p.pdfPath ? `Document associé : ${p.pdfPath}` : '',
      ].filter(Boolean),
      category: 'Annonce',
      publishedAt: p.published_at ?? p.created_at ?? new Date().toISOString(),
      author: 'Administration IFT',
      targetAudience: 'Étudiants',
      isFeatured: false,
      imageUrl: undefined,
      imageCaption: undefined,
    }));

    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const filtered =
      category && category !== 'Toutes'
        ? announcements.filter((ann) => ann.category === category)
        : announcements;
    res.json({ announcements: filtered });
  } catch {
    res.status(502).json({ announcements: [], error: 'Impossible de charger les annonces depuis le serveur central.' });
  }
});

// ============================================================
// Serveur Vite (dev) ou fichiers statiques (prod)
// ============================================================

async function startServer(): Promise<void> {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output introuvable.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SchedConnect server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SchedConnect server:', err);
  process.exit(1);
});

import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { PORTAL_DATA } from './server/portalData.ts';
import type { CourseSession, WeekEdition } from './src/types/portal.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3001);
const isProduction = process.env.NODE_ENV === 'production';
const CENTRAL_API_URL = process.env.CENTRAL_API_URL || 'http://127.0.0.1:5142';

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
// Mapping backend central -> formes du portail
// ============================================================

interface CentralAnnouncement {
  idAnnonce: string;
  titre: string;
  resume?: string;
  contenu?: string;
  categorie?: string;
  priorite?: string;
  epinglee?: boolean;
  auteur?: string;
  datePublication?: string | null;
}

interface CentralScheduleRow {
  numEd: string;
  jour: string;
  hDeb: string;
  hFin: string;
  type: string;
  semaine: string;
  disponibilite?: string;
  mentionId: number;
  mentionNom?: string;
  niveauId: number;
  niveauIntitule?: string;
  matiereId?: string;
  nomMatiere?: string;
  enseignantId?: string;
  enseignantNom?: string;
  salleId?: number;
  nomSalle?: string;
}

interface CentralReferences {
  mentions: { id: number; nom: string }[];
  niveaux: { id: number; intitule: string }[];
}

const DAY_NAMES = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'] as const;
const DAY_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const MONTH_SHORT = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];
const MONTH_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)));
}

function htmlToParagraphs(html?: string): string[] {
  if (!html) return [];
  const text = decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n\n')
      .replace(/<li[^>]*>/gi, '\n• ')
      .replace(/<[^>]+>/g, ''),
  );
  return text.split(/\n+/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function formatDateLongFr(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${String(d.getDate()).padStart(2, '0')} ${capitalize(MONTH_LONG[d.getMonth()])} ${d.getFullYear()}`;
}

type PortalCategory = 'Examens' | 'Pédagogie' | 'Événements' | 'Infrastructure' | 'Urgent';

function mapAnnouncementCategory(a: CentralAnnouncement): PortalCategory {
  if ((a.priorite ?? '').toLowerCase() === 'urgent') return 'Urgent';
  switch ((a.categorie ?? '').trim()) {
    case 'Examens':
      return 'Examens';
    case 'Événements':
      return 'Événements';
    case 'Administration':
      return 'Infrastructure';
    default:
      return 'Pédagogie';
  }
}

function mapAnnouncement(a: CentralAnnouncement) {
  const paragraphs = htmlToParagraphs(a.contenu);
  return {
    id: a.idAnnonce,
    title: a.titre,
    excerpt: a.resume?.trim() || paragraphs[0] || '',
    content: paragraphs.length > 0 ? paragraphs : [a.resume?.trim() || ''],
    category: mapAnnouncementCategory(a),
    publishedAt: formatDateLongFr(a.datePublication),
    author: a.auteur?.trim() || 'Administration IFT',
    targetAudience: 'Étudiants',
    isFeatured: Boolean(a.epinglee),
    imageUrl: undefined as string | undefined,
    imageCaption: undefined as string | undefined,
  };
}

function mapCourseType(type?: string): CourseSession['type'] {
  const t = (type ?? '').toUpperCase();
  if (t.includes('EXAMEN') || t.includes('ÉVAL') || t.includes('EVAL')) return 'Examen';
  if (t.includes('TP')) return 'TP';
  if (t.includes('TD')) return 'TD';
  return 'CM';
}

function mapSessionStatus(disponibilite?: string): CourseSession['status'] {
  const d = (disponibilite ?? '').toLowerCase();
  if (d.includes('modif')) return 'Salle modifiée';
  if (d.includes('rattrapage')) return 'Rattrapage';
  if (d.includes('éval') || d.includes('eval')) return 'Évaluation';
  return 'Confirmé';
}

function courseCodeFromTitle(title?: string): string {
  const letters = (title ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^A-Za-z]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase())
    .join('')
    .slice(0, 4);
  return letters || 'COURS';
}

function mapScheduleRow(row: CentralScheduleRow): CourseSession {
  const date = new Date(`${row.jour}T12:00:00`);
  const dayIndex = Number.isNaN(date.getTime()) ? 1 : date.getDay();
  const dd = String(date.getDate()).padStart(2, '0');
  return {
    id: row.numEd,
    weekId: row.semaine,
    day: DAY_NAMES[dayIndex],
    dateLabel: `${DAY_SHORT[dayIndex]} ${dd} ${MONTH_SHORT[date.getMonth()]}`,
    startTime: (row.hDeb ?? '').slice(0, 5),
    endTime: (row.hFin ?? '').slice(0, 5),
    courseCode: courseCodeFromTitle(row.nomMatiere),
    title: row.nomMatiere?.trim() || 'Séance',
    type: mapCourseType(row.type),
    mentionId: String(row.mentionId),
    levelId: String(row.niveauId),
    teacherId: row.enseignantId ?? '',
    roomId: String(row.salleId ?? ''),
    status: mapSessionStatus(row.disponibilite),
    notes: '',
  };
}

function weekRangeLabel(startIso: string, endIso: string): string {
  const s = new Date(`${startIso}T12:00:00`);
  const e = new Date(`${endIso}T12:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return `${startIso} – ${endIso}`;
  const sPart = `${s.getDate()} ${capitalize(MONTH_LONG[s.getMonth()])}`;
  const ePart = `${e.getDate()} ${capitalize(MONTH_LONG[e.getMonth()])} ${e.getFullYear()}`;
  return s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear()
    ? `${s.getDate()} – ${ePart}`
    : `${sPart} – ${ePart}`;
}

function buildWeeks(rows: CentralScheduleRow[], mentionNom?: string, niveauIntitule?: string): WeekEdition[] {
  const byWeek = new Map<string, number>();
  for (const r of rows) byWeek.set(r.semaine, (byWeek.get(r.semaine) ?? 0) + 1);

  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  return [...byWeek.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([semaine, count]) => {
      const [start, end] = semaine.split('_');
      const isCurrent = Boolean(start && end && start <= todayIso && todayIso <= end);
      return {
        id: semaine,
        label: start && end ? `Semaine du ${weekRangeLabel(start, end)}` : `Semaine ${semaine}`,
        dateRange: start && end ? weekRangeLabel(start, end) : semaine,
        semester: PORTAL_DATA.semesterLabel,
        isCurrent,
        publishedAt: '',
        publishedBy: 'Direction Pédagogique IFT',
        changeSummary: `${count} séance(s) publiée(s)`,
        scopeLabel: [mentionNom, niveauIntitule].filter(Boolean).join(' · ') || 'Étudiants',
        versionNumber: `Édition ${semaine}`,
      };
    });
}

function deriveTeachers(rows: CentralScheduleRow[]) {
  const map = new Map<string, string>();
  for (const r of rows) {
    if (r.enseignantId && !map.has(r.enseignantId)) {
      map.set(r.enseignantId, r.enseignantNom?.trim() || 'Enseignant');
    }
  }
  return [...map.entries()].map(([id, name]) => ({
    id,
    name,
    title: '',
    department: '',
    email: '',
    specialty: '',
  }));
}

function deriveRooms(rows: CentralScheduleRow[]) {
  const map = new Map<string, string>();
  for (const r of rows) {
    if (r.salleId !== undefined && r.salleId !== null && !map.has(String(r.salleId))) {
      map.set(String(r.salleId), r.nomSalle?.trim() || 'Salle');
    }
  }
  return [...map.entries()].map(([id, name]) => ({
    id,
    name,
    building: '',
    capacity: 0,
    equipment: [] as string[],
  }));
}

async function fetchCentralJson(path: string, token?: string): Promise<unknown> {
  const res = await fetch(`${CENTRAL_API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) throw new Error(`Central ${path} ${res.status}`);
  return res.json();
}

async function fetchPortalAnnouncements(token: string) {
  const data = (await fetchCentralJson('/api/public-access/announcements?page=1&limit=100', token)) as {
    data?: CentralAnnouncement[];
  };
  return (data.data ?? []).map(mapAnnouncement);
}

async function fetchPortalSchedule(token: string): Promise<CentralScheduleRow[]> {
  return (await fetchCentralJson('/api/public-access/schedule', token)) as CentralScheduleRow[];
}

function requestToken(req: express.Request): string {
  return extractBearerToken(req) ?? getCookie(req, 'access_session') ?? '';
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

  // IDs numériques directs (références DB exposées par /api/public/references)
  let mentionDbId = /^\d+$/.test(mentionId)
    ? parseInt(mentionId, 10)
    : refMapping.mentionPortalToDb[mentionId];
  let niveauDbId = /^\d+$/.test(niveauId)
    ? parseInt(niveauId, 10)
    : refMapping.niveauPortalToDb[niveauId];

  if (mentionDbId === undefined || niveauDbId === undefined) {
    await loadReferences();
    mentionDbId ??= refMapping.mentionPortalToDb[mentionId];
    niveauDbId ??= refMapping.niveauPortalToDb[niveauId];
  }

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

app.get('/api/public/references', async (_req, res) => {
  try {
    const data = (await fetchCentralJson('/api/public-access/references')) as CentralReferences;
    res.json({
      mentions: data.mentions.map((m) => ({ id: String(m.id), nom: m.nom })),
      niveaux: data.niveaux.map((n) => ({ id: String(n.id), intitule: n.intitule })),
    });
  } catch {
    res.status(502).json({ error: 'Impossible de charger les mentions et niveaux depuis le serveur central.' });
  }
});

// ============================================================
// Routes protégées : données académiques filtrées par mention/niveau
// ============================================================

app.get('/api/portal/bootstrap', async (req, res) => {
  const session = await requirePortalSession(req, res);
  if (!session) return;

  const token = requestToken(req);
  try {
    const [rows, announcements, refs] = await Promise.all([
      fetchPortalSchedule(token),
      fetchPortalAnnouncements(token),
      fetchCentralJson('/api/public-access/references').catch(() => null) as Promise<CentralReferences | null>,
    ]);

    const sessions = rows.map(mapScheduleRow);
    const weeks = buildWeeks(rows, session.mentionNom, session.niveauIntitule);

    const mentions =
      refs?.mentions?.length
        ? refs.mentions.map((m) => ({
            id: String(m.id),
            name: m.nom,
            shortName: m.nom
              .split(/\s+/)
              .filter(Boolean)
              .map((w) => w.charAt(0).toUpperCase())
              .join('')
              .slice(0, 4),
            department: '',
            description: '',
            levelsOffered: '',
            requiredEntryLevel: '',
            careers: '',
            parcours: [] as string[],
          }))
        : PORTAL_DATA.mentions;

    const levels =
      refs?.niveaux?.length
        ? refs.niveaux.map((n) => ({ id: String(n.id), code: n.intitule, label: n.intitule }))
        : PORTAL_DATA.levels;

    res.json({
      ...PORTAL_DATA,
      mentions,
      levels,
      teachers: deriveTeachers(rows),
      rooms: deriveRooms(rows),
      weeks,
      sessions,
      announcements,
      access: {
        mentionId: session.mentionId !== undefined ? String(session.mentionId) : undefined,
        niveauId: session.niveauId !== undefined ? String(session.niveauId) : undefined,
        mentionNom: session.mentionNom,
        niveauIntitule: session.niveauIntitule,
      },
    });
  } catch {
    res.status(502).json({ error: 'Impossible de charger les données académiques depuis le serveur central.' });
  }
});

app.get('/api/portal/schedules', async (req, res) => {
  const session = await requirePortalSession(req, res);
  if (!session) return;

  try {
    const rows = await fetchPortalSchedule(requestToken(req));
    let sessions = rows.map(mapScheduleRow);

    const weekId = typeof req.query.weekId === 'string' ? req.query.weekId : '';
    const type = typeof req.query.type === 'string' ? req.query.type : '';
    if (weekId) sessions = sessions.filter((s) => s.weekId === weekId);
    if (type && type !== 'ALL') sessions = sessions.filter((s) => s.type === type);

    res.json({ sessions });
  } catch {
    res.status(502).json({ sessions: [], error: 'Impossible de charger les emplois du temps depuis le serveur central.' });
  }
});

app.get('/api/portal/announcements', async (req, res) => {
  const session = await requirePortalSession(req, res);
  if (!session) return;

  try {
    const announcements = await fetchPortalAnnouncements(requestToken(req));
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

app.post('/api/portal/announcements/:id/view', async (req, res) => {
  const session = await requirePortalSession(req, res);
  if (!session) return;

  try {
    const centralRes = await fetch(
      `${CENTRAL_API_URL}/api/public-access/announcements/${req.params.id}/view`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${requestToken(req)}` },
      },
    );
    const data = (await centralRes.json().catch(() => null)) as { vues?: number } | null;
    res.status(centralRes.status).json(data ?? {});
  } catch {
    res.status(502).json({ error: 'Impossible de signaler la lecture au serveur central.' });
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

export type RoleMode = 'student' | 'teacher';

export type CourseType = 'CM' | 'TD' | 'TP' | 'Examen';

export type SessionStatus = 'Confirmé' | 'Salle modifiée' | 'Rattrapage' | 'Évaluation';

export type DayKey = 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi' | 'Samedi' | 'Dimanche';

export type AnnouncementCategory =
  | 'Pédagogie'
  | 'Examens'
  | 'Événements'
  | 'Infrastructure'
  | 'Urgent';

export interface Mention {
  id: string;
  name: string;
  shortName: string;
  department: string;
  description: string;
  levelsOffered: string;
  requiredEntryLevel: string;
  careers: string;
  parcours: string[];
}

export interface AdmissionStep {
  stepNumber: string;
  title: string;
  description: string;
}

export interface AdmissionDossierGroup {
  id: string;
  title: string;
  levelScope: string;
  documents: string[];
}

export interface AdmissionsInfo {
  intro: string;
  professionalIntro: string;
  inscriptionsStatus: string;
  intakeDate: string;
  posterUrl?: string;
  steps: AdmissionStep[];
  professionalSteps: AdmissionStep[];
  dossiers: AdmissionDossierGroup[];
  depositOffice: {
    title: string;
    location: string;
    hours: string;
    email: string;
    phone: string;
    note: string;
  };
}

export interface CampusEvent {
  id: string;
  title: string;
  category: string;
  periodLabel: string;
  description: string;
  audience: string;
  imageUrl?: string;
  imageCaption?: string;
}

export interface InstitutionInfo {
  name: string;
  shortName: string;
  alternateName: string;
  yearsOfExperience: string;
  motto: string;
  habilitation: string;
  equivalenceFop: string;
  city: string;
  country: string;
  summary: string;
  highlights: string[];
  coordinates: {
    lat: number;
    lng: number;
  };
  addressLabel: string;
  phone: string;
}

export interface Level {
  id: string;
  code: string;
  label: string;
}

export interface Teacher {
  id: string;
  name: string;
  title: string;
  department: string;
  email: string;
  specialty: string;
}

export interface Room {
  id: string;
  name: string;
  building: string;
  capacity: number;
  equipment: string[];
}

export interface CourseSession {
  id: string;
  weekId: string;
  day: DayKey;
  dateLabel: string;
  startTime: string;
  endTime: string;
  courseCode: string;
  title: string;
  type: CourseType;
  mentionId: string;
  levelId: string;
  teacherId: string;
  roomId: string;
  status: SessionStatus;
  groupLabel?: string;
  notes: string;
}

export interface WeekEdition {
  id: string;
  label: string;
  dateRange: string;
  semester: string;
  isCurrent: boolean;
  publishedAt: string;
  publishedBy: string;
  changeSummary: string;
  scopeLabel: string;
  versionNumber: string;
}

export interface Announcement {
  id: string;
  title: string;
  excerpt: string;
  content: string[];
  category: AnnouncementCategory;
  publishedAt: string;
  author: string;
  targetAudience: string;
  isFeatured?: boolean;
  imageUrl?: string;
  imageCaption?: string;
}

export interface HelpArticle {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export interface PublicInstitutionPayload {
  institutionName: string;
  institutionInfo: InstitutionInfo;
  academicYear: string;
  mentions: Mention[];
  admissions: AdmissionsInfo;
  events: CampusEvent[];
  rooms: Room[];
  helpArticles: HelpArticle[];
}

export interface PortalData extends PublicInstitutionPayload {
  semesterLabel: string;
  levels: Level[];
  teachers: Teacher[];
  weeks: WeekEdition[];
  sessions: CourseSession[];
  announcements: Announcement[];
  access?: {
    mentionId?: string;
    niveauId?: string;
    mentionNom?: string;
    niveauIntitule?: string;
  };
}

export interface AuthStatusResponse {
  configured: boolean;
  needsSetup: boolean;
  authenticated: boolean;
  canGenerateTestCode?: boolean;
}

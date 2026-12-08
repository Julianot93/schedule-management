import React, { useEffect } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Mail,
  User,
  X,
} from 'lucide-react';
import type { CourseSession, Level, Mention, Room, Teacher } from '../types/portal.ts';

interface SessionDetailModalProps {
  session: CourseSession | null;
  mention?: Mention;
  level?: Level;
  teacher?: Teacher;
  room?: Room;
  onClose: () => void;
}

export const SessionDetailModal: React.FC<SessionDetailModalProps> = ({
  session,
  mention,
  level,
  teacher,
  room,
  onClose,
}) => {
  useEffect(() => {
    if (!session) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [session, onClose]);

  if (!session) return null;

  const isAlertStatus = session.status !== 'Confirmé';

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#19256c]/40 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-modal-title"
    >
      <div
        className="w-full sm:max-w-xl bg-white border border-[#e2e8f0] rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-lg max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#e2e8f0] flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748b] font-medium">
              <span className="font-mono-tabular text-[#19256c] font-semibold">
                {session.courseCode}
              </span>
              <span aria-hidden="true">·</span>
              <span>{session.type}</span>
              {session.groupLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{session.groupLabel}</span>
                </>
              )}
            </div>
            <h2
              id="session-modal-title"
              className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-[#19256c] tracking-tight"
            >
              {session.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fiche de séance"
            className="w-10 h-10 shrink-0 rounded-lg border border-[#e2e8f0] text-[#64748b] hover:text-[#19256c] hover:bg-[#f5f7fc] inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19256c]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Statut explicite avec icône + texte */}
          <div
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border text-sm font-medium ${
              isAlertStatus
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-[#f5f7fc] border-[#e2e8f0] text-[#19256c]'
            }`}
          >
            {isAlertStatus ? (
              <AlertTriangle className="w-4 h-4 text-[#9a6f00] shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#19256c] shrink-0" />
            )}
            <span>Statut de la séance : {session.status}</span>
          </div>

          {/* Grille de métadonnées */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3.5 rounded-xl bg-[#f5f7fc] border border-[#e2e8f0]">
              <dt className="flex items-center gap-2 text-xs text-[#64748b] font-medium">
                <Calendar className="w-3.5 h-3.5" />
                <span>Jour &amp; Date</span>
              </dt>
              <dd className="mt-1 font-semibold text-[#19256c]">
                {session.day} ({session.dateLabel})
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-[#f5f7fc] border border-[#e2e8f0]">
              <dt className="flex items-center gap-2 text-xs text-[#64748b] font-medium">
                <Clock className="w-3.5 h-3.5" />
                <span>Créneau horaire</span>
              </dt>
              <dd className="mt-1 font-mono-tabular font-semibold text-[#19256c]">
                {session.startTime} – {session.endTime}
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-[#f5f7fc] border border-[#e2e8f0]">
              <dt className="flex items-center gap-2 text-xs text-[#64748b] font-medium">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Mention &amp; Niveau</span>
              </dt>
              <dd className="mt-1 font-semibold text-[#19256c]">
                {mention?.name ?? session.mentionId} · {level?.code ?? session.levelId}
              </dd>
            </div>

            <div className="p-3.5 rounded-xl bg-[#f5f7fc] border border-[#e2e8f0]">
              <dt className="flex items-center gap-2 text-xs text-[#64748b] font-medium">
                <Building2 className="w-3.5 h-3.5" />
                <span>Salle attribuée</span>
              </dt>
              <dd className="mt-1 font-semibold text-[#19256c]">
                {room?.name ?? session.roomId}
              </dd>
              {room && (
                <p className="text-xs text-[#64748b] mt-0.5">
                  {room.building} · {room.capacity} places
                </p>
              )}
            </div>
          </dl>

          {/* Enseignant */}
          {teacher && (
            <div className="pt-4 border-t border-[#e2e8f0]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9a6f00] mb-2">
                Enseignant responsable
              </h3>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#19256c] text-white flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#19256c]">{teacher.name}</p>
                    <p className="text-xs text-[#64748b]">
                      {teacher.title} · {teacher.department}
                    </p>
                  </div>
                </div>
                <a
                  href={`mailto:${teacher.email}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#19256c] hover:underline"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{teacher.email}</span>
                </a>
              </div>
            </div>
          )}

          {/* Notes pédagogiques & équipements */}
          <div className="pt-4 border-t border-[#e2e8f0] space-y-3">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9a6f00] mb-1.5">
                Contenu &amp; consignes de séance
              </h3>
              <p className="text-sm sm:text-base text-[#19256c]/90 leading-relaxed">{session.notes}</p>
            </div>

            {room && room.equipment.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9a6f00] mb-1">
                  Équipements de la salle
                </h3>
                <p className="text-xs sm:text-sm text-[#64748b]">{room.equipment.join(' · ')}</p>
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#e2e8f0] bg-[#f5f7fc] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#19256c] hover:bg-[#131d56] text-white text-xs font-semibold transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

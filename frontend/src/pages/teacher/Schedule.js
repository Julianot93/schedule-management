import { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  MapPin,
  CheckCircle,
  XCircle,
  Plus,
  Filter,
  CalendarDays,
  BookOpen,
  RefreshCw,
  GraduationCap,
  AlertCircle,
  List,
  LayoutGrid,
  RotateCcw,
} from "lucide-react";

import api from "../../hooks/api";
import {
  cn,
  formatDate,
  formatTime,
  getDayName,
  formatWeekRange,
} from "../../lib/utils";

// =====================================================
// CONSTANTES
// =====================================================

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

const START_HOUR = 7;
const END_HOUR = 21;
const SLOT_HEIGHT = 44;
const SLOT_DURATION = 30;

const TOTAL_SLOTS = ((END_HOUR - START_HOUR) * 60) / SLOT_DURATION;

const TYPE_OPTIONS = ["CM", "TD", "TP", "Examen"];
const STATUS_OPTIONS = ["Confirmé", "Annulé", "Terminé", "Salle modifiée"];

// =====================================================
// UTILITAIRES : SEMAINES (clé BDD "lundi_dimanche")
// =====================================================

function getWeekRangeKey(date = new Date()) {
  const fmt = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate(),
    ).padStart(2, "0")}`;

  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - day);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  return `${fmt(monday)}_${fmt(sunday)}`;
}

function getWeekDates(weekKey) {
  const [start] = String(weekKey).split("_");
  const [year, month, day] = start.split("-").map(Number);
  const monday = new Date(year, month - 1, day);

  return DAYS.map((_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return date;
  });
}

function navigateWeek(weekKey, direction) {
  const dates = getWeekDates(weekKey);
  const monday = dates[0];
  monday.setDate(monday.getDate() + direction * 7);
  return getWeekRangeKey(monday);
}

function formatDayDate(date) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
  }).format(date);
}

function isSameCalendarDay(a, b) {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

// =====================================================
// UTILITAIRES : HORAIRES ET COURS
// =====================================================

function getMinutes(time) {
  if (!time) return 0;
  const [hours, minutes] = String(time).split(":").map(Number);
  return hours * 60 + (minutes || 0);
}

function getSessionStart(session) {
  return getMinutes(session.hDeb);
}

function getSessionEnd(session) {
  return getMinutes(session.hFin);
}

function getSessionDuration(session) {
  return Math.max(0, getSessionEnd(session) - getSessionStart(session));
}

function getSessionDate(session) {
  if (!session.jour) return null;

  if (session.jour instanceof Date) {
    return Number.isNaN(session.jour.getTime()) ? null : session.jour;
  }

  const value = String(session.jour);
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (match) {
    const [, year, month, day] = match;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getStatusBadgeClasses(status) {
  switch (status) {
    case "Confirmé":
      return "bg-blue-100/90 text-blue-900 border-blue-300";
    case "Terminé":
      return "bg-emerald-100/90 text-emerald-900 border-emerald-300";
    case "Annulé":
      return "bg-rose-100/90 text-rose-900 border-rose-300";
    case "Salle modifiée":
      return "bg-amber-100/90 text-amber-900 border-amber-300";
    default:
      return "bg-ift-background text-ift-text border-ift-border";
  }
}

function getEventCardClasses(status) {
  switch (status) {
    case "Confirmé":
      return "bg-blue-50/95 border-l-4 border-l-blue-600 border border-blue-200/90 text-ift-text hover:bg-blue-100/70";
    case "Terminé":
      return "bg-emerald-50/95 border-l-4 border-l-emerald-600 border border-emerald-200/90 text-ift-text hover:bg-emerald-100/70";
    case "Annulé":
      return "bg-rose-50/95 border-l-4 border-l-rose-600 border border-rose-200/90 text-ift-text hover:bg-rose-100/70";
    case "Salle modifiée":
      return "bg-amber-50/95 border-l-4 border-l-amber-500 border border-amber-200/90 text-ift-text hover:bg-amber-100/70";
    default:
      return "bg-ift-background border-l-4 border-l-ift-muted border border-ift-border text-ift-text hover:bg-ift-background";
  }
}

function getStatusIcon(status) {
  if (status === "Annulé") return XCircle;
  if (status === "Terminé") return CheckCircle;
  return Calendar;
}

// =====================================================
// COMPOSANT PRINCIPAL
// =====================================================

export default function TeacherSchedule() {
  const [sessions, setSessions] = useState([]);
  const [currentWeek, setCurrentWeek] = useState(() => getWeekRangeKey());

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [viewMode, setViewMode] = useState("week");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const [selectedDay, setSelectedDay] = useState(() => {
    const day = new Date().getDay();
    return DAYS[day >= 1 && day <= 6 ? day - 1 : 0];
  });

  const [isCancellationInfoOpen, setIsCancellationInfoOpen] = useState(false);

  // ---------------------------------------------------
  // CHARGEMENT DE L'EMPLOI DU TEMPS
  // ---------------------------------------------------

  const loadSchedule = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");
      setSuccessMessage("");

      const response = await api.get("/edt/teacher/my-schedule", {
        params: { week: currentWeek },
      });

      setSessions(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Erreur lors du chargement de l'emploi du temps.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [currentWeek]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  // ---------------------------------------------------
  // NAVIGATION & FILTRES
  // ---------------------------------------------------

  const handleNavigateWeek = (direction) => {
    setCurrentWeek((previous) => navigateWeek(previous, direction));
  };

  const handleCurrentWeek = () => {
    setCurrentWeek(getWeekRangeKey());
  };

  const handleResetFilters = () => {
    setFilterType("all");
    setFilterStatus("all");
  };

  const hasActiveFilters = filterType !== "all" || filterStatus !== "all";

  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      if (filterType !== "all" && session.type !== filterType) return false;
      if (filterStatus !== "all" && session.status !== filterStatus)
        return false;
      return true;
    });
  }, [sessions, filterType, filterStatus]);

  const sessionsByDay = useMemo(() => {
    const grouped = {};
    DAYS.forEach((day) => {
      grouped[day] = [];
    });

    filteredSessions.forEach((session) => {
      const dayName = getDayName(session.jour);
      if (grouped[dayName]) {
        grouped[dayName].push(session);
      }
    });

    Object.keys(grouped).forEach((day) => {
      grouped[day].sort((a, b) => getSessionStart(a) - getSessionStart(b));
    });

    return grouped;
  }, [filteredSessions]);

  const weekStats = useMemo(() => {
    const now = new Date();

    const upcoming = sessions.filter((session) => {
      if (session.status === "Annulé" || session.status === "Terminé") {
        return false;
      }
      const date = getSessionDate(session);
      if (!date) return false;

      const sessionDate = new Date(date);
      const [hours, minutes] = String(session.hDeb).split(":").map(Number);
      sessionDate.setHours(hours || 0, minutes || 0, 0, 0);

      return sessionDate > now;
    });

    return {
      total: sessions.length,
      upcoming: upcoming.length,
      completed: sessions.filter((session) => session.status === "Terminé")
        .length,
    };
  }, [sessions]);

  const weekDates = useMemo(() => getWeekDates(currentWeek), [currentWeek]);
  const isCurrentWeekSelected = currentWeek === getWeekRangeKey();

  return (
    <div className="space-y-5 font-sans text-ift-text">
      {/* =============================================
          EN-TÊTE MODERNE & NAVIGATION SEMAINE
      ============================================= */}
      <header className="bg-ift-white rounded-2xl border border-ift-border shadow-xs p-4 sm:p-6">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-ift-primary text-white flex items-center justify-center shadow-sm shrink-0">
              <Calendar className="w-6 h-6" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ift-text">
                  Emploi du temps
                </h1>

                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-ift-background text-ift-primary border border-ift-border/80">
                  Semaine du {formatWeekRange(currentWeek)}
                </span>

                {isCurrentWeekSelected && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Semaine active
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm text-ift-muted mt-1">
                Consultez vos séances, salles, statuts et disponibilités de la
                semaine.
              </p>
            </div>
          </div>

          {/* CONTRÔLES DE SEMAINE */}
          <div className="flex items-center justify-between sm:justify-start gap-2 shrink-0">
            <div className="inline-flex items-center rounded-xl border border-ift-border bg-ift-background p-1">
              <button
                type="button"
                onClick={() => handleNavigateWeek(-1)}
                aria-label="Semaine précédente"
                className="p-2 rounded-lg text-ift-text hover:bg-ift-white hover:text-ift-text hover:shadow-2xs transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleCurrentWeek}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold text-ift-text hover:bg-ift-white hover:shadow-2xs transition"
              >
                <CalendarDays className="w-4 h-4 text-ift-primary" />
                Cette semaine
              </button>

              <button
                type="button"
                onClick={() => handleNavigateWeek(1)}
                aria-label="Semaine suivante"
                className="p-2 rounded-lg text-ift-text hover:bg-ift-white hover:text-ift-text hover:shadow-2xs transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* =============================================
          STATISTIQUES CLÉS
      ============================================= */}
      <section
        aria-label="Statistiques de la semaine"
        className="grid grid-cols-1 sm:grid-cols-3 gap-3.5"
      >
        <StatCard
          label="Cours cette semaine"
          value={weekStats.total}
          icon={BookOpen}
          accent="blue"
        />
        <StatCard
          label="Cours à venir"
          value={weekStats.upcoming}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          label="Cours terminés"
          value={weekStats.completed}
          icon={CheckCircle}
          accent="emerald"
        />
      </section>

      {/* =============================================
          BARRE DE FILTRES, VUE & ACTION
      ============================================= */}
      <section
        aria-label="Filtres et actions"
        className="bg-ift-white rounded-2xl border border-ift-border shadow-xs p-3.5 sm:p-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* FILTRES */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-ift-text shrink-0">
              <Filter className="w-4 h-4 text-ift-primary" />
              <span>Filtrer</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 max-w-xl">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="input w-full bg-ift-background font-medium text-ift-text"
                aria-label="Filtrer par type de cours"
              >
                <option value="all">Tous les types</option>
                {TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="input w-full bg-ift-background font-medium text-ift-text"
                aria-label="Filtrer par statut"
              >
                <option value="all">Tous les statuts</option>
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-ift-muted hover:text-ift-text hover:bg-ift-background transition self-start sm:self-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Réinitialiser
              </button>
            )}
          </div>

          {/* SÉLECTEUR DE VUE + BOUTON PRINCIPAL */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <div
              role="group"
              aria-label="Mode d'affichage"
              className="inline-flex bg-ift-background border border-ift-border rounded-xl p-1"
            >
              <button
                type="button"
                onClick={() => setViewMode("week")}
                className={cn(
                  "flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition",
                  viewMode === "week"
                    ? "bg-ift-white text-ift-primary shadow-2xs"
                    : "text-ift-muted hover:text-ift-text",
                )}
              >
                <LayoutGrid className="w-4 h-4" />
                Semaine
              </button>

              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={cn(
                  "flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition",
                  viewMode === "list"
                    ? "bg-ift-white text-ift-primary shadow-2xs"
                    : "text-ift-muted hover:text-ift-text",
                )}
              >
                <List className="w-4 h-4" />
                Liste
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsCancellationInfoOpen(true)}
              className="btn-primary justify-center font-semibold shadow-2xs"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Demander annulation
            </button>
          </div>
        </div>
      </section>

      {/* MESSAGE DE RETOUR */}
      {successMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {successMessage}
        </div>
      )}

      {/* =============================================
          CONTENU PRINCIPAL (GRILLE OU LISTE)
      ============================================= */}
      {viewMode === "week" ? (
        <WeekView
          sessionsByDay={sessionsByDay}
          currentWeek={currentWeek}
          weekDates={weekDates}
          selectedDay={selectedDay}
          setSelectedDay={setSelectedDay}
          isLoading={isLoading}
          error={error}
          onRetry={loadSchedule}
        />
      ) : (
        <ListView
          sessions={filteredSessions}
          isLoading={isLoading}
          error={error}
          onRetry={loadSchedule}
        />
      )}

      {/* =============================================
          MODALE INFORMATION ANNULATION
      ============================================= */}
      {isCancellationInfoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-[1px] p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setIsCancellationInfoOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancellation-title"
            className="w-full max-w-md bg-ift-white rounded-2xl border border-ift-border shadow-xl p-5 sm:p-6"
          >
            <div className="flex items-center gap-3.5 mb-4">
              <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>

              <div>
                <h3
                  id="cancellation-title"
                  className="text-base font-bold text-ift-text"
                >
                  Demande d'annulation
                </h3>
                <p className="text-xs text-ift-muted">
                  Procédure de validation administrative
                </p>
              </div>
            </div>

            <p className="text-sm text-ift-muted leading-relaxed">
              Une demande d'annulation doit être soumise à l'administration pour
              validation. Le cours reste maintenu dans votre emploi du temps
              tant que la demande n'a pas été approuvée.
            </p>

            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={() => setIsCancellationInfoOpen(false)}
                className="btn-primary font-semibold"
              >
                Compris
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =====================================================
// CARTE STATISTIQUE
// =====================================================

function StatCard({ label, value, icon: Icon, accent }) {
  const styles = {
    blue: {
      iconBox: "bg-blue-100/90 text-blue-700",
      border: "border-l-4 border-l-blue-600",
    },
    amber: {
      iconBox: "bg-amber-100/90 text-amber-700",
      border: "border-l-4 border-l-amber-500",
    },
    emerald: {
      iconBox: "bg-emerald-100/90 text-emerald-700",
      border: "border-l-4 border-l-emerald-600",
    },
  };

  const current = styles[accent] || styles.blue;

  return (
    <div
      className={cn(
        "bg-ift-white rounded-2xl border border-ift-border shadow-xs p-4 flex items-center gap-3.5",
        current.border,
      )}
    >
      <div
        className={cn(
          "w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
          current.iconBox,
        )}
      >
        <Icon className="w-5 h-5" />
      </div>

      <div className="min-w-0">
        <p className="text-2xl font-bold text-ift-text tabular-nums leading-none">
          {value}
        </p>
        <p className="text-xs sm:text-sm font-medium text-ift-muted mt-1.5">
          {label}
        </p>
      </div>
    </div>
  );
}

// =====================================================
// VUE HEBDOMADAIRE RESPONSIVE
// =====================================================

function WeekView({
  sessionsByDay,
  currentWeek,
  weekDates,
  selectedDay,
  setSelectedDay,
  isLoading,
  error,
  onRetry,
}) {
  if (isLoading) return <ScheduleSkeleton />;

  if (error) {
    return (
      <div className="bg-ift-white rounded-2xl border border-ift-border p-8 text-center">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <p className="text-ift-text font-semibold">
          Impossible de charger l'emploi du temps
        </p>
        <p className="text-sm text-ift-muted mt-1">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="btn-primary mt-4 inline-flex items-center"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Réessayer
        </button>
      </div>
    );
  }

  const today = new Date();

  return (
    <>
      {/* DESKTOP : GRILLE HORAIRE */}
      <div className="hidden lg:block">
        <DesktopWeekGrid
          sessionsByDay={sessionsByDay}
          currentWeek={currentWeek}
          weekDates={weekDates}
          today={today}
        />
      </div>

      {/* TABLETTE : 2 COLONNES */}
      <div className="hidden md:grid lg:hidden grid-cols-2 gap-4">
        {DAYS.map((day, index) => (
          <DayCard
            key={day}
            day={day}
            date={weekDates[index]}
            sessions={sessionsByDay[day] || []}
            isToday={isSameCalendarDay(weekDates[index], today)}
          />
        ))}
      </div>

      {/* MOBILE : SÉLECTEUR PAR JOUR */}
      <div className="md:hidden space-y-4">
        <div className="bg-ift-white rounded-2xl border border-ift-border p-2 shadow-xs">
          <div className="flex gap-1.5 overflow-x-auto">
            {DAYS.map((day, index) => {
              const active = selectedDay === day;
              const isToday = isSameCalendarDay(weekDates[index], today);
              const count = sessionsByDay[day]?.length || 0;

              return (
                <button
                  type="button"
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={cn(
                    "flex-1 min-w-[60px] rounded-xl px-2 py-2.5 flex flex-col items-center gap-1 transition",
                    active
                      ? "bg-ift-primary text-white shadow-xs"
                      : "text-ift-text hover:bg-ift-background",
                  )}
                >
                  <span className="text-xs font-bold">
                    {day.substring(0, 3)}
                  </span>
                  <span
                    className={cn(
                      "text-[11px] tabular-nums",
                      active ? "text-white/90" : "text-ift-muted",
                    )}
                  >
                    {formatDayDate(weekDates[index])}
                  </span>
                  <span
                    className={cn(
                      "text-[10px] font-bold rounded-full px-1.5 py-0.5 tabular-nums",
                      active
                        ? "bg-ift-white/20 text-white"
                        : isToday
                          ? "bg-ift-background text-ift-primary"
                          : "bg-ift-background text-ift-text",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <DayCard
          day={selectedDay}
          date={weekDates[DAYS.indexOf(selectedDay)]}
          sessions={sessionsByDay[selectedDay] || []}
          isToday={isSameCalendarDay(
            weekDates[DAYS.indexOf(selectedDay)],
            today,
          )}
        />
      </div>
    </>
  );
}

// =====================================================
// VUE DESKTOP : GRILLE HORAIRE
// =====================================================

function DesktopWeekGrid({ sessionsByDay, weekDates, today }) {
  const slots = Array.from({ length: TOTAL_SLOTS }, (_, index) => {
    const totalMinutes = START_HOUR * 60 + index * SLOT_DURATION;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
      2,
      "0",
    )}`;
  });

  return (
    <div className="bg-ift-white rounded-2xl border border-ift-border shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <div className="min-w-[1120px]">
          {/* EN-TÊTE DES JOURS */}
          <div className="grid grid-cols-[76px_repeat(6,minmax(0,1fr))] bg-ift-background border-b border-ift-border sticky top-0 z-20">
            <div className="px-3 py-3.5 text-[11px] font-bold uppercase tracking-wider text-ift-muted flex items-center">
              Heure
            </div>

            {DAYS.map((day, index) => {
              const isToday = isSameCalendarDay(weekDates[index], today);
              const dayCount = sessionsByDay[day]?.length || 0;

              return (
                <div
                  key={day}
                  className={cn(
                    "px-2.5 py-3 text-center border-l border-ift-border",
                    isToday && "bg-ift-background",
                  )}
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <p
                      className={cn(
                        "font-bold text-sm",
                        isToday ? "text-ift-primary" : "text-ift-text",
                      )}
                    >
                      {day}
                    </p>
                    {dayCount > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-ift-white border border-ift-border text-ift-text tabular-nums">
                        {dayCount}
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-medium text-ift-muted mt-0.5 tabular-nums">
                    {formatDayDate(weekDates[index])}
                  </p>

                  {isToday && (
                    <span className="inline-block mt-1 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-ift-primary text-white">
                      Aujourd'hui
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* CORPS DE LA GRILLE */}
          <div className="grid grid-cols-[76px_repeat(6,minmax(0,1fr))]">
            {/* AXE DES HEURES */}
            <div className="relative border-r border-ift-border bg-ift-background">
              {slots.map((slot, index) => (
                <div
                  key={slot}
                  className="absolute left-0 right-0 px-2.5 text-[11px] font-semibold text-ift-muted tabular-nums"
                  style={{
                    top: index * SLOT_HEIGHT - 8,
                    height: SLOT_HEIGHT,
                  }}
                >
                  {index % 2 === 0 ? slot : ""}
                </div>
              ))}

              <div style={{ height: TOTAL_SLOTS * SLOT_HEIGHT }} />
            </div>

            {/* COLONNES DES JOURS */}
            {DAYS.map((day, index) => {
              const isToday = isSameCalendarDay(weekDates[index], today);
              const daySessions = sessionsByDay[day] || [];

              return (
                <div
                  key={day}
                  className={cn(
                    "relative border-r border-ift-border",
                    isToday && "bg-ift-background",
                  )}
                  style={{
                    height: TOTAL_SLOTS * SLOT_HEIGHT,
                    backgroundImage: `
                      repeating-linear-gradient(
                        to bottom,
                        transparent 0px,
                        transparent ${SLOT_HEIGHT - 1}px,
                        #e2e8f0 ${SLOT_HEIGHT - 1}px,
                        #e2e8f0 ${SLOT_HEIGHT}px
                      )
                    `,
                  }}
                >
                  {getPositionedSessions(daySessions).map(
                    ({ session, lane, totalLanes }) => {
                      const start = getSessionStart(session);
                      const end = getSessionEnd(session);

                      if (
                        start < START_HOUR * 60 ||
                        start >= END_HOUR * 60 ||
                        end <= start
                      ) {
                        return null;
                      }

                      const top =
                        ((start - START_HOUR * 60) / SLOT_DURATION) *
                        SLOT_HEIGHT;
                      const height =
                        (getSessionDuration(session) / SLOT_DURATION) *
                        SLOT_HEIGHT;
                      const visibleHeight = Math.max(
                        28,
                        Math.min(height, TOTAL_SLOTS * SLOT_HEIGHT - top),
                      );

                      const width = 100 / totalLanes;

                      return (
                        <Link
                          key={session.numEd}
                          to={`/teacher/schedule/${session.numEd}`}
                          title={`${session.nomMatiere} (${session.type}) | ${formatTime(
                            session.hDeb,
                          )} - ${formatTime(session.hFin)} | ${
                            session.nomSalle || "Salle non définie"
                          }`}
                          className={cn(
                            "absolute rounded-xl p-2 overflow-hidden transition-all shadow-2xs hover:shadow-md hover:z-30 flex flex-col justify-between",
                            getEventCardClasses(session.status),
                          )}
                          style={{
                            top: top + 1,
                            height: Math.max(24, visibleHeight - 2),
                            left: `calc(${lane * width}% + 3px)`,
                            width: `calc(${width}% - 6px)`,
                            zIndex: 10 + lane,
                          }}
                        >
                          <div className="min-w-0">
                            <div className="flex items-start justify-between gap-1">
                              <p className="font-bold text-xs leading-snug text-ift-text line-clamp-2">
                                {session.nomMatiere}
                              </p>
                              {session.type && (
                                <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-ift-white/80 text-ift-text border border-ift-border">
                                  {session.type}
                                </span>
                              )}
                            </div>

                            {visibleHeight >= 52 && (
                              <p className="text-[11px] font-semibold text-ift-text mt-1 tabular-nums truncate">
                                {formatTime(session.hDeb)} –{" "}
                                {formatTime(session.hFin)}
                              </p>
                            )}
                          </div>

                          {visibleHeight >= 76 && (
                            <div className="text-[11px] text-ift-text space-y-0.5 pt-1 border-t border-ift-border">
                              <p className="font-medium truncate">
                                📍 {session.nomSalle || "Salle non définie"}
                              </p>
                              <p className="truncate text-ift-muted">
                                {session.mention} · {session.niveau}
                              </p>
                            </div>
                          )}
                        </Link>
                      );
                    },
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* LÉGENDE */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 border-t border-ift-border bg-ift-background">
        <div className="flex flex-wrap items-center gap-4">
          <LegendItem color="bg-blue-600" label="Confirmé" />
          <LegendItem color="bg-emerald-600" label="Terminé" />
          <LegendItem color="bg-rose-600" label="Annulé" />
          <LegendItem color="bg-amber-500" label="Salle modifiée" />
        </div>
        <span className="text-xs text-ift-muted">
          Cliquez sur un cours pour voir les détails
        </span>
      </div>
    </div>
  );
}

// =====================================================
// POSITIONNEMENT DES COURS ET CHEVAUCHEMENTS
// =====================================================

function getPositionedSessions(sessions) {
  const sorted = [...sessions]
    .filter((session) => getSessionEnd(session) > getSessionStart(session))
    .sort((a, b) => {
      const difference = getSessionStart(a) - getSessionStart(b);
      if (difference !== 0) return difference;
      return getSessionEnd(b) - getSessionEnd(a);
    });

  const result = [];
  let group = [];
  let groupEnd = -Infinity;

  const finalizeGroup = () => {
    if (!group.length) return;

    const laneEnds = [];
    const positioned = group.map((session) => {
      const start = getSessionStart(session);
      const end = getSessionEnd(session);

      let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start);
      if (lane === -1) {
        lane = laneEnds.length;
      }
      laneEnds[lane] = end;

      return { session, lane };
    });

    const totalLanes = laneEnds.length;
    positioned.forEach((item) => {
      result.push({ ...item, totalLanes });
    });

    group = [];
    groupEnd = -Infinity;
  };

  sorted.forEach((session) => {
    const start = getSessionStart(session);
    const end = getSessionEnd(session);

    if (group.length && start >= groupEnd) {
      finalizeGroup();
    }

    group.push(session);
    groupEnd = Math.max(groupEnd, end);
  });

  finalizeGroup();
  return result;
}

// =====================================================
// CARTES JOURNALIÈRES : TABLETTE ET MOBILE
// =====================================================

function DayCard({ day, date, sessions, isToday }) {
  return (
    <div
      className={cn(
        "bg-ift-white rounded-2xl border shadow-xs p-4",
        isToday
          ? "border-ift-primary/50 ring-1 ring-ift-primary/20"
          : "border-ift-border",
      )}
    >
      <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-ift-border">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-base text-ift-text">{day}</h3>
            {isToday && (
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-ift-primary text-white">
                Aujourd'hui
              </span>
            )}
          </div>
          {date && (
            <p className="text-xs font-medium text-ift-muted mt-0.5 tabular-nums">
              {formatDayDate(date)}
            </p>
          )}
        </div>

        <span className="text-xs font-bold bg-ift-background text-ift-text px-2.5 py-1 rounded-full tabular-nums">
          {sessions.length} cours
        </span>
      </div>

      {sessions.length === 0 ? (
        <div className="py-8 text-center border border-dashed border-ift-border rounded-xl bg-ift-background">
          <Calendar className="w-8 h-8 text-ift-muted mx-auto mb-2" />
          <p className="text-sm font-semibold text-ift-muted">
            Aucun cours prévu
          </p>
          <p className="text-xs text-ift-muted mt-1">
            Journée libre sur ce créneau.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => (
            <SessionCard key={session.numEd} session={session} />
          ))}
        </div>
      )}
    </div>
  );
}

// =====================================================
// CARTE D'UN COURS
// =====================================================

function SessionCard({ session }) {
  return (
    <Link
      to={`/teacher/schedule/${session.numEd}`}
      className={cn(
        "block rounded-xl p-3.5 transition-all shadow-2xs hover:shadow-md",
        getEventCardClasses(session.status),
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="font-bold text-sm text-ift-text leading-snug">
            {session.nomMatiere}
          </h4>
          <p className="text-xs font-medium text-ift-muted mt-1">
            {session.mention} · {session.niveau}
          </p>
        </div>

        <span
          className={cn(
            "shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border",
            getStatusBadgeClasses(session.status),
          )}
        >
          {session.status}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 text-xs font-medium text-ift-text">
        <div className="flex items-center gap-1.5 tabular-nums">
          <Clock className="w-3.5 h-3.5 text-ift-muted shrink-0" />
          <span>
            {formatTime(session.hDeb)} – {formatTime(session.hFin)}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-ift-muted shrink-0" />
          <span className="truncate">
            {session.nomSalle || "Salle non définie"}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-ift-border">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ift-text">
          <GraduationCap className="w-3.5 h-3.5" />
          {session.type}
        </span>

        <span className="inline-flex items-center gap-1 text-xs font-bold text-ift-primary">
          Détails
          <ChevronRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
}

// =====================================================
// VUE LISTE
// =====================================================

function ListView({ sessions, isLoading, error, onRetry }) {
  if (isLoading) return <ScheduleSkeleton />;

  if (error) {
    return (
      <div className="bg-ift-white rounded-2xl border border-ift-border p-8 text-center">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <p className="text-sm font-medium text-ift-text">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="btn-primary mt-4 inline-flex items-center"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Réessayer
        </button>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="bg-ift-white rounded-2xl border border-ift-border p-8 sm:p-12 text-center">
        <Calendar className="w-14 h-14 text-ift-muted mx-auto mb-4" />
        <h3 className="text-lg font-bold text-ift-text mb-1.5">
          Aucun cours trouvé
        </h3>
        <p className="text-sm text-ift-muted">
          Essayez de modifier les filtres ou changez de semaine.
        </p>
      </div>
    );
  }

  const sortedSessions = [...sessions].sort((a, b) => {
    const dateA = getSessionDate(a)?.getTime() || 0;
    const dateB = getSessionDate(b)?.getTime() || 0;
    if (dateA !== dateB) return dateA - dateB;
    return getSessionStart(a) - getSessionStart(b);
  });

  return (
    <div className="space-y-3">
      {sortedSessions.map((session) => {
        const StatusIcon = getStatusIcon(session.status);

        return (
          <Link
            key={session.numEd}
            to={`/teacher/schedule/${session.numEd}`}
            className="bg-ift-white rounded-2xl border border-ift-border hover:border-ift-primary shadow-2xs hover:shadow-md p-4 flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4 transition-all"
          >
            <div
              className={cn(
                "w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border",
                getStatusBadgeClasses(session.status),
              )}
            >
              <StatusIcon className="w-5 h-5" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center flex-wrap gap-2">
                <h3 className="font-bold text-sm sm:text-base text-ift-text">
                  {session.nomMatiere}
                </h3>

                <span
                  className={cn(
                    "text-[11px] px-2.5 py-0.5 rounded-full border font-bold",
                    getStatusBadgeClasses(session.status),
                  )}
                >
                  {session.status}
                </span>

                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-ift-background text-ift-text border border-ift-border">
                  {session.type}
                </span>
              </div>

              <p className="text-xs sm:text-sm font-medium text-ift-muted mt-1">
                {session.mention} · {session.niveau}
              </p>

              <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2.5 text-xs font-medium text-ift-muted tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-ift-muted" />
                  {session.jour ? (
                    <>
                      {formatDate(session.jour)} ({getDayName(session.jour)})
                    </>
                  ) : (
                    "Date non définie"
                  )}
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-ift-muted" />
                  {formatTime(session.hDeb)} – {formatTime(session.hFin)}
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-ift-muted" />
                  {session.nomSalle || "Salle non définie"}
                </span>
              </div>
            </div>

            <ChevronRight className="hidden sm:block w-5 h-5 text-ift-muted shrink-0" />
          </Link>
        );
      })}
    </div>
  );
}

// =====================================================
// LÉGENDE DU CALENDRIER
// =====================================================

function LegendItem({ color, label }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn("w-3 h-3 rounded-full shrink-0", color)} />
      <span className="text-xs font-semibold text-ift-text">{label}</span>
    </div>
  );
}

// =====================================================
// SKELETON DE CHARGEMENT
// =====================================================

function ScheduleSkeleton() {
  return (
    <>
      <div className="hidden lg:block bg-ift-white rounded-2xl border border-ift-border overflow-hidden animate-pulse">
        <div className="grid grid-cols-7 bg-ift-background border-b border-ift-border">
          {Array.from({ length: 7 }).map((_, index) => (
            <div key={index} className="p-4 border-r border-ift-border">
              <div className="h-4 bg-ift-border rounded w-3/4 mx-auto" />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {Array.from({ length: 7 }).map((_, index) => (
            <div
              key={index}
              className="p-3 border-r border-ift-border space-y-4 min-h-[480px]"
            >
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-24 bg-ift-background rounded-xl" />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-3 animate-pulse">
        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={index}
            className="bg-ift-white rounded-2xl border border-ift-border p-4 space-y-4"
          >
            <div className="h-5 bg-ift-border rounded w-1/3" />
            <div className="h-24 bg-ift-background rounded-xl" />
            <div className="h-24 bg-ift-background rounded-xl" />
          </div>
        ))}
      </div>
    </>
  );
}

import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Calendar, Clock, MapPin, AlertTriangle, CheckCircle, XCircle, Plus, Filter, MoreHorizontal, CalendarDays } from "lucide-react";
import api from "../../hooks/api";
import { cn, formatDate, formatTime, getDayName, getSessionStatusColor, getWeekRange, formatWeekRange } from "../../lib/utils";

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

export default function TeacherSchedule() {
  const [sessions, setSessions] = useState([]);
  const [currentWeek, setCurrentWeek] = useState(() => {
    const now = new Date();
    const year = now.getFullYear();
    const week = Math.ceil((now.getDate() + 6 - now.getDay()) / 7);
    return `${year}-W${week.toString().padStart(2, "0")}`;
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState("week");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    loadSchedule();
  }, [currentWeek]);

  const loadSchedule = async () => {
    try {
      setIsLoading(true);
      setError("");
      const response = await api.get("/edt/teacher/my-schedule", { params: { week: currentWeek } });
      setSessions(response.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors du chargement de l'emploi du temps");
    } finally {
      setIsLoading(false);
    }
  };

  const navigateWeek = (direction) => {
    const [year, week] = currentWeek.split("-W").map(Number);
    let newWeek = week + direction;
    let newYear = year;
    if (newWeek < 1) {
      newWeek = 52;
      newYear -= 1;
    } else if (newWeek > 52) {
      newWeek = 1;
      newYear += 1;
    }
    setCurrentWeek(`${newYear}-W${newWeek.toString().padStart(2, "0")}`);
  };

  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      if (filterType !== "all" && session.type !== filterType) return false;
      if (filterStatus !== "all" && session.status !== filterStatus) return false;
      return true;
    });
  }, [sessions, filterType, filterStatus]);

  const sessionsByDay = useMemo(() => {
    const grouped = {};
    DAYS.forEach((day) => (grouped[day] = []));
    filteredSessions.forEach((session) => {
      const dayName = getDayName(session.jour);
      if (grouped[dayName]) {
        grouped[dayName].push(session);
      }
    });
    Object.keys(grouped).forEach((day) => {
      grouped[day].sort((a, b) => a.hDeb.localeCompare(b.hDeb));
    });
    return grouped;
  }, [filteredSessions]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Emploi du temps</h1>
          <p className="text-slate-500 mt-1">Semaine {currentWeek.split("-W")[1]} - {formatWeekRange(currentWeek)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => navigateWeek(-1)} className="btn-secondary">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button onClick={() => {
            const now = new Date();
            const year = now.getFullYear();
            const week = Math.ceil((now.getDate() + 6 - now.getDay()) / 7);
            setCurrentWeek(`${year}-W${week.toString().padStart(2, "0")}`);
          }} className="btn-secondary">
            <CalendarDays className="w-4 h-4 mr-1" />
            Cette semaine
          </button>
          <button onClick={() => navigateWeek(1)} className="btn-secondary">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="input w-auto"
            >
              <option value="all">Tous les types</option>
              <option value="CM">CM</option>
              <option value="TD">TD</option>
              <option value="TP">TP</option>
              <option value="Examen">Examen</option>
            </select>
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input w-auto"
          >
            <option value="all">Tous les statuts</option>
            <option value="Confirmé">Confirmé</option>
            <option value="Annulé">Annulé</option>
            <option value="Terminé">Terminé</option>
            <option value="Salle modifiée">Salle modifiée</option>
          </select>
          <div className="flex-1" />
          <button className="btn-primary">
            <Plus className="w-4 h-4 mr-1" />
            Demander annulation
          </button>
        </div>
      </div>

      {viewMode === "week" ? (
        <WeekView
          sessionsByDay={sessionsByDay}
          currentWeek={currentWeek}
          isLoading={isLoading}
          error={error}
        />
      ) : (
        <ListView
          sessions={filteredSessions}
          isLoading={isLoading}
          error={error}
        />
      )}

      <div className="flex justify-end gap-2">
        <button
          onClick={() => setViewMode("week")}
          className={cn(
            "btn px-3 py-1.5 text-sm",
            viewMode === "week" ? "btn-primary" : "btn-secondary"
          )}
        >
          <Calendar className="w-4 h-4 mr-1" />
          Semaine
        </button>
        <button
          onClick={() => setViewMode("list")}
          className={cn(
            "btn px-3 py-1.5 text-sm",
            viewMode === "list" ? "btn-primary" : "btn-secondary"
          )}
        >
          <Filter className="w-4 h-4 mr-1" />
          Liste
        </button>
      </div>
    </div>
  );
}

function WeekView({ sessionsByDay, currentWeek, isLoading, error }) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-6 gap-4">
        {DAYS.map((day) => (
          <div key={day} className="bg-white border border-slate-200 rounded-xl p-4 min-h-[400px] animate-pulse">
            <div className="h-4 bg-slate-200 rounded w-3/4 mb-4" />
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 bg-slate-100 rounded" />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12 text-slate-500">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1000px]">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            <th className="w-24 px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Heure</th>
            {DAYS.map((day) => (
              <th key={day} className="px-3 py-3 text-center">
                <div className="font-semibold text-slate-900">{day}</div>
                <div className="text-xs text-slate-500">{currentWeek.split("-W")[1]} - Semaine</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {generateTimeSlots().map((slot) => (
            <tr key={slot}>
              <td className="px-3 py-2 text-xs text-slate-500 font-medium w-24 border-r border-slate-100">
                {slot}
              </td>
              {DAYS.map((day) => (
                <td key={day} className="relative border-r border-slate-100 border-b border-slate-100 min-h-[100px] p-1">
                  {renderSessionsForSlot(sessionsByDay[day] || [], slot)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ListView({ sessions, isLoading, error }) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="card p-4 animate-pulse">
            <div className="flex gap-4">
              <div className="h-12 w-12 bg-slate-200 rounded-lg" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-slate-200 rounded w-1/4" />
                <div className="h-3 bg-slate-200 rounded w-1/2" />
                <div className="h-3 bg-slate-200 rounded w-3/4" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return <div className="text-center py-12 text-slate-500">{error}</div>;
  }

  if (sessions.length === 0) {
    return (
      <div className="card p-12 text-center">
        <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-slate-900 mb-2">Aucun cours trouvé</h3>
        <p className="text-slate-500">Essayez de modifier les filtres ou changez de semaine.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {sessions.map((session) => (
        <Link key={session.numEd} to={`/teacher/schedule/${session.numEd}`} className="card-hover p-4 flex flex-col md:flex-row md:items-center gap-4">
          <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0", getSessionStatusColor(session.status))}>
            {session.status === "Annulé" ? <XCircle className="w-6 h-6 text-white" /> : session.status === "Terminé" ? <CheckCircle className="w-6 h-6 text-white" /> : <Calendar className="w-6 h-6 text-white" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-slate-900">{session.nomMatiere}</h3>
              <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", getSessionStatusColor(session.status))}>
                {session.status}
              </span>
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">{session.type}</span>
            </div>
            <p className="text-sm text-slate-500 mt-1">{session.mention} - {session.niveau}</p>
            <div className="flex flex-wrap gap-4 mt-2 text-xs text-slate-400">
              <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDate(session.jour)} ({getDayName(session.jour)})</span>
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatTime(session.hDeb)} - {formatTime(session.hFin)}</span>
              <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {session.nomSalle}</span>
            </div>
          </div>
          <div className="text-right md:flex md:items-center gap-2">
            <span className="text-sm font-medium text-slate-500">Voir détails</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>
        </Link>
      ))}
    </div>
  );
}

function generateTimeSlots() {
  const slots = [];
  for (let h = 7; h <= 20; h++) {
    slots.push(`${h.toString().padStart(2, "0")}:00`);
    slots.push(`${h.toString().padStart(2, "0")}:30`);
  }
  return slots;
}

function renderSessionsForSlot(daySessions, timeSlot) {
  const [slotHour, slotMinute] = timeSlot.split(":").map(Number);
  const slotTime = slotHour * 60 + slotMinute;

  const matchingSessions = daySessions.filter((session) => {
    const [startHour, startMinute] = session.hDeb.split(":").map(Number);
    const [endHour, endMinute] = session.hFin.split(":").map(Number);
    const startTime = startHour * 60 + startMinute;
    const endTime = endHour * 60 + endMinute;
    return slotTime >= startTime && slotTime < endTime;
  });

  if (matchingSessions.length === 0) return null;

  const isStart = matchingSessions.some((session) => {
    const [startHour, startMinute] = session.hDeb.split(":").map(Number);
    return startHour * 60 + startMinute === slotTime;
  });

  if (!isStart) return null;

  return matchingSessions.map((session) => (
    <Link
      key={session.numEd}
      to={`/teacher/schedule/${session.numEd}`}
      className={cn(
        "absolute left-1 right-1 rounded-lg p-2 text-xs font-medium transition-all",
        "hover:shadow-lg hover:z-10",
        getSessionStatusColor(session.status).replace("bg-", "bg-").replace("text-", "text-")
      )}
      style={{
        top: 0,
        height: calculateSessionHeight(session),
        zIndex: 10,
      }}
    >
      <div className="font-medium truncate">{session.nomMatiere}</div>
      <div className="truncate text-[10px] opacity-90">{session.type} - {session.nomSalle}</div>
      <div className="truncate text-[10px] opacity-90">{session.mention} {session.niveau}</div>
    </Link>
  ));
}

function calculateSessionHeight(session) {
  const [startHour, startMinute] = session.hDeb.split(":").map(Number);
  const [endHour, endMinute] = session.hFin.split(":").map(Number);
  const durationMinutes = (endHour * 60 + endMinute) - (startHour * 60 + startMinute);
  return Math.max(60, (durationMinutes / 30) * 60);
}
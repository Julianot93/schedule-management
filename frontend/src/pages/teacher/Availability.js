
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Clock,
  CalendarDays,
  X,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Check,
  CalendarCheck,
  Timer,
  MousePointer2,
} from "lucide-react";
import teacherApi from "../../hooks/teacherApi";
import { toast } from "sonner";
import { useConfirm } from "../../components/common/ConfirmDialog";
import { formatDate, formatTime } from "../../utils/dateUtils";

const DAYS = [
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
];

const START_HOUR = 7;
const END_HOUR = 21;
const SLOT_MINUTES = 30;
const SLOT_COUNT = ((END_HOUR - START_HOUR) * 60) / SLOT_MINUTES;

const pad = (value) => String(value).padStart(2, "0");

const toDateString = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// Clé de semaine au format BDD : "2026-12-14_2026-12-20" (lundi_dimanche)
const getMonday = (date) => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return d;
};

const getWeekRangeKey = (date) => {
  const monday = getMonday(date);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return `${toDateString(monday)}_${toDateString(sunday)}`;
};

const parseWeekStart = (weekKey) => {
  const [start] = String(weekKey).split("_");
  const [year, month, day] = start.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const getWeekDates = (weekKey) => {
  const monday = parseWeekStart(weekKey);

  return DAYS.map((_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return date;
  });
};

const generateWeeks = () => {
  const today = new Date();
  const weeks = [];

  for (let i = -8; i <= 12; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i * 7);

    const key = getWeekRangeKey(date);

    if (!weeks.includes(key)) weeks.push(key);
  }

  return weeks;
};

const timeToMinutes = (time) => {
  if (!time) return 0;

  const [hours, minutes] = String(time).slice(0, 5).split(":").map(Number);
  return hours * 60 + minutes;
};

const minutesToTime = (minutes) =>
  `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

const formatWeekRange = (weekKey) => {
  const dates = getWeekDates(weekKey);
  const first = dates[0];
  const last = dates[5];

  const options = { day: "numeric", month: "short" };

  return `${first.toLocaleDateString("fr-FR", options)} – ${last.toLocaleDateString("fr-FR", options)} ${last.getFullYear()}`;
};

const getDayLabel = (date) =>
  date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

const getDayName = (dateString) => {
  const date = new Date(`${dateString}T12:00:00`);
  return DAYS[(date.getDay() + 6) % 7];
};

const getDuration = (start, end) =>
  Math.max(0, timeToMinutes(end) - timeToMinutes(start));

const overlaps = (startA, endA, startB, endB) =>
  startA < endB && endA > startB;

export default function Availability() {
  const [availabilities, setAvailabilities] = useState([]);
  const [currentWeek, setCurrentWeek] = useState(() =>
    getWeekRangeKey(new Date())
  );

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    dateDispo: "",
    hDeb: "08:00",
    hFin: "12:00",
    semaine: getWeekRangeKey(new Date()),
  });

  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const confirm = useConfirm();

  const [selectedDay, setSelectedDay] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  // Sélection directe par glisser-déposer
  const [dragAnchor, setDragAnchor] = useState(null);
  const [dragEnd, setDragEnd] = useState(null);

  const weeks = useMemo(() => generateWeeks(), []);
  const weekDates = useMemo(
    () => getWeekDates(currentWeek),
    [currentWeek]
  );

  const weekAvailabilities = useMemo(
    () =>
      availabilities.filter(
        (availability) =>
          availability.semaine === currentWeek ||
          getWeekRangeKey(
            new Date(`${availability.dateDispo}T12:00:00`)
          ) === currentWeek
      ),
    [availabilities, currentWeek]
  );

  const totalMinutes = weekAvailabilities.reduce(
    (total, availability) =>
      total + getDuration(availability.hDeb, availability.hFin),
    0
  );

  const totalHours = (totalMinutes / 60).toFixed(1);

  const datesWithAvailability = new Set(
    weekAvailabilities.map((a) => a.dateDispo)
  );

  const currentDate = toDateString(new Date());

  // Détection du format d'affichage
  useEffect(() => {
    const checkScreen = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkScreen();
    window.addEventListener("resize", checkScreen);

    return () => window.removeEventListener("resize", checkScreen);
  }, []);

  // Chargement à chaque changement de semaine
  useEffect(() => {
    let cancelled = false;

    const loadAvailabilities = async () => {
      try {
        setIsLoading(true);
        setError("");
        

        const data =
          await teacherApi.availability.getMyAvailabilities(currentWeek);

        if (!cancelled) {
          setAvailabilities(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "Erreur lors du chargement des disponibilités."
          );
          setAvailabilities([]);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadAvailabilities();

    return () => {
      cancelled = true;
    };
  }, [currentWeek]);

  const reloadAvailabilities = async () => {
    const data =
      await teacherApi.availability.getMyAvailabilities(currentWeek);

    setAvailabilities(Array.isArray(data) ? data : []);
  };

  const navigateWeek = (direction) => {
    const monday = parseWeekStart(currentWeek);
    monday.setDate(monday.getDate() + direction * 7);

    setCurrentWeek(getWeekRangeKey(monday));
    setSelectedDay(0);
    setDragAnchor(null);
    setDragEnd(null);
  };

  const goToCurrentWeek = () => {
    setCurrentWeek(getWeekRangeKey(new Date()));
    setSelectedDay(0);
  };

  const openCreateForm = (date = currentDate, start = "08:00", end = "12:00") => {
    setEditingId(null);
    setFormData({
      dateDispo: date,
      hDeb: start,
      hFin: end,
      semaine: getWeekRangeKey(new Date(`${date}T12:00:00`)),
    });
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (availability) => {
    if (!availability.idDispo) return;

    setEditingId(availability.idDispo);
    setFormData({
      dateDispo: availability.dateDispo,
      hDeb: String(availability.hDeb).slice(0, 5),
      hFin: String(availability.hFin).slice(0, 5),
      semaine:
        availability.semaine ||
        getWeekRangeKey(new Date(`${availability.dateDispo}T12:00:00`)),
    });

    setFormError("");
    setShowForm(true);
  };

  const closeForm = () => {
    if (isSubmitting) return;

    setShowForm(false);
    setEditingId(null);
    setFormError("");
  };

  const handleDateChange = (date) => {
    setFormData((previous) => ({
      ...previous,
      dateDispo: date,
      semaine: date
        ? getWeekRangeKey(new Date(`${date}T12:00:00`))
        : "",
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    

    if (!formData.dateDispo || !formData.hDeb || !formData.hFin) {
      setFormError("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    const start = timeToMinutes(formData.hDeb);
    const end = timeToMinutes(formData.hFin);

    if (start >= end) {
      setFormError(
        "L'heure de fin doit être postérieure à l'heure de début."
      );
      return;
    }

    if (start < START_HOUR * 60 || end > END_HOUR * 60) {
      setFormError(
        `Les disponibilités doivent être comprises entre ${pad(START_HOUR)}h00 et ${pad(END_HOUR)}h00.`
      );
      return;
    }

    // Vérification des chevauchements
    const hasConflict = availabilities.some((availability) => {
      if (availability.idDispo === editingId) return false;
      if (availability.dateDispo !== formData.dateDispo) return false;

      return overlaps(
        start,
        end,
        timeToMinutes(availability.hDeb),
        timeToMinutes(availability.hFin)
      );
    });

    if (hasConflict) {
      setFormError(
        "Cette plage horaire chevauche une disponibilité déjà enregistrée."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        ...formData,
        semaine: getWeekRangeKey(
          new Date(`${formData.dateDispo}T12:00:00`)
        ),
      };

      if (editingId) {
        await teacherApi.availability.update(editingId, payload);
      } else {
        await teacherApi.availability.create(payload);
      }

      setShowForm(false);
      setEditingId(null);
      toast.success(
        editingId
          ? "Disponibilité modifiée avec succès."
          : "Disponibilité ajoutée avec succès."
      );

      // Recharger la semaine concernée si la date a changé
      const targetWeek = payload.semaine;

      if (targetWeek !== currentWeek) {
        setCurrentWeek(targetWeek);
      } else {
        await reloadAvailabilities();
      }
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          "Erreur lors de l'enregistrement de la disponibilité."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await confirm({
      title: "Supprimer la disponibilité",
      message: "Voulez-vous vraiment supprimer cette disponibilité ?",
      confirmText: "Supprimer",
      variant: "danger",
    });
    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");

      await teacherApi.availability.delete(id);
      await reloadAvailabilities();

      toast.success("Disponibilité supprimée avec succès.");
    } catch (err) {
      toast.error("Erreur", {
        description:
          err.response?.data?.message ||
          "Erreur lors de la suppression de la disponibilité.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  // Sélection d'une plage par clic-glisser
  const handlePointerDown = (date, slotIndex, availability) => {
    if (availability) {
      openEditForm(availability);
      return;
    }

    setDragAnchor({ date, slotIndex });
    setDragEnd({ date, slotIndex });
  };

  const handlePointerEnter = (date, slotIndex) => {
    if (!dragAnchor || dragAnchor.date !== date) return;

    setDragEnd({ date, slotIndex });
  };

  const handlePointerUp = () => {
    if (!dragAnchor || !dragEnd) return;

    const first = Math.min(dragAnchor.slotIndex, dragEnd.slotIndex);
    const last = Math.max(dragAnchor.slotIndex, dragEnd.slotIndex);

    const start = START_HOUR * 60 + first * SLOT_MINUTES;
    const end = START_HOUR * 60 + (last + 1) * SLOT_MINUTES;

    const date = dragAnchor.date;

    setDragAnchor(null);
    setDragEnd(null);

    openCreateForm(
      date,
      minutesToTime(start),
      minutesToTime(end)
    );
  };

  const getAvailabilityAtSlot = (date, slotIndex) => {
    const slotStart = START_HOUR * 60 + slotIndex * SLOT_MINUTES;
    const slotEnd = slotStart + SLOT_MINUTES;

    return weekAvailabilities.find((availability) => {
      if (availability.dateDispo !== date) return false;

      return overlaps(
        slotStart,
        slotEnd,
        timeToMinutes(availability.hDeb),
        timeToMinutes(availability.hFin)
      );
    });
  };

  const isInDragSelection = (date, slotIndex) => {
    if (!dragAnchor || !dragEnd || dragAnchor.date !== date) return false;

    const first = Math.min(dragAnchor.slotIndex, dragEnd.slotIndex);
    const last = Math.max(dragAnchor.slotIndex, dragEnd.slotIndex);

    return slotIndex >= first && slotIndex <= last;
  };

  const renderTimeLabel = (index) => {
    const minutes = START_HOUR * 60 + index * SLOT_MINUTES;

    return minutes % 60 === 0
      ? `${pad(Math.floor(minutes / 60))}:00`
      : "";
  };

  const renderDayColumn = (date, dayIndex) => {
    const dateString = toDateString(date);
    const dayAvailabilities = weekAvailabilities
      .filter((a) => a.dateDispo === dateString)
      .sort((a, b) => timeToMinutes(a.hDeb) - timeToMinutes(b.hDeb));

    return (
      <div
        key={dateString}
        className="min-w-0 border-l border-ift-border"
      >
        <div
          className={`sticky top-0 z-10 h-[68px] flex flex-col items-center justify-center border-b border-ift-border bg-ift-white ${
            dateString === currentDate ? "bg-ift-background" : ""
          }`}
        >
          <span className="text-xs font-semibold text-ift-muted">
            {DAYS[dayIndex]}
          </span>

          <span
            className={`mt-1 flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
              dateString === currentDate
                ? "bg-ift-primary text-white"
                : "text-ift-text"
            }`}
          >
            {date.getDate()}
          </span>
        </div>

        {Array.from({ length: SLOT_COUNT }, (_, slotIndex) => {
          const availability = getAvailabilityAtSlot(
            dateString,
            slotIndex
          );

          const selected = isInDragSelection(dateString, slotIndex);

          return (
            <button
              key={slotIndex}
              type="button"
              onPointerDown={() =>
                handlePointerDown(dateString, slotIndex, availability)
              }
              onPointerEnter={() =>
                handlePointerEnter(dateString, slotIndex)
              }
              onPointerUp={handlePointerUp}
              onContextMenu={(e) => e.preventDefault()}
              title={
                availability
                  ? `${formatTime(availability.hDeb)} - ${formatTime(availability.hFin)} : Modifier`
                  : `${minutesToTime(START_HOUR * 60 + slotIndex * SLOT_MINUTES)} : Sélectionner`
              }
              className={`relative block h-7 w-full border-b border-ift-border transition-colors touch-pan-y ${
                availability
                  ? "bg-emerald-100 hover:bg-emerald-200"
                  : selected
                    ? "bg-ift-border"
                    : "bg-ift-white hover:bg-ift-background"
              } ${
                slotIndex % 2 === 1
                  ? "border-b-ift-border"
                  : ""
              }`}
            >
              {availability && (
                <span className="absolute inset-y-0 left-0 w-1 bg-emerald-500" />
              )}

              {selected && (
                <span className="absolute inset-0 border border-ift-primary" />
              )}
            </button>
          );
        })}

        {/* Résumé des plages du jour sous la grille */}
        {dayAvailabilities.length > 0 && (
          <div className="space-y-2 border-t border-ift-border bg-ift-background p-2">
            {dayAvailabilities.map((availability) => (
              <div
                key={availability.idDispo || availability.dateDispo + availability.hDeb}
                className="rounded-lg border border-emerald-200 bg-emerald-50 p-2"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-emerald-800">
                    {formatTime(availability.hDeb)} – {formatTime(availability.hFin)}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditForm(availability)}
                    className="rounded p-1 text-emerald-700 hover:bg-emerald-100"
                    title="Modifier"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                </div>
                <span className="text-[10px] text-emerald-700">
                  {(getDuration(availability.hDeb, availability.hFin) / 60).toFixed(1)} h
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const visibleDate = weekDates[selectedDay];
  const visibleDateString = toDateString(visibleDate);

  const visibleDayAvailabilities = weekAvailabilities
    .filter((a) => a.dateDispo === visibleDateString)
    .sort((a, b) => timeToMinutes(a.hDeb) - timeToMinutes(b.hDeb));

  return (
    <div className="space-y-5 font-sans">
      {/* En-tête */}
      <div className="rounded-2xl border border-ift-border border-b-2 border-b-ift-primary bg-ift-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ift-primary text-white shadow-sm">
              <Clock className="h-6 w-6" />
            </div>

            <div>
              <h2 className="text-xl font-bold tracking-tight text-ift-text sm:text-2xl">
                Mes disponibilités
              </h2>
              <p className="mt-1 text-xs text-ift-muted sm:text-sm">
                Définissez vos plages horaires pour la planification des cours.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigateWeek(-1)}
              className="btn-secondary !p-2"
              title="Semaine précédente"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <select
              value={currentWeek}
              onChange={(e) => {
                setCurrentWeek(e.target.value);
                setSelectedDay(0);
              }}
              className="input min-w-0 flex-1 sm:w-auto sm:flex-none"
            >
              {weeks.map((week) => (
                <option key={week} value={week}>
                  Semaine {formatWeekRange(week)}
                </option>
              ))}
              {!weeks.includes(currentWeek) && (
                <option value={currentWeek}>
                  Semaine {formatWeekRange(currentWeek)}
                </option>
              )}
            </select>

            <button
              type="button"
              onClick={() => navigateWeek(1)}
              className="btn-secondary !p-2"
              title="Semaine suivante"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={goToCurrentWeek}
              className="btn-secondary"
            >
              Cette semaine
            </button>

            <button
              type="button"
              onClick={() => openCreateForm()}
              className="btn-primary"
            >
              <Plus className="mr-1 h-4 w-4" />
              <span className="hidden sm:inline">Ajouter un créneau</span>
              <span className="sm:hidden">Ajouter</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-ift-muted">
          <CalendarDays className="h-4 w-4" />
          <span className="font-medium text-ift-text">
            {formatWeekRange(currentWeek)}
          </span>
          <span className="rounded-full bg-ift-background px-2 py-1">
            Semaine datée
          </span>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError("")} aria-label="Fermer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}


      {/* Statistiques */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-ift-border bg-ift-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-ift-muted">
            <CalendarCheck className="h-4 w-4" />
            <span className="text-xs font-medium">Jours disponibles</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-ift-text">
            {datesWithAvailability.size}
            <span className="ml-1 text-sm font-normal text-ift-muted">/ 6</span>
          </p>
        </div>

        <div className="rounded-xl border border-ift-border bg-ift-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-ift-muted">
            <Timer className="h-4 w-4" />
            <span className="text-xs font-medium">Heures disponibles</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600">
            {totalHours}
            <span className="ml-1 text-sm font-normal text-ift-muted">h</span>
          </p>
        </div>

        <div className="col-span-2 rounded-xl border border-ift-border bg-ift-white p-4 shadow-sm sm:col-span-1">
          <div className="flex items-center gap-2 text-ift-muted">
            <Clock className="h-4 w-4" />
            <span className="text-xs font-medium">Nombre de créneaux</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-ift-primary">
            {weekAvailabilities.length}
          </p>
        </div>
      </div>

      {/* Légende et instructions */}
      <div className="flex flex-col gap-2 rounded-xl border border-ift-border bg-ift-white p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-emerald-400" />
            <span className="text-xs text-ift-muted">Disponible</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm border border-ift-primary bg-ift-border" />
            <span className="text-xs text-ift-muted">Sélection en cours</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm border border-ift-border bg-ift-white" />
            <span className="text-xs text-ift-muted">Non défini</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-ift-muted">
          <MousePointer2 className="h-4 w-4" />
          <span>Glissez sur la grille pour ajouter une plage.</span>
        </div>
      </div>

      {/* Calendrier */}
      <div className="overflow-hidden rounded-2xl border border-ift-border bg-ift-white shadow-sm">
        {isLoading ? (
          <div className="flex min-h-72 flex-col items-center justify-center gap-3 text-ift-muted">
            <Loader2 className="h-8 w-8 animate-spin text-ift-primary" />
            <p className="text-sm">Chargement des disponibilités...</p>
          </div>
        ) : isMobile ? (
          /* Vue mobile : un seul jour */
          <div>
            <div className="grid grid-cols-6 border-b border-ift-border bg-ift-background">
              {weekDates.map((date, index) => {
                const dateString = toDateString(date);
                const active = selectedDay === index;

                return (
                  <button
                    key={dateString}
                    type="button"
                    onClick={() => setSelectedDay(index)}
                    className={`flex min-w-0 flex-col items-center gap-1 px-1 py-3 transition-colors ${
                      active
                        ? "bg-ift-primary text-white"
                        : "text-ift-muted hover:bg-ift-background"
                    }`}
                  >
                    <span className="text-[10px] font-medium">
                      {DAYS[index].slice(0, 3)}
                    </span>
                    <span className="text-sm font-bold">{date.getDate()}</span>
                    {datesWithAvailability.has(dateString) && (
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          active ? "bg-ift-white" : "bg-emerald-500"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-4">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-ift-text">
                    {DAYS[selectedDay]}
                  </h3>
                  <p className="text-xs text-ift-muted">
                    {visibleDate.toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openCreateForm(visibleDateString)}
                  className="btn-primary !px-3 !py-2"
                >
                  <Plus className="h-4 w-4" />
                  Ajouter
                </button>
              </div>

              <div className="space-y-2">
                {visibleDayAvailabilities.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-ift-border py-10 text-center">
                    <Clock className="mx-auto mb-2 h-8 w-8 text-ift-muted" />
                    <p className="text-sm font-medium text-ift-muted">
                      Aucune disponibilité
                    </p>
                    <p className="mt-1 text-xs text-ift-muted">
                      Ajoutez une plage horaire pour cette journée.
                    </p>
                  </div>
                ) : (
                  visibleDayAvailabilities.map((availability) => (
                    <div
                      key={availability.idDispo || availability.hDeb}
                      className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                          <Clock className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-emerald-900">
                            {formatTime(availability.hDeb)} – {formatTime(availability.hFin)}
                          </p>
                          <p className="text-xs text-emerald-700">
                            {(getDuration(availability.hDeb, availability.hFin) / 60).toFixed(1)} heure(s)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditForm(availability)}
                          className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-100"
                          title="Modifier"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {availability.idDispo && (
                          <button
                            type="button"
                            onClick={() => handleDelete(availability.idDispo)}
                            disabled={deletingId === availability.idDispo}
                            className="rounded-lg p-2 text-rose-500 hover:bg-rose-100"
                            title="Supprimer"
                          >
                            {deletingId === availability.idDispo ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Sélection tactile sur mobile */}
              <div className="mt-5 border-t border-ift-border pt-4">
                <p className="mb-3 text-sm font-semibold text-ift-text">
                  Ajouter rapidement depuis les horaires
                </p>

                <div className="grid grid-cols-2 gap-2">
                  {Array.from({ length: SLOT_COUNT }, (_, index) => {
                    const time = minutesToTime(
                      START_HOUR * 60 + index * SLOT_MINUTES
                    );

                    return (
                      <button
                        key={time}
                        type="button"
                        onClick={() =>
                          openCreateForm(
                            visibleDateString,
                            time,
                            minutesToTime(
                              START_HOUR * 60 + (index + 1) * SLOT_MINUTES
                            )
                          )
                        }
                        className="rounded-lg border border-ift-border px-3 py-2 text-left text-xs text-ift-muted hover:border-ift-primary hover:bg-ift-background"
                      >
                        {time}
                        <span className="float-right text-ift-muted">+</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Vue desktop et tablette : calendrier hebdomadaire */
          <div className="overflow-x-auto">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-[64px_repeat(6,minmax(0,1fr))]">
                {/* Colonne des heures */}
                <div>
                  <div className="h-[68px] border-b border-ift-border bg-ift-background" />
                  {Array.from({ length: SLOT_COUNT }, (_, index) => (
                    <div
                      key={index}
                      className="relative flex h-7 items-start justify-center border-b border-ift-border bg-ift-background"
                    >
                      <span className="relative -top-2 text-[10px] font-medium text-ift-muted">
                        {renderTimeLabel(index)}
                      </span>
                    </div>
                  ))}
                  <div className="h-20 border-t border-ift-border bg-ift-background" />
                </div>

                {weekDates.map((date, index) =>
                  renderDayColumn(date, index)
                )}
              </div>
            </div>
          </div>
        )}

        {!isMobile && (
          <div className="border-t border-ift-border bg-ift-background px-4 py-3">
            <p className="text-xs text-ift-muted">
              <strong className="text-ift-text">Astuce :</strong> cliquez et
              glissez sur les cellules libres pour sélectionner plusieurs
              intervalles de 30 minutes. Cliquez sur une plage verte pour la
              modifier.
            </p>
          </div>
        )}
      </div>

      {/* Formulaire de création / modification */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-3 backdrop-blur-sm sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeForm();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="availability-form-title"
            className="my-auto max-h-[95vh] w-full max-w-md overflow-y-auto rounded-2xl border border-ift-border bg-ift-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-ift-border p-5 sm:p-6">
              <div>
                <h2
                  id="availability-form-title"
                  className="text-lg font-bold text-ift-text"
                >
                  {editingId ? "Modifier le créneau" : "Nouvelle disponibilité"}
                </h2>
                <p className="mt-1 text-xs text-ift-muted">
                  Définissez une date et une plage horaire.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={isSubmitting}
                className="rounded-full bg-ift-background p-2 text-ift-muted hover:bg-ift-border"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
              {formError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label htmlFor="dateDispo" className="label">
                  Date de disponibilité
                </label>
                <input
                  id="dateDispo"
                  type="date"
                  value={formData.dateDispo}
                  onChange={(e) => handleDateChange(e.target.value)}
                  required
                  className="input"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="hDeb" className="label">
                    Heure de début
                  </label>
                  <input
                    id="hDeb"
                    type="time"
                    step={SLOT_MINUTES * 60}
                    min={`${pad(START_HOUR)}:00`}
                    max={`${pad(END_HOUR)}:00`}
                    value={formData.hDeb}
                    onChange={(e) =>
                      setFormData((previous) => ({
                        ...previous,
                        hDeb: e.target.value,
                      }))
                    }
                    required
                    className="input"
                  />
                </div>

                <div>
                  <label htmlFor="hFin" className="label">
                    Heure de fin
                  </label>
                  <input
                    id="hFin"
                    type="time"
                    step={SLOT_MINUTES * 60}
                    min={`${pad(START_HOUR)}:00`}
                    max={`${pad(END_HOUR)}:00`}
                    value={formData.hFin}
                    onChange={(e) =>
                      setFormData((previous) => ({
                        ...previous,
                        hFin: e.target.value,
                      }))
                    }
                    required
                    className="input"
                  />
                </div>
              </div>

              {formData.hDeb && formData.hFin &&
                timeToMinutes(formData.hFin) >
                  timeToMinutes(formData.hDeb) && (
                  <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">Durée sélectionnée</span>
                      <span className="font-bold">
                        {(
                          getDuration(formData.hDeb, formData.hFin) / 60
                        ).toFixed(1)}{" "}
                        heure(s)
                      </span>
                    </div>
                  </div>
                )}

              <div>
                <label htmlFor="semaine" className="label">
                  Semaine concernée
                </label>
                <input
                  id="semaine"
                  type="text"
                  value={formData.semaine}
                  readOnly
                  className="input bg-ift-background text-ift-muted"
                />
                <p className="mt-1 text-xs text-ift-muted">
                  La disponibilité concerne uniquement cette date. Elle ne
                  sera pas répétée automatiquement.
                </p>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-ift-border pt-4 sm:flex-row">
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      const id = editingId;
                      closeForm();
                      handleDelete(id);
                    }}
                    disabled={isSubmitting}
                    className="flex items-center justify-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 sm:mr-auto"
                  >
                    <Trash2 className="h-4 w-4" />
                    Supprimer
                  </button>
                )}

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={isSubmitting}
                  className="btn-secondary flex-1"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary flex-1"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Enregistrement...
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      {editingId ? "Enregistrer" : "Ajouter"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Clock,
  Calendar,
  X,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import teacherApi from "../../hooks/teacherApi";
import { formatDate, formatTime, getDayName } from "../../utils/dateUtils";

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

export default function Availability() {
  const [availabilities, setAvailabilities] = useState([]);
  const [weeks, setWeeks] = useState([]);
  const [currentWeek, setCurrentWeek] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    dateDispo: "",
    hDeb: "",
    hFin: "",
    semaine: "",
  });
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadWeeks();
    loadAvailabilities();
  }, []);

  const generateWeeks = () => {
    const now = new Date();
    const year = now.getFullYear();
    const weekList = [];
    for (let i = -4; i <= 8; i++) {
      const date = new Date();
      date.setDate(now.getDate() + i * 7);
      const week = Math.ceil((date.getDate() + 6 - date.getDay()) / 7);
      weekList.push(`${year}-W${week.toString().padStart(2, "0")}`);
    }
    return weekList;
  };

  const loadWeeks = () => {
    setWeeks(generateWeeks());
    if (!currentWeek) {
      const now = new Date();
      const year = now.getFullYear();
      const week = Math.ceil((now.getDate() + 6 - now.getDay()) / 7);
      setCurrentWeek(`${year}-W${week.toString().padStart(2, "0")}`);
    }
  };

  const loadAvailabilities = async () => {
    if (!currentWeek) return;
    try {
      setIsLoading(true);
      setError("");
      const data = await teacherApi.availability.getMyAvailabilities(currentWeek);
      setAvailabilities(data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors du chargement des disponibilités");
    } finally {
      setIsLoading(false);
    }
  };

  const handleWeekChange = (week) => {
    setCurrentWeek(week);
  };

  const openCreateForm = () => {
    setEditingId(null);
    setFormData({
      dateDispo: "",
      hDeb: "08:00",
      hFin: "12:00",
      semaine: currentWeek,
    });
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (availability) => {
    if (!availability.idDispo) return;
    setEditingId(availability.idDispo);
    setFormData({
      dateDispo: availability.dateDispo,
      hDeb: availability.hDeb,
      hFin: availability.hFin,
      semaine: availability.semaine,
    });
    setFormError("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!formData.dateDispo || !formData.hDeb || !formData.hFin) {
      setFormError("Veuillez remplir tous les champs obligatoires");
      return;
    }

    if (formData.hDeb >= formData.hFin) {
      setFormError("L'heure de fin doit être postérieure à l'heure de début");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        await teacherApi.availability.update(editingId, formData);
      } else {
        await teacherApi.availability.create(formData);
      }
      closeForm();
      await loadAvailabilities();
    } catch (err) {
      setFormError(err.response?.data?.message || "Erreur lors de l'enregistrement");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer cette disponibilité ?")) return;
    try {
      await teacherApi.availability.delete(id);
      await loadAvailabilities();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la suppression");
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
    const newWeekStr = `${newYear}-W${newWeek.toString().padStart(2, "0")}`;
    setCurrentWeek(newWeekStr);
  };

  const weekAvailabilities = availabilities.filter((a) => a.semaine === currentWeek);

  const availabilitiesByDay = DAYS.reduce((acc, day) => {
    acc[day] = weekAvailabilities.filter((a) => getDayName(a.dateDispo) === day);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Mes disponibilités</h1>
          <p className="text-slate-500 mt-1">
            Gérez vos créneaux horaires disponibles pour la planification
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => navigateWeek(-1)} className="btn-secondary">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <select
            value={currentWeek}
            onChange={(e) => handleWeekChange(e.target.value)}
            className="input w-auto"
          >
            {weeks.map((week) => (
              <option key={week} value={week}>
                Semaine {week.split("-W")[1]}
              </option>
            ))}
          </select>
          <button onClick={() => navigateWeek(1)} className="btn-secondary">
            <ChevronRight className="w-4 h-4" />
          </button>
          <button onClick={openCreateForm} className="btn-primary">
            <Plus className="w-4 h-4 mr-1" />
            Ajouter un créneau
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {DAYS.map((day) => {
          const dayAvailabilities = availabilitiesByDay[day] || [];
          return (
            <div key={day} className="card p-4">
              <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                {day}
                <span className="text-xs font-medium bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full">
                  {dayAvailabilities.length}
                </span>
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {dayAvailabilities.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-4">Aucun créneau</p>
                ) : (
                  dayAvailabilities.map((av) => (
                    <div
                      key={av.idDispo || av.dateDispo + av.hDeb}
                      className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-slate-400" />
                        <div>
                          <p className="text-sm font-medium text-slate-900">
                            {formatTime(av.hDeb)} - {formatTime(av.hFin)}
                          </p>
                          <p className="text-xs text-slate-500">{formatDate(av.dateDispo)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditForm(av)}
                          className="p-1.5 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                          title="Modifier"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                        </button>
                        {av.idDispo && (
                          <button
                            onClick={() => handleDelete(av.idDispo)}
                            className="p-1.5 rounded text-red-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">
                {editingId ? "Modifier le créneau" : "Nouveau créneau"}
              </h2>
              <button onClick={closeForm} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label htmlFor="dateDispo" className="label">Date</label>
                <input
                  id="dateDispo"
                  type="date"
                  value={formData.dateDispo}
                  onChange={(e) => setFormData({ ...formData, dateDispo: e.target.value })}
                  required
                  className="input"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="hDeb" className="label">Heure de début</label>
                  <input
                    id="hDeb"
                    type="time"
                    value={formData.hDeb}
                    onChange={(e) => setFormData({ ...formData, hDeb: e.target.value })}
                    required
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="hFin" className="label">Heure de fin</label>
                  <input
                    id="hFin"
                    type="time"
                    value={formData.hFin}
                    onChange={(e) => setFormData({ ...formData, hFin: e.target.value })}
                    required
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="semaine" className="label">Semaine</label>
                <input
                  id="semaine"
                  type="text"
                  value={formData.semaine}
                  onChange={(e) => setFormData({ ...formData, semaine: e.target.value })}
                  required
                  className="input"
                  readOnly
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className="btn-secondary flex-1"
                  disabled={isSubmitting}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="btn-primary flex-1"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-1" />
                      Enregistrement...
                    </>
                  ) : (
                    editingId ? "Modifier" : "Enregistrer"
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
import React, { useEffect, useMemo, useState } from "react";
import {
  MdExpandMore,
  MdOutlineCalendarToday,
  MdOutlineViewList,
  MdOutlineGridView,
  MdChevronLeft,
  MdChevronRight,
} from "react-icons/md";
import { FiSearch, FiClock } from "react-icons/fi";
import api from "../../hooks/api";
import Swal from "sweetalert2";
import { Loader } from "../spin/Spinner";

const AVATAR_THEMES = [
  "bg-indigo-50 text-indigo-600 border-indigo-100",
  "bg-sky-50 text-sky-600 border-sky-100",
  "bg-amber-50 text-amber-700 border-amber-100",
  "bg-emerald-50 text-emerald-700 border-emerald-100",
  "bg-purple-50 text-purple-600 border-purple-100",
  "bg-rose-50 text-rose-600 border-rose-100",
];

const formatHeure = (heure) => {
  if (!heure) return "";
  return String(heure).slice(0, 5).replace(":", "h");
};

const formatDateCourte = (isoDate) => {
  if (!isoDate) return "";
  const datePart = String(isoDate).slice(0, 10);
  const parsed = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;

  const formatted = parsed.toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
};

const Disponibility = () => {
  const [openKeys, setOpenKeys] = useState({});
  const [disponibilites, setDisponibilites] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [week, setWeek] = useState(null);

  const [viewMode, setViewMode] = useState("cards"); // "cards" | "matrix"
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const groupByEnseignant = (data) => {
    const map = {};

    data.forEach((item) => {
      const key = `${item.nomEns}-${item.prenomEns}`;

      if (!map[key]) {
        map[key] = {
          key,
          nomEns: item.nomEns,
          prenomEns: item.prenomEns,
          grade: item.grade,
          disponibilites: [],
        };
      }

      if (item.idDispo !== null && item.idDispo !== undefined) {
        map[key].disponibilites.push({
          idDispo: item.idDispo,
          dateDispo: item.dateDispo,
          hDeb: item.hDeb,
          hFin: item.hFin,
        });
      }
    });

    return Object.values(map);
  };

  const formatLocalDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const getCurrentWeek = (date) => {
    const day = date.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(date);
    monday.setDate(date.getDate() + diffToMonday);
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(0, 0, 0, 0);

    return { monday, sunday };
  };

  const formatWeek = (date) => {
    const { monday, sunday } = getCurrentWeek(date);

    return `${formatLocalDate(monday)}_${formatLocalDate(sunday)}`;
  };

  const handleWeekChange = (date) => {
    if (!date) return;
    setSelectedDate(date);
    setOpenKeys({});

    const weekStr = formatWeek(date);
    setWeek(weekStr);
  };

  const shiftWeek = (deltaDays) => {
    const nextDate = new Date(selectedDate);
    nextDate.setDate(selectedDate.getDate() + deltaDays);
    handleWeekChange(nextDate);
  };

  const loadDisponibilites = (targetWeek) => {
    setLoading(true);

    api
      .get(`/disponibilite/all?week=${encodeURIComponent(targetWeek)}`)
      .then((res) => {
        const grouped = groupByEnseignant(res.data);
        setDisponibilites(grouped);
      })
      .catch((err) => {
        console.error("Erreur de chargement :", err);

        Swal.fire({
          icon: "error",
          title: "Erreur de chargement",
          text: "Impossible de charger les disponibilités. Veuillez réessayer plus tard.",
          confirmButtonText: "OK",
        });
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    const actualWeek = week || formatWeek(selectedDate);
    loadDisponibilites(actualWeek);
  }, [selectedDate, week]);

  const { monday, sunday } = useMemo(
    () => getCurrentWeek(selectedDate),
    [selectedDate],
  );

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const isoKey = formatLocalDate(d);
      const weekdayShort = d
        .toLocaleDateString("fr-FR", { weekday: "short" })
        .replace(".", "")
        .toUpperCase();
      const dayMonth = d.toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "short",
      });
      return {
        isoKey,
        weekdayShort: `${weekdayShort}.`,
        dayMonth,
        fullLabel: formatDateCourte(isoKey),
      };
    });
  }, [monday]);

  const weekHeaderTitle = useMemo(() => {
    const startStr = monday.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
    });
    const endStr = sunday.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    return `Semaine du ${startStr} au ${endStr}`;
  }, [monday, sunday]);

  const weekBadgeKey = useMemo(() => {
    const startDay = monday.getDate();
    const endDay = sunday.getDate();
    const month = monday.getMonth() + 1;
    const year = monday.getFullYear();
    return `${startDay}-${endDay}_${month}_${year}`;
  }, [monday, sunday]);

  const availableTeachersCount = useMemo(
    () => disponibilites.filter((ens) => ens.disponibilites.length > 0).length,
    [disponibilites],
  );

  const filteredEnseignants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return disponibilites.filter((ens) => {
      const hasDispos = ens.disponibilites.length > 0;
      if (onlyAvailable && !hasDispos) return false;

      if (!q) return true;

      const fullName =
        `${ens.nomEns || ""} ${ens.prenomEns || ""}`.toLowerCase();
      const reverseName =
        `${ens.prenomEns || ""} ${ens.nomEns || ""}`.toLowerCase();
      const grade = (ens.grade || "").toLowerCase();

      return (
        fullName.includes(q) || reverseName.includes(q) || grade.includes(q)
      );
    });
  }, [disponibilites, searchQuery, onlyAvailable]);

  const toggleCard = (key) => {
    setOpenKeys((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const expandAll = () => {
    const next = {};
    filteredEnseignants.forEach((ens) => {
      if (ens.disponibilites.length > 0) {
        next[ens.key] = true;
      }
    });
    setOpenKeys(next);
  };

  const collapseAll = () => {
    setOpenKeys({});
  };

  const getDailyGroups = (dispos = []) => {
    const byDate = dispos.reduce((acc, slot) => {
      const key = String(slot.dateDispo).slice(0, 10);
      if (!acc[key]) acc[key] = [];
      acc[key].push(slot);
      return acc;
    }, {});

    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateKey, slots]) => ({
        dateKey,
        label: formatDateCourte(dateKey),
        slots: [...slots].sort((a, b) =>
          String(a.hDeb).localeCompare(String(b.hDeb)),
        ),
      }));
  };

  const getCoveredDaysSummary = (dailyGroups = []) => {
    if (dailyGroups.length === 0) return "";
    return dailyGroups
      .map((g) => g.label.split(" ")[0].replace(".", ""))
      .join(" • ");
  };

  return (
    <div className="space-y-4 pb-12 text-slate-800">
      {/* En-tête principal + Sélecteur de semaine */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pt-1">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
            <MdOutlineCalendarToday className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
              Disponibilités des enseignants
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Consultez et comparez les créneaux horaires déclarés par le corps
              enseignant pour la planification des cours.
            </p>
          </div>
        </div>

        {/* Navigation semaine */}
        <div className="inline-flex items-center justify-between bg-white border border-slate-200 rounded-xl px-2 py-1.5 shadow-2xs self-start md:self-auto min-w-[245px]">
          <button
            type="button"
            onClick={() => shiftWeek(-7)}
            aria-label="Semaine précédente"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <MdChevronLeft className="w-5 h-5" />
          </button>

          <div className="text-center px-3">
            <div className="text-xs sm:text-sm font-bold text-slate-900">
              {weekHeaderTitle}
            </div>
            <div className="text-[11px] text-slate-400 font-medium">
              Clé : {weekBadgeKey}
            </div>
          </div>

          <button
            type="button"
            onClick={() => shiftWeek(7)}
            aria-label="Semaine suivante"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <MdChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Barre de filtres et sélecteur de vue */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            {/* Champ de recherche */}
            <div className="relative w-full sm:w-56">
              <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un enseignant..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-all"
              />
            </div>

            {/* Switch "Avec disponibilités uniquement" */}
            <button
              type="button"
              role="switch"
              aria-checked={onlyAvailable}
              onClick={() => setOnlyAvailable((prev) => !prev)}
              className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                onlyAvailable
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <span
                className={`relative inline-flex h-4 w-7 shrink-0 rounded-full transition-colors ${
                  onlyAvailable ? "bg-emerald-400" : "bg-slate-200"
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-2xs transition-transform mt-0.5 ${
                    onlyAvailable ? "translate-x-3.5" : "translate-x-0.5"
                  }`}
                />
              </span>
              <span>Avec disponibilités uniquement</span>
            </button>

            {/* Compteur enseignants disponibles */}
            <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-100/90 text-slate-600 text-xs font-medium">
              {availableTeachersCount} / {disponibilites.length} enseignants
              disponibles
            </span>
          </div>

          {/* Bascule Vue Cartes / Vue Matrice */}
          <div className="inline-flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/70 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === "cards"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <MdOutlineViewList className="w-4 h-4" />
              <span>Vue Cartes (Par enseignant)</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode("matrix")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === "matrix"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <MdOutlineGridView className="w-4 h-4" />
              <span>Vue Matrice (Semaine)</span>
            </button>
          </div>
        </div>

        {/* Barre d'aide et Tout déplier / Tout replier (uniquement en Vue Cartes) */}
        {viewMode === "cards" && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-xs text-slate-400">
            <span>
              Cliquez sur la carte d&apos;un enseignant pour afficher ou masquer
              ses créneaux par jour.
            </span>
            <div className="flex items-center gap-2 font-medium text-slate-600">
              <button
                type="button"
                onClick={expandAll}
                className="hover:text-slate-900 underline underline-offset-4 cursor-pointer"
              >
                Tout déplier
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={collapseAll}
                className="hover:text-slate-900 underline underline-offset-4 cursor-pointer"
              >
                Tout replier
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Contenu principal */}
      {loading ? (
        <div className="flex items-center justify-center py-20 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
          <Loader size="lg" color="blue" />
        </div>
      ) : filteredEnseignants.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-slate-200/80 text-slate-400 italic text-sm">
          Aucun enseignant ne correspond aux critères sélectionnés.
        </div>
      ) : viewMode === "cards" ? (
        /* ==================== VUE CARTES (PAR ENSEIGNANT) ==================== */
        <div className="space-y-3">
          {filteredEnseignants.map((ens, index) => {
            const slotsCount = ens.disponibilites.length;
            const hasDispos = slotsCount > 0;
            const isOpen = !!openKeys[ens.key];
            const dailyGroups = hasDispos
              ? getDailyGroups(ens.disponibilites)
              : [];
            const coveredSummary = getCoveredDaysSummary(dailyGroups);
            const avatarTheme = AVATAR_THEMES[index % AVATAR_THEMES.length];

            return (
              <div
                key={ens.key || index}
                className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  disabled={!hasDispos}
                  onClick={() => hasDispos && toggleCard(ens.key)}
                  className={`w-full flex items-center justify-between gap-4 px-5 py-4 text-left transition-colors ${
                    hasDispos
                      ? "hover:bg-slate-50/70 cursor-pointer"
                      : "cursor-default"
                  }`}
                >
                  {/* Avatar + Nom + Grade + Jours couverts */}
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center font-bold text-xs shrink-0 ${avatarTheme}`}
                    >
                      {(ens.nomEns || "").charAt(0).toUpperCase()}
                      {(ens.prenomEns || "").charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <div className="text-sm md:text-base font-bold text-slate-900 truncate">
                        {(ens.nomEns || "").toUpperCase()} {ens.prenomEns}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        <span className="text-xs text-slate-500 truncate">
                          {ens.grade || "Aucun grade spécifié"}
                        </span>
                        {hasDispos && coveredSummary && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium">
                            {coveredSummary}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Badge compteur + Chevron */}
                  <div className="flex items-center gap-3 shrink-0">
                    {hasDispos ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {slotsCount} {slotsCount > 1 ? "créneaux" : "créneau"}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-200/70">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        Aucune disponibilité
                      </span>
                    )}

                    <span className="w-7 h-7 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-500">
                      <MdExpandMore
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isOpen ? "rotate-180" : "rotate-0"
                        } ${!hasDispos ? "opacity-40" : ""}`}
                      />
                    </span>
                  </div>
                </button>

                {/* Liste des créneaux par jour */}
                {isOpen && hasDispos && (
                  <div className="border-t border-slate-100 bg-white">
                    <div className="grid grid-cols-[150px_1fr] bg-slate-50/80 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                      <div>Jour</div>
                      <div>Plages horaires disponibles</div>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {dailyGroups.map((dayGroup) => (
                        <div
                          key={dayGroup.dateKey}
                          className="grid grid-cols-[150px_1fr] items-center px-5 py-3 hover:bg-slate-50/40 transition-colors"
                        >
                          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0" />
                            <span>{dayGroup.label}</span>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {dayGroup.slots.map((slot) => (
                              <span
                                key={slot.idDispo}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50/80 text-sky-700 border border-sky-200/80 text-xs font-semibold"
                              >
                                <FiClock className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                                <span>
                                  {formatHeure(slot.hDeb)} –{" "}
                                  {formatHeure(slot.hFin)}
                                </span>
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* ==================== VUE MATRICE (SEMAINE) ==================== */
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200/80 bg-white">
                <th className="py-3.5 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-500 w-64 border-r border-slate-100">
                  Enseignant
                </th>
                {weekDays.map((day) => (
                  <th
                    key={day.isoKey}
                    className="py-3 px-2 text-center border-r last:border-r-0 border-slate-100"
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      {day.weekdayShort}
                    </div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">
                      {day.dayMonth}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredEnseignants.map((ens, index) => {
                const slotsCount = ens.disponibilites.length;
                const hasDispos = slotsCount > 0;
                const avatarTheme = AVATAR_THEMES[index % AVATAR_THEMES.length];

                const slotsByDay = ens.disponibilites.reduce((acc, slot) => {
                  const key = String(slot.dateDispo).slice(0, 10);
                  if (!acc[key]) acc[key] = [];
                  acc[key].push(slot);
                  return acc;
                }, {});

                return (
                  <tr
                    key={ens.key || index}
                    className="hover:bg-slate-50/40 transition-colors align-middle"
                  >
                    {/* Colonne Enseignant */}
                    <td className="py-3.5 px-4 border-r border-slate-100">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center font-bold text-xs shrink-0 ${avatarTheme}`}
                        >
                          {(ens.nomEns || "").charAt(0).toUpperCase()}
                          {(ens.prenomEns || "").charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                            {(ens.nomEns || "").toUpperCase()} {ens.prenomEns}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[11px] text-slate-500 truncate">
                              {ens.grade || "Aucun grade"}
                            </span>
                            <span
                              className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-bold ${
                                hasDispos
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                                  : "bg-rose-50 text-rose-600 border border-rose-200/70"
                              }`}
                            >
                              {slotsCount}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Colonnes Lun -> Dim */}
                    {weekDays.map((day) => {
                      const daySlots = [...(slotsByDay[day.isoKey] || [])].sort(
                        (a, b) => String(a.hDeb).localeCompare(String(b.hDeb)),
                      );

                      return (
                        <td
                          key={day.isoKey}
                          className="p-2 text-center border-r last:border-r-0 border-slate-100"
                        >
                          {daySlots.length > 0 ? (
                            <div className="flex flex-col items-center gap-1.5">
                              {daySlots.map((slot) => (
                                <span
                                  key={slot.idDispo}
                                  className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-sky-50/90 text-sky-700 border border-sky-200/70 text-[11px] font-semibold whitespace-nowrap"
                                >
                                  {formatHeure(slot.hDeb)} –{" "}
                                  {formatHeure(slot.hFin)}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <div className="mx-auto w-full max-w-[92px] py-2 rounded-lg border border-dashed border-slate-200 text-xs text-slate-300">
                              —
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Disponibility;

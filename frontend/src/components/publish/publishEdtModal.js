import React, { useMemo, useState } from "react";
import {
  X,
  Send,
  Bell,
  CalendarDays,
  Layers,
  CheckCircle2,
  Eye,
} from "lucide-react";
import {
  format,
  addDays,
  startOfWeek,
  endOfWeek,
  isWithinInterval,
} from "date-fns";
import { fr } from "date-fns/locale";

const TYPES = ["Hebdomadaire", "Examen", "Partiel"];

const formatDuration = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  if (!hours) return `${remaining} min`;
  return remaining
    ? `${hours}h${String(remaining).padStart(2, "0")}`
    : `${hours}h`;
};

const getDuration = (start, end) => {
  if (!start || !end) return 0;

  const toMinutes = (value) => {
    const [hours, minutes] = value.split(":").map(Number);
    return hours * 60 + minutes;
  };

  return toMinutes(end) - toMinutes(start);
};

const PublishEdtModal = ({
  events = [],
  currentDate = new Date(),
  onClose,
  onPublish,
}) => {
  const monday = startOfWeek(currentDate, { weekStartsOn: 1 });
  const sunday = endOfWeek(currentDate, { weekStartsOn: 1 });

  const [selectedMentions, setSelectedMentions] = useState([]);
  const [selectedNiveaux, setSelectedNiveaux] = useState([]);
  const [selectedTypes, setSelectedTypes] = useState(TYPES);
  const [viewMode, setViewMode] = useState("classe");

  const [ignoreEmpty, setIgnoreEmpty] = useState(true);
  const [notifyUsers, setNotifyUsers] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);

  // Ne jamais inclure les données de démonstration dans une publication.
  const weeklyEvents = useMemo(() => {
    return events.filter((event) => {
      if (event.isMock) return false;

      const eventDate = new Date(event.start);

      return (
        !Number.isNaN(eventDate.getTime()) &&
        isWithinInterval(eventDate, {
          start: monday,
          end: sunday,
        })
      );
    });
  }, [events, monday.getTime(), sunday.getTime()]);

  // Mentions et niveaux présents dans les cours de la semaine.
  const mentionOptions = useMemo(() => {
    return [
      ...new Set(weeklyEvents.map((event) => event.mention).filter(Boolean)),
    ];
  }, [weeklyEvents]);

  const niveauOptions = useMemo(() => {
    return [
      ...new Set(weeklyEvents.map((event) => event.niveau).filter(Boolean)),
    ];
  }, [weeklyEvents]);

  // Initialisation automatique des sélections.
  React.useEffect(() => {
    setSelectedMentions(mentionOptions);
    setSelectedNiveaux(niveauOptions);
  }, [mentionOptions, niveauOptions]);

  // Filtrage indépendant des filtres du calendrier.
  const selectedEvents = useMemo(() => {
    return weeklyEvents
      .filter((event) => selectedMentions.includes(event.mention))
      .filter((event) => selectedNiveaux.includes(event.niveau))
      .filter((event) => selectedTypes.includes(event.type))
      .sort((a, b) => new Date(a.start) - new Date(b.start));
  }, [weeklyEvents, selectedMentions, selectedNiveaux, selectedTypes]);

  // Regroupement des cours par mention et niveau.
  const groupedClasses = useMemo(() => {
    const groups = {};

    selectedEvents.forEach((event) => {
      const key = `${event.mention}||${event.niveau}`;

      if (!groups[key]) {
        groups[key] = {
          key,
          mention: event.mention,
          niveau: event.niveau,
          events: [],
        };
      }

      groups[key].events.push(event);
    });

    return Object.values(groups);
  }, [selectedEvents]);

  const totalMinutes = selectedEvents.reduce(
    (total, event) => total + getDuration(event.hDeb, event.hFin),
    0,
  );

  const teacherCount = new Set(
    selectedEvents.map((event) =>
      `${event.nomEns || ""} ${event.prenomEns || ""}`.trim(),
    ),
  ).size;

  const toggleMention = (mention) => {
    setSelectedMentions((previous) =>
      previous.includes(mention)
        ? previous.filter((item) => item !== mention)
        : [...previous, mention],
    );
  };

  const toggleNiveau = (niveau) => {
    setSelectedNiveaux((previous) =>
      previous.includes(niveau)
        ? previous.filter((item) => item !== niveau)
        : [...previous, niveau],
    );
  };

  const toggleType = (type) => {
    setSelectedTypes((previous) =>
      previous.includes(type)
        ? previous.filter((item) => item !== type)
        : [...previous, type],
    );
  };

  const handlePublish = async () => {
    if (!selectedEvents.length || !groupedClasses.length) return;

    const payload = {
      weekStart: format(monday, "yyyy-MM-dd"),
      weekEnd: format(sunday, "yyyy-MM-dd"),
      mentions: selectedMentions,
      niveaux: selectedNiveaux,
      types: selectedTypes,
      notifyUsers,
      ignoreEmpty,
      classes: groupedClasses.map((group) => ({
        mention: group.mention,
        niveau: group.niveau,
        courseCount: group.events.length,
        events: group.events,
      })),
    };

    try {
      setIsPublishing(true);
      await onPublish(payload);
    } finally {
      setIsPublishing(false);
    }
  };

  const formatWeek = () =>
    `${format(monday, "d MMMM", { locale: fr })} – ${format(
      sunday,
      "d MMMM yyyy",
      { locale: fr },
    )}`;

  const renderCourseTable = (courseEvents) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[650px] text-left text-xs">
        <thead className="text-[#64748b] border-b border-[#e2e8f0] bg-[#f5f7fc]/60">
          <tr>
            <th className="px-3 py-2 font-medium">Jour</th>
            <th className="px-3 py-2 font-medium">Horaire</th>
            <th className="px-3 py-2 font-medium">Matière</th>
            <th className="px-3 py-2 font-medium">Enseignant</th>
            <th className="px-3 py-2 font-medium">Salle</th>
            <th className="px-3 py-2 font-medium">Type</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-[#e2e8f0]/70">
          {courseEvents.map((event, index) => (
            <tr
              key={event.numEd || index}
              className="hover:bg-[#f5f7fc] transition-colors"
            >
              <td className="px-3 py-3 whitespace-nowrap text-[#19256c]">
                {format(new Date(event.start), "EEE d MMM", {
                  locale: fr,
                })}
              </td>

              <td className="px-3 py-3 whitespace-nowrap font-mono text-[#64748b]">
                {event.hDeb?.slice(0, 5)} – {event.hFin?.slice(0, 5)}
              </td>

              <td className="px-3 py-3 font-semibold text-[#19256c]">
                {event.title}
              </td>

              <td className="px-3 py-3 whitespace-nowrap text-[#64748b]">
                {event.nomEns} {event.prenomEns}
              </td>

              <td className="px-3 py-3 text-[#64748b]">{event.salle || "—"}</td>

              <td className="px-3 py-3 text-[#64748b]">{event.type}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[100] bg-[#19256c]/45 backdrop-blur-sm flex items-center justify-center p-3 md:p-5">
      <div className="bg-white w-full max-w-[1450px] h-[92vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-[#e2e8f0]">
        {/* En-tête */}
        <div className="px-6 py-4 border-b border-[#e2e8f0] bg-white flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#19256c]">
              Publier les emplois du temps de la semaine
            </h2>

            <p className="text-sm text-[#64748b] mt-1">
              {formatWeek()}
              <span className="mx-2">·</span>
              <span className="font-mono text-[#19256c] font-medium">
                {selectedEvents.length} séances planifiées au total
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#64748b] hover:bg-[#f5f7fc] hover:text-[#19256c] transition-colors"
            aria-label="Fermer"
          >
            <X size={21} />
          </button>
        </div>

        {/* Contenu principal */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[365px_minmax(0,1fr)]">
          {/* Panneau de sélection */}
          <aside className="border-r border-[#e2e8f0] bg-[#f5f7fc] p-5 overflow-y-auto space-y-5">
            {/* Mentions */}
            <section>
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-semibold text-[#19256c]">
                  Mentions à publier
                </h3>

                <button
                  type="button"
                  onClick={() => setSelectedMentions([])}
                  className="text-xs font-medium text-[#19256c] hover:text-[#dea400] transition-colors"
                >
                  Tout désélectionner
                </button>
              </div>

              <div className="bg-white border border-[#e2e8f0] rounded-xl divide-y divide-[#e2e8f0] overflow-hidden">
                {mentionOptions.map((mention) => {
                  const count = weeklyEvents.filter(
                    (event) => event.mention === mention,
                  ).length;

                  return (
                    <label
                      key={mention}
                      className="flex items-center justify-between px-3 py-3 hover:bg-[#f5f7fc] cursor-pointer transition-colors"
                    >
                      <span className="flex items-center gap-3 text-sm font-medium text-[#19256c]">
                        <input
                          type="checkbox"
                          checked={selectedMentions.includes(mention)}
                          onChange={() => toggleMention(mention)}
                          className="accent-[#19256c] w-4 h-4 rounded cursor-pointer"
                        />
                        {mention}
                      </span>

                      <span className="text-xs text-[#64748b] font-mono">
                        {count} cours
                      </span>
                    </label>
                  );
                })}

                {mentionOptions.length === 0 && (
                  <p className="p-4 text-xs text-[#64748b]">
                    Aucune mention avec des cours cette semaine.
                  </p>
                )}
              </div>
            </section>

            {/* Niveaux */}
            <section>
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-semibold text-[#19256c]">
                  Niveaux de classe
                </h3>

                <button
                  type="button"
                  onClick={() => setSelectedNiveaux(niveauOptions)}
                  className="text-xs font-medium text-[#19256c] hover:text-[#dea400] transition-colors"
                >
                  Tout sélectionner
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {niveauOptions.map((niveau) => {
                  const count = weeklyEvents.filter(
                    (event) => event.niveau === niveau,
                  ).length;

                  const checked = selectedNiveaux.includes(niveau);

                  return (
                    <label
                      key={niveau}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border cursor-pointer transition-colors ${
                        checked
                          ? "border-[#19256c] bg-[#19256c] text-white"
                          : "border-[#e2e8f0] bg-white text-[#19256c] hover:bg-[#f5f7fc]"
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-medium">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleNiveau(niveau)}
                          className="accent-[#dea400] w-4 h-4 rounded cursor-pointer"
                        />
                        {niveau}
                      </span>

                      <span
                        className={`text-xs font-mono ${
                          checked
                            ? "text-[#dea400] font-semibold"
                            : "text-[#64748b]"
                        }`}
                      >
                        {count}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>

            {/* Types */}
            <section>
              <h3 className="text-sm font-semibold text-[#19256c] mb-3">
                Types de séances inclus
              </h3>

              <div className="flex flex-wrap gap-2">
                {TYPES.map((type) => {
                  const checked = selectedTypes.includes(type);

                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => toggleType(type)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        checked
                          ? "bg-[#19256c] text-white"
                          : "bg-white border border-[#e2e8f0] text-[#64748b] hover:text-[#19256c]"
                      }`}
                    >
                      {checked ? "✓ " : ""}
                      {type}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Options de diffusion */}
            <section className="border-t border-[#e2e8f0] pt-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#19256c]">
                Options de diffusion
              </h3>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ignoreEmpty}
                  onChange={(e) => setIgnoreEmpty(e.target.checked)}
                  className="accent-[#19256c] mt-0.5 rounded cursor-pointer"
                />

                <span className="text-xs text-[#64748b] leading-5">
                  Ignorer les combinaisons Mention / Niveau sans aucun cours
                  cette semaine.
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyUsers}
                  onChange={(e) => setNotifyUsers(e.target.checked)}
                  className="accent-[#19256c] mt-0.5 rounded cursor-pointer"
                />

                <span className="text-xs text-[#64748b] leading-5">
                  <Bell size={13} className="inline mr-1 text-[#19256c]" />
                  Notifier les étudiants et enseignants concernés lors de la
                  publication.
                </span>
              </label>
            </section>
          </aside>

          {/* Prévisualisation */}
          <main className="min-w-0 flex flex-col bg-white">
            <div className="px-5 py-4 border-b border-[#e2e8f0] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#19256c]">
                  Prévisualisation des cours sélectionnés
                </h3>

                <p className="text-xs text-[#64748b] mt-1 font-mono">
                  {groupedClasses.length} classes · {selectedEvents.length}{" "}
                  séances · {formatDuration(totalMinutes)} de cours ·{" "}
                  {teacherCount} enseignants
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#f5f7fc] border border-[#e2e8f0] rounded-lg">
                <button
                  type="button"
                  onClick={() => setViewMode("classe")}
                  className={`px-3 py-2 rounded-md text-xs font-medium flex items-center gap-2 transition-colors ${
                    viewMode === "classe"
                      ? "bg-white shadow-sm text-[#19256c] font-semibold"
                      : "text-[#64748b] hover:text-[#19256c]"
                  }`}
                >
                  <Layers size={14} />
                  Par classe
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode("jour")}
                  className={`px-3 py-2 rounded-md text-xs font-medium flex items-center gap-2 transition-colors ${
                    viewMode === "jour"
                      ? "bg-white shadow-sm text-[#19256c] font-semibold"
                      : "text-[#64748b] hover:text-[#19256c]"
                  }`}
                >
                  <CalendarDays size={14} />
                  Par jour
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#f5f7fc]/40">
              {selectedEvents.length === 0 ? (
                <div className="h-full min-h-64 flex flex-col items-center justify-center text-center">
                  <Eye size={36} className="text-[#64748b]/40 mb-3" />
                  <h3 className="font-semibold text-[#19256c]">
                    Aucun cours sélectionné
                  </h3>
                  <p className="text-sm text-[#64748b] mt-1">
                    Sélectionnez au moins une mention, un niveau et un type de
                    séance.
                  </p>
                </div>
              ) : viewMode === "classe" ? (
                groupedClasses.map((group) => {
                  const duration = group.events.reduce(
                    (total, event) =>
                      total + getDuration(event.hDeb, event.hFin),
                    0,
                  );

                  return (
                    <section
                      key={group.key}
                      className="bg-white border border-[#e2e8f0] rounded-xl overflow-hidden"
                    >
                      <div className="bg-[#f5f7fc] px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e8f0]">
                        <div className="font-semibold text-sm text-[#19256c]">
                          {group.mention}
                          <span className="text-[#64748b] mx-2">·</span>
                          {group.niveau}
                        </div>

                        <div className="flex items-center gap-3 text-xs text-[#64748b]">
                          <span>{group.events.length} séances</span>
                          <span>·</span>
                          <span>{formatDuration(duration)}</span>
                          <span className="text-[#19256c] font-medium flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-[#dea400]" />
                            <CheckCircle2
                              size={13}
                              className="text-[#19256c]"
                            />
                            À publier
                          </span>
                        </div>
                      </div>

                      {renderCourseTable(group.events)}
                    </section>
                  );
                })
              ) : (
                Array.from({ length: 7 }, (_, index) => {
                  const day = addDays(monday, index);

                  const dayEvents = selectedEvents.filter(
                    (event) =>
                      format(new Date(event.start), "yyyy-MM-dd") ===
                      format(day, "yyyy-MM-dd"),
                  );

                  if (!dayEvents.length) return null;

                  return (
                    <section
                      key={index}
                      className="bg-white border border-[#e2e8f0] rounded-xl overflow-hidden"
                    >
                      <div className="bg-[#f5f7fc] px-4 py-3 font-semibold text-sm text-[#19256c] capitalize border-b border-[#e2e8f0]">
                        {format(day, "EEEE d MMMM", { locale: fr })}
                        <span className="ml-2 text-xs font-normal text-[#64748b]">
                          {dayEvents.length} séances
                        </span>
                      </div>

                      {renderCourseTable(dayEvents)}
                    </section>
                  );
                })
              )}
            </div>
          </main>
        </div>

        {/* Pied de page */}
        <div className="px-6 py-4 border-t border-[#e2e8f0] bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#64748b]">
            {groupedClasses.length} classes concernées · {selectedEvents.length}{" "}
            séances à publier.
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-[#e2e8f0] bg-white text-[#19256c] text-sm font-medium hover:bg-[#f5f7fc] transition-colors"
            >
              Annuler
            </button>

            <button
              type="button"
              onClick={handlePublish}
              disabled={!selectedEvents.length || isPublishing}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#19256c] hover:bg-[#19256c]/90 text-[#dea400] text-sm font-semibold transition-colors disabled:bg-[#e2e8f0] disabled:text-[#64748b] disabled:cursor-not-allowed"
            >
              <Send size={16} />
              {isPublishing
                ? "Publication..."
                : `Publier l'emploi du temps (${selectedEvents.length})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublishEdtModal;

import React, { useEffect, useMemo, useState } from "react";
import { addDays, format } from "date-fns";
import { fr } from "date-fns/locale/fr";
import { FileText, LayoutGrid, X } from "lucide-react";
import { buildTimetablePages, formatDateKey } from "../../utils/exportPdfEdt";

const WEEKDAY_NAMES = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"];

export const ExportEdtModal = ({
  isOpen,
  onClose,
  events,
  weekStart,
  weekEnd,
  mentionOptions,
  niveauOptions,
  onExportPdf,
}) => {
  const [selectedMentions, setSelectedMentions] = useState([]);
  const [selectedNiveaux, setSelectedNiveaux] = useState([]);
  const [skipEmpty, setSkipEmpty] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setSelectedMentions(mentionOptions.map((m) => m.value));
      setSelectedNiveaux(niveauOptions.map((n) => n.value));
      setSkipEmpty(true);
    }
  }, [isOpen, mentionOptions, niveauOptions]);

  const plannedPages = useMemo(() => {
    if (!isOpen) return [];
    return buildTimetablePages(
      events,
      weekStart,
      weekEnd,
      selectedMentions,
      selectedNiveaux,
      { skipEmpty },
    );
  }, [
    isOpen,
    events,
    weekStart,
    weekEnd,
    selectedMentions,
    selectedNiveaux,
    skipEmpty,
  ]);

  const weekdays = useMemo(
    () =>
      WEEKDAY_NAMES.map((name, idx) => ({
        name,
        dayKey: formatDateKey(addDays(weekStart, idx)),
      })),
    [weekStart],
  );

  const totalGridsCount = useMemo(
    () => plannedPages.reduce((sum, page) => sum + page.grids.length, 0),
    [plannedPages],
  );

  if (!isOpen) return null;

  const toggleItem = (val, setter) => {
    setter((prev) =>
      prev.includes(val) ? prev.filter((i) => i !== val) : [...prev, val],
    );
  };

  const toggleAllMentions = () => {
    setSelectedMentions((prev) =>
      prev.length === mentionOptions.length
        ? []
        : mentionOptions.map((m) => m.value),
    );
  };

  const toggleAllNiveaux = () => {
    setSelectedNiveaux((prev) =>
      prev.length === niveauOptions.length
        ? []
        : niveauOptions.map((n) => n.value),
    );
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-[#19256c]/45 backdrop-blur-sm flex items-center justify-center p-3 md:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-edt-title"
    >
      <div className="bg-white border border-[#e2e8f0] rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* En-tête */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#e2e8f0] bg-white">
          <div>
            <h2
              id="export-edt-title"
              className="text-lg font-bold text-[#19256c]"
            >
              Exporter les emplois du temps en PDF
            </h2>
            <p className="text-xs text-[#64748b] mt-0.5 capitalize">
              Semaine du {format(weekStart, "d MMMM", { locale: fr })} au{" "}
              {format(weekEnd, "d MMMM yyyy", { locale: fr })} · Classé par
              niveau (4 grilles max / page · Lundi – Vendredi)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 rounded-lg text-[#64748b] hover:text-[#19256c] hover:bg-[#f5f7fc] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corps en deux colonnes */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#e2e8f0] overflow-hidden">
          {/* Colonne gauche : Filtres de sélection */}
          <div className="lg:col-span-4 p-5 overflow-y-auto bg-[#f5f7fc] space-y-5">
            {/* Sélection des Mentions */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-[#19256c]">Mentions</p>
                <button
                  type="button"
                  onClick={toggleAllMentions}
                  className="text-xs font-medium text-[#19256c] hover:text-[#dea400] transition-colors"
                >
                  {selectedMentions.length === mentionOptions.length
                    ? "Tout désélectionner"
                    : "Tout sélectionner"}
                </button>
              </div>
              <div className="bg-white border border-[#e2e8f0] rounded-xl divide-y divide-[#e2e8f0] overflow-hidden">
                {mentionOptions.map((m) => (
                  <label
                    key={m.value}
                    className={`flex items-center gap-2.5 px-3 py-2.5 text-sm cursor-pointer transition-colors ${
                      selectedMentions.includes(m.value)
                        ? "bg-[#f5f7fc] text-[#19256c]"
                        : "text-[#64748b] hover:bg-[#f5f7fc]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedMentions.includes(m.value)}
                      onChange={() => toggleItem(m.value, setSelectedMentions)}
                      className="h-4 w-4 rounded border-[#e2e8f0] accent-[#19256c] cursor-pointer"
                    />
                    <span className="truncate font-medium">{m.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Sélection des Niveaux */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-[#19256c]">
                  Niveaux de classe
                </p>
                <button
                  type="button"
                  onClick={toggleAllNiveaux}
                  className="text-xs font-medium text-[#19256c] hover:text-[#dea400] transition-colors"
                >
                  {selectedNiveaux.length === niveauOptions.length
                    ? "Tout désélectionner"
                    : "Tout sélectionner"}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {niveauOptions.map((n) => {
                  const checked = selectedNiveaux.includes(n.value);

                  return (
                    <label
                      key={n.value}
                      className={`flex items-center gap-2 px-3 py-2.5 border rounded-lg text-sm cursor-pointer transition-colors ${
                        checked
                          ? "border-[#19256c] bg-[#19256c] text-white"
                          : "bg-white border-[#e2e8f0] text-[#19256c] hover:bg-[#f5f7fc]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleItem(n.value, setSelectedNiveaux)}
                        className="h-4 w-4 rounded accent-[#dea400] cursor-pointer"
                      />
                      <span className="font-semibold">{n.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer pt-4 border-t border-[#e2e8f0]">
              <input
                type="checkbox"
                checked={skipEmpty}
                onChange={(e) => setSkipEmpty(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#e2e8f0] accent-[#19256c] cursor-pointer"
              />
              <span className="text-xs text-[#64748b] leading-relaxed">
                Ignorer les emplois du temps (Mention · Niveau) sans aucun cours
                cette semaine
              </span>
            </label>
          </div>

          {/* Colonne droite : Aperçu des pages PDF (Lundi - Vendredi) */}
          <div className="lg:col-span-8 flex flex-col min-h-0 bg-white">
            <div className="px-5 py-3.5 border-b border-[#e2e8f0] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#19256c]">
                <LayoutGrid className="w-4 h-4 text-[#64748b]" />
                <span>Aperçu des pages d'export (Lundi – Vendredi)</span>
              </div>
              <span className="text-xs font-mono-tabular text-[#64748b]">
                {totalGridsCount} EDT · {plannedPages.length} page
                {plannedPages.length > 1 ? "s" : ""}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#f5f7fc]/40">
              {plannedPages.length === 0 ? (
                <div className="border border-dashed border-[#e2e8f0] rounded-xl bg-white py-16 px-6 text-center">
                  <p className="text-sm font-semibold text-[#19256c]">
                    Aucun emploi du temps à exporter
                  </p>
                  <p className="text-xs text-[#64748b] mt-1">
                    Sélectionnez au moins une mention et un niveau contenant des
                    séances.
                  </p>
                </div>
              ) : (
                plannedPages.map((page, idx) => (
                  <div
                    key={`${page.niveau}-${page.levelPageIndex}-${idx}`}
                    className="bg-white border border-[#e2e8f0] rounded-xl p-4 space-y-3.5 shadow-sm"
                  >
                    {/* En-tête de la page dans l'aperçu */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#e2e8f0]">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-bold text-[#19256c] font-mono-tabular">
                          Page {idx + 1}
                        </span>
                        <span aria-hidden="true" className="text-[#e2e8f0]">
                          ·
                        </span>
                        <span className="font-semibold text-[#19256c]">
                          Niveau {page.niveau}
                          {page.levelPageCount > 1
                            ? ` (${page.levelPageIndex}/${page.levelPageCount})`
                            : ""}
                        </span>
                      </div>
                      <span className="text-xs font-mono-tabular text-[#64748b]">
                        {page.grids.length} / 4 grilles
                      </span>
                    </div>

                    {/* Grille 2x2 avec Lundi - Vendredi et cases vides si aucun cours */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {page.grids.map((grid) => (
                        <div
                          key={`${grid.mention}-${grid.niveau}`}
                          className="border border-[#e2e8f0] rounded-lg overflow-hidden bg-white flex flex-col"
                        >
                          <div className="px-3 py-2 bg-[#19256c] text-white flex items-center justify-between text-xs">
                            <span className="font-bold">
                              {grid.mention} · {grid.niveau}
                            </span>
                            <span className="font-mono-tabular text-[#dea400] font-medium">
                              {grid.courses.length} séance
                              {grid.courses.length > 1 ? "s" : ""}
                            </span>
                          </div>

                          <div className="divide-y divide-[#e2e8f0] text-xs flex-1">
                            {weekdays.map((day) => {
                              const dayCourses = grid.courses.filter(
                                (c) => formatDateKey(c.start) === day.dayKey,
                              );

                              if (dayCourses.length === 0) {
                                return (
                                  <div
                                    key={day.dayKey}
                                    className="grid grid-cols-12 min-h-[30px]"
                                  >
                                    <div className="col-span-3 px-2.5 py-1.5 font-semibold text-[#64748b]/60 bg-[#f5f7fc] border-r border-[#e2e8f0] flex items-center">
                                      {day.name}
                                    </div>
                                    <div className="col-span-9 px-2.5 py-1.5" />
                                  </div>
                                );
                              }

                              return (
                                <div
                                  key={day.dayKey}
                                  className="divide-y divide-[#e2e8f0]/70"
                                >
                                  {dayCourses.map((course, cIdx) => (
                                    <div
                                      key={course.numEd}
                                      className="grid grid-cols-12 min-h-[30px] hover:bg-[#f5f7fc] transition-colors"
                                    >
                                      <div className="col-span-3 px-2.5 py-1.5 font-semibold text-[#19256c] bg-[#f5f7fc] border-r border-[#e2e8f0] flex items-center">
                                        {cIdx === 0 ? day.name : ""}
                                      </div>
                                      <div className="col-span-9 px-2.5 py-1.5 flex items-center justify-between gap-2 min-w-0">
                                        <div className="min-w-0">
                                          <p className="font-semibold text-[#19256c] truncate">
                                            {course.title}
                                          </p>
                                          <p className="text-[11px] text-[#64748b] truncate">
                                            {course.prenomEns} {course.nomEns}
                                          </p>
                                        </div>
                                        <div className="text-right shrink-0 font-mono-tabular">
                                          <p className="text-[11px] text-[#64748b] font-medium">
                                            {format(
                                              new Date(course.start),
                                              "HH:mm",
                                            )}
                                            –
                                            {format(
                                              new Date(course.end),
                                              "HH:mm",
                                            )}
                                          </p>
                                          <p className="text-[11px] text-[#19256c] font-semibold">
                                            {course.salle}
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Pied de page */}
        <div className="px-6 py-4 bg-white border-t border-[#e2e8f0] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg border border-[#e2e8f0] bg-white text-[#19256c] text-sm font-medium hover:bg-[#f5f7fc] transition-colors"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={totalGridsCount === 0}
            onClick={() => {
              onExportPdf(selectedMentions, selectedNiveaux, skipEmpty);
              onClose();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#19256c] hover:bg-[#19256c]/90 disabled:bg-[#e2e8f0] disabled:text-[#64748b] disabled:cursor-not-allowed text-[#dea400] text-sm font-semibold transition-colors"
          >
            <FileText className="w-4 h-4" />
            Exporter en PDF ({plannedPages.length} page
            {plannedPages.length > 1 ? "s" : ""})
          </button>
        </div>
      </div>
    </div>
  );
};
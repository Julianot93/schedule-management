import { jsPDF } from "jspdf";
import { addDays, format } from "date-fns";

export const formatDateKey = (date) =>
  format(date instanceof Date ? date : new Date(date), "yyyy-MM-dd");

const NIVEAU_ORDER = {
  L1: 1,
  L2: 2,
  L3: 3,
  M1: 4,
  M2: 5,
  D1: 6,
  D2: 7,
  D3: 8,
};

const WEEKDAY_NAMES = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"];

export function sortNiveauxAcademic(niveaux) {
  return [...niveaux].sort((a, b) => {
    const rankA = NIVEAU_ORDER[a.toUpperCase()] ?? 999;
    const rankB = NIVEAU_ORDER[b.toUpperCase()] ?? 999;
    if (rankA !== rankB) return rankA - rankB;
    return a.localeCompare(b, "fr");
  });
}

/**
 * Construit les pages PDF ordonnées par niveau (L1, L2, L3, M1...).
 * Chaque page contient au maximum 4 grilles (2x2) pour un même niveau.
 * Si un niveau comporte plus de 4 mentions, le reste est placé sur la page suivante.
 */
export function buildTimetablePages(
  events,
  weekStart,
  weekEnd,
  selectedMentions,
  selectedNiveaux,
  options = {},
) {
  const { skipEmpty = true, selectedTypes } = options;

  const startBound = new Date(weekStart);
  startBound.setHours(0, 0, 0, 0);
  const endBound = new Date(weekEnd);
  endBound.setHours(23, 59, 59, 999);

  const weekEvents = events.filter((ev) => {
    const d = new Date(ev.start);
    const inWeek = d >= startBound && d <= endBound;
    const matchType = !selectedTypes || selectedTypes.includes(ev.type);
    return inWeek && matchType;
  });

  const GRIDS_PER_PAGE = 4;
  const orderedNiveaux = sortNiveauxAcademic(selectedNiveaux);
  const pages = [];

  for (const niveau of orderedNiveaux) {
    const levelGrids = [];

    for (const mention of selectedMentions) {
      const courses = weekEvents
        .filter((ev) => ev.mention === mention && ev.niveau === niveau)
        .sort(
          (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime(),
        );

      if (skipEmpty && courses.length === 0) {
        continue;
      }

      levelGrids.push({
        mention,
        niveau,
        courses,
      });
    }

    if (levelGrids.length === 0) {
      continue;
    }

    const levelPageCount = Math.ceil(levelGrids.length / GRIDS_PER_PAGE);

    for (let i = 0; i < levelGrids.length; i += GRIDS_PER_PAGE) {
      pages.push({
        niveau,
        levelPageIndex: Math.floor(i / GRIDS_PER_PAGE) + 1,
        levelPageCount,
        grids: levelGrids.slice(i, i + GRIDS_PER_PAGE),
      });
    }
  }

  return pages;
}

export function exportWeeklyEdtToPdf(
  events,
  weekStart,
  weekEnd,
  selectedMentions,
  selectedNiveaux,
  options = {},
) {
  const pages = buildTimetablePages(
    events,
    weekStart,
    weekEnd,
    selectedMentions,
    selectedNiveaux,
    options,
  );

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210mm

  // Contour extérieur de la page
  const frameMargin = 6;
  const frameWidth = pageWidth - frameMargin * 2;
  const frameHeight = pageHeight - frameMargin * 2;

  // Zone intérieure dédiée aux 4 grilles d'emplois du temps
  const innerPaddingX = 3.5;
  const gridStartX = frameMargin + innerPaddingX;
  const gridStartY = frameMargin + 17.5;
  const usableWidth = frameWidth - innerPaddingX * 2;
  const usableHeight = frameMargin + frameHeight - gridStartY - 3.5;

  const gapX = 5;
  const gapY = 5;

  const cols = 2;
  const rows = 2;
  const cellWidth = (usableWidth - gapX) / cols;
  const cellHeight = (usableHeight - gapY) / rows;

  const colonnes = ["JOUR", "HORAIRE", "MATIÈRE", "PROF", "SALLE"];
  const colRatios = [0.15, 0.19, 0.32, 0.2, 0.14];

  const weekLabel = `Semaine du ${format(weekStart, "dd/MM/yyyy")} au ${format(
    weekEnd,
    "dd/MM/yyyy",
  )}`;

  // Les 5 jours ouvrés de la semaine (Lundi -> Vendredi)
  const weekdays = WEEKDAY_NAMES.map((name, idx) => {
    const date = addDays(weekStart, idx);
    return {
      name,
      dayKey: formatDateKey(date),
    };
  });

  pages.forEach((page, pageIndex) => {
    if (pageIndex > 0) {
      doc.addPage();
    }

    // Contour extérieur complet de la page
    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.45);
    doc.rect(frameMargin, frameMargin, frameWidth, frameHeight);

    const levelSuffix =
      page.levelPageCount > 1
        ? ` (${page.levelPageIndex}/${page.levelPageCount})`
        : "";

    // En-tête de la page dans le contour
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `Emploi du temps hebdomadaire — Niveau ${page.niveau}${levelSuffix}`,
      gridStartX,
      frameMargin + 6.5,
    );

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(weekLabel, gridStartX, frameMargin + 11.5);

    // Ligne de séparation sous l'en-tête
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.line(
      frameMargin,
      frameMargin + 14.5,
      frameMargin + frameWidth,
      frameMargin + 14.5,
    );

    // Rendu de jusqu'à 4 grilles (2x2) sur la page courante pour ce niveau
    page.grids.forEach((grid, slotIndex) => {
      const colIndex = slotIndex % cols;
      const rowIndex = Math.floor(slotIndex / cols);

      const startX = gridStartX + colIndex * (cellWidth + gapX);
      const startY = gridStartY + rowIndex * (cellHeight + gapY);

      // Fond blanc de la grille
      doc.setFillColor(255, 255, 255);
      doc.rect(startX, startY, cellWidth, cellHeight, "F");

      // En-tête de la grille (Mention · Niveau)
      const titleBarHeight = 7.8;
      doc.setFillColor(15, 23, 42);
      doc.rect(startX, startY, cellWidth, titleBarHeight, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(255, 255, 255);
      doc.text(`${grid.mention} · ${grid.niveau}`, startX + 3.5, startY + 5.3);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(203, 213, 225);
      doc.text(
        `${grid.courses.length} séance${grid.courses.length > 1 ? "s" : ""}`,
        startX + cellWidth - 3.5,
        startY + 5.2,
        { align: "right" },
      );

      // En-tête des colonnes du tableau
      const tableHeaderY = startY + titleBarHeight;
      const tableHeaderHeight = 6.5;
      doc.setFillColor(241, 245, 249);
      doc.rect(startX, tableHeaderY, cellWidth, tableHeaderHeight, "F");
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.line(
        startX,
        tableHeaderY + tableHeaderHeight,
        startX + cellWidth,
        tableHeaderY + tableHeaderHeight,
      );

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.2);
      doc.setTextColor(51, 65, 85);

      let colX = startX + 2.5;
      colonnes.forEach((colName, i) => {
        const colW = cellWidth * colRatios[i];
        doc.text(colName, colX, tableHeaderY + 4.4, {
          maxWidth: colW - 2.5,
        });
        colX += colW;
      });

      // Zone du corps du tableau : toujours Lundi -> Vendredi
      const bodyStartY = tableHeaderY + tableHeaderHeight;
      const bodyAvailableHeight = startY + cellHeight - bodyStartY;

      // Regrouper les séances disponibles par jour (Lundi..Vendredi)
      const daySlots = weekdays.map((day) => {
        const dayCourses = grid.courses.filter(
          (ev) => formatDateKey(ev.start) === day.dayKey,
        );
        return {
          ...day,
          courses: dayCourses,
        };
      });

      // Calculer les hauteurs de ligne pour occuper proprement tout l'espace sans déborder
      const renderRows = [];
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);

      daySlots.forEach((slot) => {
        if (slot.courses.length === 0) {
          // Jour sans cours : on garde la ligne du jour mais on laisse les autres colonnes vides
          renderRows.push({
            dayLabel: slot.name,
            showDayLabel: true,
            isDayStart: true,
            course: null,
            subjectLines: [],
            teacherLines: [],
            weight: 1,
          });
        } else {
          slot.courses.forEach((ev, idxInDay) => {
            const showType = ev.type === "Examen" || ev.type === "Partiel";
            const subjectLines = doc
              .splitTextToSize(ev.title || "", cellWidth * colRatios[2] - 3)
              .slice(0, showType ? 1 : 2);
            const teacherLines = doc
              .splitTextToSize(
                `${ev.prenomEns} ${ev.nomEns}`.trim(),
                cellWidth * colRatios[3] - 3,
              )
              .slice(0, 2);

            const hasTwoLines =
              subjectLines.length > 1 ||
              teacherLines.length > 1 ||
              showType;

            renderRows.push({
              dayLabel: slot.name,
              showDayLabel: idxInDay === 0,
              isDayStart: idxInDay === 0,
              course: ev,
              subjectLines,
              teacherLines,
              showType,
              weight: hasTwoLines ? 1.35 : 1,
            });
          });
        }
      });

      const totalWeight = renderRows.reduce((sum, r) => sum + r.weight, 0) || 1;
      const unitHeight = bodyAvailableHeight / totalWeight;

      let currentY = bodyStartY;

      renderRows.forEach((row, rowIdx) => {
        const rowHeight = row.weight * unitHeight;

        // Alternance discrète uniquement sur les lignes contenant un cours ou par jour
        if (row.course && rowIdx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(startX + 0.2, currentY, cellWidth - 0.4, rowHeight, "F");
        }

        // Ligne de séparation entre jours (plus visible) et entre séances d'un même jour (fine)
        if (rowIdx > 0) {
          doc.setDrawColor(
            row.isDayStart ? 203 : 226,
            row.isDayStart ? 213 : 232,
            row.isDayStart ? 225 : 240,
          );
          doc.setLineWidth(row.isDayStart ? 0.28 : 0.15);
          doc.line(startX, currentY, startX + cellWidth, currentY);
        }

        const textBaselineY =
          row.subjectLines.length > 1 || row.teacherLines.length > 1
            ? currentY + Math.min(5.2, rowHeight * 0.42)
            : currentY + rowHeight / 2 + 1.2;

        let xCursor = startX + 2.5;

        // Col 0 : JOUR (Lundi - Vendredi)
        if (row.showDayLabel) {
          doc.setFont("helvetica", "bold");
          doc.setFontSize(7.5);
          doc.setTextColor(
            row.course ? 15 : 100,
            row.course ? 23 : 116,
            row.course ? 42 : 139,
          );
          doc.text(row.dayLabel, xCursor, textBaselineY);
        }
        xCursor += cellWidth * colRatios[0];

        // Colonnes Horaire, Matière, Prof, Salle : remplies uniquement si un cours existe ce jour
        if (row.course) {
          const start = new Date(row.course.start);
          const end = new Date(row.course.end);
          const timeText = `${format(start, "HH:mm")}–${format(end, "HH:mm")}`;
          const roomText = row.course.salle || "—";

          // Col 1 : HORAIRE
          doc.setFont("helvetica", "normal");
          doc.setFontSize(7.4);
          doc.setTextColor(51, 65, 85);
          doc.text(timeText, xCursor, textBaselineY);
          xCursor += cellWidth * colRatios[1];

          // Col 2 : MATIÈRE (type Examen/Partiel affiché avant le nom)
          let matX = xCursor;
          if (row.showType) {
            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.8);
            doc.setTextColor(154, 102, 0);
            const typeLabel = row.course.type;
            doc.text(typeLabel, matX, textBaselineY);
            matX += doc.getTextWidth(typeLabel) + 1.5;
          }
          doc.setFont("helvetica", "bold");
          doc.setFontSize(7.5);
          doc.setTextColor(15, 23, 42);
          doc.text(row.subjectLines, matX, textBaselineY);
          xCursor += cellWidth * colRatios[2];

          // Col 3 : PROF
          doc.setFont("helvetica", "normal");
          doc.setFontSize(7.4);
          doc.setTextColor(71, 85, 105);
          doc.text(row.teacherLines, xCursor, textBaselineY);
          xCursor += cellWidth * colRatios[3];

          // Col 4 : SALLE
          doc.setFont("helvetica", "bold");
          doc.setFontSize(7.4);
          doc.setTextColor(30, 64, 175);
          doc.text(roomText, xCursor, textBaselineY, {
            maxWidth: cellWidth * colRatios[4] - 2.5,
          });
        }

        currentY += rowHeight;
      });

      // Séparateurs verticaux entre colonnes sur toute la hauteur du tableau
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      let sepX = startX;
      for (let i = 0; i < colRatios.length - 1; i++) {
        sepX += cellWidth * colRatios[i];
        doc.line(sepX, tableHeaderY, sepX, startY + cellHeight);
      }

      // Contour net de chaque grille
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.35);
      doc.rect(startX, startY, cellWidth, cellHeight);
    });
  });

  const fileName = `Emploi_du_temps_${formatDateKey(weekStart)}_${formatDateKey(
    weekEnd,
  )}.pdf`;
  doc.save(fileName);

  const gridCount = pages.reduce((sum, p) => sum + p.grids.length, 0);
  const totalCourses = pages.reduce(
    (sum, p) => sum + p.grids.reduce((s, g) => s + g.courses.length, 0),
    0,
  );

  return {
    gridCount,
    pageCount: pages.length,
    courseCount: totalCourses,
    fileName,
  };
}

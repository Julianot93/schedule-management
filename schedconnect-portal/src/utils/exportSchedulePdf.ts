import { jsPDF } from 'jspdf';
import type {
  CourseSession,
  CourseType,
  DayKey,
  PortalData,
  RoleMode,
} from '../types/portal.ts';

const DAYS_ORDER: DayKey[] = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
];

export interface ExportSchedulePdfOptions {
  data: PortalData;
  roleMode: RoleMode;
  weekId: string;
  mentionId: string;
  levelId: string;
  teacherId: string;
  selectedType?: 'ALL' | CourseType;
  selectedRoomId?: string;
  searchQuery?: string;
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => Number(n));
  return (h || 0) * 60 + (m || 0);
}

function computeTotalHours(sessions: CourseSession[]): string {
  const totalMinutes = sessions.reduce(
    (acc, s) => acc + Math.max(0, parseMinutes(s.endTime) - parseMinutes(s.startTime)),
    0
  );
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours}h${String(mins).padStart(2, '0')}` : `${hours}h`;
}

/**
 * Normalise les caractères hors WinAnsiEncoding (apostrophes courbes, ligatures œ)
 * pour garantir un rendu irréprochable avec la police standard PDF.
 */
function pdfText(value: string): string {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D\u00AB\u00BB]/g, '"')
    .replace(/\u2013|\u2014/g, '-')
    .replace(/\u0153/g, 'oe')
    .replace(/\u0152/g, 'OE')
    .replace(/\u2026/g, '...');
}

function slugifyFilename(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function exportSchedulePdf({
  data,
  roleMode,
  weekId,
  mentionId,
  levelId,
  teacherId,
  selectedType = 'ALL',
  selectedRoomId = 'ALL',
  searchQuery = '',
}: ExportSchedulePdfOptions): string {
  const teachersById = new Map(data.teachers.map((t) => [t.id, t]));
  const roomsById = new Map(data.rooms.map((r) => [r.id, r]));
  const mentionsById = new Map(data.mentions.map((m) => [m.id, m]));
  const levelsById = new Map(data.levels.map((l) => [l.id, l]));

  const week = data.weeks.find((w) => w.id === weekId) ?? data.weeks[0];
  const mention = mentionsById.get(mentionId);
  const level = levelsById.get(levelId);
  const teacher = teachersById.get(teacherId);
  const activeRoom = selectedRoomId !== 'ALL' ? roomsById.get(selectedRoomId) : undefined;

  const q = searchQuery.trim().toLowerCase();
  const filteredSessions = data.sessions
    .filter((s) => {
      if (s.weekId !== weekId) return false;
      if (roleMode === 'student') {
        if (s.mentionId !== mentionId) return false;
        if (s.levelId !== levelId) return false;
      } else {
        if (s.teacherId !== teacherId) return false;
      }
      if (selectedType !== 'ALL' && s.type !== selectedType) return false;
      if (selectedRoomId !== 'ALL' && s.roomId !== selectedRoomId) return false;
      if (q) {
        const teacherName = teachersById.get(s.teacherId)?.name.toLowerCase() ?? '';
        const roomName = roomsById.get(s.roomId)?.name.toLowerCase() ?? '';
        const match =
          s.title.toLowerCase().includes(q) ||
          s.courseCode.toLowerCase().includes(q) ||
          teacherName.includes(q) ||
          roomName.includes(q);
        if (!match) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const dayDiff = DAYS_ORDER.indexOf(a.day) - DAYS_ORDER.indexOf(b.day);
      if (dayDiff !== 0) return dayDiff;
      return parseMinutes(a.startTime) - parseMinutes(b.startTime);
    });

  const sessionsByDay = new Map<DayKey, CourseSession[]>();
  for (const day of DAYS_ORDER) sessionsByDay.set(day, []);
  for (const s of filteredSessions) {
    sessionsByDay.get(s.day)?.push(s);
  }

  const totalHoursLabel = computeTotalHours(filteredSessions);

  // Format A4 Paysage : 297mm x 210mm
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 297;
  const pageHeight = 210;
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;

  const drawHeaderAndFooter = (pageNum: number) => {
    // Bandeau supérieur bleu nuit IFT (#19256c)
    doc.setFillColor(25, 37, 108);
    doc.rect(0, 0, pageWidth, 27, 'F');

    // Liseré doré IFT (#dea400)
    doc.setFillColor(222, 164, 0);
    doc.rect(0, 27, pageWidth, 1.4, 'F');

    // Kicker institutionnel
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(222, 164, 0);
    doc.text(
      pdfText(
        `${data.institutionName.toUpperCase()}  ·  ${data.academicYear.toUpperCase()}  ·  ${data.semesterLabel.toUpperCase()}`
      ),
      margin,
      8
    );

    // Titre principal
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(255, 255, 255);
    const mainTitle =
      roleMode === 'student'
        ? `Emploi du temps - ${mention?.name ?? mentionId} (${level?.code ?? levelId})`
        : `Planning Enseignant - ${teacher?.name ?? teacherId}`;
    doc.text(pdfText(mainTitle), margin, 16.5);

    // Accréditations officielles
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(226, 232, 240);
    doc.text(
      pdfText(
        `${data.institutionInfo.habilitation}  ·  ${data.institutionInfo.equivalenceFop}`
      ),
      margin,
      23
    );

    // Colonne droite : Période et statistiques
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(222, 164, 0);
    doc.text(pdfText(week?.label ?? ''), pageWidth - margin, 9, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(255, 255, 255);
    doc.text(pdfText(week?.dateRange ?? ''), pageWidth - margin, 16, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(226, 232, 240);
    const countLabel = `${filteredSessions.length} seance${filteredSessions.length > 1 ? 's' : ''} (${totalHoursLabel})`;
    doc.text(
      pdfText(`${week?.versionNumber ?? ''}  ·  ${countLabel}`),
      pageWidth - margin,
      23,
      { align: 'right' }
    );

    // Pied de page institutionnel
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      pdfText(
        `${data.institutionInfo.addressLabel}  ·  Tel. : ${data.institutionInfo.phone}`
      ),
      margin,
      pageHeight - 5.2
    );

    const todayLabel = new Date().toLocaleDateString('fr-FR');
    const pageSuffix = pageNum > 1 ? `  ·  Page ${pageNum}` : '';
    doc.text(
      pdfText(`Genere via SchedConnect le ${todayLabel}${pageSuffix}`),
      pageWidth - margin,
      pageHeight - 5.2,
      { align: 'right' }
    );
  };

  drawHeaderAndFooter(1);

  // Bandeau d'information / filtres actifs sous l'en-tête
  let gridTopY = 32;
  const activeFilterParts: string[] = [];
  if (selectedType !== 'ALL') activeFilterParts.push(`Type : ${selectedType}`);
  if (activeRoom) activeFilterParts.push(`Salle : ${activeRoom.name}`);
  if (q) activeFilterParts.push(`Recherche : "${searchQuery.trim()}"`);

  doc.setFillColor(245, 247, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, gridTopY, contentWidth, 9, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(25, 37, 108);
  const notePrefix = 'Note d\'edition : ';
  doc.text(notePrefix, margin + 3, gridTopY + 5.7);

  const prefixWidth = doc.getTextWidth(notePrefix);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  const summaryText =
    activeFilterParts.length > 0
      ? `${week?.changeSummary ?? ''}  |  Filtres : ${activeFilterParts.join(', ')}`
      : week?.changeSummary ?? '';
  const clippedSummary = doc.splitTextToSize(
    pdfText(summaryText),
    contentWidth - prefixWidth - 8
  )[0] as string;
  doc.text(clippedSummary, margin + 3 + prefixWidth, gridTopY + 5.7);

  gridTopY += 12.5;

  // Grille des 6 jours (Lundi -> Samedi)
  const colGap = 3;
  const colWidth = (contentWidth - colGap * (DAYS_ORDER.length - 1)) / DAYS_ORDER.length;
  const gridBottomLimit = pageHeight - 14;
  const maxColHeight = gridBottomLimit - gridTopY;

  // Dessine les 6 colonnes de fond et en-têtes de jour
  const drawDayColumnFrame = (day: DayKey, colIdx: number, topY: number, height: number) => {
    const x = margin + colIdx * (colWidth + colGap);
    const daySessions = sessionsByDay.get(day) ?? [];
    const dayHours = computeTotalHours(daySessions);

    // Fond de colonne
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.35);
    doc.roundedRect(x, topY, colWidth, height, 2, 2, 'FD');

    // En-tête de colonne blanc avec bordure inférieure
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(x, topY, colWidth, 9, 2, 2, 'F');
    doc.rect(x, topY + 5, colWidth, 4, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.line(x, topY + 9, x + colWidth, topY + 9);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(25, 37, 108);
    doc.text(pdfText(day), x + 2.5, topY + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    const badge = daySessions.length > 0 ? `${daySessions.length} · ${dayHours}` : '0';
    doc.text(pdfText(badge), x + colWidth - 2.5, topY + 6, { align: 'right' });

    return { x, startY: topY + 11.5 };
  };

  if (filteredSessions.length === 0) {
    // Affiche un cadre vide explicite
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, gridTopY, contentWidth, 45, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(25, 37, 108);
    doc.text(
      pdfText('Aucune seance programmee pour cette selection.'),
      pageWidth / 2,
      gridTopY + 20,
      { align: 'center' }
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(
      pdfText('Consultez une autre semaine, mention ou reinitialisez les filtres sur SchedConnect.'),
      pageWidth / 2,
      gridTopY + 28,
      { align: 'center' }
    );
  } else {
    // Mesure et dessine chaque colonne jour par jour (avec gestion de page 2 si nécessaire)
    const remainingByDay = new Map<DayKey, CourseSession[]>();
    for (const day of DAYS_ORDER) {
      remainingByDay.set(day, [...(sessionsByDay.get(day) ?? [])]);
    }

    let pageNumber = 1;
    let currentTopY = gridTopY;
    let currentMaxHeight = maxColHeight;

    while (pageNumber <= 3) {
      let hasOverflow = false;

      DAYS_ORDER.forEach((day, colIdx) => {
        const queue = remainingByDay.get(day) ?? [];
        const { x, startY } = drawDayColumnFrame(day, colIdx, currentTopY, currentMaxHeight);

        if (queue.length === 0 && pageNumber === 1) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8);
          doc.setTextColor(148, 163, 184);
          doc.text('Libre', x + colWidth / 2, startY + 14, { align: 'center' });
          return;
        }

        let cursorY = startY;
        const innerPad = 2;
        const cardWidth = colWidth - innerPad * 2;
        const textMaxWidth = cardWidth - 4;

        while (queue.length > 0) {
          const session = queue[0];
          const roomObj = roomsById.get(session.roomId);
          const teacherObj = teachersById.get(session.teacherId);
          const mentionObj = mentionsById.get(session.mentionId);

          const isEvaluation = session.type === 'Examen' || session.status === 'Évaluation';
          const isAlert =
            isEvaluation ||
            session.status === 'Salle modifiée' ||
            session.status === 'Rattrapage';

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.8);
          const titleLines = doc.splitTextToSize(pdfText(session.title), textMaxWidth) as string[];

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7);
          const roomLines = doc.splitTextToSize(
            pdfText(`Salle : ${roomObj?.name ?? session.roomId}`),
            textMaxWidth
          ) as string[];

          const secondaryLineText =
            roleMode === 'student'
              ? teacherObj?.name ?? session.teacherId
              : `${mentionObj?.shortName ?? session.mentionId} · ${session.levelId}${
                  session.groupLabel ? ` (${session.groupLabel})` : ''
                }`;
          const personLines = doc.splitTextToSize(
            pdfText(secondaryLineText),
            textMaxWidth
          ) as string[];

          const titleHeight = titleLines.length * 3.3;
          const metaHeight = (roomLines.length + personLines.length) * 3.0;
          const statusHeight = isAlert ? 4.5 : 0;
          const cardHeight = 7.5 + titleHeight + 1.5 + metaHeight + statusHeight + 2;

          if (cursorY + cardHeight > currentTopY + currentMaxHeight - 2) {
            hasOverflow = true;
            break;
          }

          queue.shift();
          const cardX = x + innerPad;

          // Fond & bordure de carte séance
          if (isEvaluation) {
            doc.setFillColor(255, 251, 235);
            doc.setDrawColor(222, 164, 0);
          } else {
            doc.setFillColor(255, 255, 255);
            doc.setDrawColor(226, 232, 240);
          }
          doc.setLineWidth(0.35);
          doc.roundedRect(cardX, cursorY, cardWidth, cardHeight, 1.5, 1.5, 'FD');

          // Ligne horaire + code
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7);
          doc.setTextColor(154, 111, 0);
          doc.text(`${session.startTime}-${session.endTime}`, cardX + 2, cursorY + 4.3);

          doc.setTextColor(25, 37, 108);
          doc.text(
            pdfText(`${session.type} · ${session.courseCode}`),
            cardX + cardWidth - 2,
            cursorY + 4.3,
            { align: 'right' }
          );

          // Titre du cours
          let lineY = cursorY + 8.3;
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.8);
          doc.setTextColor(25, 37, 108);
          titleLines.forEach((line) => {
            doc.text(line, cardX + 2, lineY);
            lineY += 3.3;
          });

          lineY += 0.7;
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7);
          doc.setTextColor(71, 85, 105);
          roomLines.forEach((line) => {
            doc.text(line, cardX + 2, lineY);
            lineY += 3.0;
          });
          personLines.forEach((line) => {
            doc.text(line, cardX + 2, lineY);
            lineY += 3.0;
          });

          if (isAlert) {
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.2);
            doc.line(cardX + 2, lineY - 0.5, cardX + cardWidth - 2, lineY - 0.5);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.8);
            doc.setTextColor(154, 111, 0);
            doc.text(pdfText(session.status), cardX + 2, lineY + 2.7);
          }

          cursorY += cardHeight + 2.2;
        }
      });

      if (!hasOverflow) break;

      pageNumber += 1;
      doc.addPage('a4', 'landscape');
      drawHeaderAndFooter(pageNumber);
      currentTopY = 32;
      currentMaxHeight = gridBottomLimit - currentTopY;
    }
  }

  const filePrefix =
    roleMode === 'student'
      ? `Emploi_du_temps_IFT_${slugifyFilename(mention?.shortName ?? mentionId)}_${slugifyFilename(level?.code ?? levelId)}`
      : `Planning_IFT_${slugifyFilename(teacher?.name ?? teacherId)}`;
  const weekSlug = slugifyFilename(week?.versionNumber || week?.label || weekId);
  const filename = `${filePrefix}_${weekSlug}.pdf`;

  doc.save(filename);
  return filename;
}

export function formatDate(dateString, options = {}) {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      ...options,
    });
  } catch {
    return dateString;
  }
}

export function formatTime(timeString) {
  try {
    const [hours, minutes] = timeString.split(":");
    return `${hours}:${minutes}`;
  } catch {
    return timeString;
  }
}

export function formatDateTime(dateString) {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateString;
  }
}

export function getDayName(dateString) {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleDateString("fr-FR", { weekday: "long" });
  } catch {
    return "";
  }
}

export function getShortDayName(dateString) {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleDateString("fr-FR", { weekday: "short" });
  } catch {
    return "";
  }
}

export function isToday(dateString) {
  try {
    const date = new Date(dateString);
    const today = new Date();
    return date.toDateString() === today.toDateString();
  } catch {
    return false;
  }
}

export function isPast(dateString) {
  try {
    const date = new Date(dateString);
    const now = new Date();
    return date < now;
  } catch {
    return false;
  }
}

export function truncate(text, length) {
  if (text.length <= length) return text;
  return text.slice(0, length).trim() + "...";
}

export function getInitials(nom, prenom) {
  return `${nom.charAt(0)}${prenom.charAt(0)}`.toUpperCase();
}

export function getSessionStatusColor(status) {
  switch (status?.toLowerCase()) {
    case "confirmé":
      return "bg-emerald-100 text-emerald-700";
    case "annulé":
      return "bg-red-100 text-red-700";
    case "terminé":
    case "accompli":
      return "bg-slate-100 text-slate-700";
    case "salle modifiée":
      return "bg-amber-100 text-amber-700";
    case "rattrapage":
      return "bg-blue-100 text-blue-700";
    case "évaluation":
      return "bg-purple-100 text-purple-700";
    default:
      return "bg-primary-100 text-primary-700";
  }
}

export function getMessageStatusColor(status) {
  switch (status) {
    case "unread":
      return "bg-blue-100 text-blue-700";
    case "read":
      return "bg-emerald-100 text-emerald-700";
    case "processed":
      return "bg-slate-100 text-slate-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

export function getWeekRange(weekString) {
  try {
    const [year, week] = weekString.split("-W");
    if (!year || !week) return null;

    const yearNum = parseInt(year, 10);
    const weekNum = parseInt(week, 10);

    const jan1 = new Date(yearNum, 0, 1);
    const dayOfWeek = jan1.getDay();

    const firstMonday = new Date(jan1);
    if (dayOfWeek <= 4) {
      firstMonday.setDate(jan1.getDate() - dayOfWeek + 1);
    } else {
      firstMonday.setDate(jan1.getDate() - dayOfWeek + 8);
    }

    const targetMonday = new Date(firstMonday);
    targetMonday.setDate(firstMonday.getDate() + (weekNum - 1) * 7);

    const targetSunday = new Date(targetMonday);
    targetSunday.setDate(targetMonday.getDate() + 6);

    return { start: targetMonday, end: targetSunday };
  } catch {
    return null;
  }
}

export function formatWeekRange(weekString) {
  const range = getWeekRange(weekString);
  if (!range) return weekString;

  return `${range.start.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })} - ${range.end.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })}`;
}
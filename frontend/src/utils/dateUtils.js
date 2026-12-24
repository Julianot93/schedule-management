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
    // Format BDD : "2026-12-14_2026-12-20" (lundi_dimanche)
    const [startStr, endStr] = String(weekString).split("_");
    const parse = (s) => {
      const [y, m, d] = String(s || "").split("-").map(Number);
      return y && m && d ? new Date(y, m - 1, d) : null;
    };
    const start = parse(startStr);
    if (!start) return null;
    const end = parse(endStr) || new Date(start);
    if (!parse(endStr)) end.setDate(start.getDate() + 6);
    return { start, end };
  } catch {
    return null;
  }
}

export function formatWeekRange(weekString) {
  const range = getWeekRange(weekString);
  if (!range) return weekString;

  return `${range.start.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })} - ${range.end.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })}`;
}
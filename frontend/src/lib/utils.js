export function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

export function formatDate(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatTime(timeString) {
  if (!timeString) return "";
  return timeString.substring(0, 5);
}

export function formatDateTime(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getDayName(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  const days = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
  return days[date.getDay()];
}

export function isToday(dateString) {
  if (!dateString) return false;
  const today = new Date();
  const date = new Date(dateString);
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
}

export function getSessionStatusColor(status) {
  switch (status) {
    case "Confirmé":
      return "bg-emerald-100 text-emerald-600";
    case "Annulé":
      return "bg-red-100 text-red-600";
    case "Terminé":
      return "bg-slate-100 text-slate-600";
    case "Salle modifiée":
      return "bg-amber-100 text-amber-600";
    default:
      return "bg-primary-100 text-primary-600";
  }
}

export function getWeekRange(weekString) {
  if (!weekString) return "";
  const [year, week] = weekString.split("-W").map(Number);
  const firstDayOfYear = new Date(year, 0, 1);
  const daysOffset = (week - 1) * 7;
  const monday = new Date(firstDayOfYear);
  monday.setDate(firstDayOfYear.getDate() + daysOffset - firstDayOfYear.getDay() + 1);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return `${monday.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })} - ${sunday.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })}`;
}

export function formatWeekRange(weekString) {
  return getWeekRange(weekString);
}

export function truncate(str, length) {
  if (!str) return "";
  if (str.length <= length) return str;
  return str.substring(0, length) + "...";
}

export function getInitials(nom, prenom) {
  return `${prenom?.charAt(0) || ""}${nom?.charAt(0) || ""}`.toUpperCase();
}
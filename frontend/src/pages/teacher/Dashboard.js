import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Clock,
  MessageSquare,
  AlertTriangle,
  CheckCircle,
  XCircle,
  ArrowRight,
  Bell,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import api from "../../hooks/api";
import { cn, formatDate, formatTime, getDayName, isToday, getSessionStatusColor, getWeekRange, formatWeekRange, formatDateTime } from "../../lib/utils";

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    coursCetteSemaine: 0,
    coursAVenir: 0,
    messagesNonLus: 0,
    annoncesNonLues: 0,
    demandesEnAttente: 0,
  });
  const [upcomingSessions, setUpcomingSessions] = useState([]);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      setError("");

      const [scheduleResponse, notificationsResponse, messagesResponse] = await Promise.all([
        api.get("/edt/teacher/my-schedule"),
        api.get("/notifications"),
        api.get("/messages/enseignant/me"),
      ]);

      const sessions = scheduleResponse.data || [];
      const notifications = notificationsResponse.data || [];
      const messages = messagesResponse.data || [];

      const now = new Date();
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - now.getDay() + 1);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);

      const thisWeekSessions = sessions.filter((s) => {
        const sessionDate = new Date(s.jour);
        return sessionDate >= weekStart && sessionDate <= weekEnd;
      });

      const upcomingSessionsFiltered = sessions
        .filter((s) => new Date(s.jour) >= now && s.status !== "Annulé")
        .sort((a, b) => new Date(a.jour).getTime() - new Date(b.jour).getTime())
        .slice(0, 5);

      const unreadNotifications = notifications.filter((n) => !n.estLu);
      const unreadMessages = messages.filter((m) => m.statusMes === "unread");

      setStats({
        coursCetteSemaine: thisWeekSessions.length,
        coursAVenir: upcomingSessionsFiltered.length,
        messagesNonLus: unreadMessages.length,
        annoncesNonLues: unreadNotifications.length,
        demandesEnAttente: messages.filter((m) => m.type === "cancellation" && m.statusMes !== "processed").length,
      });

      setUpcomingSessions(upcomingSessionsFiltered);
      setRecentNotifications(notifications.slice(0, 5));
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors du chargement du tableau de bord");
    } finally {
      setIsLoading(false);
    }
  };

  const statCards = [
    {
      title: "Cours cette semaine",
      value: stats.coursCetteSemaine,
      icon: Calendar,
      color: "bg-blue-100 text-blue-600",
      link: "/teacher/schedule",
    },
    {
      title: "Cours à venir",
      value: stats.coursAVenir,
      icon: Clock,
      color: "bg-emerald-100 text-emerald-600",
      link: "/teacher/schedule",
    },
    {
      title: "Messages non lus",
      value: stats.messagesNonLus,
      icon: MessageSquare,
      color: "bg-purple-100 text-purple-600",
      link: "/teacher/messages",
    },
    {
      title: "Demandes en attente",
      value: stats.demandesEnAttente,
      icon: AlertTriangle,
      color: "bg-amber-100 text-amber-600",
      link: "/teacher/cancellations",
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Bonjour, {user?.prenom} {user?.nom}
          </h1>
          <p className="text-slate-500 mt-1">Voici un aperçu de votre activité cette semaine</p>
        </div>
        <div className="flex gap-2">
          <Link to="/teacher/schedule" className="btn-secondary">
            Voir l'emploi du temps
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <Link key={stat.title} to={stat.link} className="card-hover p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{stat.title}</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">{stat.value}</p>
              </div>
              <div className={cn("p-3 rounded-xl", stat.color)}>
                <stat.icon className="w-6 h-6" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="card">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Prochains cours</h2>
              <Link to="/teacher/schedule" className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                Voir tout
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {upcomingSessions.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500">Aucun cours à venir</p>
                </div>
              ) : (
                upcomingSessions.map((session) => (
                  <Link
                    key={session.numEd}
                    to={`/teacher/schedule/${session.numEd}`}
                    className="p-4 hover:bg-slate-50 transition-colors flex items-center gap-4"
                  >
                    <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", getSessionStatusColor(session.status))}>
                      {session.status === "Annulé" ? (
                        <XCircle className="w-6 h-6 text-white" />
                      ) : session.status === "Terminé" ? (
                        <CheckCircle className="w-6 h-6 text-white" />
                      ) : (
                        <Calendar className="w-6 h-6 text-white" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 truncate">{session.nomMatiere}</p>
                      <p className="text-sm text-slate-500 truncate">{session.mention} - {session.niveau}</p>
                      <div className="flex flex-wrap gap-3 mt-1 text-xs text-slate-400">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatTime(session.hDeb)} - {formatTime(session.hFin)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Bell className="w-3 h-3" />
                          {session.nomSalle}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-slate-900">{formatDate(session.jour)}</p>
                      <p className="text-xs text-slate-500">{getDayName(session.jour)}</p>
                      {isToday(session.jour) && (
                        <span className="inline-block mt-1 px-2 py-0.5 text-xs font-medium bg-primary-100 text-primary-700 rounded-full">
                          Aujourd'hui
                        </span>
                      )}
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Notifications récentes</h2>
              <Link to="/teacher/notifications" className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                Voir tout
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {recentNotifications.length === 0 ? (
                <div className="p-6 text-center text-slate-500">
                  <Bell className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm">Aucune notification</p>
                </div>
              ) : (
                recentNotifications.map((notif) => (
                  <div key={notif.idNotification} className={cn("p-4", notif.estLu ? "" : "bg-blue-50")}>
                    <div className="flex gap-3">
                      <div className={cn("w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0", notif.estLu ? "bg-slate-100 text-slate-400" : "bg-primary-100 text-primary-600")}>
                        <Bell className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={cn("text-sm font-medium", notif.estLu ? "text-slate-700" : "text-slate-900")}>
                          {notif.titre}
                        </p>
                        <p className="text-xs text-slate-500 truncate mt-0.5">{notif.contenu}</p>
                        <p className="text-xs text-slate-400 mt-1">{formatDateTime(notif.dateCreation)}</p>
                      </div>
                      {!notif.estLu && (
                        <span className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0 mt-2" />
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card">
            <div className="p-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Actions rapides</h2>
            </div>
            <div className="p-4 space-y-3">
              <Link to="/teacher/availability" className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:border-primary-300 hover:bg-primary-50 transition-colors">
                <div className="p-2 rounded-lg bg-emerald-100 text-emerald-600">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-medium text-slate-900">Gérer mes disponibilités</p>
                  <p className="text-xs text-slate-500">Déclarer mes créneaux libres</p>
                </div>
              </Link>
              <Link to="/teacher/messages" className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:border-primary-300 hover:bg-primary-50 transition-colors">
                <div className="p-2 rounded-lg bg-purple-100 text-purple-600">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-medium text-slate-900">Nouveau message</p>
                  <p className="text-xs text-slate-500">Contacter l'administration</p>
                </div>
              </Link>
              <Link to="/teacher/cancellations" className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:border-primary-300 hover:bg-primary-50 transition-colors">
                <div className="p-2 rounded-lg bg-amber-100 text-amber-600">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-medium text-slate-900">Demander une annulation</p>
                  <p className="text-xs text-slate-500">Signaler un empêchement</p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
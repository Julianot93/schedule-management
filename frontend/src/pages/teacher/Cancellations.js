import { useEffect, useState } from "react";
import {
  Plus,
  AlertTriangle,
  AlertCircle,
  Clock,
  Calendar,
  XCircle,
  CheckCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Edit,
  Trash2,
  FileText,
  Eye,
  MapPin,
  X,
} from "lucide-react";
import teacherApi from "../../hooks/teacherApi";
import { formatDate, formatTime, formatDateTime, getDayName } from "../../utils/dateUtils";

export default function Cancellations() {
  const [requests, setRequests] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingRequest, setEditingRequest] = useState(null);
  const [formData, setFormData] = useState({
    numEd: "",
    motif: "",
    dateDemande: new Date().toISOString().split("T")[0],
  });
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewDetail, setViewDetail] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError("");
      const [requestsData, sessionsData] = await Promise.all([
        teacherApi.cancellations.getMyRequests(),
        teacherApi.schedule.getMySchedule(),
      ]);
      setRequests(requestsData || []);
      setSessions(sessionsData || []);
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors du chargement des données");
    } finally {
      setIsLoading(false);
    }
  };

  const openCreateForm = () => {
    setEditingRequest(null);
    setFormData({
      numEd: "",
      motif: "",
      dateDemande: new Date().toISOString().split("T")[0],
    });
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (request) => {
    if (request.status !== "En attente") {
      setError("Seules les demandes en attente peuvent être modifiées");
      return;
    }
    setEditingRequest(request);
    setFormData({
      numEd: request.numEd,
      motif: request.motif,
      dateDemande: request.dateDemande,
    });
    setFormError("");
    setShowForm(true);
  };

  const openViewDetail = (request) => {
    setViewDetail(request);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingRequest(null);
    setFormError("");
  };

  const closeViewDetail = () => {
    setViewDetail(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!formData.numEd || !formData.motif) {
      setFormError("Veuillez remplir tous les champs obligatoires");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingRequest) {
        await teacherApi.cancellations.update(editingRequest.idDemande, formData);
      } else {
        await teacherApi.cancellations.create(formData);
      }
      closeForm();
      await loadData();
    } catch (err) {
      setFormError(err.response?.data?.message || "Erreur lors de l'enregistrement");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer cette demande d'annulation ?")) return;
    try {
      await teacherApi.cancellations.delete(id);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la suppression");
    }
  };

  const pendingCount = requests.filter((r) => r.status === "En attente").length;
  const approvedCount = requests.filter((r) => r.status === "Approuvée").length;
  const rejectedCount = requests.filter((r) => r.status === "Rejetée").length;

  const getStatusColor = (status) => {
    switch (status) {
      case "En attente":
        return "bg-amber-100 text-amber-600";
      case "Approuvée":
        return "bg-emerald-100 text-emerald-600";
      case "Rejetée":
        return "bg-red-100 text-red-600";
      default:
        return "bg-slate-100 text-slate-600";
    }
  };

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case "En attente":
        return "bg-amber-100 text-amber-700";
      case "Approuvée":
        return "bg-emerald-100 text-emerald-700";
      case "Rejetée":
        return "bg-red-100 text-red-700";
      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "En attente":
        return <Clock className="w-6 h-6" />;
      case "Approuvée":
        return <CheckCircle className="w-6 h-6" />;
      case "Rejetée":
        return <XCircle className="w-6 h-6" />;
      default:
        return <AlertTriangle className="w-6 h-6" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Demandes d'annulation</h1>
          <p className="text-slate-500 mt-1">
            Signalez vos empêchements et suivez le statut de vos demandes
          </p>
        </div>
        <button onClick={openCreateForm} className="btn-primary">
          <Plus className="w-4 h-4 mr-1" />
          Nouvelle demande
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-amber-100 text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500">En attente</p>
              <p className="text-2xl font-bold text-slate-900">{pendingCount}</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-emerald-100 text-emerald-600">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Approuvées</p>
              <p className="text-2xl font-bold text-slate-900">{approvedCount}</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-red-100 text-red-600">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Rejetées</p>
              <p className="text-2xl font-bold text-slate-900">{rejectedCount}</p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="card">
        {isLoading ? (
          <div className="divide-y divide-slate-100">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 animate-pulse">
                <div className="flex gap-3">
                  <div className="w-10 h-10 bg-slate-200 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 rounded w-1/3" />
                    <div className="h-3 bg-slate-200 rounded w-1/2" />
                    <div className="h-3 bg-slate-200 rounded w-2/3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : requests.length === 0 ? (
          <div className="p-12 text-center">
            <AlertTriangle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">Aucune demande</h3>
            <p className="text-slate-500 mb-4">Vous n'avez pas encore fait de demande d'annulation.</p>
            <button onClick={openCreateForm} className="btn-primary">
              <Plus className="w-4 h-4 mr-1" />
              Créer ma première demande
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {requests.map((request) => {
              const session = sessions.find((s) => s.numEd === request.numEd);
              return (
                <div key={request.idDemande} className="p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex flex-col md:flex-row md:items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${getStatusColor(request.status)}`}>
                      {getStatusIcon(request.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="font-semibold text-slate-900">
                            {session ? session.nomMatiere : `Cours ${request.numEd}`}
                          </h3>
                          <p className="text-sm text-slate-500 mt-0.5">
                            {session
                              ? `${session.mention} - ${session.niveau} (${session.type})`
                              : "Cours non trouvé"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadgeColor(request.status)}`}>
                            {request.status}
                          </span>
                          <button
                            onClick={() => openViewDetail(request)}
                            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                            title="Voir détails"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-4 mt-2 text-sm text-slate-500">
                        {session && (
                          <>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {formatDate(session.jour)} ({getDayName(session.jour)})
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTime(session.hDeb)} - {formatTime(session.hFin)}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {session.nomSalle}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-sm text-slate-600 mt-2 bg-slate-50 p-3 rounded-lg">
                        <span className="font-medium">Motif : </span>{request.motif}
                      </p>
                      <div className="flex flex-wrap gap-3 mt-3 text-xs text-slate-400">
                        <span>Demandée le {formatDateTime(request.dateDemande)}</span>
                        {request.dateReponse && <span>Répondu le {formatDateTime(request.dateReponse)}</span>}
                        {request.raisonRejet && <span className="text-red-500">Raison : {request.raisonRejet}</span>}
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 md:flex-row">
                      {request.status === "En attente" && (
                        <>
                          <button onClick={() => openEditForm(request)} className="btn-secondary text-sm">
                            <Edit className="w-4 h-4 mr-1" />
                            Modifier
                          </button>
                          <button
                            onClick={() => handleDelete(request.idDemande)}
                            className="btn-secondary text-sm text-red-600 hover:bg-red-50 border-red-200"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Supprimer
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">
                {editingRequest ? "Modifier la demande" : "Nouvelle demande d'annulation"}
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
                <label htmlFor="numEd" className="label">Cours concerné <span className="text-red-500">*</span></label>
                <select
                  id="numEd"
                  value={formData.numEd}
                  onChange={(e) => setFormData({ ...formData, numEd: e.target.value })}
                  required
                  className="input"
                >
                  <option value="">Sélectionner un cours</option>
                  {sessions
                    .filter((s) => s.status !== "Annulé" && s.status !== "Terminé")
                    .map((session) => (
                      <option key={session.numEd} value={session.numEd}>
                        {session.nomMatiere} - {session.mention} {session.niveau} ({session.type}) - {formatDate(session.jour)} {formatTime(session.hDeb)}-{formatTime(session.hFin)} - {session.nomSalle}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label htmlFor="dateDemande" className="label">Date de la demande <span className="text-red-500">*</span></label>
                <input
                  id="dateDemande"
                  type="date"
                  value={formData.dateDemande}
                  onChange={(e) => setFormData({ ...formData, dateDemande: e.target.value })}
                  required
                  className="input"
                  max={new Date().toISOString().split("T")[0]}
                />
              </div>

              <div>
                <label htmlFor="motif" className="label">Motif <span className="text-red-500">*</span></label>
                <textarea
                  id="motif"
                  value={formData.motif}
                  onChange={(e) => setFormData({ ...formData, motif: e.target.value })}
                  rows={4}
                  required
                  className="input"
                  placeholder="Expliquez la raison de votre demande d'annulation..."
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
                    editingRequest ? "Modifier" : "Envoyer la demande"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewDetail && (() => {
        const session = sessions.find((s) => s.numEd === viewDetail.numEd);
        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">Détail de la demande</h2>
              <button onClick={closeViewDetail} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${getStatusColor(viewDetail.status)}`}>
                  {getStatusIcon(viewDetail.status)}
                </div>
                <div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadgeColor(viewDetail.status)}`}>
                    {viewDetail.status}
                  </span>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-200 space-y-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Cours</p>
                  <p className="text-slate-900">{session ? session.nomMatiere : `Cours ${viewDetail.numEd}`}</p>
                </div>
                {session && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-500">Date / Jour</p>
                      <p className="text-slate-900">{formatDate(session.jour)} ({getDayName(session.jour)})</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-500">Heure</p>
                      <p className="text-slate-900">{formatTime(session.hDeb)} - {formatTime(session.hFin)}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-500">Salle</p>
                      <p className="text-slate-900">{session.nomSalle}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-500">Type</p>
                      <p className="text-slate-900">{session.type}</p>
                    </div>
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium text-slate-500">Motif</p>
                  <p className="text-slate-900 whitespace-pre-wrap">{viewDetail.motif}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500">Date de demande</p>
                    <p className="text-slate-900">{formatDateTime(viewDetail.dateDemande)}</p>
                  </div>
                  {viewDetail.dateReponse && (
                    <div>
                      <p className="text-sm font-medium text-slate-500">Date de réponse</p>
                      <p className="text-slate-900">{formatDateTime(viewDetail.dateReponse)}</p>
                    </div>
                  )}
                </div>
                {viewDetail.raisonRejet && (
                  <div className="p-4 rounded-lg bg-red-50 border border-red-200">
                    <p className="text-sm font-medium text-red-700">Raison du rejet</p>
                    <p className="text-red-600 mt-1">{viewDetail.raisonRejet}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )})()}
    </div>
  );
}
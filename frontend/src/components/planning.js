import { format, addDays } from "date-fns";
import fr from "date-fns/locale/fr";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Select from "react-select";
import { FaFileExport } from "react-icons/fa";
import PlanningForm from "./forms/planning-form";
import "../assets/calendar.css";

import ErrorDialog from "./notification/error";
import Confirm from "./notification/confirm";
import { MdOutlineHistory } from "react-icons/md";
import api from "../hooks/api";
import { can } from "../hooks/permission";
import Swal from "sweetalert2";
import { ExportEdtModal } from "./export/exportEdtModal";
import PublishEdtModal from "./publish/publishEdtModal";
import PublicationHistoryModal from "./publish/publicationHistoryModal";
import { ChevronLeft, ChevronRight, History, Plus, Send } from "lucide-react";
import { exportWeeklyEdtToPdf } from "../utils/exportPdfEdt";

const Planning = () => {
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [ensignants, setEnsignants] = useState([]);
  const [filteredEns, setFilteredEns] = useState([]);
  const [mentions, setMentions] = useState([]);
  const [filteredMent, setFilteredMent] = useState([]);
  const [niveaux, setNiveaux] = useState([]);
  const [filteredNiv, setFilteredNiv] = useState([]);
  const [salles, setSalles] = useState([]);
  const [matieres, setMatieres] = useState([]);
  const [filteredMat, setFilteredMat] = useState([]);
  const [disponibilite, setDisponibilite] = useState([]);
  const [filteredDispo, setFilteredDispo] = useState([]);
  const [userId, setUserId] = useState("");
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    numEd: "",
    jour: "",
    hDeb: "",
    hFin: "",
    dispo: "En cours",
    type: "",
    responsableId: userId,
    enseignantId: "",
    mentionId: "",
    niveauId: "",
    idSalle: "",
    matiereId: "",
    semaine: "",
    anneeId: "1",
  });

  const [selectedMention, setSelectedMention] = useState(null);
  const [selectedNiveau, setSelectedNiveau] = useState(null);
  const [selectedType, setSelectedType] = useState(null);

  useEffect(() => {
    api
      .get("/user/profile")
      .then((res) => {
        setUserId(res.data.userId);
      })
      .catch((err) => console.error("Erreur de récupération du profil:", err));
  }, []);

  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);

  function generateHoraire(start = "07:00", end = "18:00", step = 30) {
    const result = [];
    let [hour, minute] = start.split(":").map(Number);
    const [endHour, endMinute] = end.split(":").map(Number);

    while (hour < endHour || (hour === endHour && minute <= endMinute)) {
      const formatted = `${String(hour).padStart(2, "0")}:${String(
        minute,
      ).padStart(2, "0")}`;
      result.push({ heure: formatted });

      minute += step;
      if (minute >= 60) {
        minute = 0;
        hour++;
      }
    }
    return result;
  }

  const [horaire] = useState(() => generateHoraire("07:00", "18:00", 30));

  const [filteredHoraire, setFilteredHoarire] = useState([]);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  // Récupération du lundi et du dimanche de la semaine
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

  // Format YYYY-MM-DD sans décalage de fuseau horaire
  const formatLocalDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Format utilisé pour les semaines dans la BDD
  const formatWeekKey = (date) => {
    const { monday, sunday } = getCurrentWeek(date);

    return `${formatLocalDate(monday)}_${formatLocalDate(sunday)}`;
  };

  // Format utilisé pour comparer les dates des événements
  const formatDate = (date) => {
    if (!date) return "";

    return formatLocalDate(date instanceof Date ? date : new Date(date));
  };

  const { monday, sunday } = getCurrentWeek(currentDate);

  const weekDays = Array.from({ length: 7 }, (_, index) =>
    addDays(monday, index),
  );

  const [availabilityLoading, setAvailabilityLoading] = useState(false);

  const handleNewCourse = (date = currentDate) => {
    const selected = new Date(date);
    selected.setHours(0, 0, 0, 0);

    const dayOfWeek = selected.getDay();

    // 0 = dimanche, 6 = samedi
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      Swal.fire({
        title: "Week-end",
        text: "L'ajout de cours est disponible uniquement du lundi au vendredi.",
        icon: "info",
        confirmButtonText: "Compris",
      });

      return;
    }

    setSelectedDate(selected);

    setFilteredMent(mentions);
    setFilteredNiv(niveaux);
    setFilteredMat(matieres);

    // Par défaut, proposer les enseignants disponibles à cette date
    setFilteredEns(getAvailableTeachers(selected));

    setFilteredHoarire(horaire);

    setFormData({
      numEd: "",
      jour: formatDate(selected),
      hDeb: "",
      hFin: "",
      dispo: "En cours",
      type: "",
      responsableId: userId,
      enseignantId: "",
      mentionId: "",
      niveauId: "",
      idSalle: "",
      matiereId: "",
      semaine: formatWeekKey(selected),
      anneeId: "1",
    });

    setShowForm(true);
  };

  const loadAll = () => {
    api
      .get("/user/teacher")
      .then((res) => {
        setEnsignants(res.data);
      })
      .catch((err) => console.error("Erreur de chargement:", err));

    api
      .get("/mention")
      .then((res) => {
        setMentions(res.data);
        setFilteredMent(res.data);
      })
      .catch((err) => console.error("Erreur de chargement:", err));

    api
      .get("/niveau")
      .then((res) => {
        setNiveaux(res.data);
        setFilteredNiv(res.data);
      })
      .catch((err) => console.error("Erreur de chargement:", err));

    api
      .get("/salle")
      .then((res) => {
        setSalles(res.data);
      })
      .catch((err) => console.error("Erreur de chargement:", err));

    api
      .get("/matiere")
      .then((res) => {
        setMatieres(res.data);
        setFilteredMat(res.data);
      })
      .catch((err) => console.error("Erreur de chargement:", err));
  };

  const loadDispo = (targetDate) => {
    const weekStr = formatWeekKey(targetDate);

    setAvailabilityLoading(true);

    console.log("Chargement des disponibilités :", weekStr);

    api
      .get(`/disponibilite/all?week=${encodeURIComponent(weekStr)}`)
      .then((res) => {
        console.log("Disponibilités chargées :", res.data);
        setDisponibilite(res.data || []);
      })
      .catch((err) => {
        console.error("Erreur de chargement des disponibilités :", err);
        setDisponibilite([]);
      })
      .finally(() => {
        setAvailabilityLoading(false);
      });
  };

  useEffect(() => {
    loadDispo(currentDate);
  }, [currentDate]);

  const loadSchedule = () => {
    api
      .get("/edt/all", {
        params: {
          startDate: null,
          endDate: null,
        },
      })
      .then((res) => {
        console.log("Événements chargés :", res.data);

        console.log("Tous les événements :", events);

        console.log("Filtres actifs :", {
          selectedMention,
          selectedNiveau,
          selectedType,
        });

        console.log("Dates de la grille :", weekDays.map(formatDate));

        const mappedEvents = res.data.map((event) => {
          const start = new Date(`${event.jour}T${event.hDeb}`);
          const end = new Date(`${event.jour}T${event.hFin}`);

          return {
            numEd: event.numEd,
            title: event.nomMatiere,
            start,
            end,
            hDeb: event.hDeb,
            hFin: event.hFin,
            jour: formatDate(start),
            mention: event.mention,
            niveau: event.niveau,
            nomEns: event.nomEns,
            prenomEns: event.prenomEns,
            type: event.type,
            salle: event.nomSalle,
            status: event.dispo,
          };
        });

        setEvents(mappedEvents);
      })
      .catch((err) => {
        console.error("Erreur de chargement :", err.response?.data || err);
      });
  };

  useEffect(() => {
    loadAll();
    loadSchedule();
  }, []);

  useEffect(() => {
    if (selectedDate !== null) {
      const date = new Date(selectedDate);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");

      setFormData((prev) => ({
        ...prev,
        jour: `${year}-${month}-${day}`,
      }));
    }
  }, [selectedDate]);

  useEffect(() => {
    if (!showForm || !selectedDate) return;

    if (formData.type === "Hebdomadaire" || formData.type === "") {
      setFilteredEns(getAvailableTeachers(selectedDate));
    } else {
      setFilteredEns(ensignants);
    }
  }, [disponibilite, ensignants, selectedDate, showForm, formData.type]);

  const mentionOptions = mentions.map((mnt) => ({
    value: mnt.nomMention,
    label: mnt.nomMention,
  }));

  const niveauOptions = niveaux.map((nv) => ({
    value: nv.intitule,
    label: nv.intitule,
  }));

  const typeOptions = [
    { label: "Examen", value: "Examen" },
    { label: "Partiel", value: "Partiel" },
    { label: "Hebdomadaire", value: "Hebdomadaire" },
  ];

  const filtrerData = (mention, niveau, type, source = events) => {
    return source.filter((item) => {
      const matchMention = !mention || item.mention === mention.value;

      const matchNiveau = !niveau || item.niveau === niveau.value;

      const matchType = !type || item.type === type.value;

      return matchMention && matchNiveau && matchType;
    });
  };

  useEffect(() => {
    const result = filtrerData(
      selectedMention,
      selectedNiveau,
      selectedType,
      events,
    );

    setFilteredEvents(result);
  }, [events, selectedMention, selectedNiveau, selectedType]);

  const handleMentionChange = (mention) => {
    setSelectedMention(mention);
  };

  const handleNiveauChange = (niveau) => {
    setSelectedNiveau(niveau);
  };

  const handleTypeChanged = (type) => {
    setSelectedType(type);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // La semaine est calculée à partir de la date du cours
    const weekStr = formatWeekKey(selectedDate || currentDate);

    const data = {
      ...formData,
      mentionId: parseInt(formData.mentionId),
      niveauId: parseInt(formData.niveauId),
      idSalle: parseInt(formData.idSalle),
      anneeId: parseInt(formData.anneeId),
      jour: formData.jour,
      hDeb: `${formData.hDeb}:00`,
      hFin: `${formData.hFin}:00`,
      semaine: weekStr,
    };

    console.log("Enregistrement de l'emploi du temps :", data);

    api
      .post("/edt", data)
      .then(() => {
        loadSchedule();
        setShowForm(false);

        Swal.fire({
          title: "Succès",
          text: "Programme ajouté avec succès !",
          icon: "success",
          confirmButtonText: "OK",
        });
      })
      .catch((err) => {
        const serverMessage = err.response?.data?.message;

        Swal.fire({
          title: "Avertissement",
          text: `Impossible d'ajouter le cours :\n${
            serverMessage || "Erreur inconnue"
          }`,
          icon: "warning",
          confirmButtonText: "OK",
        });
      });
  };

  const handlePublishEdt = async (publicationData) => {
    const edtIds = (publicationData.classes || [])
      .flatMap((group) => group.events || [])
      .map((event) => event.numEd)
      .filter(Boolean)
      .join(",");

    const payload = {
      dateDebut: publicationData.weekStart,
      dateFin: publicationData.weekEnd,
      semaine: publicationData.weekStart,
      mentionIds: (publicationData.mentions || []).join(", "),
      niveauIds: (publicationData.niveaux || []).join(", "),
      edtIds,
      pdfPath: null,
    };

    try {
      const created = await api
        .post("/publication", payload)
        .then((res) => res.data);

      await api.put(`/publication/${created.idPublication}/publish`);

      Swal.fire({
        title: "Publication réussie",
        text: "L'emploi du temps de la semaine a été publié.",
        icon: "success",
        confirmButtonText: "OK",
      });

      return created;
    } catch (err) {
      console.error("Erreur de publication :", err.response?.data || err);

      Swal.fire({
        title: "Échec de la publication",
        text:
          err.response?.data?.message ||
          "Impossible de publier l'emploi du temps pour le moment.",
        icon: "error",
        confirmButtonText: "OK",
      });

      return null;
    }
  };

  const [showError, setshowError] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [publishSelection, setPublishSelection] = useState({});

  const handleExportPdf = (mentionsList, niveauxList, skipEmpty) => {
    const weekStart = getCurrentWeek(currentDate).monday;
    const weekEnd = addDays(weekStart, 4);

    const { pageCount } = exportWeeklyEdtToPdf(
      events,
      weekStart,
      weekEnd,
      mentionsList,
      niveauxList,
      { skipEmpty },
    );

    if (pageCount === 0) {
      Swal.fire({
        title: "Aucun emploi du temps",
        text: "Aucune séance ne correspond à la sélection pour cette semaine.",
        icon: "info",
        confirmButtonText: "OK",
      });
    }
  };

  const updateTeacherHours = (enseignantId, targetDate) => {
    const selectedEns = ensignants.find(
      (ens) => ens.id.toString() === enseignantId.toString(),
    );

    if (!selectedEns) {
      setFilteredHoarire([]);
      return;
    }

    const dispoEns = disponibilite.filter((d) =>
      selectedEns.nom.includes(d.nomEns),
    );

    setFilteredDispo(dispoEns);

    const dispoDuJour = dispoEns.filter(
      (d) => formatDate(d.dateDispo) === formatDate(targetDate),
    );

    if (dispoDuJour.length === 0) {
      setFilteredHoarire([]);

      Swal.fire({
        title: "Enseignant indisponible",
        text: "Cet enseignant n'est pas disponible ce jour. Veuillez en choisir un autre !",
        icon: "warning",
        confirmButtonText: "OK",
      });

      return;
    }

    const toMinutes = (time) => {
      const [hh, mm] = time.split(":").map(Number);
      return hh * 60 + mm;
    };

    let hours = [];

    dispoDuJour.forEach(({ hDeb, hFin }) => {
      const startMin = toMinutes(hDeb);
      const endMin = toMinutes(hFin);

      const availableHours = horaire.filter((ho) => {
        const time = toMinutes(ho.heure);
        return time >= startMin && time <= endMin;
      });

      hours = [...hours, ...availableHours];
    });

    const uniqueHours = [...new Map(hours.map((h) => [h.heure, h])).values()];

    setFilteredHoarire(uniqueHours);
  };

  // Vérifie si un enseignant est disponible à une date donnée
  const isTeacherAvailable = (enseignant, targetDate) => {
    if (!enseignant || !targetDate) return false;

    const fullName = `${enseignant.nom} ${enseignant.prenom}`
      .toLowerCase()
      .trim();

    return disponibilite.some((d) => {
      const availabilityName = (d.nomEns || "").toLowerCase().trim();

      const sameTeacher =
        availabilityName === enseignant.nom.toLowerCase().trim() ||
        availabilityName === fullName ||
        fullName.includes(availabilityName);

      const sameDate = formatDate(d.dateDispo) === formatDate(targetDate);

      return sameTeacher && sameDate;
    });
  };

  // Retourne la liste des enseignants disponibles à une date
  const getAvailableTeachers = (targetDate) => {
    return ensignants.filter((enseignant) =>
      isTeacherAvailable(enseignant, targetDate),
    );
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    const targetDate = selectedDate || currentDate;

    // Changement du type d'emploi du temps
    if (name === "type") {
      if (value === "Hebdomadaire") {
        // Pour Hebdomadaire : enseignants disponibles uniquement
        setFilteredEns(getAvailableTeachers(targetDate));

        if (formData.enseignantId) {
          const selectedTeacher = ensignants.find(
            (ens) => ens.id.toString() === formData.enseignantId.toString(),
          );

          if (
            !selectedTeacher ||
            !isTeacherAvailable(selectedTeacher, targetDate)
          ) {
            setFormData((prev) => ({
              ...prev,
              enseignantId: "",
              matiereId: "",
            }));

            setFilteredMat([]);
            setFilteredHoarire([]);

            Swal.fire({
              title: "Enseignant indisponible",
              text: "L'enseignant sélectionné n'est pas disponible à cette date. Veuillez en choisir un autre.",
              icon: "warning",
              confirmButtonText: "Compris",
            });
          } else {
            updateTeacherHours(formData.enseignantId, targetDate);
          }
        } else {
          setFilteredHoarire([]);
        }
      } else {
        // Pour Partiel et Semestriel : tous les enseignants
        setFilteredEns(ensignants);
        setFilteredHoarire(horaire);
      }
    }

    // Sélection de l'enseignant
    if (name === "enseignantId") {
      const selectedEns = ensignants.find(
        (ens) => ens.id.toString() === value.toString(),
      );

      const requiresAvailability =
        !formData.type || formData.type === "Hebdomadaire";

      // Vérification de disponibilité pour Hebdomadaire
      if (
        requiresAvailability &&
        selectedEns &&
        !isTeacherAvailable(selectedEns, targetDate)
      ) {
        Swal.fire({
          title: "Enseignant indisponible",
          text: "Cet enseignant n'est pas disponible à la date sélectionnée. Veuillez en choisir un autre.",
          icon: "warning",
          confirmButtonText: "Compris",
        });

        setFormData((prev) => ({
          ...prev,
          enseignantId: "",
          matiereId: "",
        }));

        setFilteredMat([]);
        setFilteredHoarire([]);
        return;
      }

      // Mise à jour des horaires
      if (requiresAvailability) {
        updateTeacherHours(value, targetDate);
      } else {
        setFilteredHoarire(horaire);
      }

      const ens = ensignants.filter(
        (item) => item.id.toString() === value.toString(),
      );

      setFilteredEns(
        requiresAvailability ? getAvailableTeachers(targetDate) : ensignants,
      );

      // Conserver le filtrage des matières de l'enseignant
      if (selectedEns) {
        const fullName1 = `${selectedEns.nom} ${selectedEns.prenom}`
          .toLowerCase()
          .trim();

        const fullName2 = `${selectedEns.prenom} ${selectedEns.nom}`
          .toLowerCase()
          .trim();

        const mat = matieres.filter((matItem) =>
          matItem.enseignants?.some((e) => {
            const ensNameInMat = e.toLowerCase().trim();

            return (
              ensNameInMat.includes(fullName1) ||
              ensNameInMat.includes(fullName2)
            );
          }),
        );

        setFilteredMat(mat);
      } else {
        setFilteredMat([]);
      }
    }

    // Sélection de la matière
    else if (name === "matiereId") {
      const selectedMat = filteredMat.find(
        (mat) => mat.id.toString() === value.toString(),
      );

      if (selectedMat) {
        const ment = mentions.filter((mnt) =>
          selectedMat.mentionId?.includes(mnt.idMent),
        );

        setFilteredMent(ment);

        const niv = niveaux.filter((nv) =>
          selectedMat.niveauId?.includes(nv.idNiv),
        );

        setFilteredNiv(niv);
      } else {
        setFilteredMent([]);
        setFilteredNiv([]);
      }
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const askDelete = (id) => {
    setDeleteId(id);
    setConfirmDelete(true);
  };

  const handleDelete = () => {
    api
      .delete(`/edt/${deleteId}`)
      .then(() => {
        loadSchedule();
        Swal.fire({
          title: "Succès",
          text: "Programme supprimé avec succès!",
          icon: "success",
          confirmButtonText: "OK",
        });
      })
      .catch((err) => {
        console.error("Erreur de suppression: ", err.message);
      })
      .finally(() => {
        setConfirmDelete(false);
      });
  };

  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    api
      .get("/user/profile")
      .then((rep) => {
        setUserRole(rep.data.userRole);
      })
      .catch(() => {
        setUserRole(null);
      });
  }, []);

  return (
    <div>
      {showError && (
        <ErrorDialog
          error={
            "Désolé, enseignant non disponible. Veuillez choisir un autre enseignant"
          }
          setshowError={setshowError}
        />
      )}

      {confirmDelete && (
        <Confirm
          handleDelete={handleDelete}
          setConfirmDelete={setConfirmDelete}
        />
      )}

      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-700 mb-2">
            Agenda - Planning des cours
          </h2>
          <p className="text-sm text-gray-500">
            Sélectionner une date pour ajouter un programme
          </p>
        </div>
        <div className="flex items-center ml-auto justify-end gap-2 z-5">
          <Select
            className="w-48"
            options={typeOptions}
            placeholder="Type"
            value={selectedType}
            onChange={handleTypeChanged}
            isClearable
          />
          <Select
            className="w-48"
            options={mentionOptions}
            placeholder="Mention"
            value={selectedMention}
            onChange={handleMentionChange}
            isClearable
          />
          <Select
            className="w-48"
            options={niveauOptions}
            placeholder="Niveau"
            value={selectedNiveau}
            onChange={handleNiveauChange}
            isClearable
          />
          <button
            onClick={() => setIsExportModalOpen(true)}
            className="bg-ift-secondary text-white px-4 py-2 rounded-md hover:bg-[#be8c02] flex items-center space-x-2"
          >
            <FaFileExport className="w-5 h-5" />
            <span>Exporter</span>
          </button>
          <button
            type="button"
            onClick={() => setShowPublishModal(true)}
            className="bg-ift-primary hover:bg-[#111a50] text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>Publier l'EDT</span>
          </button>
          <button
            type="button"
            onClick={() => setShowHistoryModal(true)}
            className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <History className="w-4 h-4" />
            <span>Historique</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/corbeille?module=edts")}
            className="bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <MdOutlineHistory className="w-4 h-4" />
            <span>Archives</span>
          </button>
        </div>
      </div>

      {isExportModalOpen && (
        <ExportEdtModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          events={events}
          weekStart={getCurrentWeek(currentDate).monday}
          weekEnd={addDays(getCurrentWeek(currentDate).monday, 4)}
          mentionOptions={mentionOptions}
          niveauOptions={niveauOptions}
          onExportPdf={handleExportPdf}
        />
      )}

      {showPublishModal && (
        <PublishEdtModal
          events={events}
          currentDate={currentDate}
          onClose={() => setShowPublishModal(false)}
          onPublish={handlePublishEdt}
        />
      )}

      {showHistoryModal && (
        <PublicationHistoryModal
          isOpen={showHistoryModal}
          onClose={() => setShowHistoryModal(false)}
        />
      )}

      {/* Navigation et commandes */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentDate(addDays(currentDate, -7))}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-3 py-2 text-sm font-medium border rounded-lg hover:bg-slate-50"
            >
              Aujourd'hui
            </button>

            <button
              onClick={() => setCurrentDate(addDays(currentDate, 7))}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="ml-3">
              <p className="font-semibold text-slate-800 capitalize">
                {format(monday, "d MMMM", { locale: fr })} –{" "}
                {format(sunday, "d MMMM yyyy", { locale: fr })}
              </p>
              <p className="text-xs text-slate-500">Planning hebdomadaire</p>
            </div>
          </div>

          {can(userRole === "Admin" ? "admin" : "secretary", "addPlanning") && (
            <button
              onClick={() => handleNewCourse(currentDate)}
              className="flex items-center gap-2 px-4 py-2.5 bg-ift-primary hover:bg-[#111a50] text-white rounded-lg text-sm font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              Nouveau
            </button>
          )}
        </div>
      </div>

      {/* Grille hebdomadaire */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <div className="grid grid-cols-7 min-w-[1120px]">
            {weekDays.map((day, index) => {
              const dayKey = formatDate(day);

              const dayEvents = filteredEvents
                .filter((event) => formatDate(event.start) === dayKey)
                .sort((a, b) => new Date(a.start) - new Date(b.start));

              const isToday = dayKey === formatDate(new Date());

              return (
                <div
                  key={dayKey}
                  className={`min-h-[450px] border-r border-slate-100 last:border-r-0 ${
                    isToday ? "bg-blue-50/30" : "bg-white"
                  }`}
                >
                  {/* En-tête du jour */}
                  <div
                    className={`p-3 border-b border-slate-200 ${
                      isToday ? "bg-blue-50" : "bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-slate-500 uppercase font-semibold">
                          {format(day, "EEEE", { locale: fr })}
                        </p>

                        <p
                          className={`text-lg font-bold ${
                            isToday ? "text-blue-700" : "text-slate-800"
                          }`}
                        >
                          {format(day, "dd")}
                        </p>
                      </div>

                      <span className="text-xs font-medium bg-white border border-slate-200 rounded-full px-2 py-1 text-slate-600">
                        {dayEvents.length}
                      </span>
                    </div>

                    {/* Bouton d'ajout uniquement du lundi au vendredi */}
                    {index < 5 &&
                      can(
                        userRole === "Admin" ? "admin" : "secretary",
                        "addPlanning",
                      ) && (
                        <button
                          onClick={() => handleNewCourse(day)}
                          className="mt-3 w-full flex items-center justify-center gap-1.5
                              py-2 text-xs font-semibold
                              text-blue-600 bg-white
                              border border-blue-200 rounded-lg
                              hover:bg-blue-50 hover:border-blue-300
                              transition-colors"
                        >
                          <span className="text-base leading-none">+</span>
                          Ajouter un cours
                        </button>
                      )}
                  </div>

                  {/* Liste des cours */}
                  <div className="p-2 space-y-3">
                    {index >= 5 ? (
                      <div className="flex flex-col items-center justify-center py-12 px-3 text-center">
                        <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                          <span className="text-xl">☀️</span>
                        </div>

                        <p className="text-sm font-semibold text-slate-500">
                          Week-end
                        </p>

                        <p className="text-xs text-slate-400 mt-1">
                          Aucun cours prévu
                        </p>
                      </div>
                    ) : dayEvents.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 text-center">
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mb-2">
                          <span className="text-slate-400">−</span>
                        </div>

                        <p className="text-xs text-slate-400">Aucun cours</p>
                      </div>
                    ) : (
                      dayEvents.map((event) => {
                        const now = new Date();
                        const start = new Date(event.start);
                        const end = new Date(event.end);

                        let status = "À venir";

                        if (event.status === "Annulé") {
                          status = "Annulé";
                        } else if (now > end) {
                          status = "Terminé";
                        } else if (now >= start && now <= end) {
                          status = "En cours";
                        }

                        const colors = {
                          "En cours":
                            "bg-blue-50 border-blue-400 text-blue-800",
                          Terminé:
                            "bg-emerald-50 border-emerald-400 text-emerald-800",
                          "À venir":
                            "bg-violet-50 border-violet-400 text-violet-800",
                          Annulé: "bg-red-50 border-red-400 text-red-800",
                        };

                        return (
                          <button
                            key={event.numEd}
                            onClick={() => {
                              setSelectedEvent(event);
                              setModalMode("");
                              setShowModal(true);
                            }}
                            className={`w-full text-left p-3 rounded-lg border-l-4 ${
                              colors[status]
                            } hover:shadow-md transition duration-200 border-y border-r border-y-slate-100 border-r-slate-100`}
                          >
                            <p className="text-xs font-bold mb-1">
                              {format(start, "HH:mm")} – {format(end, "HH:mm")}
                            </p>

                            <p className="text-sm font-bold leading-snug mb-2">
                              {event.title}
                            </p>

                            <div className="space-y-1 text-xs opacity-80">
                              <p>
                                <span className="font-semibold">Salle :</span>{" "}
                                {event.salle || "Non définie"}
                              </p>

                              <p>
                                <span className="font-semibold">Prof :</span>{" "}
                                {event.prenomEns} {event.nomEns}
                              </p>

                              <p>
                                {event.niveau} · {event.mention}
                              </p>
                            </div>

                            <div className="mt-3 pt-2 border-t border-current/10 flex items-center justify-between">
                              <span className="text-[10px] font-semibold">
                                {status}
                              </span>

                              <span className="text-[10px] opacity-60">
                                {event.type}
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Formulaire de création */}
      {can(userRole === "Admin" ? "admin" : "secretary", "addPlanning") &&
        showForm &&
        selectedDate && (
          <PlanningForm
            enseignants={filteredEns}
            mentions={filteredMent}
            niveaux={filteredNiv}
            salles={salles}
            matieres={filteredMat}
            horaires={filteredHoraire}
            selectedDate={selectedDate}
            data={formData}
            handleChange={handleChange}
            handleSubmit={handleSubmit}
            setShowModal={setShowForm}
            modalType={"create"}
            availabilityLoading={availabilityLoading}
          />
        )}

      {/* Modale d'interaction sur un événement existant */}
      {can(userRole === "Admin" ? "admin" : "secretary", "addPlanning") &&
        showModal &&
        selectedEvent && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md border border-slate-100">
              {modalMode === "" && (
                <>
                  <h2 className="text-xl font-bold text-slate-900 mb-1">
                    {selectedEvent.title}
                  </h2>
                  <p className="text-sm text-slate-500 mb-6">
                    {selectedEvent.prenomEns} – Salle {selectedEvent.salle}
                  </p>

                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                    <button
                      onClick={() => setShowModal(false)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 transition-colors"
                    >
                      Fermer
                    </button>
                    <button
                      onClick={() => {
                        Swal.fire({
                          title: "Fonctionnalité indisponible",
                          text: "La modification de l’emploi du temps sera disponible dans une prochaine mise à jour.",
                          icon: "info",
                          confirmButtonText: "OK",
                        });
                      }}
                      className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-all"
                    >
                      Modifier
                    </button>
                    <button
                      onClick={() => setModalMode("confirm")}
                      className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-all"
                    >
                      Supprimer
                    </button>
                  </div>
                </>
              )}

              {modalMode === "confirm" && (
                <>
                  <h2 className="text-lg font-bold text-red-600 mb-2">
                    Confirmation de suppression
                  </h2>
                  <p className="text-sm text-slate-600 mb-6">
                    Êtes-vous sûr de vouloir supprimer la séance du{" "}
                    {selectedEvent.start.toLocaleDateString("fr-FR")} ?
                  </p>

                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                    <button
                      onClick={() => setModalMode("")}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 transition-colors"
                    >
                      Retour
                    </button>
                    <button
                      onClick={() => {
                        askDelete(selectedEvent.numEd);
                        setShowModal(false);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-all"
                    >
                      Confirmer
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
    </div>
  );
};

export default Planning;

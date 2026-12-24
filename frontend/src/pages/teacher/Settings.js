import { useEffect, useState } from "react";
import { User, Lock, Bell, Save, Loader2, AlertCircle, CheckCircle, Eye, EyeOff, Settings as SettingsIcon } from "lucide-react";
import { AuthProvider, useAuth } from "../../context/AuthContext";
import api from "../../hooks/api";

function SettingsContent() {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState("profile");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Profile form
  const [profileData, setProfileData] = useState({
    nom: "",
    prenom: "",
    email: "",
    telephone: "",
    adresse: "",
  });

  // Password form
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Notifications preferences
  const [notifPrefs, setNotifPrefs] = useState({
    emailNotifications: true,
    pushNotifications: true,
    scheduleChanges: true,
    announcements: true,
    messages: true,
    cancellations: true,
  });

  useEffect(() => {
    if (user) {
      setProfileData({
        nom: user.nom || "",
        prenom: user.prenom || "",
        email: user.email || "",
        telephone: user.telephone || "",
        adresse: user.adresse || "",
      });
    }
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsLoading(true);
    try {
      const response = await api.put("/user/profile", profileData);
      if (response.data) {
        updateUser(response.data);
        setSuccess("Profil mis à jour avec succès");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la mise à jour du profil");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError("Les nouveaux mots de passe ne correspondent pas");
      return;
    }
    if (passwordData.newPassword.length < 8) {
      setError("Le nouveau mot de passe doit contenir au moins 8 caractères");
      return;
    }
    setIsLoading(true);
    try {
      await api.put("/user/change-password", {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setSuccess("Mot de passe modifié avec succès");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors du changement de mot de passe");
    } finally {
      setIsLoading(false);
    }
  };

  const handleNotifSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsLoading(true);
    try {
      await api.put("/user/notification-preferences", notifPrefs);
      setSuccess("Préférences de notification mises à jour");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la mise à jour des préférences");
    } finally {
      setIsLoading(false);
    }
  };

  const tabs = [
    { id: "profile", label: "Profil", icon: User },
    { id: "password", label: "Sécurité", icon: Lock },
    { id: "notifications", label: "Notifications", icon: Bell },
  ];

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-ift-white p-6 rounded-2xl shadow-xs border-b-2 border-ift-primary">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-ift-primary text-ift-white flex items-center justify-center shrink-0 shadow-xs">
            <SettingsIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-ift-text">Paramètres</h2>
            <p className="text-sm text-ift-muted mt-1">Gérez votre compte et vos préférences</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="border-b border-ift-border">
          <nav className="flex gap-6 px-6" aria-label="Settings tabs">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
                  activeTab === tab.id
                    ? "border-ift-primary text-ift-primary font-semibold"
                    : "border-transparent text-ift-muted hover:text-ift-text hover:border-ift-muted"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {activeTab === "profile" && (
            <form onSubmit={handleProfileSubmit} className="space-y-6 max-w-2xl">
              <h2 className="text-lg font-semibold text-ift-text">Informations personnelles</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="nom" className="label">Nom <span className="text-red-500">*</span></label>
                  <input
                    id="nom"
                    type="text"
                    value={profileData.nom}
                    onChange={(e) => setProfileData({ ...profileData, nom: e.target.value })}
                    required
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="prenom" className="label">Prénom <span className="text-red-500">*</span></label>
                  <input
                    id="prenom"
                    type="text"
                    value={profileData.prenom}
                    onChange={(e) => setProfileData({ ...profileData, prenom: e.target.value })}
                    required
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="email" className="label">Email <span className="text-red-500">*</span></label>
                  <input
                    id="email"
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                    required
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="telephone" className="label">Téléphone</label>
                  <input
                    id="telephone"
                    type="tel"
                    value={profileData.telephone}
                    onChange={(e) => setProfileData({ ...profileData, telephone: e.target.value })}
                    className="input"
                  />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="adresse" className="label">Adresse</label>
                  <textarea
                    id="adresse"
                    value={profileData.adresse}
                    onChange={(e) => setProfileData({ ...profileData, adresse: e.target.value })}
                    rows={3}
                    className="input"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t border-ift-border">
                <button type="submit" className="btn-primary" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-1" />
                      Enregistrement...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-1" />
                      Enregistrer
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {activeTab === "password" && (
            <form onSubmit={handlePasswordSubmit} className="space-y-6 max-w-xl">
              <h2 className="text-lg font-semibold text-ift-text">Changer le mot de passe</h2>
              <div>
                <label htmlFor="currentPassword" className="label">Mot de passe actuel <span className="text-red-500">*</span></label>
                <div className="relative">
                  <input
                    id="currentPassword"
                    type={showCurrentPassword ? "text" : "password"}
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                    required
                    className="input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ift-muted hover:text-ift-primary"
                  >
                    {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="newPassword" className="label">Nouveau mot de passe <span className="text-red-500">*</span></label>
                <div className="relative">
                  <input
                    id="newPassword"
                    type={showNewPassword ? "text" : "password"}
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                    required
                    minLength={8}
                    className="input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ift-muted hover:text-ift-primary"
                  >
                    {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <p className="text-xs text-ift-muted mt-1">Minimum 8 caractères</p>
              </div>
              <div>
                <label htmlFor="confirmPassword" className="label">Confirmer le nouveau mot de passe <span className="text-red-500">*</span></label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                    required
                    className="input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ift-muted hover:text-ift-primary"
                  >
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t border-ift-border">
                <button type="submit" className="btn-primary" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-1" />
                      Modification...
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 mr-1" />
                      Modifier le mot de passe
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {activeTab === "notifications" && (
            <form onSubmit={handleNotifSubmit} className="space-y-6 max-w-2xl">
              <h2 className="text-lg font-semibold text-ift-text">Préférences de notification</h2>
              <p className="text-sm text-ift-muted">Choisissez les types de notifications que vous souhaitez recevoir</p>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-ift-background rounded-xl border border-ift-border">
                  <div className="flex items-center gap-3">
                    <Bell className="w-5 h-5 text-ift-muted" />
                    <div>
                      <p className="font-medium text-ift-text">Notifications par email</p>
                      <p className="text-sm text-ift-muted">Recevoir les notifications par email</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifPrefs.emailNotifications}
                      onChange={(e) => setNotifPrefs({ ...notifPrefs, emailNotifications: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-ift-border peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#19256c]/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-ift-border after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-ift-white after:border-ift-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-ift-primary"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 bg-ift-background rounded-xl border border-ift-border">
                  <div className="flex items-center gap-3">
                    <Bell className="w-5 h-5 text-ift-muted" />
                    <div>
                      <p className="font-medium text-ift-text">Notifications push</p>
                      <p className="text-sm text-ift-muted">Recevoir les notifications push sur le navigateur</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifPrefs.pushNotifications}
                      onChange={(e) => setNotifPrefs({ ...notifPrefs, pushNotifications: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-ift-border peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#19256c]/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-ift-border after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-ift-white after:border-ift-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-ift-primary"></div>
                  </label>
                </div>
              </div>

              <h3 className="text-md font-medium text-ift-text pt-4 border-t border-ift-border">Types de notifications</h3>
              <div className="space-y-4">
                {[
                  { key: "scheduleChanges", label: "Changements d'emploi du temps", desc: "Modifications de votre planning" },
                  { key: "announcements", label: "Annonces administratives", desc: "Communications officielles" },
                  { key: "messages", label: "Nouveaux messages", desc: "Messages de l'administration" },
                  { key: "cancellations", label: "Demandes d'annulation", desc: "Statut de vos demandes" },
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between p-4 bg-ift-background rounded-xl border border-ift-border">
                    <div>
                      <p className="font-medium text-ift-text">{item.label}</p>
                      <p className="text-sm text-ift-muted">{item.desc}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifPrefs[item.key]}
                        onChange={(e) => setNotifPrefs({ ...notifPrefs, [item.key]: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-ift-border peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#19256c]/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-ift-border after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-ift-white after:border-ift-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-ift-primary"></div>
                    </label>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-4 border-t border-ift-border">
                <button type="submit" className="btn-primary" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-1" />
                      Enregistrement...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-1" />
                      Enregistrer les préférences
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Settings() {
  return (
    <AuthProvider>
      <SettingsContent />
    </AuthProvider>
  );
}
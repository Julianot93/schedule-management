import api from "../hooks/api";
import { useState, useEffect, useCallback } from "react";

const urlBase64ToUint8Array = (base64String) => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return new Uint8Array([...rawData].map((c) => c.charCodeAt(0)));
};

export const usePushSubscription = () => {
  const [subscriptions, setSubscriptions] = useState([]);
  const [isSupported, setIsSupported] = useState(false);
  const [loading, setLoading] = useState(false);
  const [vapidKey, setVapidKey] = useState(null);
  const [mentions, setMentions] = useState([]);
  const [niveaux, setNiveaux] = useState([]);
  const [refsLoaded, setRefsLoaded] = useState(false);
  const [codeValide, setCodeValide] = useState(null);

  useEffect(() => {
    setIsSupported("serviceWorker" in navigator && "PushManager" in window);
  }, []);

  const fetchVapidKey = useCallback(async () => {
    try {
      const res = await api.get("/push/vapid-public-key");
      setVapidKey(res.data.publicKey || null);
    } catch (err) {
      console.error("Erreur récupération clé VAPID:", err);
    }
  }, []);

  const fetchSubscriptions = useCallback(async () => {
    try {
      const res = await api.get("/push/subscriptions");
      setSubscriptions(res.data || []);
    } catch (err) {
      console.error("Erreur chargement abonnements:", err);
    }
  }, []);

  const fetchReferences = useCallback(async () => {
    if (refsLoaded) return;
    try {
      const [mRes, nRes] = await Promise.all([
        api.get("/mention"),
        api.get("/niveau")
      ]);
      setMentions(mRes.data || []);
      setNiveaux(nRes.data || []);
    } catch (err) {
      console.error("Erreur chargement références mention/niveau:", err);
    } finally {
      setRefsLoaded(true);
    }
  }, [refsLoaded]);

  const validerCodeAcces = useCallback(async (codeAcces) => {
    try {
      const res = await api.post("/etudiant/valider-code", { codeAcces });
      const resultat = res.data;
      if (resultat.estValide) {
        setCodeValide({
          codeAcces: resultat.codeAcces,
          mentionId: resultat.mentionId,
          niveauId: resultat.niveauId,
          mentionNom: resultat.mentionNom,
          niveauIntitule: resultat.niveauIntitule
        });
      }
      return resultat;
    } catch (err) {
      console.error("Erreur validation code d'accès:", err);
      return { estValide: false, message: "Erreur lors de la validation." };
    }
  }, []);

  useEffect(() => {
    fetchVapidKey();
    fetchSubscriptions();
    fetchReferences();
  }, [fetchVapidKey, fetchSubscriptions, fetchReferences]);

  const subscribe = async (codeAcces = null, mentionId = null, niveauId = null) => {
    if (!isSupported || !vapidKey) return false;
    setLoading(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey)
      });

      const dto = {
        endpoint: subscription.endpoint,
        p256dh: btoa(String.fromCharCode(...new Uint8Array(subscription.getKey("p256dh")))),
        auth: btoa(String.fromCharCode(...new Uint8Array(subscription.getKey("auth")))),
        userAgent: navigator.userAgent,
        codeAcces,
        mentionId,
        niveauId
      };

      await api.post("/push/subscribe", dto);
      await fetchSubscriptions();
      return true;
    } catch (err) {
      console.error("Erreur abonnement push:", err);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const unsubscribe = async (endpoint) => {
    setLoading(true);
    try {
      await api.delete("/push/subscribe", { params: { endpoint } });
      await fetchSubscriptions();

      const registration = await navigator.serviceWorker.ready;
      const sub = await registration.pushManager.getSubscription();
      if (sub && sub.endpoint === endpoint) await sub.unsubscribe();
    } catch (err) {
      console.error("Erreur désabonnement:", err);
    } finally {
      setLoading(false);
    }
  };

  return {
    isSupported,
    subscriptions,
    loading,
    vapidKey,
    mentions,
    niveaux,
    codeValide,
    validerCodeAcces,
    subscribe,
    unsubscribe,
    refetch: fetchSubscriptions
  };
};

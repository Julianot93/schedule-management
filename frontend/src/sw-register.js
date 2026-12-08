const isLocalhost = Boolean(
  window.location.hostname === "localhost" ||
    window.location.hostname === "[::1]" ||
    window.location.hostname.match(/^127\.(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/)
);

export function register(config) {
  if (process.env.NODE_ENV === "production" || isLocalhost) {
    const publicUrl = new URL(process.env.PUBLIC_URL || window.location.origin);
    if (publicUrl.origin !== window.location.origin) return;

    if ("serviceWorker" in navigator) {
      const swUrl = `${process.env.PUBLIC_URL || "/"}/service-worker.js`;
      navigator.serviceWorker
        .register(swUrl)
        .then((registration) => {
          registration.onupdatefound = () => {
            const installingWorker = registration.installing;
            if (!installingWorker) return;
            installingWorker.onstatechange = () => {
              if (installingWorker.state === "installed") {
                if (navigator.serviceWorker.controller) {
                  if (config && config.onUpdate) config.onUpdate();
                }
              }
            };
          };
        })
        .catch((error) => {
          console.error("Erreur lors de l'enregistrement du Service Worker :", error);
        });
    }
  }
}

export function unregister() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.ready.then((registration) => registration.unregister());
  }
}

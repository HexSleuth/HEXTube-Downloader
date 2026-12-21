(() => {
  const SW_URL = "/HEXTube-Downloader/sw.js";
  const SW_SCOPE = "/HEXTube-Downloader/";
  let deferredPrompt = null;

  const isStandalone = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  // Listen immediately so we never miss the event
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    const installBtn = document.querySelector("#install-pwa");
    if (installBtn) installBtn.hidden = false;
    console.info("PWA: Install prompt is ready.");
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    const installBtn = document.querySelector("#install-pwa");
    if (installBtn) installBtn.hidden = true;
    console.info("PWA: App installed.");
  });

  document.addEventListener("DOMContentLoaded", () => {
    const installBtn = document.querySelector("#install-pwa");

    if (isStandalone()) {
      if (installBtn) installBtn.hidden = true;
      return;
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register(SW_URL, { scope: SW_SCOPE })
        .then((reg) => console.info("PWA: SW registered at", reg.scope))
        .catch((err) => console.error("PWA: SW registration failed:", err));
    }

    if (installBtn) {
      // If event already fired before DOMContentLoaded
      if (deferredPrompt) installBtn.hidden = false;

      installBtn.addEventListener("click", async () => {
        if (!deferredPrompt) {
          console.warn("PWA: No install prompt available yet.");
          return;
        }
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        console.info("PWA: User choice:", outcome);
        if (outcome === "accepted") {
          installBtn.hidden = true;
        }
        deferredPrompt = null;
      });
    }
  });
})();

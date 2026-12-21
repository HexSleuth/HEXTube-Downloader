(() => {
  const SW_URL = "/HEXTube-Downloader/sw.js";
  const SW_SCOPE = "/HEXTube-Downloader/";
  const installBtn = document.querySelector("#install-pwa");

  let deferredPrompt = null;

  const isStandalone = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register(SW_URL, { scope: SW_SCOPE })
        .catch((err) => console.error("SW registration failed:", err));
    });
  }

  if (isStandalone()) {
    if (installBtn) installBtn.hidden = true;
    return;
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    if (installBtn) installBtn.hidden = false;
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    if (installBtn) installBtn.hidden = true;
  });

  if (installBtn) {
    installBtn.addEventListener("click", async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      deferredPrompt = null;
      installBtn.hidden = true;
      console.info("PWA install outcome:", outcome);
    });
  }
})();
/* Two drawers of the Toolbox show what this browser says about itself. It is read here, written into the page and sent nowhere. */
(() => {
  const put = (name, text) => { const el = document.querySelector(`[data-read=${name}]`); if (el && text) el.textContent = text; };
  put("language", (navigator.languages || [navigator.language]).slice(0, 3).join(", "));
  put("zone", Intl.DateTimeFormat().resolvedOptions().timeZone);
  const size = () => put("window", `${innerWidth} × ${innerHeight}`); size(); addEventListener("resize", size, { passive: true });
  put("cores", navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} cores, or so it says` : "It would rather not say");
  const key = window.PublicKeyCredential; put("webauthn", key ? "Available in this browser" : "Not available in this browser");
  if (!key) put("platform", "No"); else key.isUserVerifyingPlatformAuthenticatorAvailable?.().then(yes => put("platform", yes ? "Ready" : "Not set up here. A separate key can still work"), () => {});
})();

// Runs before the page is drawn: marks that JavaScript is on, so scroll-in effects can start hidden.
document.documentElement.classList.add("js");

// Owner app install page: the browser can offer installation before the page's other scripts have
// loaded, so keep that offer here until static/js/owner/install-app.js shows the "Install app" button.
window.addEventListener("beforeinstallprompt", function (e) {
  e.preventDefault();
  window.__urielInstall = e;
  window.dispatchEvent(new Event("uriel-install-ready"));
});

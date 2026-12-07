/* Prototype pédagogique ESMT – Groupe 4. Aucune donnée réelle n'est envoyée au musée. */
(function () {
  // Remplacer par l'ID de mesure GA4 du groupe (ex. "G-AB12CD34EF").
  var GA4_ID = window.GA4_ID || "";
  var WA_NUMBER = "221784525270";

  // ---- Fond de page : reprend la photo de l'en-tête
  var hb = document.querySelector(".hero.photo,.page-head.photo");
  if (hb) { var v = hb.style.getPropertyValue("--bg"); if (v) document.documentElement.style.setProperty("--pagebg", v); }

  // ---- Menu mobile
  var btn = document.querySelector(".menu-btn"), nav = document.querySelector(".nav");
  if (btn && nav) btn.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  if (btn && nav) nav.addEventListener("click", function (e) { if (e.target.closest("a")) { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); } });
  // Échap ferme le menu et rend le focus au bouton (accessibilité S6)
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav && nav.classList.contains("open")) { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); btn.focus(); }
  });
  var mainEl = document.querySelector("main");
  if (mainEl) { if (!mainEl.id) mainEl.id = "contenu"; mainEl.setAttribute("tabindex", "-1"); var sk = document.querySelector(".skip"); if (sk) sk.setAttribute("href", "#" + mainEl.id); }
  var hd = document.querySelector(".header");
  function onScroll() { if (hd) hd.classList.toggle("scrolled", scrollY > 30); }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // ---- Mesure (GA4 après consentement)
  var queue = [];
  function track(name, params) {
    params = params || {};
    if (window.gtag && GA4_ID) window.gtag("event", name, params);
    else queue.push([name, params]);
    if (window.console) console.info("[mesure]", name, params);
  }
  window.mcnTrack = track;
  function loadGA() {
    if (!GA4_ID || window.gtag) return;
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA4_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    // ?ga_debug=1 dans l'adresse : les événements apparaissent dans GA4 > Admin > DebugView
    var dbg = /[?&]ga_debug=1/.test(location.search);
    window.gtag("config", GA4_ID, dbg ? { debug_mode: true } : {});
    queue.forEach(function (e) { window.gtag("event", e[0], e[1]); }); queue = [];
  }
  var consent = null;
  try { consent = localStorage.getItem("mcn-consent"); } catch (e) {}
  var cookie = document.querySelector(".cookie");
  if (consent === "yes") loadGA();
  else if (consent !== "no" && cookie) cookie.classList.add("show");
  document.querySelectorAll("[data-consent]").forEach(function (b) {
    b.addEventListener("click", function () {
      var v = b.getAttribute("data-consent");
      try { localStorage.setItem("mcn-consent", v); } catch (e) {}
      if (cookie) cookie.classList.remove("show");
      if (v === "yes") loadGA();
    });
  });

  // Événements de page
  var page = document.body.getAttribute("data-page");
  if (page === "visite") track("view_infos_pratiques");
  if (page === "expo") track("view_exposition", { exposition: document.body.getAttribute("data-expo") });

  document.addEventListener("click", function (ev) {
    var a = ev.target.closest("[data-track]");
    if (a) track(a.getAttribute("data-track"), { page: page || "" });
  });

  // ---- Billetterie (non disponible dans le prototype)
  var modal = document.querySelector(".modal");
  document.querySelectorAll("[data-billet]").forEach(function (b) {
    b.addEventListener("click", function (e) { e.preventDefault(); track("click_billetterie", { page: page || "" }); if (modal) modal.classList.add("show"); });
  });
  if (modal) modal.addEventListener("click", function (e) {
    if (e.target === modal || e.target.closest("[data-close]")) modal.classList.remove("show");
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && modal) modal.classList.remove("show"); });

  // ---- Formulaires simulés
  document.querySelectorAll("form[data-sim]").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!f.reportValidity()) return;
      track(f.getAttribute("data-sim"));
      var ok = f.parentNode.querySelector(".success");
      if (ok) { ok.classList.add("show"); ok.focus && ok.focus(); }
      f.reset();
    });
  });

  // ---- Demande de groupe par WhatsApp (message de test)
  var waBtn = document.querySelector("[data-wa-form]");
  if (waBtn) waBtn.addEventListener("click", function () {
    var f = document.getElementById("form-groupe"), v = function (id) { var el = document.getElementById(id); return el && el.value ? el.value : "à préciser"; };
    var msg = "Bonjour, je souhaite organiser une visite de groupe au Musée des Civilisations noires.\n" +
      "Établissement : " + v("g-etab") + "\nDate souhaitée : " + v("g-date") + "\nNombre d'élèves : " + v("g-nb") +
      "\nNiveau : " + v("g-niveau") + "\n(message de test – projet pédagogique ESMT)";
    track("click_whatsapp_groupe", { page: page || "" });
    window.open("https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
  });

  // ---- Apparition au défilement
  var sel = ".section h2,.card,.expo,.step,.facts-box,.gallery figure,.stat,.callout,.event,.reveal";
  function prep(root) {
    var els = (root || document).querySelectorAll(sel);
    els.forEach(function (el, i) { if (!el.classList.contains("reveal")) { el.classList.add("reveal"); el.style.setProperty("--d", (i % 4) * 80 + "ms"); } });
    return els;
  }
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("js-anim");
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }); }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    prep().forEach(function (el) { io.observe(el); });
    setTimeout(function () { document.querySelectorAll(".reveal:not(.in)").forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < innerHeight) el.classList.add("in"); }); }, 1200);
  }

  // ---- Agrandir une œuvre (bouton dédié, focus géré, fermeture au clavier)
  var works = document.querySelectorAll(".work");
  if (works.length) {
    var lb = document.createElement("div"); lb.className = "lightbox"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", "Œuvre agrandie");
    lb.innerHTML = '<button type="button" class="lb-close" aria-label="Fermer l’image">×</button><img alt=""><p></p>'; document.body.appendChild(lb);
    var lastOpener = null;
    function closeLb() { if (!lb.classList.contains("show")) return; lb.classList.remove("show"); if (lastOpener) lastOpener.focus(); }
    works.forEach(function (w) {
      w.addEventListener("click", function (ev) {
        if (ev.target.closest("a")) return;
        lastOpener = w.querySelector(".work-open") || w;
        lb.querySelector("img").src = w.getAttribute("data-big");
        lb.querySelector("img").alt = w.querySelector("img").alt;
        lb.querySelector("p").textContent = w.getAttribute("data-cap");
        lb.classList.add("show"); lb.querySelector(".lb-close").focus();
        track("view_oeuvre", { oeuvre: w.querySelector("img").alt });
      });
    });
    lb.addEventListener("click", closeLb);
    lb.addEventListener("keydown", function (e) { if (e.key === "Tab") { e.preventDefault(); lb.querySelector(".lb-close").focus(); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLb(); });
  }
})();

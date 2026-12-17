/* Lecteur et grille des openings : aucun service externe n’est utilisé. */
(() => {
  "use strict";
  const zone = document.getElementById("openingList");
  if (!zone) return;
  const icone = (nom) => ({
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 12 7-12 7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zM15 5h3v14h-3z"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM20 6v12L10 12z"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM4 6v12l10-6z"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zM17 9l5 6m0-6-5 6"/></svg>',
    volume: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zM16 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12"/></svg>',
    full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    loop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/></svg>',
    auto: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h13a4 4 0 0 1 0 8H7m10-4 4 4-4 4M7 3 3 7l4 4"/></svg>'
  })[nom];
  const donnee = Array.isArray(window.OPENINGS) ? window.OPENINGS : [];
  const comparer = new Intl.Collator("fr", { sensitivity: "base", numeric: true });
  const valide = donnee.filter((item) => item && String(item.anime || "").trim() && String(item.video || "").trim());
  const groupes = new Map();
  valide.forEach((item) => {
    const anime = String(item.anime).trim();
    if (!groupes.has(anime)) groupes.set(anime, []);
    groupes.get(anime).push(item);
  });
  const liste = [...groupes.entries()].sort((a, b) => comparer.compare(a[0], b[0])).flatMap(([, items]) => items);
  const fragment = document.createDocumentFragment();
  if (!liste.length) {
    const vide = document.createElement("p"); vide.className = "opening-empty";
    vide.textContent = "Aucun opening n’est disponible pour le moment. Ajoute tes entrées dans op.js.";
    zone.append(vide);
  } else {
    [...groupes.entries()].sort((a, b) => comparer.compare(a[0], b[0])).forEach(([anime, items]) => {
      const groupe = document.createElement("section"); groupe.className = "opening-group";
      const titre = document.createElement("h2"); titre.textContent = anime;
      const cartes = document.createElement("div"); cartes.className = "opening-cards";
      items.forEach((item) => {
        const index = liste.indexOf(item);
        const carte = document.createElement("button"); carte.type = "button"; carte.className = "opening-card";
        carte.setAttribute("aria-label", `Lire ${item.number || "opening"} de ${anime} : ${item.title || "Sans titre"}`);
        const cadre = document.createElement("span"); cadre.className = "opening-cover";
        const fallback = document.createElement("span"); fallback.className = "opening-cover-fallback"; fallback.textContent = anime;
        cadre.append(fallback);
        if (item.cover) {
          const image = new Image(); image.alt = `Visuel de ${anime} — ${item.title || "opening"}`; image.loading = "lazy";
          image.onerror = () => image.remove(); image.src = String(item.cover); cadre.append(image);
        }
        const marque = document.createElement("span"); marque.className = "opening-play-mark"; marque.innerHTML = icone("play"); cadre.append(marque);
        const info = document.createElement("span"); info.className = "opening-card-info";
        const op = document.createElement("span"); op.className = "opening-number"; op.textContent = item.number || "Opening";
        const titreOp = document.createElement("span"); titreOp.className = "opening-card-title"; titreOp.textContent = item.title || "Titre non renseigné";
        const artiste = document.createElement("span"); artiste.className = "opening-card-meta"; artiste.textContent = item.artist || "Artiste non renseigné";
        info.append(op, titreOp, artiste); carte.append(cadre, info);
        carte.addEventListener("click", () => ouvrir(index)); cartes.append(carte);
      });
      groupe.append(titre, cartes); fragment.append(groupe);
    });
    zone.append(fragment);
  }

  const racine = document.createElement("div"); racine.className = "opening-player"; racine.hidden = true;
  racine.setAttribute("role", "dialog"); racine.setAttribute("aria-modal", "true"); racine.setAttribute("aria-label", "Lecteur vidéo des openings");
  racine.innerHTML = `<div class="opening-backdrop"></div><div class="opening-player-inner"><header class="opening-player-header"><div class="opening-player-titles"><h2 data-title></h2><p data-meta></p></div><button class="opening-close" type="button" aria-label="Fermer le lecteur">${icone("close")}</button></header><div class="opening-screen"><video class="opening-video" playsinline preload="metadata"></video><span class="opening-spinner" aria-hidden="true"></span><div class="opening-error" hidden role="alert">Impossible de lire cette vidéo. Vérifie le chemin du fichier, son format et sa disponibilité.</div></div><div class="opening-player-controls"><div class="opening-timeline" role="slider" tabindex="0" aria-label="Position dans la vidéo" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="opening-buffered"></span><span class="opening-progress"></span><span class="opening-knob"></span></div><div class="opening-control-row"><button type="button" class="opening-control" data-action="play" aria-label="Lire">${icone("play")}</button><button type="button" class="opening-control" data-action="prev" aria-label="Opening précédent">${icone("prev")}</button><button type="button" class="opening-control" data-action="next" aria-label="Opening suivant" title="Opening suivant">${icone("next")}</button><button type="button" class="opening-control" data-action="loop" aria-label="Répéter cet opening : désactivé" aria-pressed="false" title="Répéter cet opening (L)">${icone("loop")}</button><button type="button" class="opening-control" data-action="autonext" aria-label="Lecture auto : désactivée" aria-pressed="false" title="Lecture auto : désactivée">${icone("auto")}</button><button type="button" class="opening-control opening-quality-control" data-action="neon" aria-label="Qualité du néon : désactivée" aria-pressed="false" title="Qualité du néon : désactivée">Néon : désactivé</button><span class="opening-time"><span data-current>0:00</span> / <span data-duration>0:00</span></span><span class="opening-volume"><button type="button" class="opening-control" data-action="mute" aria-label="Couper le son">${icone("volume")}</button><input type="range" min="0" max="1" step="0.01" aria-label="Volume"></span><span class="opening-control-spacer"></span><button type="button" class="opening-control" data-action="fullscreen" aria-label="Plein écran">${icone("full")}</button></div></div></div>`;
  document.body.append(racine);
  const video = racine.querySelector("video"), spinner = racine.querySelector(".opening-spinner"), erreur = racine.querySelector(".opening-error");
  const progress = racine.querySelector(".opening-progress"), buffered = racine.querySelector(".opening-buffered"), knob = racine.querySelector(".opening-knob");
  const timeline = racine.querySelector(".opening-timeline"), range = racine.querySelector('input[type="range"]');
  const btnPlay = racine.querySelector('[data-action="play"]'), current = racine.querySelector("[data-current]"), duration = racine.querySelector("[data-duration]");
  const cleVolume = "animenote-opening-volume";
  const cleBoucle = "animenote-opening-loop-v1";
  const cleAuto = "animenote-opening-autonext-v2";
  const cleNeon = "animenote-opening-neon-quality-v1";
  const boutonBoucle = racine.querySelector('[data-action="loop"]');
  const boutonAuto = racine.querySelector('[data-action="autonext"]');
  const boutonNeon = racine.querySelector('[data-action="neon"]');
  let position = 0, minuteurIdle = 0, focusAvant = null, enDrag = false, finAtteinte = false;
  let echantillonnageTimer = 0, echantillonnageVideoFrame = 0, echantillonnageBloque = false;
  const toileAmbiante = document.createElement("canvas"); toileAmbiante.width = 32; toileAmbiante.height = 18;
  let contexteAmbiant = null;
  try { contexteAmbiant = toileAmbiante.getContext("2d", { willReadFrequently: true }); } catch {}
  let boucleActive = false, autoSuivant = false, qualiteNeon = "off";
  try { boucleActive = localStorage.getItem(cleBoucle) === "true"; autoSuivant = localStorage.getItem(cleAuto) === "true"; const qualiteSauvee = localStorage.getItem(cleNeon); if (["high", "eco", "off"].includes(qualiteSauvee)) qualiteNeon = qualiteSauvee; } catch {}
  video.loop = boucleActive;
  function majOptions() {
    boutonBoucle.classList.toggle("is-active", boucleActive); boutonBoucle.setAttribute("aria-pressed", String(boucleActive));
    boutonBoucle.setAttribute("aria-label", `Répéter cet opening : ${boucleActive ? "activé" : "désactivé"}`);
    boutonBoucle.title = `Répéter cet opening (L) : ${boucleActive ? "activé" : "désactivé"}`;
    boutonAuto.classList.toggle("is-active", autoSuivant); boutonAuto.setAttribute("aria-pressed", String(autoSuivant));
    boutonAuto.setAttribute("aria-label", `Lecture auto : ${autoSuivant ? "activée" : "désactivée"}`);
    boutonAuto.title = `Lecture auto : ${autoSuivant ? "activée" : "désactivée"}`;
    const libellesNeon = { high: "élevée", eco: "éco", off: "désactivée" };
    boutonNeon.textContent = `Néon : ${qualiteNeon === "high" ? "élevé" : libellesNeon[qualiteNeon]}`;
    boutonNeon.classList.toggle("is-active", qualiteNeon !== "off");
    boutonNeon.setAttribute("aria-label", `Qualité du néon : ${libellesNeon[qualiteNeon]}`);
    boutonNeon.setAttribute("aria-pressed", String(qualiteNeon !== "off"));
    boutonNeon.title = `Qualité du néon : ${libellesNeon[qualiteNeon]} (cliquer pour modifier)`;
  }
  majOptions();
  const bordsAmbiants = ["top", "right", "bottom", "left"];
  const zonesParBord = 5;
  const couleurParDefaut = [255, 43, 214];
  const couleursActuelles = Object.fromEntries(bordsAmbiants.map((bord) => [bord, Array.from({ length: zonesParBord }, () => [...couleurParDefaut])]));
  function rgbDepuisCSS(couleur) {
    const hex = couleur.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hex) {
      let valeur = hex[1];
      if (valeur.length === 3) valeur = [...valeur].map((c) => c + c).join("");
      return [0, 2, 4].map((i) => parseInt(valeur.slice(i, i + 2), 16));
    }
    const rgb = couleur.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    return rgb ? [1, 2, 3].map((i) => Math.max(0, Math.min(255, Number(rgb[i])))) : [...couleurParDefaut];
  }
  function couleurTheme() {
    let couleur = "rgb(255, 43, 214)";
    try { couleur = getComputedStyle(document.documentElement).getPropertyValue("--f").trim() || couleur; } catch {}
    const rgbTheme = rgbDepuisCSS(couleur);
    bordsAmbiants.forEach((bord) => {
      couleursActuelles[bord] = Array.from({ length: zonesParBord }, () => [...rgbTheme]);
      for (let zone = 0; zone < zonesParBord; zone++) racine.style.setProperty(`--glow-${bord}-${zone + 1}`, couleur);
      racine.style.setProperty(`--glow-${bord}`, couleur);
    });
  }
  function arreterAmbiance() {
    if (echantillonnageTimer) clearTimeout(echantillonnageTimer);
    echantillonnageTimer = 0;
    if (echantillonnageVideoFrame && typeof video.cancelVideoFrameCallback === "function") video.cancelVideoFrameCallback(echantillonnageVideoFrame);
    echantillonnageVideoFrame = 0;
  }
  function moyenneZone(image, xDebut, xFin, yDebut, yFin) {
    let r = 0, g = 0, b = 0, nombre = 0;
    for (let y = yDebut; y < yFin; y++) for (let x = xDebut; x < xFin; x++) {
      const i = (y * image.width + x) * 4;
      r += image.data[i]; g += image.data[i + 1]; b += image.data[i + 2]; nombre++;
    }
    return nombre ? [r / nombre, g / nombre, b / nombre] : [...couleurParDefaut];
  }
  function zonesBord(image, bord) {
    const w = image.width, h = image.height, epaisseur = 3;
    return Array.from({ length: zonesParBord }, (_, index) => {
      if (bord === "top" || bord === "bottom") {
        const x0 = Math.floor(index * w / zonesParBord), x1 = Math.floor((index + 1) * w / zonesParBord);
        return moyenneZone(image, x0, x1, bord === "top" ? 0 : h - epaisseur, bord === "top" ? epaisseur : h);
      }
      const y0 = Math.floor(index * h / zonesParBord), y1 = Math.floor((index + 1) * h / zonesParBord);
      return moyenneZone(image, bord === "left" ? 0 : w - epaisseur, bord === "left" ? epaisseur : w, y0, y1);
    });
  }
  function couleurCSS(rgb) { return `rgb(${rgb.map((c) => Math.round(c)).join(", ")})`; }
  function mobileOuPeuPuissant() {
    let pointeurGrossier = false;
    try { pointeurGrossier = window.matchMedia("(pointer: coarse)").matches; } catch {}
    return pointeurGrossier || (Number(navigator.hardwareConcurrency) > 0 && Number(navigator.hardwareConcurrency) <= 4);
  }
  function intervalleAmbiance() {
    if (qualiteNeon === "off") return 0;
    const economie = qualiteNeon === "eco";
    return mobileOuPeuPuissant() ? (economie ? 300 : 200) : (economie ? 200 : 100);
  }
  function echantillonnerAmbiance() {
    echantillonnageVideoFrame = 0;
    if (racine.hidden || document.hidden || video.paused || video.ended || echantillonnageBloque || qualiteNeon === "off") return;
    try {
      if (!contexteAmbiant || !video.videoWidth || !video.videoHeight) throw new Error("Image vidéo indisponible");
      contexteAmbiant.drawImage(video, 0, 0, toileAmbiante.width, toileAmbiante.height);
      const image = contexteAmbiant.getImageData(0, 0, toileAmbiante.width, toileAmbiante.height);
      bordsAmbiants.forEach((bord) => {
        const cibles = zonesBord(image, bord);
        cibles.forEach((cible, index) => {
          const actuelle = couleursActuelles[bord][index];
          for (let canal = 0; canal < 3; canal++) actuelle[canal] += (cible[canal] - actuelle[canal]) * 0.32;
          racine.style.setProperty(`--glow-${bord}-${index + 1}`, couleurCSS(actuelle));
        });
        const moyenne = couleursActuelles[bord].reduce((somme, rgb) => somme.map((c, i) => c + rgb[i] / zonesParBord), [0, 0, 0]);
        racine.style.setProperty(`--glow-${bord}`, couleurCSS(moyenne));
      });
    } catch {
      // Les vidéos hébergées sans CORS peuvent rendre le canvas illisible : on restaure le thème.
      echantillonnageBloque = true; arreterAmbiance(); couleurTheme(); return;
    }
    planifierAmbiance();
  }
  function planifierAmbiance() {
    if (echantillonnageTimer || echantillonnageVideoFrame || racine.hidden || document.hidden || video.paused || video.ended || echantillonnageBloque) return;
    const delai = intervalleAmbiance();
    if (!delai) return;
    echantillonnageTimer = setTimeout(() => {
      echantillonnageTimer = 0;
      if (racine.hidden || document.hidden || video.paused || video.ended || echantillonnageBloque || qualiteNeon === "off") return;
      if (typeof video.requestVideoFrameCallback === "function") {
        echantillonnageVideoFrame = video.requestVideoFrameCallback(echantillonnerAmbiance);
      } else echantillonnerAmbiance();
    }, delai);
  }
  function mouvementReduit() { try { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } }
  function lancerAmbiance() {
    if (mouvementReduit() || qualiteNeon === "off") { arreterAmbiance(); couleurTheme(); return; }
    planifierAmbiance();
  }
  let volumeSauve = 0.8;
  try { const stocke = Number(localStorage.getItem(cleVolume)); if (Number.isFinite(stocke) && stocke >= 0 && stocke <= 1) volumeSauve = stocke; } catch {}
  range.value = String(volumeSauve); video.volume = volumeSauve;
  const temps = (secondes) => { if (!Number.isFinite(secondes)) return "0:00"; const s = Math.floor(secondes); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  function mettreAJour() {
    const duree = video.duration || 0, pct = duree ? Math.min(100, video.currentTime / duree * 100) : 0;
    progress.style.width = `${pct}%`; knob.style.left = `${pct}%`; current.textContent = temps(video.currentTime); duration.textContent = temps(duree);
    timeline.setAttribute("aria-valuenow", String(Math.round(pct)));
    let bufferPct = 0;
    if (video.buffered.length && duree) bufferPct = video.buffered.end(video.buffered.length - 1) / duree * 100;
    buffered.style.width = `${Math.min(100, bufferPct)}%`;
  }
  function majLecture() { btnPlay.innerHTML = icone(video.paused ? "play" : "pause"); btnPlay.setAttribute("aria-label", finAtteinte ? "Rejouer cet opening" : (video.paused ? "Lire" : "Mettre en pause")); btnPlay.title = finAtteinte ? "Rejouer cet opening" : (video.paused ? "Lire" : "Mettre en pause"); }
  function majVolume() { const muet = video.muted || video.volume === 0; const bouton = racine.querySelector('[data-action="mute"]'); bouton.innerHTML = icone(muet ? "mute" : "volume"); bouton.setAttribute("aria-label", muet ? "Réactiver le son" : "Couper le son"); range.value = String(video.volume); }
  let stylesCorpsAvantOuverture = null;
  let etaitEnPleinEcran = false;
  let orientationVerrouillee = false;
  function estEnPip() {
    return document.pictureInPictureElement === video || video.webkitPresentationMode === "picture-in-picture";
  }
  function estEnPleinEcran() {
    return document.fullscreenElement === racine || document.webkitFullscreenElement === racine ||
      document.fullscreenElement === video || document.webkitFullscreenElement === video ||
      video.webkitDisplayingFullscreen === true;
  }
  function deverrouillerOrientation() {
    if (!orientationVerrouillee) return;
    orientationVerrouillee = false;
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch {}
  }
  function restaurerEtatPage() {
    document.body.classList.remove("lock");
    if (stylesCorpsAvantOuverture) {
      document.body.style.overflow = stylesCorpsAvantOuverture.overflow;
      document.body.style.pointerEvents = stylesCorpsAvantOuverture.pointerEvents;
      stylesCorpsAvantOuverture = null;
    }
    racine.classList.remove("is-fullscreen");
    deverrouillerOrientation();
  }
  function synchroniserPleinEcran() {
    const actif = estEnPleinEcran();
    racine.classList.toggle("is-fullscreen", actif);
    // Quitter le plein écran ne doit pas fermer le lecteur ni laisser la page verrouillée.
    etaitEnPleinEcran = actif;
    if (!actif) { deverrouillerOrientation(); restaurerEtatPage(); }
  }
  function quitterPleinEcran() {
    try {
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
      else if (video.webkitDisplayingFullscreen && video.webkitExitFullscreen) video.webkitExitFullscreen();
    } catch {}
  }
  function fermer(force = false) {
    if (!force && estEnPip()) { arreterAmbiance(); return false; }
    const etaitOuvert = !racine.hidden;
    quitterPleinEcran();
    arreterAmbiance(); video.pause(); video.removeAttribute("src"); video.load();
    racine.classList.remove("is-open", "is-idle", "is-ended", "is-fullscreen"); racine.hidden = true;
    clearTimeout(minuteurIdle); spinner.hidden = true; erreur.hidden = true;
    restaurerEtatPage(); etaitEnPleinEcran = false;
    if (etaitOuvert && focusAvant && document.contains(focusAvant)) focusAvant.focus();
    return true;
  }
  function ouvrir(index) {
    if (!liste.length) return;
    position = (index + liste.length) % liste.length; focusAvant = document.activeElement;
    const item = liste[position]; racine.querySelector("[data-title]").textContent = item.title || "Opening";
    racine.querySelector("[data-meta]").textContent = `${item.anime} · ${item.number || "Opening"} · ${item.artist || "Artiste non renseigné"}`;
    racine.querySelector(".opening-backdrop").style.backgroundImage = item.cover ? `url("${String(item.cover).replace(/["\\]/g, "\\$&")}")` : "none";
    erreur.hidden = true; spinner.hidden = false; racine.hidden = false; racine.classList.remove("is-ended"); finAtteinte = false; echantillonnageBloque = false; arreterAmbiance(); couleurTheme();
    if (!stylesCorpsAvantOuverture) stylesCorpsAvantOuverture = { overflow: document.body.style.overflow, pointerEvents: document.body.style.pointerEvents };
    document.body.classList.add("lock"); document.body.style.overflow = "hidden";
    video.pause(); video.loop = boucleActive; video.src = String(item.video); video.load(); video.volume = Number(range.value); video.muted = video.volume === 0;
    racine.querySelector(".opening-close").focus(); majLecture(); majVolume();
    requestAnimationFrame(() => racine.classList.add("is-open")); jouer(); montrerControles();
  }
  function jouer() { const promesse = video.play(); if (promesse && promesse.catch) promesse.catch(() => { if (!video.error) { /* Lecture automatique refusée : commandes accessibles à l’utilisateur. */ majLecture(); } }); }
  function chercher(pct) { if (video.duration) { video.currentTime = Math.max(0, Math.min(1, pct)) * video.duration; mettreAJour(); } }
  function chercherDepuis(e) { const rect = timeline.getBoundingClientRect(); chercher((e.clientX - rect.left) / rect.width); }
  function montrerControles() { racine.classList.remove("is-idle"); clearTimeout(minuteurIdle); if (!video.paused) minuteurIdle = setTimeout(() => racine.classList.add("is-idle"), 2600); }
  racine.querySelector(".opening-close").addEventListener("click", fermer);
  racine.addEventListener("click", (e) => { if (e.target === racine || e.target.classList.contains("opening-backdrop")) fermer(); });
  racine.addEventListener("pointermove", montrerControles); racine.addEventListener("pointerdown", montrerControles);
  racine.querySelector('[data-action="play"]').addEventListener("click", () => { if (finAtteinte) { video.currentTime = 0; finAtteinte = false; racine.classList.remove("is-ended"); jouer(); } else video.paused ? jouer() : video.pause(); });
  boutonBoucle.addEventListener("click", () => { boucleActive = !boucleActive; video.loop = boucleActive; try { localStorage.setItem(cleBoucle, String(boucleActive)); } catch {} majOptions(); });
  boutonAuto.addEventListener("click", () => { autoSuivant = !autoSuivant; try { localStorage.setItem(cleAuto, String(autoSuivant)); } catch {} majOptions(); });
  boutonNeon.addEventListener("click", () => { qualiteNeon = ({ high: "eco", eco: "off", off: "high" })[qualiteNeon]; try { localStorage.setItem(cleNeon, qualiteNeon); } catch {} arreterAmbiance(); majOptions(); if (qualiteNeon === "off") couleurTheme(); else lancerAmbiance(); });
  racine.querySelector('[data-action="prev"]').addEventListener("click", () => ouvrir(position - 1));
  racine.querySelector('[data-action="next"]').addEventListener("click", () => ouvrir(position + 1));
  const boutonPleinEcran = racine.querySelector('[data-action="fullscreen"]');
  // Keep the control available even on mobile browsers without the standard API.
  boutonPleinEcran.hidden = false;
  boutonPleinEcran.disabled = false;
  boutonPleinEcran.addEventListener('click', async () => {
    if (estEnPleinEcran()) { quitterPleinEcran(); return; }
    const demandes = [
      [racine, "requestFullscreen"], [video, "requestFullscreen"],
      [racine, "webkitRequestFullscreen"], [video, "webkitRequestFullscreen"],
      [video, "webkitEnterFullscreen"]
    ];
    let lance = false;
    for (const [cible, methode] of demandes) {
      if (typeof cible[methode] !== "function") continue;
      try {
        // Prefixed WebKit/iOS methods commonly return undefined despite succeeding.
        const resultat = cible[methode]();
        if (resultat && typeof resultat.then === "function") await resultat;
        lance = true; break;
      } catch {}
    }
    if (lance) {
      etaitEnPleinEcran = true;
      racine.classList.add("is-fullscreen");
      try { if (screen.orientation && screen.orientation.lock) { await screen.orientation.lock("landscape"); orientationVerrouillee = true; } } catch { orientationVerrouillee = false; }
    }
  });
  document.addEventListener("fullscreenchange", synchroniserPleinEcran);
  document.addEventListener("webkitfullscreenchange", synchroniserPleinEcran);
  video.addEventListener("webkitbeginfullscreen", () => { etaitEnPleinEcran = true; racine.classList.add("is-fullscreen"); });
  video.addEventListener("webkitendfullscreen", () => { racine.classList.remove("is-fullscreen"); etaitEnPleinEcran = false; restaurerEtatPage(); });
  racine.querySelector('[data-action="mute"]').addEventListener("click", () => { video.muted = !video.muted; if (!video.muted && video.volume === 0) video.volume = Number(range.value) || volumeSauve; majVolume(); });
  range.addEventListener("input", () => { video.volume = Number(range.value); video.muted = video.volume === 0; try { localStorage.setItem(cleVolume, String(video.volume)); } catch {} majVolume(); });
  timeline.addEventListener("pointerdown", (e) => { enDrag = true; timeline.setPointerCapture(e.pointerId); chercherDepuis(e); });
  timeline.addEventListener("pointermove", (e) => { if (enDrag) chercherDepuis(e); });
  timeline.addEventListener("pointerup", (e) => { if (enDrag) chercherDepuis(e); enDrag = false; });
  timeline.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); video.currentTime = Math.max(0, Math.min(video.duration || Infinity, video.currentTime + (e.key === "ArrowRight" ? 5 : -5))); } });
  video.addEventListener("loadstart", () => { spinner.hidden = false; erreur.hidden = true; });
  video.addEventListener("waiting", () => { spinner.hidden = false; });
  video.addEventListener("canplay", () => { spinner.hidden = true; });
  video.addEventListener("playing", () => { spinner.hidden = true; majLecture(); montrerControles(); lancerAmbiance(); });
  video.addEventListener("pause", () => { arreterAmbiance(); majLecture(); }); video.addEventListener("timeupdate", mettreAJour); video.addEventListener("progress", mettreAJour);
  video.addEventListener("loadedmetadata", () => { spinner.hidden = true; mettreAJour(); });
  video.addEventListener("ended", () => {
    arreterAmbiance();
    if (video.loop) return;
    if (autoSuivant && liste.length > 1) { ouvrir(position + 1); return; }
    finAtteinte = true; racine.classList.add("is-ended"); majLecture();
  });
  video.addEventListener("error", () => { spinner.hidden = true; erreur.hidden = false; });
  video.addEventListener("volumechange", majVolume);
  video.addEventListener("enterpictureinpicture", arreterAmbiance);
  video.addEventListener("leavepictureinpicture", () => { if (!document.hidden) lancerAmbiance(); });
  video.addEventListener("webkitpresentationmodechanged", () => {
    if (estEnPip()) arreterAmbiance(); else if (!document.hidden) lancerAmbiance();
  });
  if ("mediaSession" in navigator) {
    try {
      navigator.mediaSession.setActionHandler("play", () => jouer());
      navigator.mediaSession.setActionHandler("pause", () => video.pause());
      navigator.mediaSession.setActionHandler("seekbackward", (details) => { video.currentTime = Math.max(0, video.currentTime - (details.seekOffset || 10)); });
      navigator.mediaSession.setActionHandler("seekforward", (details) => { video.currentTime = Math.min(video.duration || Infinity, video.currentTime + (details.seekOffset || 10)); });
      navigator.mediaSession.setActionHandler("seekto", (details) => { if (Number.isFinite(details.seekTime)) video.currentTime = details.seekTime; });
    } catch {}
  }
  document.addEventListener("keydown", (e) => {
    if (racine.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); fermer(); return; }
    if (e.target.matches("input,textarea,select,[contenteditable=true]")) return;
    const key = e.key.toLowerCase();
    if (e.code === "Space" || key === " ") { e.preventDefault(); video.paused ? jouer() : video.pause(); }
    else if (key === "arrowleft") video.currentTime = Math.max(0, video.currentTime - 5);
    else if (key === "arrowright") video.currentTime = Math.min(video.duration || Infinity, video.currentTime + 5);
    else if (key === "arrowup" || key === "arrowdown") { e.preventDefault(); video.volume = Math.max(0, Math.min(1, video.volume + (key === "arrowup" ? .05 : -.05))); video.muted = video.volume === 0; range.value = String(video.volume); try { localStorage.setItem(cleVolume, String(video.volume)); } catch {} }
    else if (key === "m") { video.muted = !video.muted; majVolume(); }
    else if (key === "l") boutonBoucle.click();
    else if (key === "f") racine.querySelector('[data-action="fullscreen"]').click();
    else return;
    montrerControles();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      arreterAmbiance();
      if (!racine.hidden && !estEnPip()) fermer();
    } else { synchroniserPleinEcran(); lancerAmbiance(); }
  });
  try {
    const mediaMouvementReduit = window.matchMedia("(prefers-reduced-motion: reduce)");
    mediaMouvementReduit.addEventListener("change", (e) => { if (e.matches) { arreterAmbiance(); couleurTheme(); } else lancerAmbiance(); });
  } catch {}
  window.addEventListener("hashchange", () => { if (location.hash !== "#opening") fermer(); });
  window.addEventListener("pagehide", () => { arreterAmbiance(); if (!estEnPip()) fermer(); });
  window.addEventListener("pageshow", () => { if (!estEnPleinEcran()) restaurerEtatPage(); });
  window.addEventListener("keydown", (e) => { if (!racine.hidden && e.key === "Tab") { const elements = [...racine.querySelectorAll('button:not([disabled]),input:not([disabled]),[tabindex="0"]')]; if (!elements.length) return; const premier = elements[0], dernier = elements[elements.length - 1]; if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier.focus(); } else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); } } });
})();

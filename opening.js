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
    auto: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h13a4 4 0 0 1 0 8H7m10-4 4 4-4 4M7 3 3 7l4 4"/></svg>',
    pip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3zM12 11h6v5h-6z"/></svg>'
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
  racine.setAttribute("role", "dialog"); racine.setAttribute("aria-modal", "true"); racine.setAttribute("aria-label", "Lecteur vidéo des openings"); racine.setAttribute("tabindex", "-1");
  racine.innerHTML = `<div class="opening-backdrop"></div><div class="opening-player-inner"><header class="opening-player-header"><div class="opening-player-titles"><h2 data-title></h2><p data-meta></p></div><button class="opening-close" type="button" aria-label="Fermer le lecteur">${icone("close")}</button></header><div class="opening-screen"><video class="opening-video" playsinline preload="metadata"></video><span class="opening-spinner" aria-hidden="true"></span><div class="opening-error" hidden role="alert">Impossible de lire cette vidéo. Vérifie le chemin du fichier, son format et sa disponibilité.</div></div><div class="opening-player-controls"><div class="opening-control-row"><div class="opening-primary-controls"><button type="button" class="opening-control" data-action="play" aria-label="Lire">${icone("play")}</button><button type="button" class="opening-control" data-action="prev" aria-label="Opening précédent">${icone("prev")}</button><button type="button" class="opening-control" data-action="next" aria-label="Opening suivant" title="Opening suivant">${icone("next")}</button><button type="button" class="opening-control" data-action="loop" aria-label="Répéter cet opening : désactivé" aria-pressed="false" title="Répéter cet opening (L)">${icone("loop")}</button><button type="button" class="opening-control" data-action="autonext" aria-label="Lecture auto : désactivée" aria-pressed="false" title="Lecture auto : désactivée">${icone("auto")}</button><span class="opening-time"><span data-current>0:00</span> / <span data-duration>0:00</span></span><div class="opening-timeline" role="slider" tabindex="0" aria-label="Position dans la vidéo" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="opening-buffered"></span><span class="opening-progress"></span><span class="opening-knob"></span></div></div><div class="opening-secondary-controls"><span class="opening-volume"><button type="button" class="opening-control" data-action="mute" aria-label="Couper le son">${icone("volume")}</button><input type="range" min="0" max="1" step="0.01" aria-label="Volume"></span><button type="button" class="opening-control opening-quality-control" data-action="neon" aria-label="Qualité du néon : désactivée" aria-pressed="false" title="Qualité du néon : désactivée">Néon : désactivé</button><button type="button" class="opening-control opening-ambiance-control" data-action="ambiance" aria-label="Ambiance : désactivée" aria-pressed="false" title="Ambiance : désactivée">Ambiance</button><button type="button" class="opening-control" data-action="pip" aria-label="Image dans l’image" title="Image dans l’image">${icone("pip")}</button><button type="button" class="opening-control" data-action="fullscreen" aria-label="Plein écran">${icone("full")}</button></div></div></div></div>`;
  document.body.append(racine);
  const video = racine.querySelector("video"), spinner = racine.querySelector(".opening-spinner"), erreur = racine.querySelector(".opening-error");
  const progress = racine.querySelector(".opening-progress"), buffered = racine.querySelector(".opening-buffered"), knob = racine.querySelector(".opening-knob");
  const timeline = racine.querySelector(".opening-timeline"), range = racine.querySelector('input[type="range"]');
  const btnPlay = racine.querySelector('[data-action="play"]'), current = racine.querySelector("[data-current]"), duration = racine.querySelector("[data-duration]");
  const cleVolume = "animenote-opening-volume";
  const cleBoucle = "animenote-opening-loop-v1";
  const cleAuto = "animenote-opening-autonext-v2";
  const cleAmbiance = "animenote-opening-ambiance-v1";
  const cleNeon = "animenote-opening-neon-quality-v1";
  const boutonBoucle = racine.querySelector('[data-action="loop"]');
  const boutonAuto = racine.querySelector('[data-action="autonext"]');
  const boutonAmbiance = racine.querySelector('[data-action="ambiance"]');
  const boutonNeon = racine.querySelector('[data-action="neon"]');
  const ecran = racine.querySelector(".opening-screen");
  let position = 0, minuteurIdle = 0, focusAvant = null, enDrag = false, finAtteinte = false;
  let echantillonnageRAF = 0, echantillonnageBloque = false;
  let mesuresRAF = 0, mesuresMinuteur = 0, mesuresInstallees = false, transitionPleinEcran = false, minuteurTransition = 0;
  const toileAmbiante = document.createElement("canvas"); toileAmbiante.width = 16; toileAmbiante.height = 9;
  let contexteAmbiant = null;
  try { contexteAmbiant = toileAmbiante.getContext("2d", { willReadFrequently: true }); } catch {}
  let boucleActive = false, autoSuivant = false, ambianceActive = false, qualiteNeon = "off";
  try { boucleActive = localStorage.getItem(cleBoucle) === "true"; autoSuivant = localStorage.getItem(cleAuto) === "true"; ambianceActive = localStorage.getItem(cleAmbiance) === "true"; const qualiteSauvee = localStorage.getItem(cleNeon); if (["high", "eco", "off"].includes(qualiteSauvee)) qualiteNeon = qualiteSauvee; } catch {}
  video.loop = boucleActive;
  function majBoutonAmbiance() {
    boutonAmbiance.classList.toggle("is-active", ambianceActive);
    const presse = String(ambianceActive);
    const libelle = `Ambiance : ${ambianceActive ? "activée" : "désactivée"}`;
    if (boutonAmbiance.getAttribute("aria-pressed") !== presse) boutonAmbiance.setAttribute("aria-pressed", presse);
    if (boutonAmbiance.getAttribute("aria-label") !== libelle) boutonAmbiance.setAttribute("aria-label", libelle);
    if (boutonAmbiance.title !== libelle) boutonAmbiance.title = libelle;
  }
  function majOptions() {
    boutonBoucle.classList.toggle("is-active", boucleActive); boutonBoucle.setAttribute("aria-pressed", String(boucleActive));
    boutonBoucle.setAttribute("aria-label", `Répéter cet opening : ${boucleActive ? "activé" : "désactivé"}`);
    boutonBoucle.title = `Répéter cet opening (L) : ${boucleActive ? "activé" : "désactivé"}`;
    boutonAuto.classList.toggle("is-active", autoSuivant); boutonAuto.setAttribute("aria-pressed", String(autoSuivant));
    boutonAuto.setAttribute("aria-label", `Lecture auto : ${autoSuivant ? "activée" : "désactivée"}`);
    boutonAuto.title = `Lecture auto : ${autoSuivant ? "activée" : "désactivée"}`;
    const libellesNeon = { high: "élevée", eco: "éco", off: "désactivée" };
    boutonNeon.textContent = `Néon : ${qualiteNeon === "high" ? "élevé" : libellesNeon[qualiteNeon]}`;
    boutonNeon.classList.toggle("is-active", qualiteNeon !== "off");
    boutonNeon.setAttribute("aria-label", `Qualité du néon : ${libellesNeon[qualiteNeon]}`);
    boutonNeon.setAttribute("aria-pressed", String(qualiteNeon !== "off"));
    boutonNeon.title = `Qualité du néon : ${libellesNeon[qualiteNeon]} (cliquer pour modifier)`;
    racine.dataset.neon = qualiteNeon;
    racine.classList.toggle("is-neon", qualiteNeon !== "off");
  }
  majOptions(); majBoutonAmbiance();
  const bordsAmbiants = ["top", "right", "bottom", "left"];
  const couleurParDefaut = [255, 43, 214];
  const couleursActuelles = Object.fromEntries(bordsAmbiants.map((bord) => [bord, [...couleurParDefaut]]));
  let luminanceActuelle = 0.35, dernierEchantillon = 0;
  const appareilEco = (Number(navigator.hardwareConcurrency) > 0 && Number(navigator.hardwareConcurrency) <= 4) ||
    (Number(navigator.deviceMemory) > 0 && Number(navigator.deviceMemory) <= 2);
  if (appareilEco) { toileAmbiante.width = 8; toileAmbiante.height = 4; try { contexteAmbiant = toileAmbiante.getContext("2d", { willReadFrequently: true }); } catch {} }
  function rgbDepuisCSS(couleur) {
    const rgb = couleur.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    const hex = couleur.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (rgb) return [1, 2, 3].map((i) => Math.max(0, Math.min(255, Number(rgb[i]))));
    if (hex) { let h = hex[1]; if (h.length === 3) h = [...h].map((c) => c + c).join(""); return [0,2,4].map((i) => parseInt(h.slice(i,i+2),16)); }
    return [...couleurParDefaut];
  }
  function couleurTheme() {
    let couleur = "rgb(255, 43, 214)";
    try { couleur = getComputedStyle(document.documentElement).getPropertyValue("--f").trim() || couleur; } catch {}
    const rgb = rgbDepuisCSS(couleur);
    bordsAmbiants.forEach((bord) => { couleursActuelles[bord] = [...rgb]; racine.style.setProperty(`--glow-${bord}`, `rgb(${rgb.join(",")})`); });
    racine.style.setProperty("--glow-edge", `rgb(${rgb.join(",")})`);
    racine.style.setProperty("--ambience-opacity", ambianceActive ? "38%" : "0%");
    racine.classList.toggle("is-ambiance", ambianceActive);
    racine.style.setProperty("--ambience-blur", ambianceActive ? "18px" : "0px");
  }
  function arreterAmbiance() { if (echantillonnageRAF) cancelAnimationFrame(echantillonnageRAF); echantillonnageRAF = 0; }
  function moyenneImage(image) {
    let r=0,g=0,b=0,n=0;
    for(let i=0;i<image.data.length;i+=4){r+=image.data[i];g+=image.data[i+1];b+=image.data[i+2];n++;}
    return [r/n,g/n,b/n];
  }
  function moyenneBord(image, bord) {
    let r=0,g=0,b=0,n=0; const w=image.width,h=image.height;
    if (bord === "top" || bord === "bottom") { const y = bord === "top" ? 0 : h-1; for(let x=0;x<w;x++){const i=(y*w+x)*4;r+=image.data[i];g+=image.data[i+1];b+=image.data[i+2];n++;} }
    else { const x = bord === "left" ? 0 : w-1; for(let y=0;y<h;y++){const i=(y*w+x)*4;r+=image.data[i];g+=image.data[i+1];b+=image.data[i+2];n++;} }
    return [r/n,g/n,b/n];
  }
  function luminance(rgb) { return (0.2126*rgb[0] + 0.7152*rgb[1] + 0.0722*rgb[2]) / 255; }
  function haloDepuisLuminance(l) {
    const clamped = Math.max(0, Math.min(1, l));
    // Un plancher généreux garde le halo perceptible dans les scènes sombres;
    // les scènes lumineuses gagnent nettement en portée et en intensité.
    return { spread: Math.round(26 + clamped * 42), opacity: +(0.58 + clamped * 0.34).toFixed(3), blur: Math.round(34 + clamped * 48) };
  }
  function echantillonnerAmbiance(now) {
    echantillonnageRAF = 0;
    if (racine.hidden || !racine.isConnected || document.hidden || video.paused || !ambianceActive || echantillonnageBloque || transitionPleinEcran || estEnPleinEcran()) return;
    if (now - dernierEchantillon >= (appareilEco ? 500 : 115)) {
      const elapsed = dernierEchantillon ? Math.max(0, now - dernierEchantillon) : 115;
      try {
        if (!contexteAmbiant || !video.videoWidth || !video.videoHeight) throw new Error("Image vidéo indisponible");
        contexteAmbiant.drawImage(video, 0, 0, toileAmbiante.width, toileAmbiante.height);
        const image = contexteAmbiant.getImageData(0, 0, toileAmbiante.width, toileAmbiante.height);
        const moyenne = appareilEco ? moyenneImage(image) : null;
        const cibles = appareilEco ? Object.fromEntries(bordsAmbiants.map((bord)=>[bord,moyenne])) : Object.fromEntries(bordsAmbiants.map((bord)=>[bord,moyenneBord(image,bord)]));
        const sceneMoyenne = moyenne || bordsAmbiants.reduce((sum,bord)=>sum.map((v,i)=>v+cibles[bord][i]/4),[0,0,0]);
        const alpha = 1 - Math.exp(-elapsed / 500);
        bordsAmbiants.forEach((bord) => {
          for(let i=0;i<3;i++) couleursActuelles[bord][i] += (cibles[bord][i]-couleursActuelles[bord][i])*alpha;
          racine.style.setProperty(`--glow-${bord}`, `rgb(${couleursActuelles[bord].map(Math.round).join(",")})`);
        });
        // En scènes très sombres, réinjecte un peu de couleur du thème pour garder un halo perceptible.
        bordsAmbiants.forEach((bord) => {
          const c = couleursActuelles[bord], lum = luminance(c);
          if (lum < 0.24) {
            const theme = couleurParDefaut;
            const force = (0.24 - lum) / 0.24 * 0.62;
            const vif = c.map((canal,i)=>Math.max(0, Math.min(255, canal*(1-force)+theme[i]*force)));
            racine.style.setProperty(`--glow-${bord}`, `rgb(${vif.map(Math.round).join(",")})`);
          }
        });
        const bordMoyen = bordsAmbiants.reduce((sum,bord)=>sum.map((v,i)=>v+couleursActuelles[bord][i]/4),[0,0,0]);
        const luminanceBord = luminance(bordMoyen);
        const teinteHalo = luminanceBord < 0.24 ? bordMoyen.map((canal,i)=>canal*(1-((0.24-luminanceBord)/0.24*0.62))+couleurParDefaut[i]*((0.24-luminanceBord)/0.24*0.62)) : bordMoyen;
        racine.style.setProperty("--glow-edge", `rgb(${teinteHalo.map(Math.round).join(",")})`);
        const cibleLum = luminance(sceneMoyenne); luminanceActuelle += (cibleLum-luminanceActuelle)*alpha;
        const halo = haloDepuisLuminance(luminanceActuelle);
        racine.style.setProperty("--ambience-opacity", `${halo.opacity * 100}%`);
        racine.style.setProperty("--ambience-spread", `${halo.spread}px`);
        racine.style.setProperty("--ambience-blur", `${halo.blur}px`);
        dernierEchantillon = now;
      } catch {
        echantillonnageBloque = true; arreterAmbiance(); couleurTheme(); return;
      }
    }
    echantillonnageRAF = requestAnimationFrame(echantillonnerAmbiance);
  }
  function mouvementReduit() { try { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } }
  function lancerAmbiance() { if (mouvementReduit() || !ambianceActive || transitionPleinEcran || estEnPleinEcran()) { arreterAmbiance(); return; } if (!echantillonnageBloque && !echantillonnageRAF && !racine.hidden && !document.hidden && !video.paused) echantillonnageRAF = requestAnimationFrame(echantillonnerAmbiance); }
  function calculerTailleVideo(largeur, hauteur, marge=0, ratio=0) {
    const w = Math.max(0, Number(largeur) - marge * 2), h = Math.max(0, Number(hauteur) - marge * 2);
    const rapport = Number.isFinite(ratio) && ratio > 0 ? ratio : 16 / 9;
    if (!w || !h) return { width: 0, height: 0 };
    const width = Math.min(w, h * rapport), height = width / rapport;
    return { width: Math.floor(width), height: Math.floor(height) };
  }
  function rapportVideo() {
    return video.videoWidth > 0 && video.videoHeight > 0 ? video.videoWidth / video.videoHeight : 16 / 9;
  }
  function ajusterVideo() {
    if (racine.hidden || !racine.isConnected || !video.isConnected || (!ambianceActive && !estEnPleinEcran())) { nettoyerTailleVideo(); return; }
    try {
      const rect = ecran.getBoundingClientRect();
      let largeur = ecran.clientWidth || rect.width;
      let hauteur = ecran.clientHeight || rect.height;
      // En plein écran, mesurer le conteneur réel après application des zones sûres et des commandes.
      // Si le navigateur passe directement la vidéo en plein écran, utiliser son viewport réel.
      const pleinEcranVideo = document.fullscreenElement === video || document.webkitFullscreenElement === video || video.webkitDisplayingFullscreen === true;
      if (pleinEcranVideo) {
        const viewport = window.visualViewport;
        const css = getComputedStyle(racine);
        const safe = (name) => Math.max(0, parseFloat(css.getPropertyValue(name)) || 0);
        const safeW = safe("--opening-safe-left") + safe("--opening-safe-right");
        const safeH = safe("--opening-safe-top") + safe("--opening-safe-bottom");
        largeur = Math.max(0, ((viewport && viewport.width) || window.innerWidth) - safeW);
        hauteur = Math.max(0, ((viewport && viewport.height) || window.innerHeight) - safeH);
      } else if (!largeur || !hauteur) {
        const viewport = window.visualViewport;
        largeur = largeur || (viewport && viewport.width) || window.innerWidth;
        hauteur = hauteur || (viewport && viewport.height) || window.innerHeight;
      }
      if (!largeur || !hauteur || !Number.isFinite(largeur) || !Number.isFinite(hauteur)) return;
      const taille = calculerTailleVideo(largeur, hauteur, 0, rapportVideo());
      if (!taille.width || !taille.height) return;
      video.style.width = `${taille.width}px`; video.style.height = `${taille.height}px`;
      video.style.maxWidth = "100%"; video.style.maxHeight = "100%";
    } catch { /* Le layout peut être indisponible pendant un changement d’orientation. */ }
  }
  function terminerTransitionPleinEcran() {
    if (minuteurTransition) clearTimeout(minuteurTransition);
    minuteurTransition = setTimeout(() => {
      minuteurTransition = 0;
      transitionPleinEcran = false;
      if (racine.isConnected && !racine.hidden && ambianceActive && !estEnPleinEcran()) lancerAmbiance();
      if (racine.isConnected && !racine.hidden) planifierMesure();
    }, 180);
  }
  function planifierMesure() {
    if (mesuresRAF) cancelAnimationFrame(mesuresRAF);
    if (mesuresMinuteur) clearTimeout(mesuresMinuteur);
    if (!racine.isConnected || racine.hidden) return;
    mesuresRAF = requestAnimationFrame(() => { mesuresRAF = 0; ajusterVideo(); });
    // Les événements fullscreen/orientation précèdent souvent la mise à jour du viewport mobile.
    mesuresMinuteur = setTimeout(() => { mesuresMinuteur = 0; if (racine.isConnected && !racine.hidden) ajusterVideo(); }, 160);
  }
  function installerMesuresPleinEcran() {
    if (mesuresInstallees) return;
    mesuresInstallees = true;
    window.addEventListener("resize", planifierMesure, { passive: true });
    window.addEventListener("orientationchange", planifierMesure, { passive: true });
    document.addEventListener("fullscreenchange", planifierMesure);
    document.addEventListener("webkitfullscreenchange", planifierMesure);
    if (window.visualViewport) { window.visualViewport.addEventListener("resize", planifierMesure, { passive: true }); window.visualViewport.addEventListener("scroll", planifierMesure, { passive: true }); }
  }
  function retirerMesuresPleinEcran(force = false) {
    if (!force && ambianceActive && !racine.hidden) { planifierMesure(); return; }
    if (mesuresInstallees) {
      mesuresInstallees = false;
      window.removeEventListener("resize", planifierMesure);
      window.removeEventListener("orientationchange", planifierMesure);
      document.removeEventListener("fullscreenchange", planifierMesure);
      document.removeEventListener("webkitfullscreenchange", planifierMesure);
      if (window.visualViewport) { window.visualViewport.removeEventListener("resize", planifierMesure); window.visualViewport.removeEventListener("scroll", planifierMesure); }
    }
    if (mesuresRAF) cancelAnimationFrame(mesuresRAF);
    if (mesuresMinuteur) clearTimeout(mesuresMinuteur);
    if (force && minuteurTransition) clearTimeout(minuteurTransition);
    mesuresRAF = mesuresMinuteur = 0;
    if (force) { minuteurTransition = 0; transitionPleinEcran = false; }
    nettoyerTailleVideo();
  }
  function nettoyerTailleVideo() { if (!video || !video.style) return; video.style.removeProperty("width"); video.style.removeProperty("height"); video.style.removeProperty("max-width"); video.style.removeProperty("max-height"); }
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
  let orientationVerrouillee = false, fermetureEnCours = false;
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
      document.documentElement.style.overflow = stylesCorpsAvantOuverture.htmlOverflow;
      stylesCorpsAvantOuverture = null;
    }
    if (!estEnPleinEcran()) racine.classList.remove("is-fullscreen");
    retirerMesuresPleinEcran(!ambianceActive || racine.hidden);
    deverrouillerOrientation();
    transitionPleinEcran = false;
  }
  function synchroniserPleinEcran() {
    if (!racine.isConnected) return;
    const actif = estEnPleinEcran();
    transitionPleinEcran = true;
    racine.classList.toggle("is-fullscreen", actif);
    if (actif) {
      arreterAmbiance(); installerMesuresPleinEcran();
      planifierMesure();
    } else {
      retirerMesuresPleinEcran(true);
      deverrouillerOrientation();
      // Quitter le plein écran ne ferme pas le lecteur : conserver son verrouillage de page.
      if (!racine.hidden && ambianceActive) { installerMesuresPleinEcran(); planifierMesure(); }
      terminerTransitionPleinEcran();
    }
    etaitEnPleinEcran = actif;
  }
  async function quitterPleinEcran() {
    try {
      if (document.fullscreenElement && document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitFullscreenElement && document.webkitExitFullscreen) await document.webkitExitFullscreen();
      else if (video.webkitDisplayingFullscreen && video.webkitExitFullscreen) await video.webkitExitFullscreen();
    } catch { /* Le navigateur a pu quitter le mode natif entre la lecture de l’état et l’appel. */ }
  }
  async function fermer(force = false) {
    if (fermetureEnCours) return false;
    if (!force && estEnPip()) { arreterAmbiance(); return false; }
    fermetureEnCours = true;
    const etaitOuvert = !racine.hidden;
    try {
      transitionPleinEcran = true;
      arreterAmbiance();
      await quitterPleinEcran();
      if (!video.isConnected) return false;
      video.pause(); video.removeAttribute("src"); video.load();
      racine.classList.remove("is-open", "is-idle", "is-ended", "is-fullscreen"); racine.hidden = true;
      clearTimeout(minuteurIdle); spinner.hidden = true; erreur.hidden = true;
      restaurerEtatPage(); etaitEnPleinEcran = false;
      if (etaitOuvert && focusAvant && document.contains(focusAvant)) focusAvant.focus();
      return true;
    } catch { restaurerEtatPage(); return false; }
    finally { fermetureEnCours = false; }
  }
  function ouvrir(index) {
    if (!liste.length) return;
    position = (index + liste.length) % liste.length; focusAvant = document.activeElement;
    const item = liste[position]; racine.querySelector("[data-title]").textContent = item.title || "Opening";
    racine.querySelector("[data-meta]").textContent = `${item.anime} · ${item.number || "Opening"} · ${item.artist || "Artiste non renseigné"}`;
    racine.querySelector(".opening-backdrop").style.backgroundImage = item.cover ? `url("${String(item.cover).replace(/["\\]/g, "\\$&")}")` : "none";
    erreur.hidden = true; spinner.hidden = false; racine.hidden = false; racine.classList.remove("is-ended"); finAtteinte = false; echantillonnageBloque = false; dernierEchantillon = 0; arreterAmbiance(); couleurTheme(); if (ambianceActive) requestAnimationFrame(ajusterVideo);
    if (!stylesCorpsAvantOuverture) stylesCorpsAvantOuverture = { overflow: document.body.style.overflow, pointerEvents: document.body.style.pointerEvents, htmlOverflow: document.documentElement.style.overflow };
    document.body.classList.add("lock"); document.body.style.overflow = "hidden"; document.documentElement.style.overflow = "hidden";
    video.pause(); video.loop = boucleActive; video.src = String(item.video); video.load(); video.volume = Number(range.value); video.muted = video.volume === 0;
    racine.focus(); majLecture(); majVolume();
    racine.classList.remove("is-idle"); interactionHUD = false; tapVideoRevealed = false;
    requestAnimationFrame(() => racine.classList.add("is-open")); jouer(); montrerControles();
  }
  function jouer() { const promesse = video.play(); if (promesse && promesse.catch) promesse.catch(() => { if (!video.error) { /* Lecture automatique refusée : commandes accessibles à l’utilisateur. */ majLecture(); } }); }
  function chercher(pct) { if (video.duration) { video.currentTime = Math.max(0, Math.min(1, pct)) * video.duration; mettreAJour(); } }
  function chercherDepuis(e) { const rect = timeline.getBoundingClientRect(); chercher((e.clientX - rect.left) / rect.width); }
  let interactionHUD = false, tapVideoRevealed = false, pointeurSurCommandes = false;
  const zoneCommandes = racine.querySelector(".opening-player-controls");
  const enTeteLecteur = racine.querySelector(".opening-player-header");
  function planifierMasquageControles() {
    clearTimeout(minuteurIdle);
    if (racine.hidden || video.paused || interactionHUD || enDrag) return;
    minuteurIdle = setTimeout(() => {
      minuteurIdle = 0;
      if (!racine.hidden && !video.paused && !interactionHUD && !enDrag) racine.classList.add("is-idle");
    }, 3000);
  }
  function montrerControles() {
    racine.classList.remove("is-idle");
    planifierMasquageControles();
  }
  function debutInteractionHUD() { interactionHUD = true; montrerControles(); }
  function finInteractionHUD() { interactionHUD = false; planifierMasquageControles(); }
  racine.querySelector(".opening-close").addEventListener("click", fermer);
  // Le fond extérieur ne ferme plus le lecteur : seule la croix ou Échap le ferme.
  racine.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") montrerControles(); });
  racine.addEventListener("pointerdown", (e) => { if (e.target !== video && !zoneCommandes.contains(e.target) && racine.classList.contains("is-idle")) montrerControles(); });
  zoneCommandes.addEventListener("pointerdown", (e) => { pointeurSurCommandes = true; debutInteractionHUD(e); });
  const finPointeurCommandes = () => { pointeurSurCommandes = false; finInteractionHUD(); };
  zoneCommandes.addEventListener("pointerup", finPointeurCommandes);
  zoneCommandes.addEventListener("pointercancel", finPointeurCommandes);
  zoneCommandes.addEventListener("lostpointercapture", finPointeurCommandes);
  [zoneCommandes, enTeteLecteur].forEach((zoneInteractive) => {
    zoneInteractive.addEventListener("focusin", () => { montrerControles(); if (!pointeurSurCommandes) interactionHUD = true; });
    zoneInteractive.addEventListener("focusout", () => setTimeout(() => {
      if (!zoneCommandes.contains(document.activeElement) && !enTeteLecteur.contains(document.activeElement)) finInteractionHUD();
    }, 0));
  });
  video.addEventListener("pointerdown", () => {
    if (racine.classList.contains("is-idle")) { tapVideoRevealed = true; montrerControles(); }
  });
  video.addEventListener("click", (e) => {
    e.preventDefault();
    if (tapVideoRevealed) { tapVideoRevealed = false; return; }
    if (video.paused) { montrerControles(); return; }
    if (racine.classList.contains("is-idle")) montrerControles();
    else { clearTimeout(minuteurIdle); racine.classList.add("is-idle"); }
  });
  racine.querySelector('[data-action="play"]').addEventListener("click", () => { if (finAtteinte) { video.currentTime = 0; finAtteinte = false; racine.classList.remove("is-ended"); jouer(); } else video.paused ? jouer() : video.pause(); });
  boutonBoucle.addEventListener("click", () => { boucleActive = !boucleActive; video.loop = boucleActive; try { localStorage.setItem(cleBoucle, String(boucleActive)); } catch {} majOptions(); });
  boutonAuto.addEventListener("click", () => { autoSuivant = !autoSuivant; try { localStorage.setItem(cleAuto, String(autoSuivant)); } catch {} majOptions(); });
  boutonNeon.addEventListener("click", () => { qualiteNeon = ({ high: "eco", eco: "off", off: "high" })[qualiteNeon]; try { localStorage.setItem(cleNeon, qualiteNeon); } catch {} majOptions(); });
  boutonAmbiance.addEventListener("click", () => { ambianceActive = !ambianceActive; try { localStorage.setItem(cleAmbiance, String(ambianceActive)); } catch {} majBoutonAmbiance(); echantillonnageBloque = false; arreterAmbiance(); majOptions(); if (ambianceActive) { installerMesuresPleinEcran(); ajusterVideo(); couleurTheme(); lancerAmbiance(); } else { retirerMesuresPleinEcran(); nettoyerTailleVideo(); couleurTheme(); } });
  racine.querySelector('[data-action="prev"]').addEventListener("click", () => ouvrir(position - 1));
  racine.querySelector('[data-action="next"]').addEventListener("click", () => ouvrir(position + 1));
  const boutonPiP = racine.querySelector('[data-action="pip"]');
  const supportePiP = "pictureInPictureEnabled" in document && document.pictureInPictureEnabled && typeof video.requestPictureInPicture === "function";
  const supporteWebkitPiP = typeof video.webkitSetPresentationMode === "function";
  boutonPiP.hidden = !(supportePiP || supporteWebkitPiP);
  boutonPiP.addEventListener("click", async () => {
    try {
      if (estEnPip()) {
        if (document.pictureInPictureElement === video && document.exitPictureInPicture) await document.exitPictureInPicture();
        else if (supporteWebkitPiP) video.webkitSetPresentationMode("inline");
      } else if (supportePiP) await video.requestPictureInPicture();
      else if (supporteWebkitPiP) video.webkitSetPresentationMode("picture-in-picture");
    } catch { /* Le mode PiP peut être refusé par le navigateur ou la plateforme. */ }
  });
  const boutonPleinEcran = racine.querySelector('[data-action="fullscreen"]');
  // Keep the control available even on mobile browsers without the standard API.
  boutonPleinEcran.hidden = false;
  boutonPleinEcran.disabled = false;
  boutonPleinEcran.addEventListener('click', async () => {
    if (estEnPleinEcran()) { quitterPleinEcran(); return; }
    transitionPleinEcran = true; arreterAmbiance();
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
      installerMesuresPleinEcran(); planifierMesure();
      // Ne pas forcer l’orientation : recalculer selon le viewport réellement disponible.
      terminerTransitionPleinEcran();
    } else { transitionPleinEcran = false; if (ambianceActive) lancerAmbiance(); }
  });
  document.addEventListener("fullscreenchange", synchroniserPleinEcran);
  document.addEventListener("webkitfullscreenchange", synchroniserPleinEcran);
  video.addEventListener("webkitbeginfullscreen", () => { transitionPleinEcran = true; etaitEnPleinEcran = true; racine.classList.add("is-fullscreen"); installerMesuresPleinEcran(); planifierMesure(); arreterAmbiance(); terminerTransitionPleinEcran(); });
  video.addEventListener("webkitendfullscreen", () => { synchroniserPleinEcran(); });
  racine.querySelector('[data-action="mute"]').addEventListener("click", () => { video.muted = !video.muted; if (!video.muted && video.volume === 0) video.volume = Number(range.value) || volumeSauve; majVolume(); });
  range.addEventListener("input", () => { video.volume = Number(range.value); video.muted = video.volume === 0; try { localStorage.setItem(cleVolume, String(video.volume)); } catch {} majVolume(); });
  timeline.addEventListener("pointerdown", (e) => { enDrag = true; debutInteractionHUD(); timeline.setPointerCapture(e.pointerId); chercherDepuis(e); });
  timeline.addEventListener("pointermove", (e) => { if (enDrag) chercherDepuis(e); });
  timeline.addEventListener("pointerup", (e) => { if (enDrag) chercherDepuis(e); enDrag = false; finInteractionHUD(); });
  timeline.addEventListener("pointercancel", () => { enDrag = false; finInteractionHUD(); });
  timeline.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); video.currentTime = Math.max(0, Math.min(video.duration || Infinity, video.currentTime + (e.key === "ArrowRight" ? 5 : -5))); } });
  video.addEventListener("loadstart", () => { spinner.hidden = false; erreur.hidden = true; });
  video.addEventListener("waiting", () => { spinner.hidden = false; });
  video.addEventListener("canplay", () => { spinner.hidden = true; });
  video.addEventListener("playing", () => { spinner.hidden = true; majLecture(); montrerControles(); lancerAmbiance(); });
  video.addEventListener("pause", () => { arreterAmbiance(); clearTimeout(minuteurIdle); minuteurIdle = 0; racine.classList.remove("is-idle"); majLecture(); }); video.addEventListener("timeupdate", mettreAJour); video.addEventListener("progress", mettreAJour);
  video.addEventListener("loadedmetadata", () => { spinner.hidden = true; mettreAJour(); planifierMesure(); });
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
  window.addEventListener("pageshow", () => { if (racine.isConnected && !racine.hidden) planifierMesure(); });
  window.addEventListener("pageshow", () => { if (!estEnPleinEcran()) restaurerEtatPage(); });
  window.addEventListener("keydown", (e) => { if (!racine.hidden && e.key === "Tab") { const elements = [...racine.querySelectorAll('button:not([disabled]),input:not([disabled]),[tabindex="0"]')]; if (!elements.length) return; const premier = elements[0], dernier = elements[elements.length - 1]; if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier.focus(); } else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); } } });
})();

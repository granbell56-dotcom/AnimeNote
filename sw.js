const CACHE = "animenote-v20";
const CACHE_IMAGES = "animenote-images-v1";
const PREFIXE_CACHE = "animenote-";
const DELAI_RESEAU_MS = 3000;
const CONCURRENCE_IMAGES = 4;

const FICHIERS = [
  "./",
  "./index.html",
  "./app.js",
  "./animes.js",
  "./style.css",
  "./OST.js",
  "./op.js",
  "./opening.js",
  "./opening.css",
  "./sw.js",
];

// Pochettes référencées dans op.js : chacune est ajoutée séparément pour qu’une
// image absente ne bloque jamais l’installation du service worker.
const COUVERTURES = [
  "./op_oshino.jpg",
  "./cover_op2Oshino.jpg",
  "./cover_op3Oshino.webp",
  "./cover_op1ChainsawMan.jpg",
  "./cover_op1reze.jpg",
  "./cover_op1demon.jpg",
  "./cover_op2demon.jpg",
  "./cover_op3demon.jpg",
  "./cover_op4demon.jpg",
  "./cover_op5demon.jpg",
];

const urlAccueil = new URL("./index.html", self.registration.scope).href;
const cheminsShell = new Set(FICHIERS.map((fichier) => new URL(fichier, self.registration.scope).pathname));
let prechargementEnCours = null;

async function envoyerAuxPages(message) {
  const pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const page of pages) page.postMessage(message);
}

// Préchargement optionnel des affiches/pochettes : seules les images absentes sont demandées.
async function precacherImages(urls) {
  if (prechargementEnCours) return prechargementEnCours;
  prechargementEnCours = (async () => {
    const uniques = [...new Set(urls.map((url) => new URL(url, self.registration.scope).href))];
    const cache = await caches.open(CACHE_IMAGES);
    const absentes = [];
    for (const url of uniques) {
      if (!await cache.match(url)) absentes.push(url);
    }
    // Aucun téléchargement ni barre de progression si tout est déjà en cache.
    if (!absentes.length) {
      if (uniques.length) await envoyerAuxPages({ type: "images-terminees", termines: uniques.length, total: uniques.length, echecs: 0 });
      return;
    }

    let termines = 0;
    let echecs = 0;
    await envoyerAuxPages({ type: "images-progression", termines, total: absentes.length, echecs });
    let prochain = 0;
    const travailleur = async () => {
      while (prochain < absentes.length) {
        const url = absentes[prochain++];
        try {
          const externe = new URL(url).origin !== self.location.origin;
          const requete = new Request(url, { mode: externe ? "no-cors" : "same-origin", cache: "reload" });
          const reponse = await fetch(requete);
          if (reponse.type !== "opaque" && !reponse.ok) throw new Error(`HTTP ${reponse.status}`);
          await cache.put(requete, reponse);
        } catch (erreur) {
          echecs++;
          console.warn("Image introuvable ou non mise en cache :", url, erreur);
        } finally {
          termines++;
          await envoyerAuxPages({ type: "images-progression", termines, total: absentes.length, echecs });
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(CONCURRENCE_IMAGES, absentes.length) }, travailleur));
    await envoyerAuxPages({ type: "images-terminees", termines, total: absentes.length, echecs });
  })();
  try {
    return await prechargementEnCours;
  } finally {
    prechargementEnCours = null;
  }
}

self.addEventListener("message", (event) => {
  if (!event.data || event.data.type !== "precharger-images" || !Array.isArray(event.data.urls)) return;
  event.waitUntil(precacherImages(event.data.urls).catch((erreur) => {
    console.error("Échec du téléchargement des images :", erreur);
  }));
});

// Prépare chaque ressource indépendamment : une absence n'empêche pas l'installation.
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const fichiers = [
      ...[...new Set(FICHIERS)].map((path) => ({ path, cache: CACHE })),
      ...[...new Set(COUVERTURES)].map((path) => ({ path, cache: CACHE_IMAGES })),
    ];
    const total = fichiers.length;
    let termines = 0;
    let echecs = 0;
    await envoyerAuxPages({ type: "cache-progression", termines, total });
    const cachesParNom = new Map([
      [CACHE, await caches.open(CACHE)],
      [CACHE_IMAGES, await caches.open(CACHE_IMAGES)],
    ]);
    for (const fichier of fichiers) {
      try {
        const url = new URL(fichier.path, self.registration.scope);
        await cachesParNom.get(fichier.cache).add(new Request(url, { cache: "reload" }));
      } catch (erreur) {
        echecs++;
        console.warn("Fichier non précaché :", fichier.path, erreur);
      } finally {
        termines++;
        await envoyerAuxPages({ type: "cache-progression", termines, total });
      }
    }
    await envoyerAuxPages({ type: "cache-bilan", termines, total, echecs });
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const noms = await caches.keys();
    await Promise.all(noms
      .filter((nom) => nom.startsWith(PREFIXE_CACHE) && nom !== CACHE && nom !== CACHE_IMAGES)
      .map((nom) => caches.delete(nom)));
    await self.clients.claim();
  })());
});

function estImage(requete, url) {
  return requete.destination === "image" || /\.(?:avif|gif|jpe?g|png|svg|webp)(?:$|[?#])/i.test(url.href);
}

function estFichierShell(url) {
  return url.origin === self.location.origin && cheminsShell.has(url.pathname);
}

self.addEventListener("fetch", (event) => {
  const requete = event.request;
  if (requete.method !== "GET") return;

  const url = new URL(requete.url);
  // Les requêtes Range des lecteurs audio restent gérées directement par le navigateur/serveur.
  if (requete.headers.has("range") || requete.destination === "audio" || /\.mp3(?:$|[?#])/i.test(url.href)) return;
  // Les lecteurs vidéo gardent la gestion du média et des requêtes de plage côté navigateur/serveur.
  if (/\.(?:mp4|webm)(?:$|[?#])/i.test(url.href)) return;

  if (estImage(requete, url)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_IMAGES);
      const copie = await cache.match(requete.url);
      if (copie) return copie;
      try {
        const reponse = await fetch(requete);
        if (reponse.ok || reponse.type === "opaque") await cache.put(requete, reponse.clone());
        return reponse;
      } catch {
        return new Response("Cette image n’est pas disponible hors connexion.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
    })());
    return;
  }

  // Réseau d'abord pour le shell : évite les fichiers périmés, avec repli rapide hors ligne.
  if (url.origin === self.location.origin && (requete.mode === "navigate" || estFichierShell(url))) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const controller = new AbortController();
      let minuterie;
      try {
        const requeteFraiche = new Request(requete, { cache: "no-cache", signal: controller.signal });
        const delai = new Promise((_, rejeter) => {
          minuterie = setTimeout(() => {
            controller.abort();
            rejeter(new Error("Délai réseau dépassé"));
          }, DELAI_RESEAU_MS);
        });
        const reponse = await Promise.race([fetch(requeteFraiche), delai]);
        clearTimeout(minuterie);
        if (reponse.ok) await cache.put(requete, reponse.clone());
        if (reponse.ok) return reponse;
        const copieErreur = await cache.match(requete, { ignoreSearch: true });
        return copieErreur || reponse;
      } catch {
        clearTimeout(minuterie);
        let copie = await cache.match(requete, { ignoreSearch: true });
        if (!copie && requete.mode === "navigate") copie = await cache.match(urlAccueil);
        return copie || new Response("Ce fichier n’est pas disponible hors connexion.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
    })());
  }
});

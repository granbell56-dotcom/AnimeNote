const CACHE = "animenote-v2";
const PREFIXE_CACHE = "animenote-";

const FICHIERS = [
  "./",
  "./index.html",
  "./app.js",
  "./animes.js",
  "./style.css",

];

const urlAccueil = new URL("./index.html", self.registration.scope).href;

// 1. Enregistre les fichiers et informe la page de l’avancement.
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const pages = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true,
    });

    const envoyer = (message) => {
      for (const page of pages) page.postMessage(message);
    };

    const fichiers = [...new Set(FICHIERS)];
    const total = fichiers.length;
    let termines = 0;

    envoyer({ type: "cache-progression", termines, total });

    try {
      const cache = await caches.open(CACHE);

      for (const fichier of fichiers) {
        const url = new URL(fichier, self.registration.scope);
        // Va chercher la version à jour, sans réutiliser le cache HTTP.
        await cache.add(new Request(url, { cache: "reload" }));

        termines++;
        envoyer({ type: "cache-progression", termines, total });
      }

      await self.skipWaiting();
    } catch (erreur) {
      await caches.delete(CACHE);
      envoyer({ type: "cache-erreur" });
      console.error("Échec de la préparation hors connexion :", erreur);
      throw erreur;
    }
  })());
});

// 2. Supprime les anciens caches d’AnimeNote après une installation réussie.
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const noms = await caches.keys();

    await Promise.all(
      noms
        .filter((nom) => nom.startsWith(PREFIXE_CACHE) && nom !== CACHE)
        .map((nom) => caches.delete(nom))
    );

    await self.clients.claim();
  })());
});

// 3. Sert les fichiers préparés depuis le cache, sinon tente le réseau.
self.addEventListener("fetch", (event) => {
  const requete = event.request;

  if (requete.method !== "GET") return;
  if (new URL(requete.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const copie = await cache.match(requete);

    if (copie) return copie;

    try {
      return await fetch(requete);
    } catch {
      if (requete.mode === "navigate") {
        const accueil = await cache.match(urlAccueil);
        if (accueil) return accueil;
      }

      return new Response("Ce fichier n’est pas disponible hors connexion.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
  })());
});
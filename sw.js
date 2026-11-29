const CACHE = "animenote-v1";

// Remplace ces exemples par les vrais chemins de ton site.
const FICHIERS = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./animes.js",
  "./data/animes.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FICHIERS))
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  if (event.request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(event.request).catch(async () => {
      const cache = await caches.open(CACHE);
      const fichier = await cache.match(event.request);
      if (fichier) return fichier;

      // Si on ouvre une page non enregistrée, affiche l'accueil hors ligne.
      if (event.request.mode === "navigate") {
        const accueil = await cache.match("./index.html");
        if (accueil) return accueil;
      }

      return new Response("Ce fichier n’est pas disponible hors connexion.", {
        status: 503,
      });
    })
  );
});
const CACHE = "animenote-v6";
const CACHE_IMAGES = "animenote-images-v1";
const PREFIXE_CACHE = "animenote-";

const FICHIERS = [
  "./",
  "./index.html",
  "./app.js",
  "./animes.js",
  "./OST.js",
  "./style.css",
];

const urlAccueil = new URL("./index.html", self.registration.scope).href;
let telechargementImages = null;
let signatureImagesTerminee = null;
let resultatImagesTermine = null;

function envoyerAuxPages(message) {
  return self.clients.matchAll({ type: "window", includeUncontrolled: true })
    .then((pages) => pages.forEach((page) => page.postMessage(message)));
}

// Télécharge par petits groupes et laisse une image en erreur sans interrompre le lot.
async function precacherImages(urls) {
  const uniques = [...new Set(urls.map((url) => new URL(url, self.registration.scope).href))];
  const signature = JSON.stringify(uniques);
  if (signature === signatureImagesTerminee && resultatImagesTermine) {
    await envoyerAuxPages(resultatImagesTermine);
    return;
  }
  signatureImagesTerminee = signature;
  const cache = await caches.open(CACHE_IMAGES);
  let termines = 0;
  let echecs = 0;
  await envoyerAuxPages({ type: "images-progression", termines, total: uniques.length, echecs });

  for (let debut = 0; debut < uniques.length; debut += 6) {
    await Promise.all(uniques.slice(debut, debut + 6).map(async (url) => {
      try {
        if (!await cache.match(url)) {
          const externe = new URL(url).origin !== self.location.origin;
          const requete = new Request(url, {
            mode: externe ? "no-cors" : "same-origin",
            cache: "reload",
          });
          const reponse = await fetch(requete);
          // Les réponses opaques (cross-origin / no-cors) sont cacheables, mais leur statut
          // n'est pas vérifiable. Les réponses HTTP lisibles doivent être réussies.
          if (reponse.type !== "opaque" && !reponse.ok) throw new Error("HTTP " + reponse.status);
          await cache.put(requete, reponse);
        }
      } catch (erreur) {
        echecs++;
        console.warn("Image introuvable ou non mise en cache :", url, erreur);
      } finally {
        termines++;
        await envoyerAuxPages({ type: "images-progression", termines, total: uniques.length, echecs });
      }
    }));
  }

  resultatImagesTermine = {
    type: "images-terminees",
    termines,
    total: uniques.length,
    echecs,
  };
  await envoyerAuxPages(resultatImagesTermine);
}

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

// 2. Supprime les anciens caches du site, mais conserve le cache dédié aux images.
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const noms = await caches.keys();

    await Promise.all(
      noms
        .filter((nom) => nom.startsWith(PREFIXE_CACHE) && nom !== CACHE && nom !== CACHE_IMAGES)
        .map((nom) => caches.delete(nom))
    );

    await self.clients.claim();
  })());
});

// La page fournit les URL d'images issues d'ANIMES après l'activation du worker.
self.addEventListener("message", (event) => {
  if (!event.data || event.data.type !== "precharger-images" || !Array.isArray(event.data.urls)) return;
  event.waitUntil((async () => {
    if (!telechargementImages) {
      telechargementImages = precacherImages(event.data.urls)
        .catch((erreur) => {
          console.error("Échec du téléchargement des images :", erreur);
          signatureImagesTerminee = null;
          resultatImagesTermine = null;
          envoyerAuxPages({ type: "images-terminees", termines: 0, total: event.data.urls.length, echecs: event.data.urls.length });
        })
        .finally(() => { telechargementImages = null; });
    }
    await telechargementImages;
  })());
});

// 3. Sert les images depuis leur cache dédié en priorité, puis les ajoute au cache réseau.
self.addEventListener("fetch", (event) => {
  const requete = event.request;
  if (requete.method !== "GET") return;

  const estImage = requete.destination === "image" || /\.(?:avif|gif|jpe?g|png|svg|webp)(?:[?#]|$)/i.test(requete.url);
  if (estImage) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_IMAGES);
      const copie = await cache.match(requete.url);
      if (copie) return copie;
      try {
        const reponse = await fetch(requete);
        if (reponse.ok || reponse.type === "opaque") {
          await cache.put(requete, reponse.clone());
        }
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

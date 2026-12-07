// Séance 5 – Atelier 1 : annuler une requête et une pause.
// Regardez le terminal du serveur pendant l'exécution !
//   node seance-5/annulation.js

import { API, obtenirJSON } from "../outils/api.js";
import { verifier } from "../outils/verifier.js";

// ---------- Étape 1 ----------
// Demande /api/lent?ms=<ms> et annule au bout de <annulerApres> ms.
// Renvoie les données, ou "annulée". Toute autre erreur est relancée.
async function lireAvecAnnulation(ms, annulerApres) {
  const controleur = new AbortController();
  const minuteur = setTimeout(() => controleur.abort(), annulerApres);
  try {
    return await obtenirJSON(`${API}/lent?ms=${ms}`, {
      signal: controleur.signal,
    });
  } catch (erreur) {
    if (erreur.name === "AbortError") return "annulée";
    throw erreur;
  } finally {
    clearTimeout(minuteur);
  }
}

// ---------- Étape 2 ----------
// Comme pause(ms), mais annulable par un signal. N'oubliez pas les DEUX nettoyages.
function pauseAnnulable(ms, { signal } = {}) {
  return new Promise((resolve, reject) => {
    let minuteur;
    const nettoyer = () => {
      clearTimeout(minuteur);
      signal?.removeEventListener("abort", annuler);
    };
    const annuler = () => {
      nettoyer();
      reject(signal.reason);
    };
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    minuteur = setTimeout(() => {
      nettoyer();
      resolve();
    }, ms);
    signal?.addEventListener("abort", annuler, { once: true });
  });
}

// Affiche secondes, secondes - 1, … 1, puis « Partez ! », une ligne par seconde.
async function compteARebours(secondes, { signal } = {}) {
  for (let seconde = secondes; seconde > 0; seconde--) {
    console.log(seconde);
    await pauseAnnulable(1000, { signal });
  }
  console.log("Partez !");
}

// ---------- Exécution : ne pas modifier ----------
console.log("\nÉtape 1");
verifier("requête de 3 s annulée après 1 s", await lireAvecAnnulation(3000, 1000), "annulée");
verifier("requête de 0,5 s, pas annulée", await lireAvecAnnulation(500, 1000), { message: "Réponse après 500 ms" });

console.log("\nÉtape 2 – compte à rebours annulé au bout de 2,5 s");
const controleur = new AbortController();
setTimeout(() => controleur.abort(), 2500);
const debut = Date.now();
try {
  await compteARebours(5, { signal: controleur.signal });
  console.log("  ?! Le compte à rebours n'a pas été annulé");
} catch (erreur) {
  console.log(`  ${erreur.name} après ${Date.now() - debut} ms`);
}
process.on("exit", () => console.log(`\nProgramme terminé ${Date.now() - debut} ms après le début du compte à rebours (attendu : environ 2500 ms).`));

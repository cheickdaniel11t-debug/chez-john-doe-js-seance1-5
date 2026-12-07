// Mini-projet – Partie B : les appels au serveur (sous-module 2).
// Le serveur du kit doit tourner : node serveur/serveur.js

import { API, ErreurHttp, obtenirJSON } from "../outils/api.js";

export { API, ErreurHttp };

function attendre(ms, signal) {
  if (signal?.aborted) return Promise.reject(signal.reason);
  return new Promise((resolve, reject) => {
    let minuteur;
    const nettoyer = () => signal?.removeEventListener("abort", annuler);
    const annuler = () => {
      clearTimeout(minuteur);
      nettoyer();
      reject(signal.reason);
    };
    minuteur = setTimeout(() => {
      nettoyer();
      resolve();
    }, ms);
    signal?.addEventListener("abort", annuler, { once: true });
  });
}

// B1. obtenirJSON avec : délai maximum PAR ESSAI, nouvelles tentatives bornées (erreurs passagères
// seulement, délai qui double), et annulation par « signal ». « options » est transmis à fetch.
export async function obtenirRobuste(url, { delai = 2000, tentatives = 3, signal, options = {} } = {}) {
  if (!Number.isInteger(tentatives) || tentatives < 1) {
    throw new RangeError("Le nombre de tentatives doit être un entier positif");
  }

  for (let tentative = 1; tentative <= tentatives; tentative++) {
    signal?.throwIfAborted();
    const signalDelai = AbortSignal.timeout(delai);
    const signalRequete = signal
      ? AbortSignal.any([signal, signalDelai])
      : signalDelai;
    try {
      return await obtenirJSON(url, { ...options, signal: signalRequete });
    } catch (erreur) {
      const passagere =
        erreur?.name === "TimeoutError" ||
        (erreur instanceof TypeError) ||
        (erreur instanceof ErreurHttp &&
          [429, 502, 503, 504].includes(erreur.statut));
      if (!passagere || tentative === tentatives) throw erreur;
      await attendre(delai * 2 ** (tentative - 1), signal);
    }
  }
}

// B2. Charge EN MÊME TEMPS la carte et les commandes, puis le stock des plats disponibles
// par lots de 4. Une partie en échec ne doit pas empêcher le reste.
// Renvoie { plats, commandes, stocks, erreurs } :
//   plats / commandes : tableaux, ou null en cas d'échec
//   stocks : Map platId → quantité (vide si la carte n'a pas pu être chargée)
//   erreurs : tableau des messages d'erreur
export async function chargerTableauDeBord() {
  const [resultatPlats, resultatCommandes] = await Promise.allSettled([
    obtenirJSON(`${API}/plats`),
    obtenirJSON(`${API}/commandes`),
  ]);
  const plats =
    resultatPlats.status === "fulfilled" ? resultatPlats.value : null;
  const commandes =
    resultatCommandes.status === "fulfilled" ? resultatCommandes.value : null;
  const erreurs = [];
  if (resultatPlats.status === "rejected") {
    erreurs.push(resultatPlats.reason.message);
  }
  if (resultatCommandes.status === "rejected") {
    erreurs.push(resultatCommandes.reason.message);
  }

  const stocks = new Map();
  if (plats) {
    const disponibles = plats.filter((plat) => plat.disponible);
    for (let debut = 0; debut < disponibles.length; debut += 4) {
      const lot = disponibles.slice(debut, debut + 4);
      const resultats = await Promise.allSettled(
        lot.map((plat) => obtenirJSON(`${API}/stock/${plat.id}`)),
      );
      for (const resultat of resultats) {
        if (resultat.status === "fulfilled") {
          stocks.set(resultat.value.platId, resultat.value.quantite);
        } else {
          erreurs.push(resultat.reason.message);
        }
      }
    }
  }
  return { plats, commandes, stocks, erreurs };
}

// B3. Envoie la commande en POST (UNE seule tentative : on ne réessaie pas un POST).
// panier = [{ platId, quantite }]. Renvoie la commande créée ; en cas de refus, l'ErreurHttp
// (avec ses details) doit remonter.
export async function envoyerCommande(client, panier) {
  return obtenirJSON(`${API}/commandes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client, lignes: panier }),
  });
}

// B4. Renvoie rechercher(texte) : annule la recherche précédente, délai maximum de 3 s,
// renvoie le tableau des résultats.
export function creerRecherche() {
  let controleurPrecedent;
  return async (texte) => {
    controleurPrecedent?.abort();
    const controleur = new AbortController();
    controleurPrecedent = controleur;
    const signal = AbortSignal.any([
      controleur.signal,
      AbortSignal.timeout(3000),
    ]);
    const donnees = await obtenirJSON(
      `${API}/recherche?q=${encodeURIComponent(texte)}`,
      { signal },
    );
    return donnees.resultats;
  };
}

// Mini-projet – Partie A : le panier et les statistiques (sous-module 1).
// Règles : pas de var ; aucune fonction ne modifie les données qu'elle reçoit.

// A1. Une Map id → plat
export function indexerCarte(plats) {
  return new Map(plats.map((plat) => [plat.id, plat]));
}

// A2. Nouveau panier avec la ligne ajoutée. Si le plat y est déjà, sa quantité augmente.
// Lance une erreur "Quantité invalide" si quantite n'est pas un entier ≥ 1.
export function ajouterLigne(panier, platId, quantite) {
  if (!Number.isInteger(quantite) || quantite < 1) {
    throw new Error("Quantité invalide");
  }
  const ligneExistante = panier.find((ligne) => ligne.platId === platId);
  if (ligneExistante) {
    return panier.map((ligne) =>
      ligne.platId === platId
        ? { ...ligne, quantite: ligne.quantite + quantite }
        : ligne,
    );
  }
  return [...panier, { platId, quantite }];
}

// A3. Nouveau panier sans la ligne de ce plat
export function retirerLigne(panier, platId) {
  return panier.filter((ligne) => ligne.platId !== platId);
}

// A4. { lignes: [{ nom, quantite, sousTotal }], total, nombreArticles }
export function resumePanier(panier, index) {
  const lignes = panier.map(({ platId, quantite }) => {
    const plat = index.get(platId);
    if (!plat) throw new Error(`Plat inconnu : ${platId}`);
    return { nom: plat.nom, quantite, sousTotal: plat.prix * quantite };
  });
  return {
    lignes,
    total: lignes.reduce((somme, ligne) => somme + ligne.sousTotal, 0),
    nombreArticles: lignes.reduce((somme, ligne) => somme + ligne.quantite, 0),
  };
}

// A5. Renvoie une fonction qui renvoie "CJD-001", puis "CJD-002"… (prefixe = "CJD")
export function creerGenerateurReference(prefixe) {
  let numero = 0;
  return () => `${prefixe}-${String(++numero).padStart(3, "0")}`;
}

// A6. { chiffreAffaires, clients, ventesParPlat }
//   chiffreAffaires : total des commandes LIVRÉES
//   clients : Set de tous les clients
//   ventesParPlat : Map nom du plat → quantité vendue (commandes livrées)
export function statistiques(commandes, plats) {
  const index = indexerCarte(plats);
  const clients = new Set(commandes.map((commande) => commande.client));
  const ventesParPlat = new Map();
  let chiffreAffaires = 0;

  for (const commande of commandes) {
    if (commande.statut !== "livree") continue;
    for (const ligne of commande.lignes) {
      const plat = index.get(ligne.platId);
      if (!plat) throw new Error(`Plat inconnu : ${ligne.platId}`);
      chiffreAffaires += plat.prix * ligne.quantite;
      ventesParPlat.set(
        plat.nom,
        (ventesParPlat.get(plat.nom) ?? 0) + ligne.quantite,
      );
    }
  }
  return { chiffreAffaires, clients, ventesParPlat };
}

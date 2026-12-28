// Prestations et réglages de départ. Les prix viennent de la carte "Offres de lancement".
// Les durées (min) sont des estimations : elles se modifient dans Backoffice > Réglages.
// g : une seule prestation possible par groupe. max : quantité réglable.
const CATALOGUE = [
  { cat: "Traitement et soins", items: [
    { id: "macro-russe-spa", nom: "Macro manucure russe spa", ancien: 200, prix: 150, duree: 60, g: "mains" },
    { id: "japonaise", nom: "Manucure japonaise", ancien: 250, prix: 200, duree: 60, g: "mains" },
    { id: "spa", nom: "Spa", ancien: 120, prix: 80, duree: 45 } ] },
  { cat: "Poses et renforcements", items: [
    { id: "russe-semi", nom: "Manucure russe et vernis semi-permanent", ancien: 200, prix: 150, duree: 90, g: "mains" },
    { id: "russe-alignement", nom: "Manucure russe, alignement et permanent", ancien: 280, prix: 220, duree: 105, g: "mains" },
    { id: "russe-biab", nom: "Manucure russe et BIAB", ancien: 300, prix: 250, duree: 120, g: "mains" },
    { id: "ext-biab-s", nom: "Extension BIAB taille S", ancien: 500, prix: 400, duree: 150, g: "mains" },
    { id: "ext-gel-ml", nom: "Extension gel russe taille M/L", ancien: 600, prix: 500, duree: 180, g: "mains" },
    { id: "remplissage", nom: "Remplissage gel ou acrygel", detail: "2 à 3 semaines max après la pose", ancien: 400, prix: 350, duree: 120, g: "mains" } ] },
  { cat: "Pédicure", items: [
    { id: "pedi-spa", nom: "Pédicure russe spa", ancien: 350, prix: 250, duree: 60, g: "pieds" },
    { id: "pedi-spa-permanent", nom: "Pédicure russe spa et vernis permanent", ancien: 400, prix: 300, duree: 90, g: "pieds" },
    { id: "gros-orteil", nom: "Reconstruction du gros orteil", detail: "Prix par ongle", ancien: 0, prix: 50, duree: 15, max: 2 } ] },
  { cat: "Extras", items: [
    { id: "cat-eye", nom: "Cat-eye", ancien: 50, prix: 30, duree: 15 },
    { id: "baby-boomer", nom: "Baby-boomer", ancien: 100, prix: 50, duree: 30 },
    { id: "depose-permanent", nom: "Dépose vernis permanent", ancien: 50, prix: 30, duree: 15 },
    { id: "depose-gel", nom: "Dépose gel ou acrygel", ancien: 100, prix: 80, duree: 30 },
    { id: "french", nom: "French", ancien: 100, prix: 50, duree: 15 },
    { id: "ext-ongle", nom: "Extension par ongle", detail: "Prix par ongle", ancien: 0, prix: 30, duree: 10, max: 10 } ] },
];
const REGLAGES = {
  ouverture: 600, fermeture: 1200,          // minutes depuis minuit : 10h à 20h
  jours: [1, 2, 3, 4, 5, 6],                // 0 = dimanche. Hypothèse : à confirmer par le studio
  equipe: [{ id: "p1", nom: "Praticienne 1" }],
  fermetures: [],                           // dates AAAA-MM-JJ
  prestations: {},                          // { id: { prix, ancien, duree, off } }
};
// Le Maroc est à GMT toute l'année depuis le 20/09/2026 ; "Africa/Casablanca" est encore à GMT+1 sur les appareils non mis à jour.
const STUDIO = { nom: "Le 32 Studio", tel: "+212 656 918 524", wa: "212656918524", adresse: "32 Rue Najib Mahfoud, Gauthier, Casablanca", fuseau: "UTC", pas: 30, delai: 60, horizon: 45 };

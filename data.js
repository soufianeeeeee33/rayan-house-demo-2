/* ==========================================================
   Rayan House : données de réservation
   C'est le seul fichier à modifier pour les tarifs,
   les dates déjà prises et l'envoi des demandes.
   ========================================================== */
window.RAYAN = {

  /* Tarifs par nuit, en dirhams (MAD). null = pas encore fourni.
     Exemple : prix: 600                                         */
  devise: "MAD",
  chambres: [
    { id: 1, nom: "Chambre 1 · Standard, vue sur la cour", prix: null },
    { id: 2, nom: "Chambre 2 · Deluxe",                    prix: null },
    { id: 3, nom: "Chambre 3 · Confort",                   prix: null },
    { id: 4, nom: "Chambre 4 · Basique",                   prix: null },
    { id: 5, nom: "Chambre 5 · Confort",                   prix: null },
    { id: 6, nom: "Chambre 6 · Confort",                   prix: null }
  ],

  /* Dates déjà réservées.
     du  = jour d'arrivée, au = jour de départ (la nuit du départ reste libre).
     Exemple : { chambre: 2, du: "2026-12-20", au: "2026-12-27" }          */
  reservations: [
  ],

  /* Où envoyer les demandes. Laisser vide tant que ce n'est pas décidé.
     endpoint : adresse d'un service de formulaire (Formspree, Web3Forms…)
                ou d'un futur serveur de réservation / paiement.
     whatsapp : numéro au format international sans + ni espaces, ex. 2126XXXXXXXX */
  envoi: {
    endpoint: "",
    whatsapp: ""
  }
};

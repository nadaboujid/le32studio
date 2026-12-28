// Accès à Supabase. Store.client pour la page cliente, Store.studio pour le backoffice.
const Store = (() => {
  let sb = null, dire = () => {}, dernier = "", recharger = async () => {};
  const secrete = c => { if (/^sb_secret_/.test(c)) return true; try { return JSON.parse(atob(c.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role"; } catch { return false; } };
  function ouvrir(options) {
    if (/VOTRE/.test(CONFIG.url + CONFIG.cle)) return "Le fichier config.js n'est pas encore rempli.";
    if (secrete(CONFIG.cle)) return "config.js contient une clé secrète. Remplacez-la par la clé publique (publishable), puis changez la clé secrète dans Supabase.";
    sb = supabase.createClient(CONFIG.url.trim().replace(/\/(rest\/v1\/?)?$/, ""), CONFIG.cle.trim(), { auth: options });
  }
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  // On ne redessine la page que si les données ont changé
  const envoyer = d => { const j = JSON.stringify(d); if (j !== dernier) { dernier = j; dire(d); } };
  const reglages = async () => { const l = ok(await sb.from("reglages").select("donnees").eq("id", 1)); if (!l.length) throw new Error("Réglages absents : le script supabase.sql n'a pas été exécuté."); return l[0].donnees; };
  function surveiller(ms) {
    const f = () => { if (!document.hidden) recharger().catch(e => console.error(e)); };
    setInterval(f, ms); document.addEventListener("visibilitychange", f);
  }
  const jourUTC = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

  const client = {
    async init(cb, jetons) {
      dire = cb; const pb = ouvrir({ persistSession: false, autoRefreshToken: false }); if (pb) return cb({ erreur: pb });
      recharger = async () => {
        const l = jetons();
        const [r, occ, miens] = await Promise.all([reglages(), sb.rpc("creneaux_occupes", { p_du: jourUTC(0), p_au: jourUTC(STUDIO.horizon) }).then(ok), l.length ? sb.rpc("mes_rdv", { p_jetons: l }).then(ok) : []]);
        envoyer({ reglages: r, rdv: Object.fromEntries(occ.map((o, i) => ["o" + i, { ...o, id: "o" + i, etat: "bloc" }])), miens: Object.fromEntries(miens.map(m => [m.id, m])) });
      };
      try { await recharger(); } catch (e) { console.error(e); cb({ erreur: "Les réservations ne répondent pas. Rechargez la page, ou appelez le studio au " + STUDIO.tel + "." }); }
      surveiller(45000);
    },
    async demander(r) { return ok(await sb.rpc("demander_rdv", { p_jour: r.jour, p_debut: r.debut, p_prestations: r.prestations.map(x => ({ id: x.id, q: x.q })), p_prenom: r.prenom, p_nom: r.nom, p_tel: r.tel, p_note: r.note })).id; },
    async annuler(id) { ok(await sb.rpc("annuler_rdv", { p_jeton: id })); await recharger(); },
    recharger: () => recharger(),
  };

  let depuis = jourUTC(-60), entree = false;
  const studio = {
    // etat : "deconnecte", "refuse" (compte sans accès) ou "connecte"
    async init(cb, session) {
      dire = cb; const pb = ouvrir({ storageKey: "le32-backoffice" }); if (pb) return cb({ erreur: pb });
      recharger = async () => {
        if (!entree) return;
        const l = [];
        for (let i = 0; ; i += 1000) { const p = ok(await sb.from("rdv").select("*").gte("jour", depuis).order("jour").order("id").range(i, i + 999)); l.push(...p); if (p.length < 1000) break; }
        const r = await reglages(); if (entree) envoyer({ reglages: r, rdv: Object.fromEntries(l.map(x => [x.id, x])) });
      };
      const verifier = async s => {
        if (!s) { entree = false; dernier = ""; return session("deconnecte"); }
        if (entree) return;
        try {
          if (!ok(await sb.rpc("est_admin"))) { session("refuse"); return void await sb.auth.signOut({ scope: "local" }); }
          entree = true; session("connecte"); await recharger();
        } catch (e) { console.error(e); cb({ erreur: "Supabase ne répond pas. Vérifiez config.js et que supabase.sql a été exécuté." }); }
      };
      // setTimeout : supabase-js interdit d'appeler l'API pendant ce signal
      sb.auth.onAuthStateChange((e, s) => setTimeout(() => verifier(s), 0));
      surveiller(20000);
    },
    async connexion(email, password) { const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error; },
    async deconnexion() { await sb.auth.signOut({ scope: "local" }); },
    async voir(jour) { if (entree && jour < depuis) { depuis = jour; await recharger(); } },
    async creer(r) { ok(await sb.from("rdv").upsert(r)); await recharger(); },
    async modifier(id, p) { if (!ok(await sb.from("rdv").update(p).eq("id", id).select("id")).length) throw new Error("introuvable"); await recharger(); },
    async supprimer(id) { ok(await sb.from("rdv").delete().eq("id", id)); await recharger(); },
    async reglages(r) { ok(await sb.from("reglages").upsert({ id: 1, donnees: r })); await recharger(); },
  };
  return { client, studio };
})();

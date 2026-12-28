/* Page cliente */
let S = { sel: {}, jour: null, debut: null, champs: {} };
let miens = []; try { miens = JSON.parse(localStorage.getItem("le32-miens")) || []; } catch {}
function client() {
  const c = calcul(S.sel), n = maintenant();
  if (S.debut != null && !creneaux(S.jour, c.duree).includes(S.debut)) S.debut = null;
  $("#hero-h").textContent = `Ouvert de ${hm(R().ouverture)} à ${hm(R().fermeture)}.`;
  peindre($("#presta"), S.sel);
  const z = $("#creneau");
  if (!pret) z.innerHTML = `<p class="vide">Chargement des disponibilités…</p>`;
  else if (!c.duree) z.innerHTML = `<p class="vide">Choisissez une prestation pour voir les créneaux libres.</p>`;
  else {
    const js = Array.from({ length: STUDIO.horizon }, (_, i) => plus(n.jour, i)), dispo = Object.fromEntries(js.map(j => [j, creneaux(j, c.duree)]));
    if (!S.jour || !dispo[S.jour]?.length) S.jour = js.find(j => dispo[j].length) || null;
    const x = $(".jours", z)?.scrollLeft || 0, L = S.jour ? dispo[S.jour] : [];
    z.innerHTML = `<div class="jours">${js.map(j => `<button data-j="${j}" ${dispo[j].length ? "" : "disabled"} aria-pressed="${j === S.jour}" aria-label="${dit(j)}${dispo[j].length ? "" : ", indisponible"}">${dit(j, { weekday: "short" })}<b>${jd(j).getDate()}</b>${dit(j, { month: "short" })}</button>`).join("")}</div>` +
      (S.jour ? `<h3>${maj(dit(S.jour))}</h3>` + [["Matin", 0, 720], ["Après-midi", 720, 1020], ["Fin de journée", 1020, 1440]].map(([t, a, b]) => { const k = L.filter(d => d >= a && d < b); return k.length ? `<div class="moment"><h3>${t}</h3><div class="creneaux">${k.map(d => `<button class="ongle" data-d="${d}" aria-pressed="${d === S.debut}">${hm(d)}</button>`).join("")}</div></div>` : ""; }).join("")
        : `<p class="vide">Aucun créneau libre pour cette durée. Appelez le studio au ${STUDIO.tel}.</p>`);
    $(".jours", z).scrollLeft = x;
  }
  recap(c); suivi();
}
function recap(c) {
  const e = $("#recap"), et = !c.l.length ? ["Choisir une prestation", "s-presta"] : S.debut == null ? ["Choisir un créneau", "s-creneau"] : !(S.champs["c-prenom"] || "").trim() || !(S.champs["c-nom"] || "").trim() || !telOk(S.champs["c-tel"] || "") ? ["Ajouter vos coordonnées", "s-coord"] : ["Envoyer la demande", ""];
  e.className = "recap" + (c.l.length ? " barre-m" : ""); e.hidden = false;
  e.innerHTML = c.l.length ? `<h2 class="det">Votre séance</h2><ul class="det">${c.l.map(x => `<li><span>${esc(x.nom)}${x.q > 1 ? " x" + x.q : ""}</span><span>${x.prix} DH</span></li>`).join("")}</ul>
    <p class="det">${S.debut != null ? `${maj(dit(S.jour))}, de ${hm(S.debut)} à ${hm(S.debut + c.duree)}` : `Durée estimée : ${duree(c.duree)}`}</p>
    <div class="tot"><span>${S.debut != null ? `<span class="mob">${dit(S.jour, { weekday: "short", day: "numeric", month: "short" })}, ${hm(S.debut)}</span>` : `<span class="mob">${duree(c.duree)}</span>`}<span class="tl">Total</span></span><span>${c.prix} DH</span></div>
    <button class="b1" id="suite" data-v="${et[1]}">${et[0]}</button><p class="gris">Le studio valide chaque demande. Vous réglez sur place.</p>`
    : `<h2>Votre séance</h2><p class="gris">Vos prestations, la durée et le total s'affichent ici.</p>`;
}
function suivi() {
  const n = maintenant(), l = miens.map(i => D.miens?.[i]).filter(r => r && r.jour >= n.jour && r.etat !== "annulee").sort((a, b) => (b.cree || 0) - (a.cree || 0)), e = $("#suivi");
  e.hidden = !l.length;
  const T = { attente: ["Demande envoyée", "Le studio doit encore la valider."], confirmee: ["Réservation confirmée", "À très vite au " + STUDIO.adresse + "."], refusee: ["Créneau non disponible", "Le studio n'a pas pu accepter cette demande. Choisissez un autre créneau ou appelez-nous."], honoree: ["Merci de votre visite", ""], absente: ["Rendez-vous manqué", ""] };
  e.innerHTML = l.map(r => { const g = r.jour.replace(/-/g, ""), z = m => g + "T" + deux(Math.floor(m / 60)) + deux(m % 60) + "00Z";
    return `<div class="carte-s"><div><h2>${T[r.etat][0]}</h2><p>${maj(dit(r.jour))} à ${hm(r.debut)}. ${esc(noms(r))}, ${r.total} DH. ${T[r.etat][1]}</p></div><div class="act">
    ${r.etat === "confirmee" ? `<a class="b1" target="_blank" rel="noopener" href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(STUDIO.nom)}&dates=${z(r.debut)}/${z(r.fin)}&location=${encodeURIComponent(STUDIO.adresse)}">Ajouter à Google Agenda</a>` : ""}
    <a class="${r.etat === "confirmee" ? "b2" : "b1"}" target="_blank" rel="noopener" href="${esc(wa(STUDIO.wa, `Bonjour, je vous écris au sujet de ma réservation du ${dit(r.jour)} à ${hm(r.debut)}.`))}">Écrire au studio</a>
    ${["attente", "confirmee"].includes(r.etat) ? `<button class="b2" data-annuler="${r.id}">Annuler</button>` : ""}</div></div>`; }).join("");
}
let envoi = false;
async function envoyer() {
  const c = calcul(S.sel), prenom = $("#c-prenom").value.trim(), nom = $("#c-nom").value.trim(), tel = $("#c-tel").value.trim();
  if (envoi || !c.l.length || S.debut == null) return;
  if (!prenom || !nom || !telOk(tel)) { $("#c-err").textContent = !prenom ? "Indiquez votre prénom." : !nom ? "Indiquez votre nom." : "Vérifiez le numéro : 06 12 34 56 78, ou +33… pour un numéro étranger."; return $(!prenom ? "#c-prenom" : nom ? "#c-tel" : "#c-nom").focus(); }
  const p = libre(S.jour, S.debut, S.debut + c.duree);
  if (!p) { S.debut = null; client(); return toast("Ce créneau vient d'être pris. Choisissez-en un autre."); }
  envoi = true;
  const r = { id: nouvelId(), etat: "attente", source: "site", cree: Date.now(), jour: S.jour, debut: S.debut, fin: S.debut + c.duree, praticienne: p.id, prestations: c.l, total: c.prix, prenom, nom, tel, note: $("#c-note").value.trim() };
  let id; const bon = await tenter(async () => { id = await Store.client.demander(r); });
  if (bon) { miens = [id, ...miens].slice(0, 20); try { localStorage.setItem("le32-miens", JSON.stringify(miens)); } catch {} }
  await Store.client.recharger().catch(e => console.error(e));
  if (bon) {
    S = { sel: {}, jour: null, debut: null, champs: {} }; $("#f-client").reset(); $("#c-err").textContent = "";
    client(); $("#suivi").scrollIntoView({ block: "start" }); toast("Demande envoyée");
  }
  envoi = false;
}
$("#presta").onclick = e => { if (clicListe(e, S.sel)) client(); };
$("#creneau").onclick = e => { const j = e.target.closest("[data-j]"), d = e.target.closest("[data-d]");
  if (j) { S.jour = j.dataset.j; S.debut = null; client(); $(`[data-j="${S.jour}"]`)?.focus({ preventScroll: true }); }
  if (d) { S.debut = +d.dataset.d; $$("#creneau [data-d]").forEach(b => b.setAttribute("aria-pressed", b === d)); recap(calcul(S.sel)); } };
$("#f-client").oninput = e => { S.champs[e.target.id] = e.target.value; $("#c-err").textContent = ""; recap(calcul(S.sel)); };
$("#f-client").onsubmit = e => { e.preventDefault(); envoyer(); };
$("#recap").onclick = e => { const b = e.target.closest("#suite"); if (!b) return; if (!b.dataset.v) return envoyer(); $("#" + b.dataset.v).scrollIntoView();
  if (b.dataset.v === "s-coord" && S.champs["c-prenom"] && S.champs["c-nom"]) { $("#c-tel").focus({ preventScroll: true }); if (S.champs["c-tel"]) $("#c-err").textContent = "Vérifiez le numéro : 06 12 34 56 78, ou +33… pour un numéro étranger."; } };
$("#suivi").onclick = e => { const b = e.target.closest("[data-annuler]"); if (!b) return;
  if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = "Confirmer l'annulation"; return; }
  tenter(() => Store.client.annuler(b.dataset.annuler), "Réservation annulée"); };

$("#presta").innerHTML = listeHTML(S.sel); client();
Store.client.init(x => {
  $("#alerte").hidden = !x.erreur; if (x.erreur) { $("#alerte").textContent = x.erreur; return; }
  D = x; pret = true; client();
}, () => miens);

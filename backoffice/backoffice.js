/* Backoffice */
let B = { jour: maintenant().jour, mode: "jour" }, F = null;
try { if (localStorage.getItem("le32-mode") === "semaine") B.mode = "semaine"; } catch {}
const equipeDuJour = j => { const q = [...R().equipe]; for (const r of rdvs()) if (r.jour === j && ACTIFS.includes(r.etat) && !q.some(p => p.id === r.praticienne)) q.push({ id: r.praticienne, nom: "Hors équipe" }); return q; };
const message = (r, e) => e === "confirmee" ? `Bonjour ${r.prenom || r.nom}, votre rendez-vous chez Le 32 Studio est confirmé : ${dit(r.jour)} à ${hm(r.debut)}, ${noms(r)} (${r.total} DH). Adresse : ${STUDIO.adresse}. À très vite !`
  : e === "refusee" ? `Bonjour ${r.prenom || r.nom}, nous ne pouvons pas vous recevoir le ${dit(r.jour)} à ${hm(r.debut)}. Quel autre moment vous conviendrait ? Le 32 Studio` : `Bonjour ${r.prenom || r.nom}, au sujet de votre rendez-vous du ${dit(r.jour)} à ${hm(r.debut)} chez Le 32 Studio : `;
function studio() {
  Store.studio.voir(plus(B.jour, -7)).catch(e => console.error(e));
  const n = maintenant(), att = rdvs().filter(r => r.etat === "attente").sort((a, b) => (a.jour + deux(a.debut).padStart(4, 0)).localeCompare(b.jour + deux(b.debut).padStart(4, 0)));
  $("#nb").textContent = att.length ? `(${att.length})` : "";
  $("#demandes").innerHTML = !pret ? "<p>Chargement…</p>" : att.length ? att.map(r => `<article class="dem"><div class="quand">${maj(dit(r.jour))}, ${hm(r.debut)}</div>
    <div><b>${esc(qui(r))}</b><br><a href="tel:${esc(r.tel.replace(/[^\d+]/g, ""))}">${esc(r.tel)}</a></div><div>${esc(noms(r))}<br><small>${duree(r.fin - r.debut)}, ${r.total} DH${r.jour < n.jour ? ". Date passée" : ""}</small></div>${r.note ? `<div><small>Note : ${esc(r.note)}</small></div>` : ""}
    <div class="act"><button class="b1" data-ok="${r.id}">Valider</button><button class="b2" data-non="${r.id}">Refuser</button><button class="b2" data-ouvrir="${r.id}">Modifier</button></div></article>`).join("")
    : "<p>Aucune demande en attente. Les réservations faites sur la page cliente arrivent ici.</p>";
  const l = jd(B.jour), lundi = plus(B.jour, -((l.getDay() + 6) % 7));
  $("#sem").innerHTML = Array.from({ length: 7 }, (_, i) => plus(lundi, i)).map(j => { const k = rdvs().filter(r => r.jour === j && r.etat !== "bloc" && ACTIFS.includes(r.etat)).length;
    return `<button data-j="${j}" aria-pressed="${j === B.jour}" class="${ouvert(j) ? "" : "ferme"}" aria-label="${dit(j)}, ${k} rendez-vous">${dit(j, { weekday: "short" })}<b>${jd(j).getDate()}</b><small>${k ? k + " rdv" : ouvert(j) ? "" : "fermé"}</small></button>`; }).join("");
  const sem = B.mode === "semaine", jours = sem ? Array.from({ length: 7 }, (_, i) => plus(lundi, i)) : [B.jour];
  $("#o-reservations").classList.toggle("semaine", sem); $("#sem").hidden = sem;
  $$("[data-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === B.mode));
  $("#jour-t").textContent = sem ? `Du ${dit(lundi, { day: "numeric", month: "long" })} au ${dit(jours[6], { day: "numeric", month: "long" })}` : maj(dit(B.jour));
  const du = rdvs().filter(r => jours.includes(r.jour)), act = du.filter(r => ACTIFS.includes(r.etat)), v = act.filter(r => ["confirmee", "honoree"].includes(r.etat)), at = act.filter(r => r.etat === "attente").length;
  $("#jour-r").textContent = (sem || ouvert(B.jour) ? "" : "Studio fermé. ") + (v.length ? `${v.length} séance${v.length > 1 ? "s" : ""} confirmée${v.length > 1 ? "s" : ""}, ${v.reduce((a, r) => a + r.total, 0)} DH.` : "Aucune séance confirmée.") + (at ? ` ${at} à valider.` : "");
  const deb = Math.floor(Math.min(R().ouverture, ...act.map(r => r.debut)) / 60) * 60, fin = Math.max(R().fermeture, ...act.map(r => r.fin)), u = 1.15;
  // Vue jour : une colonne par praticienne. Vue semaine : une colonne par jour, partagée entre les praticiennes.
  const cols = sem ? jours.map(j => ({ j, q: equipeDuJour(j), tete: `<button class="tete" data-voir="${j}" aria-label="Voir ${dit(j)} en détail">${dit(j, { weekday: "short" })}<b>${jd(j).getDate()}</b>${ouvert(j) ? "" : "<small>fermé</small>"}</button>` }))
    : equipeDuJour(B.jour).map(p => ({ j: B.jour, q: [p], tete: `<div class="tete">${esc(p.nom)}</div>` }));
  const bloc = (r, k, t) => `<button class="bl ${r.etat}" data-ouvrir="${r.id}" title="${esc(r.etat === "bloc" ? r.note || "Bloqué" : qui(r) + ", " + noms(r))}" style="top:${(r.debut - deb) * u + 1}px;height:${Math.max(22, (r.fin - r.debut) * u - 3)}px;left:calc(${k / t * 100}% + 2px);right:calc(${(t - k - 1) / t * 100}% + 2px)"><b>${hm(r.debut)} ${esc(r.etat === "bloc" ? r.note || "Bloqué" : qui(r))}</b>${r.etat === "bloc" ? "" : `<span>${esc(noms(r))}</span>`}${r.etat === "attente" ? "<span>À valider</span>" : ""}</button>`;
  const x = $("#grille").scrollLeft;
  $("#grille").innerHTML = `<div class="gr" style="--n:${cols.length};--u:${u}px;--h:${(fin - deb) * u}px"><span class="coin"></span>${cols.map(c => c.tete).join("")}
    <div class="heures">${Array.from({ length: Math.ceil((fin - deb) / 60) }, (_, i) => `<span style="top:${i * 60 * u}px">${hm(deb + i * 60)}</span>`).join("")}</div>
    ${cols.map(c => `<div class="col ${ouvert(c.j) ? "" : "ferme"} ${sem && c.j === n.jour ? "auj" : ""}" data-jour="${c.j}" data-prat="${sem ? "" : esc(c.q[0].id)}" data-deb="${deb}">${act.filter(r => r.jour === c.j && c.q.some(p => p.id === r.praticienne)).map(r => act.some(o => o !== r && o.jour === r.jour && c.q.length > 1 && o.debut < r.fin && o.fin > r.debut) ? bloc(r, c.q.findIndex(p => p.id === r.praticienne), c.q.length) : bloc(r, 0, 1)).join("")}
      ${c.j === n.jour && n.min > deb && n.min < fin ? `<i class="mnt" style="top:${(n.min - deb) * u}px"></i>` : ""}</div>`).join("")}</div>`;
  if (sem && B.cadrer) { const c = $(`#grille [data-voir="${B.jour}"]`); $("#grille").scrollLeft = c.offsetLeft - $("#grille").offsetLeft - 56; B.cadrer = false; } else $("#grille").scrollLeft = x;
  const an = du.filter(r => !ACTIFS.includes(r.etat));
  $("#annulees").innerHTML = an.length ? `<h3>Annulées ou refusées</h3>${an.map(r => `<button data-ouvrir="${r.id}">${sem ? dit(r.jour, { weekday: "short", day: "numeric" }) + ", " : ""}${hm(r.debut)} ${esc(qui(r))}, ${ETATS[r.etat].toLowerCase()}</button>`).join("")}` : "";
}
const boite = h => { const d = $("#dlg"); d.innerHTML = `<div class="d-in">${h}</div>`; if (!d.open) d.showModal(); };
const entete = t => `<div class="d-t"><h2 id="dlg-t">${t}</h2><button class="fl" data-fermer aria-label="Fermer">×</button></div>`;
async function decider(id, etat) {
  const r = D.rdv[id]; if (!r) return;
  if (["confirmee", "attente"].includes(etat) && conflits(r.jour, r.debut, r.fin, r.praticienne, id).length) return toast("Ce créneau est déjà occupé. Modifiez l'heure avant de valider.");
  if (!await tenter(() => Store.studio.modifier(id, { etat }), ETATS[etat])) return;
  if (["confirmee", "refusee"].includes(etat) && r.tel) boite(entete(etat === "confirmee" ? "Réservation validée" : "Demande refusée") + `<p class="stt">Prévenez ${esc(qui(r))} : le message est prêt, il reste à l'envoyer dans WhatsApp.</p><p>${esc(message(r, etat))}</p><div class="act"><a class="b1" target="_blank" rel="noopener" href="${esc(wa(telWa(r.tel), message(r, etat)))}">Ouvrir WhatsApp</a><button class="b2" data-fermer>Plus tard</button></div>`);
  else $("#dlg").close();
}
function fiche(id) {
  const r = D.rdv[id]; if (!r) return;
  if (r.etat === "bloc" || r.etat === "attente") return formulaire(r);
  const b = (e, t, c = "b2") => `<button class="${c}" data-etat="${e}" data-id="${id}">${t}</button>`;
  boite(entete(esc(qui(r))) + `<p class="stt">${ETATS[r.etat]}. ${r.source === "site" ? "Réservée en ligne" : "Ajoutée par le studio"}.</p><p><b>${maj(dit(r.jour))}, de ${hm(r.debut)} à ${hm(r.fin)}</b><br>${esc(noms(r))}<br>${r.total} DH${r.tel ? `<br><a href="tel:${esc(r.tel.replace(/[^\d+]/g, ""))}">${esc(r.tel)}</a>` : ""}${r.note ? `<br>Note : ${esc(r.note)}` : ""}</p>
    <div class="act">${r.etat === "confirmee" ? b("honoree", "Cliente venue", "b1") + b("absente", "Pas venue") : b("confirmee", "Remettre en confirmée")}<button class="b2" data-editer="${id}">Modifier</button>${r.tel ? `<a class="b2" target="_blank" rel="noopener" href="${esc(wa(telWa(r.tel), message(r)))}">WhatsApp</a>` : ""}${r.etat === "confirmee" ? b("annulee", "Annuler le rendez-vous") : ""}</div>`);
}
function formulaire(r) {
  const n = maintenant();
  F = { id: r.id || null, base: r, bloc: r.etat === "bloc", sel: Object.fromEntries((r.prestations || []).map(x => [x.id, x.q])), dureeMain: !!r.id, totalMain: !!r.id, force: false };
  const deb = r.debut ?? Math.min(R().fermeture - 60, Math.max(R().ouverture, Math.ceil((n.min) / 30) * 30)), q = equipeDuJour(r.jour || B.jour);
  boite(entete(F.bloc ? (r.id ? "Créneau bloqué" : "Bloquer un créneau") : r.id ? "Modifier la réservation" : "Ajouter une réservation") + `<form id="f-rdv" novalidate>
    ${F.bloc ? "" : `<label for="r-prenom">Prénom<input id="r-prenom" maxlength="60" value="${esc(r.prenom)}"></label><label for="r-nom">Nom<input id="r-nom" maxlength="80" value="${esc(r.nom)}"></label><label for="r-tel" class="large">Téléphone (facultatif)<input id="r-tel" type="tel" maxlength="24" value="${esc(r.tel)}"></label><div class="liste">${listeHTML(F.sel)}</div>`}
    <label for="r-jour">Jour<input id="r-jour" type="date" value="${esc(r.jour || B.jour)}"></label><label for="r-heure">Heure<input id="r-heure" type="time" step="300" value="${hInput(deb)}"></label>
    <label for="r-duree">Durée (min)<input id="r-duree" type="number" inputmode="numeric" min="5" step="5" value="${r.id ? r.fin - r.debut : F.bloc ? 60 : 0}"></label>
    ${F.bloc ? "" : `<label for="r-total">Prix (DH)<input id="r-total" type="number" inputmode="numeric" min="0" value="${r.total ?? 0}"></label>`}
    <label for="r-prat" class="${F.bloc ? "" : "large"}">Praticienne<select id="r-prat">${q.map(p => `<option value="${esc(p.id)}" ${p.id === r.praticienne ? "selected" : ""}>${esc(p.nom)}</option>`).join("")}</select></label>
    <label for="r-note" class="large">${F.bloc ? "Motif" : "Note"} (facultatif)<input id="r-note" maxlength="400" value="${esc(r.note)}"></label>
    <p id="r-err" class="err" role="alert"></p><div class="act"><button class="b1" id="r-ok">${r.etat === "attente" ? "Enregistrer et valider" : F.bloc && !r.id ? "Bloquer" : r.id ? "Enregistrer" : "Ajouter la réservation"}</button>${F.bloc && r.id ? `<button type="button" class="b2" data-suppr="${r.id}">Libérer le créneau</button>` : ""}<button type="button" class="b2" data-fermer>Fermer</button></div></form>`);
}
$("#dlg").addEventListener("input", e => { if (!F) return; if (e.target.id === "r-duree") F.dureeMain = true; if (e.target.id === "r-total") F.totalMain = true; F.force = false; if ($("#r-err")) $("#r-err").textContent = ""; });
$("#dlg").addEventListener("click", async e => {
  const t = e.target, g = s => t.closest(s);
  if (t === $("#dlg") && !$("#dlg form")) return $("#dlg").close();
  if (g("[data-fermer]")) return $("#dlg").close();
  if (g("[data-etat]")) return decider(g("[data-etat]").dataset.id, g("[data-etat]").dataset.etat);
  if (g("[data-editer]")) return formulaire(D.rdv[g("[data-editer]").dataset.editer]);
  if (g("[data-suppr]")) { if (await tenter(() => Store.studio.supprimer(g("[data-suppr]").dataset.suppr), "Créneau libéré")) $("#dlg").close(); return; }
  if (F && g(".liste") && clicListe(e, F.sel)) { peindre($(".liste", $("#dlg")), F.sel); const c = calcul(F.sel); $("#r-duree").value = c.duree; $("#r-total").value = c.prix; F.force = false; $("#r-err").textContent = ""; }
});
$("#dlg").addEventListener("close", () => { F = null; });
$("#dlg").addEventListener("submit", async e => {
  if (e.target.id !== "f-rdv") return;
  e.preventDefault(); const v = i => $("#r-" + i)?.value.trim() ?? "", err = t => { $("#r-err").textContent = t; };
  const debut = versMin(v("heure")), d = +v("duree"), b = F.base, c = calcul(F.sel);
  if (!F.bloc && !v("prenom") && !v("nom")) return err("Indiquez le prénom ou le nom de la cliente.");
  if (!F.bloc && v("tel") && !telOk(v("tel"))) return err("Vérifiez le numéro : 06 12 34 56 78, ou +33… pour un numéro étranger.");
  if (!F.bloc && !c.l.length) return err("Choisissez au moins une prestation.");
  if (!v("jour") || !Number.isFinite(debut)) return err("Indiquez le jour et l'heure.");
  if (!(d >= 5) || debut + d > 1440) return err("Vérifiez la durée.");
  const k = conflits(v("jour"), debut, debut + d, v("prat"), F.id);
  if (k.length && !F.force) { F.force = true; return err(`Ce créneau chevauche ${k.map(r => r.etat === "bloc" ? "un créneau bloqué" : `${qui(r)} (${hm(r.debut)} à ${hm(r.fin)})`).join(", ")}. Appuyez encore pour enregistrer quand même.`); }
  const r = { ...b, id: F.id || nouvelId(), etat: F.bloc ? "bloc" : !b.etat || b.etat === "attente" ? "confirmee" : b.etat, source: b.source || "studio", cree: b.cree || Date.now(), jour: v("jour"), debut, fin: debut + d, praticienne: v("prat"), prestations: F.bloc ? [] : c.l, total: F.bloc ? 0 : Math.max(0, +v("total") || 0), prenom: v("prenom"), nom: v("nom"), tel: v("tel"), note: v("note"), force: k.length > 0 };
  $("#r-ok").disabled = true; const att = b.etat === "attente";
  if (await tenter(() => Store.studio.creer(r), F?.bloc ? "Créneau bloqué" : F?.id ? "Réservation enregistrée" : "Réservation ajoutée")) {
    B.jour = r.jour; $("#dlg").close(); vue();
    if (att && r.tel) boite(entete("Réservation validée") + `<p class="stt">Prévenez ${esc(qui(r))} : le message est prêt, il reste à l'envoyer dans WhatsApp.</p><p>${esc(message(r, "confirmee"))}</p><div class="act"><a class="b1" target="_blank" rel="noopener" href="${esc(wa(telWa(r.tel), message(r, "confirmee")))}">Ouvrir WhatsApp</a><button class="b2" data-fermer>Plus tard</button></div>`);
  } else if ($("#r-ok")) $("#r-ok").disabled = false;
});
$("#o-reservations").onclick = e => {
  const g = s => e.target.closest(s);
  if (g("[data-ok]")) return decider(g("[data-ok]").dataset.ok, "confirmee");
  if (g("[data-non]")) return decider(g("[data-non]").dataset.non, "refusee");
  if (g("[data-ouvrir]")) return fiche(g("[data-ouvrir]").dataset.ouvrir);
  if (g("[data-j]")) { B.jour = g("[data-j]").dataset.j; return studio(); }
  if (g("[data-mode]") || g("[data-voir]")) { B.mode = g("[data-voir]") ? "jour" : g("[data-mode]").dataset.mode; if (g("[data-voir]")) B.jour = g("[data-voir]").dataset.voir; B.cadrer = true; try { localStorage.setItem("le32-mode", B.mode); } catch {} return studio(); }
  if (g("#auj")) { B.jour = maintenant().jour; B.cadrer = true; return studio(); }
  if (g("#sem-p")) { B.jour = plus(B.jour, -7); return studio(); }
  if (g("#sem-s")) { B.jour = plus(B.jour, 7); return studio(); }
  if (!pret) return;
  if (g("#b-ajout")) return formulaire({});
  if (g("#b-bloc")) return formulaire({ etat: "bloc" });
  const c = g(".col"); if (c) { const debut = +c.dataset.deb + Math.floor((e.clientY - c.getBoundingClientRect().top) / 1.15 / 30) * 30; formulaire({ jour: c.dataset.jour, praticienne: c.dataset.prat || libre(c.dataset.jour, debut, debut + 30)?.id, debut }); }
};

/* Réglages */
let G = null, sale = false;
const JOURS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
function reglages() {
  if (sale && G) return;
  const z = $("#o-reglages"); if (!pret) { z.innerHTML = "<p>Chargement…</p>"; return; }
  G = structuredClone(R()); dessinerReg();
}
function dessinerReg() {
  $("#o-reglages").innerHTML = `<h1>Réglages</h1><form id="f-reg" style="display:block" novalidate>
  <section><h2>Jours et heures d'ouverture</h2><div class="rl j">${[1, 2, 3, 4, 5, 6, 0].map(j => `<label><input type="checkbox" data-jo="${j}" ${G.jours.includes(j) ? "checked" : ""}>${JOURS[j]}</label>`).join("")}</div>
  <div class="rl" style="margin-top:14px"><label for="g-o">Ouverture<input id="g-o" type="time" value="${hInput(G.ouverture)}"></label><label for="g-f">Fermeture<input id="g-f" type="time" value="${hInput(G.fermeture)}"></label></div></section>
  <section><h2>Fermetures exceptionnelles</h2>${G.fermetures.map((f, i) => `<div class="eq"><span style="flex:1;align-self:center">${maj(dit(f, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}</span><button type="button" class="b2" data-rf="${i}">Retirer</button></div>`).join("")}<div class="rl"><label for="g-d">Date<input id="g-d" type="date"></label><button type="button" class="b2" id="g-af">Ajouter la date</button></div></section>
  <section><h2>Praticiennes</h2><p class="aide" style="margin:0 0 12px">Le nombre de praticiennes fixe le nombre de clientes reçues en même temps.</p>${G.equipe.map((p, i) => `<div class="eq"><input data-eq="${i}" aria-label="Nom de la praticienne" maxlength="40" value="${esc(p.nom)}">${G.equipe.length > 1 ? `<button type="button" class="b2" data-re="${i}">Retirer</button>` : ""}</div>`).join("")}<button type="button" class="b2" id="g-ae">Ajouter une praticienne</button></section>
  <section><div class="ph"><h2>Prestations</h2><button type="button" class="b1" id="g-ap">Ajouter une prestation</button></div>
  ${carte(G).map(c => { const l = c.items.filter(i => !i.supprime); return l.length ? `<h3 class="tc">${esc(c.cat)}</h3><div class="tp t"><span></span><span>En ligne</span><span>Durée (min)</span><span>Prix normal</span><span>Prix actuel</span></div>${l.map(i => `<div class="tp"><input type="checkbox" data-s="${esc(i.id)}" data-k="off" ${i.off ? "" : "checked"} aria-label="${esc(i.nom)} proposée en ligne"><span class="tn"><input data-s="${esc(i.id)}" data-k="nom" maxlength="80" value="${esc(i.nom)}" aria-label="Nom de la prestation">${i.ajout ? `<button type="button" data-rp="${esc(i.id)}">Supprimer</button>` : ""}</span>${[["duree", "durée"], ["ancien", "prix normal"], ["prix", "prix actuel"]].map(([k, t]) => `<input type="number" inputmode="numeric" min="0" data-s="${esc(i.id)}" data-k="${k}" value="${i[k] || ""}" aria-label="${esc(i.nom)}, ${t}">`).join("")}</div>`).join("")}` : ""; }).join("")}</section>
  <div class="enr"><button class="b1">Enregistrer les réglages</button><p id="g-err" class="err" role="alert"></p></div></form>`;
}
$("#o-reglages").addEventListener("input", e => {
  const t = e.target; if (t.id === "g-d") return; sale = true; $("#g-err").textContent = "";
  if (t.dataset.jo) { const j = +t.dataset.jo; G.jours = t.checked ? [...G.jours, j] : G.jours.filter(x => x !== j); }
  else if (t.id === "g-o") G.ouverture = versMin(t.value); else if (t.id === "g-f") G.fermeture = versMin(t.value);
  else if (t.dataset.eq) G.equipe[t.dataset.eq].nom = t.value;
  else if (t.dataset.s) (G.prestations[t.dataset.s] ??= {})[t.dataset.k] = t.dataset.k === "off" ? !t.checked : t.dataset.k === "nom" ? t.value : Math.max(0, Math.round(+t.value) || 0);
});
$("#o-reglages").onclick = e => {
  const g = s => e.target.closest(s);
  if (g("[data-rf]")) G.fermetures.splice(g("[data-rf]").dataset.rf, 1);
  else if (g("#g-af")) { const d = $("#g-d").value; if (!d) return; G.fermetures = [...new Set([...G.fermetures, d])].sort(); }
  else if (g("[data-re]")) { const p = G.equipe[g("[data-re]").dataset.re], n = maintenant().jour, k = rdvs().filter(r => r.praticienne === p.id && r.jour >= n && ["attente", "confirmee"].includes(r.etat)).length;
    if (k) { $("#g-err").textContent = `${p.nom} a encore ${k} rendez-vous à venir. Déplacez-les d'abord.`; return toast("Retrait impossible : rendez-vous à venir"); } G.equipe.splice(G.equipe.indexOf(p), 1); }
  else if (g("#g-ap")) return nouvellePresta();
  else if (g("[data-rp]")) {
    const b = g("[data-rp]"), id = b.dataset.rp;
    if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = "Confirmer la suppression"; return; }
    // Gardée mais masquée : les anciennes réservations affichent encore son nom
    const f = x => { x.ajouts = (x.ajouts || []).map(a => a.id === id ? { ...a, supprime: true } : a); (x.prestations[id] ??= {}).off = true; return x; };
    b.disabled = true;
    tenter(() => Store.studio.reglages(f(structuredClone(R()))), "Prestation supprimée").then(ok => { if (ok) { f(G); dessinerReg(); } else b.disabled = false; });
    return;
  }
  else if (g("#g-ae")) G.equipe.push({ id: "p" + nouvelId(), nom: "Praticienne " + (G.equipe.length + 1) });
  else return;
  sale = true; dessinerReg();
};
$("#o-reglages").addEventListener("submit", async e => {
  e.preventDefault(); const err = t => { $("#g-err").textContent = t; };
  if (!(G.fermeture > G.ouverture)) return err("L'heure de fermeture doit suivre l'ouverture.");
  if (G.equipe.some(p => !p.nom.trim())) return err("Donnez un nom à chaque praticienne.");
  const l = carte(G).flatMap(c => c.items).filter(i => !i.supprime);
  if (l.some(i => !i.nom.trim())) return err("Donnez un nom à chaque prestation.");
  const vide = l.find(i => !i.off && !(i.duree >= 5));
  if (vide) return err(`Indiquez la durée de « ${vide.nom} ».`);
  if (await tenter(() => Store.studio.reglages(structuredClone(G)), "Réglages enregistrés")) sale = false;
});

function nouvellePresta() {
  boite(entete("Ajouter une prestation") + `<form id="f-presta" novalidate>
    <label for="p-nom" class="large">Nom<input id="p-nom" maxlength="80" placeholder="Pose capsules"></label>
    <label for="p-cat" class="large">Catégorie<select id="p-cat">${carte(R()).map(c => `<option>${esc(c.cat)}</option>`).join("")}<option value="">Nouvelle catégorie…</option></select></label>
    <label for="p-ncat" class="large" hidden>Nom de la nouvelle catégorie<input id="p-ncat" maxlength="60"></label>
    <label for="p-duree">Durée (min)<input id="p-duree" type="number" inputmode="numeric" min="5" step="5"></label>
    <label for="p-prix">Prix actuel (DH)<input id="p-prix" type="number" inputmode="numeric" min="0"></label>
    <label for="p-ancien" class="large">Prix normal, affiché barré (facultatif)<input id="p-ancien" type="number" inputmode="numeric" min="0"></label>
    <label for="p-g" class="large">La cliente peut la combiner avec<select id="p-g"><option value="">Toutes les autres prestations</option><option value="mains">Tout, sauf une autre manucure ou pose</option><option value="pieds">Tout, sauf une autre pédicure</option></select></label>
    <label for="p-ongle" class="large case"><input id="p-ongle" type="checkbox">Prix et durée par ongle, la cliente choisit le nombre d'ongles</label>
    <p id="p-err" class="err" role="alert"></p><div class="act"><button class="b1" id="p-ok">Ajouter la prestation</button><button type="button" class="b2" data-fermer>Fermer</button></div></form>`);
  $("#p-cat").onchange = e => { $("#p-ncat").parentNode.hidden = !!e.target.value; };
  $("#f-presta").onsubmit = async e => {
    e.preventDefault(); e.stopPropagation();
    const v = i => $("#p-" + i).value.trim(), err = t => { $("#p-err").textContent = t; }, cat = v("cat") || v("ncat"), ongle = $("#p-ongle").checked;
    if (!v("nom")) return err("Indiquez le nom de la prestation.");
    if (!cat) return err("Indiquez le nom de la nouvelle catégorie.");
    if (carte(R()).some(c => c.items.some(i => !i.supprime && i.nom.trim().toLowerCase() === v("nom").toLowerCase()))) return err("Une prestation porte déjà ce nom.");
    if (!(+v("duree") >= 5 && +v("duree") <= 600)) return err("Indiquez une durée d'au moins 5 minutes.");
    if (v("prix") === "" || !(+v("prix") >= 0)) return err("Indiquez le prix.");
    const a = { id: "a" + nouvelId(), ajout: true, cat, nom: v("nom"), duree: Math.round(+v("duree")), prix: Math.round(+v("prix")), ancien: Math.max(0, Math.round(+v("ancien"))) || 0 };
    if (v("g")) a.g = v("g"); if (ongle) { a.max = 10; a.detail = "Prix par ongle"; }
    $("#p-ok").disabled = true;
    // Enregistrée tout de suite, sans toucher aux autres réglages en cours de modification
    const f = x => { x.ajouts = [...(x.ajouts || []), a]; return x; };
    if (await tenter(() => Store.studio.reglages(f(structuredClone(R()))), "Prestation ajoutée")) { if (!(G.ajouts || []).some(x => x.id === a.id)) f(G); dessinerReg(); $("#dlg").close(); }
    else if ($("#p-ok")) $("#p-ok").disabled = false;
  };
}

/* Connexion */
let entree = false;
$("#f-login").onsubmit = async e => {
  e.preventDefault(); const b = $("#l-ok"), err = t => { $("#l-err").textContent = t; };
  if (!$("#l-mail").value.trim() || !$("#l-mdp").value) return err("Indiquez l'adresse e-mail et le mot de passe.");
  b.disabled = true; err("");
  try { await Store.studio.connexion($("#l-mail").value.trim(), $("#l-mdp").value); }
  catch (x) { console.error(x); err(/invalid/i.test(x.message + x.code) ? "Adresse ou mot de passe incorrect." : /rate|429/.test(x.message + x.code) ? "Trop d'essais. Attendez quelques minutes." : "Connexion impossible. Réessayez dans un instant."); }
  $("#l-mdp").value = ""; b.disabled = false;
};
$("#b-sortir").onclick = () => Store.studio.deconnexion();

/* Vues et démarrage */
function vue() {
  if (!entree) return;
  const h = location.hash === "#reglages" ? "reglages" : "reservations";
  for (const o of ["reservations", "reglages"]) { $("#o-" + o).hidden = o !== h; const a = $(`[data-o="${o}"]`); o === h ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); }
  document.title = (h === "reservations" && pret && rdvs().filter(r => r.etat === "attente").length ? `(${rdvs().filter(r => r.etat === "attente").length}) ` : "") + "Backoffice Le 32 Studio";
  h === "reservations" ? studio() : reglages();
}
addEventListener("hashchange", () => { vue(); scrollTo(0, 0); });
setInterval(() => { if (entree && location.hash !== "#reglages" && !$("#dlg").open) studio(); }, 60000);
B.cadrer = true;
Store.studio.init(x => {
  $("#alerte").hidden = !x.erreur; if (x.erreur) { $("#alerte").textContent = x.erreur; return; }
  D = x; pret = true; vue();
}, etat => {
  entree = etat === "connecte"; $("#login").hidden = entree; $("#bo").hidden = !entree;
  if (etat === "refuse") $("#l-err").textContent = "Ce compte n'a pas accès au backoffice.";
  if (!entree) { D = { rdv: {}, reglages: null }; pret = false; G = null; sale = false; $("#dlg").close(); $("#demandes").innerHTML = $("#grille").innerHTML = $("#annulees").innerHTML = $("#o-reglages").innerHTML = ""; }
  else { $("#l-err").textContent = ""; vue(); }
});

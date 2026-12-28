// Calculs et affichage communs à la page cliente et au backoffice
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const deux = n => String(n).padStart(2, "0");
const hm = m => Math.floor(m / 60) + "h" + (m % 60 ? deux(m % 60) : "");
const hInput = m => deux(Math.floor(m / 60)) + ":" + deux(m % 60);
const versMin = s => { const [h, m] = (s || "").split(":").map(Number); return h * 60 + m; };
const duree = m => m < 60 ? m + " min" : hm(m);
const jd = iso => { const [a, m, j] = iso.split("-").map(Number); return new Date(a, m - 1, j); };
const versIso = d => d.getFullYear() + "-" + deux(d.getMonth() + 1) + "-" + deux(d.getDate());
const plus = (iso, n) => { const d = jd(iso); d.setDate(d.getDate() + n); return versIso(d); };
const dit = (iso, o = { weekday: "long", day: "numeric", month: "long" }) => jd(iso).toLocaleDateString("fr-FR", o);
const maj = s => s[0].toUpperCase() + s.slice(1);
const maintenant = () => { const [d, h] = new Date().toLocaleString("sv-SE", { timeZone: STUDIO.fuseau }).split(" "); return { jour: d, min: versMin(h) }; };
const ACTIFS = ["attente", "confirmee", "honoree", "absente", "bloc"];
const ETATS = { attente: "À valider", confirmee: "Confirmée", honoree: "Venue", absente: "Pas venue", refusee: "Refusée", annulee: "Annulée", bloc: "Créneau bloqué" };

let D = { rdv: {}, reglages: null }, pret = false;
const R = () => ({ ...REGLAGES, ...(D.reglages || {}) });
// Carte de départ (catalogue.js), plus les prestations ajoutées dans le backoffice (r.ajouts), avec leurs modifications (r.prestations)
function carte(r) {
  const l = CATALOGUE.map(c => ({ cat: c.cat, items: [...c.items] }));
  for (const a of r.ajouts || []) { let c = l.find(x => x.cat.toLowerCase() === a.cat.toLowerCase()); if (!c) l.push(c = { cat: a.cat, items: [] }); c.items.push(a); }
  return l.map(c => ({ ...c, items: c.items.map(i => ({ ...i, ...(r.prestations[i.id] || {}) })) }));
}
const presta = () => carte(R());
const parId = () => Object.fromEntries(presta().flatMap(c => c.items).map(i => [i.id, i]));
const rdvs = () => Object.values(D.rdv);

/* Calculs communs */
function calcul(sel) {
  const P = parId(), l = Object.entries(sel).filter(([id]) => P[id]).map(([id, q]) => ({ id, nom: P[id].nom, q, prix: P[id].prix * q, duree: P[id].duree * q }));
  return { l, prix: l.reduce((a, x) => a + x.prix, 0), duree: l.reduce((a, x) => a + x.duree, 0) };
}
const ouvert = j => R().jours.includes(jd(j).getDay()) && !R().fermetures.includes(j);
const conflits = (j, d, f, p, sauf) => rdvs().filter(r => r.jour === j && r.praticienne === p && r.id !== sauf && ACTIFS.includes(r.etat) && r.debut < f && r.fin > d);
const libre = (j, d, f) => R().equipe.find(p => !conflits(j, d, f, p.id).length);
function creneaux(j, dur) {
  if (!dur || !ouvert(j)) return [];
  const n = maintenant(), o = [];
  for (let d = R().ouverture; d + dur <= R().fermeture; d += STUDIO.pas)
    if ((j > n.jour || (j === n.jour && d >= n.min + STUDIO.delai)) && libre(j, d, d + dur)) o.push(d);
  return o;
}
function basculer(sel, id) {
  const P = parId();
  if (sel[id]) return delete sel[id];
  if (P[id].g) for (const k in sel) if (P[k]?.g === P[id].g) delete sel[k];
  sel[id] = 1;
}
const telWa = t => { let n = t.replace(/[^\d+]/g, "").replace(/^\+/, "").replace(/^00/, ""); return /^0[5-7]\d{8}$/.test(n) ? "212" + n.slice(1) : n; };
const telOk = t => /^212[5-7]\d{8}$/.test(telWa(t)) || (/^\s*(\+|00)/.test(t) && /^[1-9]\d{8,14}$/.test(telWa(t)));
const qui = r => [r.prenom, r.nom].filter(Boolean).join(" ");
const noms = r => (r.prestations || []).map(x => x.nom + (x.q > 1 ? " x" + x.q : "")).join(", ");
const wa = (n, t) => `https://wa.me/${n}?text=${encodeURIComponent(t)}`;
const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 3500); }
const raison = e => { const m = (e?.message || "") + " " + (e?.code || "");
  return /CRENEAU_PRIS|23P01/.test(m) ? "Ce créneau n'est plus libre. Choisissez-en un autre." : /TROP_DE_DEMANDES/.test(m) ? `Trop de demandes en attente. Appelez le studio au ${STUDIO.tel}.`
    : /DONNEES_INVALIDES/.test(m) ? "Vérifiez les prestations et vos coordonnées." : /42501|PGRST30|JWT/.test(m) ? "Votre connexion a expiré. Reconnectez-vous." : "Enregistrement impossible. Vérifiez la connexion et réessayez."; };
async function tenter(f, ok) { try { await f(); if (ok) toast(ok); return true; } catch (e) { console.error(e); toast(raison(e)); return false; } }

function listeHTML(sel) {
  return presta().map(c => { const it = c.items.filter(i => !i.off || sel[i.id]); return it.length ? `<div class="groupe"><h3>${esc(c.cat)}</h3>${it.map(i => `
    <div class="pr"><button type="button" data-p="${i.id}" aria-pressed="${!!sel[i.id]}"><span class="ongle" aria-hidden="true"></span><span>${esc(i.nom)}<small>${duree(i.duree)}${i.detail ? ". " + esc(i.detail) : ""}</small></span>
    <span class="prix ${i.ancien > i.prix ? "" : "plein"}">${i.ancien > i.prix ? `<s aria-label="au lieu de ${i.ancien} DH">${i.ancien}</s>` : ""}${i.prix} DH</span></button>
    ${i.max && sel[i.id] ? `<div class="qte"><button type="button" data-q="${i.id}" data-n="-1" aria-label="Un ongle de moins">−</button><span>${sel[i.id]} ongle${sel[i.id] > 1 ? "s" : ""}</span><button type="button" data-q="${i.id}" data-n="1" aria-label="Un ongle de plus">+</button></div>` : ""}</div>`).join("")}</div>` : ""; }).join("");
}
// Met à jour la liste sans la reconstruire, pour laisser le vernis se poser
function peindre(box, sel) {
  const neuf = document.createElement("div"); neuf.innerHTML = listeHTML(sel);
  const a = $$(".pr", box), b = $$(".pr", neuf);
  if (a.length !== b.length) { box.innerHTML = neuf.innerHTML; return; }
  a.forEach((x, i) => {
    $("[data-p]", x).setAttribute("aria-pressed", $("[data-p]", b[i]).getAttribute("aria-pressed"));
    for (const k of ["button>span:not(.ongle):not(.prix)", ".prix"]) if ($(k, x).innerHTML !== $(k, b[i]).innerHTML) $(k, x).innerHTML = $(k, b[i]).innerHTML;
    $(".prix", x).className = $(".prix", b[i]).className;
    const q = $(".qte", x), r = $(".qte", b[i]);
    if (q && r) $("span", q).textContent = $("span", r).textContent; else if (q) q.remove(); else if (r) x.append(r);
  });
}
function clicListe(e, sel) {
  const p = e.target.closest("[data-p]"), q = e.target.closest("[data-q]");
  if (p) basculer(sel, p.dataset.p);
  else if (q) { const m = parId()[q.dataset.q].max, n = sel[q.dataset.q] + +q.dataset.n; if (n < 1) delete sel[q.dataset.q]; else sel[q.dataset.q] = Math.min(m, n); }
  else return false;
  return true;
}


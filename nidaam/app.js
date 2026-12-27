/* Nidaamka labada qaybood: galitaan, qaybaha, wadarta guud, gelinta xogta, dadka.
   Bog kasta waa ?b=... (warbixin / wadar / geli / dadka) iyo ?q=lambarka qaybta.
   Ilaalintu waxay ku jirtaa database-ka (RLS); halkan waxaa lagu qariyaa batoonnada oo keliya. */
(async () => {
"use strict";
const URL_ = "https://wpijvzqbdqhagdcoawhu.supabase.co";
const KEY = "sb_publishable_oCEzjL6972hEZObQaUICsg_0XjHGlwc"; // furaha dadweynaha, sir ma aha
const db = supabase.createClient(URL_, KEY);

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const f2 = n => Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const BILO = ["Janaayo", "Febraayo", "Maarso", "Abriil", "Maajo", "Juun", "Luulyo", "Agoosto", "Sebtembar", "Oktoobar", "Nofembar", "Diseembar"];
const bilName = b => { const [y, m] = b.split("-"); return BILO[+m - 1] + " " + y; };
const P = new URLSearchParams(location.search);
const link = (b, q, bil) => "?" + new URLSearchParams({ b, ...(q ? { q } : {}), ...(bil ? { bil } : {}) });
const msg = (el, t, ok) => { el.textContent = t; el.className = "msg " + (ok ? "ok" : "x"); };

/* Soo qaado dhammaan safafka (PostgREST wuxuu soo celiyaa 1000 markiiba). */
async function dhammaan(table, order, eq = {}) {
  const out = [];
  for (let i = 0; ; i += 1000) {
    let s = db.from(table).select("*").match(eq);
    for (const o of order) s = s.order(o);
    const { data, error } = await s.range(i, i + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
  }
}
async function dadkaApi(body) {
  const { data, error } = await db.functions.invoke("dadka", { body });
  if (!error) return data;
  let t = "Khalad ayaa dhacay. Hubi internet-ka oo isku day mar kale.";
  try { t = (await error.context.json()).khalad || t; } catch { /* jawaab aan JSON ahayn */ }
  throw new Error(t);
}
const fariin = e => /row-level security|42501|permission denied/i.test((e.code || "") + e.message) ? "Fasax uma lihid inaad wax ka beddesho." :
  /23503/.test(e.code) ? "Fasalkan xog bilo hore ah ayaa ku xidhan, lama tiri karo." : e.message || "Khalad ayaa dhacay.";

/* ================= Galitaan ================= */
function foomka(html, onsubmit) {
  $("#app").hidden = true;
  const g = $("#gal"); g.hidden = false;
  g.innerHTML = `<form><img src="logo-mark.png" alt="">${html}<p class="msg" role="alert"></p></form>`;
  const f = g.querySelector("form"), m = f.querySelector(".msg"), b = f.querySelector(".btn");
  f.onsubmit = async e => { e.preventDefault(); b.disabled = true; msg(m, "", 1);
    try { await onsubmit(Object.fromEntries(new FormData(f)), m); } catch (x) { msg(m, x.message); } b.disabled = false; };
  f.querySelector("input")?.focus();
}
const PW = (n, l, ac) => `<label class="fl">${l}<input name="${n}" type="password" autocomplete="${ac}" required ${ac === "new-password" ? 'minlength="10" maxlength="72"' : ""}></label>`;
const EM = `<label class="fl">Email<input name="email" type="email" autocomplete="username" required></label>`;

async function gal(email, password) {
  const { error } = await db.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(error.status === 400 ? "Email-ka ama password-ka waa khalad." : "Lama geli karin. Hubi internet-ka oo isku day mar kale.");
  location.href = location.pathname;
}
function bogGal() {
  foomka(`<h1>Xisaabaadka Bilaha</h1><p>Geli email-kaaga iyo password-kaaga.</p>${EM}${PW("pw", "Password", "current-password")}<button class="btn">Gal</button>`,
    d => gal(d.email, d.pw));
}
function bogDejin() {
  foomka(`<h1>Dejinta milkiilaha</h1><p>Hal mar oo keliya. Samee akoonkaaga adiga ah ee labada qaybood arka.</p>
    <label class="fl">Koodhka dejinta<input name="koodh" autocomplete="off" required></label>${EM}${PW("pw", "Password cusub (10 xaraf ama ka badan)", "new-password")}${PW("pw2", "Ku celi password-ka", "new-password")}<button class="btn">Samee akoonka</button>`,
    async d => {
      if (d.pw !== d.pw2) throw new Error("Labada password isma laha.");
      await dadkaApi({ ficil: "dejin", koodh: d.koodh, email: d.email, password: d.pw });
      await gal(d.email, d.pw);
    });
}

if (P.get("b") === "dejin") return bogDejin();
const { data: { session } } = await db.auth.getSession();
if (!session) return bogGal();

/* ================= Qofka iyo qaybihiisa ================= */
let ANIGA, QAYBO;
try {
  const { data, error } = await db.from("xubno").select("*").eq("user_id", session.user.id).maybeSingle();
  if (error) throw error;
  if (!data) {
    await db.auth.signOut(); bogGal();
    return msg($("#gal .msg"), "Akoonkan fasax looma hayo. La xidhiidh Xareed.");
  }
  ANIGA = data; QAYBO = await dhammaan("qaybo", ["id"]);
} catch (e) {
  foomka(`<h1>Xogta lama helin</h1><p>Hubi internet-ka.</p><button class="btn">Isku day mar kale</button>`, () => location.reload());
  return;
}
const MILKIILE = ANIGA.doorka === "milkiile";
const QORI = MILKIILE || ANIGA.wax_qori;
const Q = QAYBO.find(q => q.id === +P.get("q")) || QAYBO[0];
let B = P.get("b") || (MILKIILE ? "wadar" : "warbixin");
if ((!MILKIILE && ["wadar", "dadka"].includes(B)) || (B === "geli" && !QORI)) B = "warbixin";

$("#gal").hidden = true; $("#app").hidden = false;
$("#upd").textContent = (ANIGA.magac ? ANIGA.magac + " · " : "") + ANIGA.email;
$(".brand").href = location.pathname;
{
  const t = (b, q, l) => `<a href="${link(b, q)}" ${B === b && (!q || Q.id === q) ? 'aria-current="page"' : ""}>${esc(l)}</a>`;
  $("#qtabs").innerHTML = (MILKIILE ? t("wadar", 0, "Wadarta guud") : "") + QAYBO.map(q => t("warbixin", q.id, q.magac)).join("") +
    `<span class="sp"></span>` + (QORI ? t("geli", Q.id, "Geli xog").replace(">Geli xog", `>✎ Geli xog${MILKIILE ? ": " + esc(Q.magac) : ""}`) : "") +
    (MILKIILE ? t("dadka", 0, "Dadka & qaybaha") : "") + t("password", 0, "Password") + `<button id="bax" type="button">Ka bax</button>`;
  $("#bax").onclick = async () => { await db.auth.signOut({ scope: "local" }); location.href = location.pathname; };
}
const V = $("#view");
const madax = (h, p) => `<div class="band"><div class="wrap stack"><div><h2>${h}</h2><p class="lead" style="margin-bottom:0">${p}</p></div>`;

/* ================= Warbixinta qaybta ================= */
async function bogWarbixin() {
  const eq = { qayb_id: Q.id };
  const [F, L, X] = await Promise.all([dhammaan("fasallo", ["id"], eq), dhammaan("biilal", ["bil", "fasal_id"], eq), dhammaan("xisaabxidh", ["bil"], eq)]);
  if (!L.length) {
    V.innerHTML = madax(esc(Q.magac), "Qaybtan xog weli laguma darin.") + (QORI ? `<a class="btn" href="${link("geli", Q.id)}">Geli bisha ugu horreysa</a>` : "") + "</div></div>";
    return;
  }
  const bilo = new Map([...L, ...X].map(r => [r.bil, []]));
  for (const r of L) bilo.get(r.bil).push([r.fasal_id, r.ardayda, r.wadarta, r.bixiyay, r.haraaga, r.discount, r.balance]);
  document.title = Q.magac + " · Xisaabaadka Bilaha";
  V.append($("#t-warbixin").content.cloneNode(true));
  warbixin({
    QAYB: Q.magac, XISAABXIDH: X,
    FASALLADA: Object.fromEntries(F.map(f => [f.id, { ar: f.ar, so: f.so, heer: f.heer }])),
    BILAHA: [...bilo].map(([bil, fasallo]) => ({ bil, fasallo, xigasho: Q.magac + ", " + bilName(bil) })),
  });
}

/* ================= Wadarta guud ================= */
const isku = (rows, k) => r2(rows.reduce((a, r) => a + Number(r[k] || 0), 0));
const suma = a => (a || []).reduce((x, y) => x + Number(y), 0);
function xidhXisaab(x) {
  const s = k => suma(x[k]);
  const soo = s("hore") + s("fee_full") + s("fee_qayb") - s("disc_full") - s("disc_qayb") + s("bas") + s("beddel") + s("shahaado") + s("deebaaji");
  const ka = s("baajin_inv") + s("baajin_pay") + s("mushahar") + s("kharash");
  return { soo: r2(soo), ka: r2(ka), baaqi: r2(soo - ka), bangi: +x.bangi, tir: +x.la_tiriyay, farqi: r2(x.la_tiriyay - (soo - ka)) };
}
const heerka = (a, b) => { if (!b) return "—"; const v = a / b, c = v >= .95 ? ["g", "●"] : v >= .85 ? ["w", "▲"] : ["b", "■"]; return `<span class="pill ${c[0]}"><i>${c[1]}</i>${(v * 100).toFixed(1)}%</span>`; };
const farqiP = v => Math.abs(v) < .005 ? `<span class="pill g"><i>✓</i>0.00</span>` : `<span class="pill b"><i>!</i>${v > 0 ? "+" : ""}${f2(v)}</span>`;

async function bogWadar() {
  const [L, X] = await Promise.all([dhammaan("biilal", ["qayb_id", "bil", "fasal_id"]), dhammaan("xisaabxidh", ["qayb_id", "bil"])]);
  const bilo = [...new Set([...L, ...X].map(r => r.bil))].sort();
  if (!bilo.length) { V.innerHTML = madax("Wadarta guud", "Xog weli laguma darin labada qaybood.") + "</div></div>"; return; }
  let bil = bilo.includes(P.get("bil")) ? P.get("bil") : bilo.at(-1);
  const bi = (q, b) => { const r = L.filter(x => (!q || x.qayb_id === q) && (!b || x.bil === b)); return r.length ? { ard: isku(r, "ardayda"), wad: isku(r, "wadarta"), bix: isku(r, "bixiyay"), dis: isku(r, "discount"), har: isku(r, "haraaga") } : null; };
  const xi = (q, b) => { const r = X.filter(x => (!q || x.qayb_id === q) && x.bil === b).map(xidhXisaab); return r.length ? { soo: isku(r, "soo"), ka: isku(r, "ka"), bangi: isku(r, "bangi"), tir: isku(r, "tir"), farqi: isku(r, "farqi"), n: r.length } : null; };
  const cad = n => `<td colspan="${n}" class="l empty">Xog lama gelin bishan</td>`;
  function sawir() {
    const t = bi(0, bil), x = xi(0, bil);
    const maqan = QAYBO.filter(q => !bi(q.id, bil) || !xi(q.id, bil));
    const K = [["Wadarta biilasha", t && f2(t.wad), "#13315c"], ["La bixiyay", t && f2(t.bix), "#16683a"], ["Haraaga", t && f2(t.har), "#a4161a"], ["Soo xarootay qasnadaha", x && f2(x.soo), "#2d5c99"], ["Bangiga lagu shubay", x && f2(x.bangi), "#d9a62e"], ["Kala-duwanaansho", x && f2(x.farqi), x && Math.abs(x.farqi) < .005 ? "#16683a" : "#a4161a"]];
    const sb = d => `<td class="num">${d.ard}</td><td class="num">${f2(d.wad)}</td><td class="num">${f2(d.bix)}</td><td class="num">${f2(d.dis)}</td><td class="num">${f2(d.har)}</td><td>${heerka(d.bix, d.wad)}</td>`;
    const sx = d => `<td class="num">${f2(d.soo)}</td><td class="num">${f2(d.ka)}</td><td class="num">${f2(d.bangi)}</td><td class="num">${f2(d.tir)}</td><td>${farqiP(d.farqi)}</td>`;
    V.innerHTML = `<header class="band hero"><div class="wrap" style="display:block"><p class="chip">Xafiiska Xisaabaadka · ${QAYBO.length} qaybood</p><h1>Wadarta guud <em>${bilName(bil)}</em></h1>
      <p class="sub">${QAYBO.map(q => esc(q.magac)).join(" + ")}</p>
      <div class="pick noprint"><label for="wb">Dooro bisha:</label><select id="wb">${bilo.map(b => `<option value="${b}"${b === bil ? " selected" : ""}>${bilName(b)}</option>`).join("")}</select><button class="btn line" id="wp" style="color:#fff;border-color:rgba(255,255,255,.45)">Daabac / PDF</button></div></div></header>
    <div class="band"><div class="wrap stack">
      <div class="kpis" style="margin-top:0">${K.map(([l, v, c]) => `<div class="kpi" style="--c:${c}"><div class="l">${l}</div><div class="v num">${v || "—"}</div></div>`).join("")}</div>
      ${maqan.length ? `<div class="card" style="border-left:6px solid var(--gold)"><b>Wadartani ma dhammaystirna.</b> Xogta bishan qayb ahaan ama dhammaan way ka maqan tahay: ${maqan.map(q => `${esc(q.magac)} (${[!bi(q.id, bil) && "biilasha", !xi(q.id, bil) && "xisaab-xidhka"].filter(Boolean).join(" iyo ")})`).join(", ")}.</div>` : ""}
      <div><h3>Biilasha</h3><div class="tablewrap" style="margin-top:10px"><table><thead><tr><th>Qaybta</th><th>Ardayda</th><th>Wadarta</th><th>La bixiyay</th><th>Discount</th><th>Haraaga</th><th>Ururinta</th></tr></thead><tbody>
        ${QAYBO.map(q => { const d = bi(q.id, bil); return `<tr><td class="l"><a href="${link("warbixin", q.id)}#${bil}" style="color:inherit;font-weight:700">${esc(q.magac)}</a></td>${d ? sb(d) : cad(6)}</tr>`; }).join("")}</tbody>${t ? `<tfoot><tr><td>Wadarta guud</td>${sb(t)}</tr></tfoot>` : ""}</table></div></div>
      <div><h3>Xisaab-xidhka qasnadaha</h3><div class="tablewrap" style="margin-top:10px"><table><thead><tr><th>Qaybta</th><th>Soo xarootay</th><th>Ka baxday</th><th>Bangiga</th><th>La tiriyay</th><th>Kala-duwanaansho</th></tr></thead><tbody>
        ${QAYBO.map(q => { const d = xi(q.id, bil); return `<tr><td class="l"><b>${esc(q.magac)}</b></td>${d ? sx(d) : cad(5)}</tr>`; }).join("")}</tbody>${x ? `<tfoot><tr><td>Wadarta guud</td>${sx(x)}</tr></tfoot>` : ""}</table></div></div>
      <div><h3>Bilaha oo dhan</h3><div class="tablewrap" style="margin-top:10px"><table><thead><tr><th>Bisha</th>${QAYBO.map(q => `<th>${esc(q.magac)}: la bixiyay</th>`).join("")}<th>Wadarta la bixiyay</th><th>Wadarta haraaga</th><th>Ururinta</th></tr></thead><tbody>
        ${bilo.map(b => { const d = bi(0, b); return `<tr><td class="l"><b>${bilName(b)}</b></td>${QAYBO.map(q => { const e = bi(q.id, b); return `<td class="num">${e ? f2(e.bix) : "—"}</td>`; }).join("")}<td class="num"><b>${d ? f2(d.bix) : "—"}</b></td><td class="num">${d ? f2(d.har) : "—"}</td><td>${d ? heerka(d.bix, d.wad) : "—"}</td></tr>`; }).join("")}</tbody></table></div></div>
    </div></div>`;
    $("#wb").onchange = e => { bil = e.target.value; sawir(); };
    $("#wp").onclick = () => print();
  }
  sawir();
}

/* ================= Gelinta xogta ================= */
const tiro = s => { s = String(s).replace(/[$,\s]/g, ""); if (s === "") return null; const n = Number(s); return Number.isFinite(n) ? r2(n) : NaN; };
const QODOB = [["A. Hadhaaga hore", [["hore", "Hadhaa hore oo soo xarooday"]]], ["B. Fee-ga", [["fee_full", "Fee dhammaystiran"], ["fee_qayb", "Fee qayb ah"]]], ["D. Baajinta", [["baajin_inv", "Qaan sheegta la masaxay"], ["baajin_pay", "Lacag bixinta la masaxay"]]], ["E. Discounts", [["disc_full", "Full discount"], ["disc_qayb", "Partial discount"]]], ["F. Kharashyada", [["mushahar", "Mushahar qaddimis"], ["kharash", "Kharash hawleed"]]], ["G–J. Lacagaha kale", [["bas", "Lacag bas"], ["beddel", "Lacag beddel"], ["shahaado", "Lacag shahaado"], ["deebaaji", "Deebaajiga la qabtay"]]]];
const HAL = [["la_filayay", "Lacagta la filayay"], ["aan_bixin", "Lacagta aan weli la bixin"], ["via_deebaaji", "Deebaaji lagu bixiyay faaturaha"], ["bangi", "Bangiga lagu shubay"], ["la_tiriyay", "Lacagta la tiriyay"]];

async function bogGeli() {
  const eq = { qayb_id: Q.id };
  let [F, L, X] = await Promise.all([dhammaan("fasallo", ["id"], eq), dhammaan("biilal", ["bil", "fasal_id"], eq), dhammaan("xisaabxidh", ["bil"], eq)]);
  const d = new Date(), hadda = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  let bil = /^20\d\d-(0[1-9]|1[0-2])$/.test(P.get("bil") || "") ? P.get("bil") : hadda, wasakh = false;
  addEventListener("beforeunload", e => { if (wasakh) e.preventDefault(); });
  V.innerHTML = madax("Geli xog: " + esc(Q.magac), "Dooro bisha, buuxi, kaddibna riix Kaydi. Waxaad ka koobi gareyn kartaa Excel oo ku dheji kartaa sanduuqa ugu horreeya.") + `
    <div class="card"><label class="fl" style="margin:0;max-width:260px">Bisha<input type="month" id="gb" min="2020-01" max="2099-12" value="${bil}"></label></div>
    <div class="card"><h3>1. Fasallada</h3><p class="cap">Hal mar ayaa la qoraa. Aqoonsigu waa magac gaaban, tusaale 6A.</p><div class="tablewrap"><table class="ent" id="gf"></table></div><div class="row" style="margin-top:12px"><button class="btn line sm" id="gfn">+ Ku dar fasal</button><button class="btn sm" id="gfk">Kaydi fasallada</button><p class="msg" id="gfm" role="status"></p></div></div>
    <div><h3>2. Biilasha <span class="gbn"></span></h3><div class="tablewrap" style="margin-top:10px"><table class="ent" id="gl"></table></div><div class="savebar"><button class="btn" id="glk">Kaydi biilasha</button><button class="btn red sm" id="glt">Tirtir biilasha bishan</button><p class="msg" id="glm" role="status"></p></div></div>
    <div><h3>3. Xisaab-xidhka <span class="gbn"></span></h3><div class="grid3" style="margin:6px 0 12px"><label class="fl">Nambarka warbixinta<input id="x_lambar" maxlength="60"></label><label class="fl">Qasnajiga<input id="x_qasnaji" maxlength="80"></label></div>
      <div class="tablewrap"><table class="ent" id="gx"></table></div><label class="fl">Sharaxaad<input id="x_sharaxaad" maxlength="2000"></label>
      <div class="savebar"><button class="btn" id="gxk">Kaydi xisaab-xidhka</button><button class="btn red sm" id="gxt">Tirtir xisaab-xidhka bishan</button><span id="gxs" class="num" style="font-weight:700"></span><p class="msg" id="gxm" role="status"></p></div></div>
  </div></div>`;

  const inp = (k, v, l, c = "") => `<input class="in ${c}" data-k="${k}" aria-label="${esc(l)}" value="${esc(v ?? "")}"${c ? "" : ' inputmode="decimal"'}>`;
  const val = (tr, k) => tiro(tr.querySelector(`[data-k="${k}"]`).value);

  /* fasallo */
  const safF = f => `<tr data-id="${esc(f?.id || "")}"><td>${f ? `<b>${esc(f.id)}</b>` : inp("id", "", "Aqoonsiga", "t")}</td><td>${inp("so", f?.so, "Magaca Soomaali", "t")}</td><td>${inp("ar", f?.ar, "Magaca Carabi", "t ar")}</td><td>${inp("heer", f?.heer, "Heerka", "t")}</td><td><button class="btn red sm" data-tir>Tir</button></td></tr>`;
  const sawirF = () => { $("#gf").innerHTML = `<thead><tr><th>Aqoonsi</th><th class="l">Magaca (Soomaali)</th><th class="l">Magaca (Carabi)</th><th class="l">Heerka (Dhexe, Sare…)</th><th></th></tr></thead><tbody>${F.map(safF).join("")}</tbody>`; };
  $("#gfn").onclick = () => { $("#gf tbody").insertAdjacentHTML("beforeend", safF()); $("#gf tbody tr:last-child input").focus(); };
  $("#gf").onclick = async e => {
    if (!e.target.closest("[data-tir]")) return;
    const tr = e.target.closest("tr"), id = tr.dataset.id;
    if (!id) return tr.remove();
    if (!confirm(`Ma tirtirtaa fasalka ${id}?`)) return;
    const { error } = await db.from("fasallo").delete().match({ ...eq, id });
    if (error) return msg($("#gfm"), fariin(error));
    F = F.filter(f => f.id !== id); sawirF(); sawirL();
  };
  $("#gfk").onclick = () => kaydi("#gfk", "#gfm", async () => {
    const t = (tr, k) => tr.querySelector(`[data-k="${k}"]`)?.value.trim() || "";
    const rows = [...$("#gf tbody").rows].map(tr => ({ ...eq, id: tr.dataset.id || t(tr, "id"), so: t(tr, "so"), ar: t(tr, "ar"), heer: t(tr, "heer") })).filter(r => r.id || r.so);
    for (const r of rows) {
      if (!/^[A-Za-z0-9_-]{1,12}$/.test(r.id)) throw new Error(`Aqoonsiga "${r.id}": xaraf iyo tiro oo keliya, ugu badnaan 12.`);
      if (!r.so) throw new Error(`Fasalka ${r.id}: magaca Soomaaliga ah ayaa maqan.`);
      if (/[<>&"]/.test(r.so + r.ar + r.heer)) throw new Error(`Fasalka ${r.id}: ha isticmaalin < > & "`);
    }
    if (new Set(rows.map(r => r.id)).size < rows.length) throw new Error("Aqoonsi isku mid ah ayaa laba jeer ku qoran.");
    const { error } = await db.from("fasallo").upsert(rows); if (error) throw error;
    F = rows.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })); sawirF(); if (!furan.has("#glk")) sawirL();
    else for (const f of F) if (!$(`#gl tr[data-id="${f.id}"]`)) $("#gl tbody").insertAdjacentHTML("beforeend", safL(f));
    return "Fasallada waa la kaydiyay ✓";
  });

  /* biilasha */
  const TL = ["ardayda", "wadarta", "bixiyay", "discount", "balance"];
  let hore = {};
  const safL = f => { const r = L.find(x => x.bil === bil && x.fasal_id === f.id); return `<tr data-id="${esc(f.id)}"><td class="l"><b>${esc(f.so)}</b> <span class="ar">${esc(f.ar)}</span></td>${TL.map(k => `<td>${inp(k, r ? r[k] : k === "ardayda" ? hore[f.id] : "", f.so + " " + k)}</td>`).join("")}<td class="num har"></td></tr>`; };
  function sawirL() {
    hore = {}; for (const r of L) if (r.bil < bil) hore[r.fasal_id] = r.ardayda;
    $("#gl").innerHTML = F.length ? `<thead><tr><th>Fasalka</th><th>Ardayda</th><th>Wadarta</th><th>La bixiyay</th><th>Discount</th><th>Balance</th><th>Haraaga (si toos ah)</th></tr></thead><tbody>${F.map(safL).join("")}</tbody><tfoot><tr><td>Wadarta</td>${TL.map(k => `<td class="num" data-w="${k}"></td>`).join("")}<td class="num" data-w="har"></td></tr></tfoot>` : `<tbody><tr><td class="l empty">Marka hore ku dar fasallada (qaybta 1).</td></tr></tbody>`;
    xisaabL();
  }
  function xisaabL() {
    if (!F.length) return;
    const w = Object.fromEntries([...TL, "har"].map(k => [k, 0]));
    for (const tr of $("#gl tbody").rows) {
      const v = Object.fromEntries(TL.map(k => [k, val(tr, k) || 0])), h = r2(v.wadarta - v.bixiyay - v.discount), c = tr.querySelector(".har");
      c.textContent = f2(h); c.classList.toggle("neg", h < 0);
      for (const k of TL) w[k] += v[k]; w.har += h;
    }
    for (const c of $("#gl").querySelectorAll("[data-w]")) c.textContent = c.dataset.w === "ardayda" ? w.ardayda : f2(w[c.dataset.w]);
  }
  $("#glk").onclick = () => kaydi("#glk", "#glm", async () => {
    const rows = [];
    for (const tr of F.length ? $("#gl tbody").rows : []) {
      const r = { fasal_id: tr.dataset.id }, n = tr.cells[0].textContent.trim();
      for (const k of TL) { r[k] = val(tr, k); if (Number.isNaN(r[k]) || (k !== "balance" && r[k] < 0)) throw new Error(`${n}: tiro khaldan ayaa ku jirta.`); }
      if (r.wadarta === null) { if (r.bixiyay || r.discount || r.balance) throw new Error(`${n}: Wadarta ayaa maqan.`); continue; }
      if (r.ardayda !== null && !Number.isInteger(r.ardayda)) throw new Error(`${n}: tirada ardaydu waa inay dhan tahay.`);
      r.bixiyay ??= 0; rows.push(r);
    }
    if (!rows.length) throw new Error("Wax la kaydiyo ma jiraan. Buuxi Wadarta ugu yaraan hal fasal.");
    const { error } = await db.rpc("kaydi_biilal", { p_qayb: Q.id, p_bil: bil, p_rows: rows }); if (error) throw error;
    L = [...L.filter(r => r.bil !== bil), ...rows.map(r => ({ ...r, bil }))].sort((a, b) => a.bil.localeCompare(b.bil));
    return `Biilasha ${bilName(bil)} waa la kaydiyay ✓`;
  });
  $("#glt").onclick = () => tirtir("biilal", "Biilasha", "#glm", () => { L = L.filter(r => r.bil !== bil); sawirL(); });

  /* xisaab-xidh */
  const KEYS = QODOB.flatMap(([, r]) => r.map(([k]) => k));
  function sawirX() {
    const x = X.find(r => r.bil === bil);
    for (const k of ["lambar", "qasnaji", "sharaxaad"]) $("#x_" + k).value = x?.[k] || "";
    $("#gx").innerHTML = `<thead><tr><th>Qodobka</th>${[1, 2, 3, 4].map(i => `<th>Usbuuca ${i}</th>`).join("")}<th>Wadarta</th></tr></thead><tbody>${QODOB.map(([h, r]) => `<tr class="h"><td colspan="6" class="l">${h}</td></tr>` + r.map(([k, l]) => `<tr data-r="${k}"><td class="l">${l}</td>${[0, 1, 2, 3].map(i => `<td>${inp(i, +x?.[k][i] || "", l + " usbuuca " + (i + 1))}</td>`).join("")}<td class="num" data-w></td></tr>`).join("")).join("")}
      <tr class="h"><td colspan="6" class="l">C, J, L, M. Bisha oo dhan</td></tr>${HAL.map(([k, l]) => `<tr data-h="${k}"><td class="l" colspan="5">${l}</td><td>${inp(k, x ? x[k] : "", l)}</td></tr>`).join("")}</tbody>`;
    xisaabX();
  }
  function akhriX() {
    const o = {};
    for (const k of KEYS) { const tr = $(`#gx tr[data-r="${k}"]`); o[k] = [0, 1, 2, 3].map(i => val(tr, i) ?? 0); }
    for (const [k] of HAL) o[k] = val($(`#gx tr[data-h="${k}"]`), k) ?? 0;
    return o;
  }
  function xisaabX() {
    const o = akhriX(), s = xidhXisaab(o);
    for (const k of KEYS) $(`#gx tr[data-r="${k}"] [data-w]`).textContent = f2(suma(o[k]));
    $("#gxs").innerHTML = `Baaqi ${f2(s.baaqi)} · Kala-duwanaansho ${farqiP(s.farqi)}`;
  }
  $("#gxk").onclick = () => kaydi("#gxk", "#gxm", async () => {
    const o = akhriX();
    if (Object.values(o).flat().some(Number.isNaN)) throw new Error("Tiro khaldan ayaa ku jirta.");
    const r = { ...eq, bil, ...o };
    for (const k of ["lambar", "qasnaji", "sharaxaad"]) r[k] = $("#x_" + k).value.trim();
    const { error } = await db.from("xisaabxidh").upsert(r); if (error) throw error;
    X = [...X.filter(x => x.bil !== bil), r];
    return `Xisaab-xidhka ${bilName(bil)} waa la kaydiyay ✓`;
  });
  $("#gxt").onclick = () => tirtir("xisaabxidh", "Xisaab-xidhka", "#gxm", () => { X = X.filter(r => r.bil !== bil); sawirX(); });

  /* wadaag */
  const furan = new Set();
  async function kaydi(b, m, fn) {
    $(b).disabled = true;
    try { msg($(m), await fn(), 1); furan.delete(b); wasakh = furan.size > 0; } catch (e) { msg($(m), fariin(e)); }
    $(b).disabled = false;
  }
  async function tirtir(table, magac, m, kaddib) {
    if (!confirm(`${magac} ${bilName(bil)} ee ${Q.magac} ma tirtirtaa? Dib looma soo celin karo.`)) return;
    const { error } = await db.from(table).delete().match({ ...eq, bil });
    if (error) return msg($(m), fariin(error));
    kaddib(); msg($(m), "Waa la tirtiray.", 1);
  }
  const calaamadee = b => { furan.add(b); wasakh = true; };
  $("#gl").oninput = () => { calaamadee("#glk"); msg($("#glm"), "Weli lama kaydin."); xisaabL(); };
  $("#gx").oninput = () => { calaamadee("#gxk"); msg($("#gxm"), "Weli lama kaydin."); xisaabX(); };
  for (const k of ["lambar", "qasnaji", "sharaxaad"]) $("#x_" + k).oninput = () => calaamadee("#gxk");
  $("#gf").oninput = () => calaamadee("#gfk");
  /* Excel: ku dheji safaf iyo tiirar */
  for (const t of ["#gl", "#gx", "#gf"]) $(t).addEventListener("paste", e => {
    const s = e.clipboardData.getData("text"); if (!/[\t\n]/.test(s.trim()) || !e.target.matches(".in")) return;
    e.preventDefault();
    const trs = [...$(t).tBodies[0].rows].filter(r => r.querySelector(".in")), y = trs.indexOf(e.target.closest("tr")), x = [...trs[y].querySelectorAll(".in")].indexOf(e.target);
    s.replace(/\r?\n$/, "").split(/\r?\n/).forEach((l, i) => l.split("\t").forEach((c, j) => { const n = trs[y + i]?.querySelectorAll(".in")[x + j]; if (n) n.value = c.trim(); }));
    e.target.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const bisha = () => { document.querySelectorAll(".gbn").forEach(n => n.textContent = "· " + bilName(bil)); for (const m of ["#glm", "#gxm"]) msg($(m), "", 1); sawirL(); sawirX(); };
  $("#gb").onchange = e => {
    if (!e.target.value || (wasakh && !confirm("Xog aan la kaydin ayaa jirta. Ma ka tagtaa?"))) { e.target.value = bil; return; }
    furan.clear(); wasakh = false; bil = e.target.value; bisha();
  };
  sawirF(); bisha();
}

/* ================= Dadka & qaybaha (milkiilaha) ================= */
async function bogDadka() {
  const D = (await dhammaan("xubno", ["created_at"])).filter(x => x.doorka === "qasnaji");
  const magacQ = id => QAYBO.find(q => q.id === id)?.magac || "";
  V.innerHTML = madax("Dadka & qaybaha", "Qof kasta wuxuu ku galaa email-kiisa iyo password-kiisa. Qasnajigu qaybtiisa oo keliya ayuu arkaa.") + `
    <div class="card"><h3>Magacyada qaybaha</h3><form id="qm" class="grid3">${QAYBO.map(q => `<label class="fl">Qaybta ${q.id}<input name="${q.id}" value="${esc(q.magac)}" maxlength="80" required></label>`).join("")}<div style="align-self:end"><button class="btn">Kaydi magacyada</button></div></form><p class="msg" id="qmm" role="status"></p></div>
    <div class="card"><h3>Qasnajiyada</h3><div class="tablewrap" style="margin-top:10px"><table><thead><tr><th>Qofka</th><th class="l">Qaybta</th><th class="l">Fasaxa</th><th></th></tr></thead><tbody>${D.map(x => `<tr data-u="${esc(x.user_id)}" data-e="${esc(x.email)}"><td class="l"><b>${esc(x.magac || x.email)}</b><span class="so">${esc(x.email)}</span></td><td class="l">${esc(magacQ(x.qayb_id))}</td><td class="l"><label class="chk" style="margin:0"><input type="checkbox" data-qor ${x.wax_qori ? "checked" : ""}>Xog geli kara</label></td><td><button class="btn line sm" data-pw>Password cusub</button> <button class="btn red sm" data-tir>Ka saar</button></td></tr>`).join("") || `<tr><td colspan="4" class="l empty">Qasnaji weli laguma darin.</td></tr>`}</tbody></table></div><p class="msg" id="dm" role="status"></p></div>
    <div class="card"><h3>Ku dar qasnaji</h3><form id="dn"><div class="grid3"><label class="fl">Magaca<input name="magac" maxlength="80" required></label><label class="fl">Email<input name="email" type="email" autocomplete="off" required></label><label class="fl">Qaybta<select name="qayb">${QAYBO.map(q => `<option value="${q.id}"${q.id === 2 ? " selected" : ""}>${esc(q.magac)}</option>`).join("")}</select></label>
      <label class="fl">Password-ka ugu horreeya (10+ xaraf)<input name="pw" autocomplete="off" minlength="10" maxlength="72" required></label></div>
      <label class="chk"><input type="checkbox" name="qor" checked>Xog ayuu geli karaa oo beddeli karaa qaybtiisa (haddii kale wuu arkayaa oo keliya)</label><div style="margin-top:14px"><button class="btn">Ku dar</button></div></form><p class="msg" id="dnm" role="status"></p></div>
  </div></div>`;
  $("#qm").onsubmit = async e => {
    e.preventDefault();
    for (const [id, m] of new FormData(e.target)) {
      if (/[<>&"]/.test(m)) return msg($("#qmm"), 'Ha isticmaalin < > & "');
      const { error } = await db.from("qaybo").update({ magac: m.trim() }).eq("id", +id); if (error) return msg($("#qmm"), fariin(error));
    }
    location.reload();
  };
  $("#dn").onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), b = e.target.querySelector(".btn"); b.disabled = true;
    try { await dadkaApi({ ficil: "ku_dar", magac: f.get("magac"), email: f.get("email"), password: f.get("pw"), qayb_id: +f.get("qayb"), wax_qori: f.has("qor") }); location.reload(); }
    catch (x) { msg($("#dnm"), x.message); b.disabled = false; }
  };
  for (const tr of V.querySelectorAll("tr[data-u]")) {
    const user_id = tr.dataset.u, m = $("#dm");
    tr.querySelector("[data-qor]").onchange = async e => {
      const { error } = await db.from("xubno").update({ wax_qori: e.target.checked }).eq("user_id", user_id);
      if (error) { e.target.checked = !e.target.checked; msg(m, fariin(error)); } else msg(m, "Waa la kaydiyay ✓", 1);
    };
    tr.querySelector("[data-pw]").onclick = async () => {
      const pw = prompt(`Password cusub oo loogu talagalay ${tr.dataset.e} (10+ xaraf):`); if (pw === null) return;
      try { await dadkaApi({ ficil: "password", user_id, password: pw }); msg(m, "Password-ka waa la beddelay ✓", 1); } catch (x) { msg(m, x.message); }
    };
    tr.querySelector("[data-tir]").onclick = async () => {
      if (!confirm(`Ma ka saartaa ${tr.dataset.e}? Ma geli doono mar dambe. Xogta uu galiyay way joogaysaa.`)) return;
      try { await dadkaApi({ ficil: "ka_saar", user_id }); location.reload(); } catch (x) { msg(m, x.message); }
    };
  }
}
function bogPassword() {
  V.innerHTML = madax("Beddel password-kaaga", esc(ANIGA.email)) + `<form class="card" id="pf" style="max-width:420px">${PW("pw", "Password cusub (10 xaraf ama ka badan)", "new-password")}${PW("pw2", "Ku celi", "new-password")}<div style="margin-top:14px"><button class="btn">Beddel</button></div><p class="msg" role="status"></p></form></div></div>`;
  $("#pf").onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), m = $("#pf .msg");
    if (f.get("pw") !== f.get("pw2")) return msg(m, "Labada password isma laha.");
    const { error } = await db.auth.updateUser({ password: f.get("pw") });
    if (error) return msg(m, "Lama beddeli karin: " + error.message);
    e.target.reset(); msg(m, "Password-ka waa la beddelay ✓", 1);
  };
}

try { await ({ wadar: bogWadar, geli: bogGeli, dadka: bogDadka, password: bogPassword }[B] || bogWarbixin)(); }
catch (e) {
  console.error(e);
  V.innerHTML = madax("Xogta lama soo qaadi karin", esc(fariin(e))) + `<button class="btn" id="mar">Isku day mar kale</button></div></div>`;
  $("#mar").onclick = () => location.reload();
}
})();

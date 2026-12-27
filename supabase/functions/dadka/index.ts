// Maamulka akoonnada: dejinta milkiilaha (hal mar), ku darka qasnajiga, password cusub, ka saarid.
// verify_jwt waa damin sababtoo ah "dejin" waxay timaadaa ka hor inta aan akoon jirin;
// ficil kasta oo kale wuxuu halkan ku hubiyaa token-ka iyo doorka milkiilaha.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://xamsexareed808-alt.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const jawaab = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const khalad = (status: number, fariin: string) => jawaab(status, { khalad: fariin });

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const sha256 = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return khalad(405, "POST oo keliya.");

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // deno-lint-ignore no-explicit-any
  let b: any;
  try { b = await req.json(); } catch { return khalad(400, "Codsi khaldan."); }

  const email = String(b.email ?? "").trim().toLowerCase();
  const password = String(b.password ?? "");
  const hubiEmail = () => EMAIL.test(email) && email.length <= 200;
  const hubiPw = () => password.length >= 10 && password.length <= 72;

  // Akoon cusub samee. Haddii email-ku hore u diiwaangashan yahay laakiin aanu xubin ahayn
  // (qof iska diiwaangeliyay), akoonkaas waa la tiraa si aan fadhigiisii hore u shaqayn.
  async function samee(): Promise<{ id?: string; khalad?: string }> {
    const { data: hore, error: e0 } = await db.rpc("user_email_ka", { p_email: email });
    if (e0) return { khalad: "Khalad database." };
    if (hore) {
      const { data: x, error } = await db.from("xubno").select("user_id").eq("user_id", hore).maybeSingle();
      if (error) return { khalad: "Khalad database." };
      if (x) return { khalad: "Email-kan akoon ayuu hore u leeyahay." };
      const { error: e1 } = await db.auth.admin.deleteUser(hore);
      if (e1) return { khalad: "Akoonkii hore lama tiri karin." };
    }
    const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !data.user) return { khalad: "Akoonka lama samayn karin: " + (error?.message ?? "") };
    return { id: data.user.id };
  }

  if (b.ficil === "dejin") {
    if (!hubiEmail()) return khalad(400, "Email-ku sax ma aha.");
    if (!hubiPw()) return khalad(400, "Password-ku waa inuu ka badnaadaa 9 xaraf.");
    const hash = await sha256(String(b.koodh ?? "").trim());
    const { data: ok } = await db.rpc("dejin_hubi", { p_hash: hash });
    if (!ok) return khalad(403, "Koodhku sax ma aha ama hore ayaa loo isticmaalay.");
    const u = await samee();
    if (!u.id) return khalad(400, u.khalad!);
    const { data: dhammaaday } = await db.rpc("dejin_dhammee", { p_hash: hash, p_user: u.id, p_email: email });
    if (!dhammaaday) { await db.auth.admin.deleteUser(u.id); return khalad(403, "Koodhka hore ayaa loo isticmaalay."); }
    return jawaab(200, { ok: true });
  }

  // Wixii ka dambeeya: milkiilaha oo keliya.
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: au } = token ? await db.auth.getUser(token) : { data: { user: null } };
  if (!au?.user) return khalad(401, "Fadlan dib u gal.");
  const { data: aniga } = await db.from("xubno").select("doorka").eq("user_id", au.user.id).maybeSingle();
  if (aniga?.doorka !== "milkiile") return khalad(403, "Milkiilaha oo keliya ayaa tan samayn kara.");

  if (b.ficil === "ku_dar") {
    if (!hubiEmail()) return khalad(400, "Email-ku sax ma aha.");
    if (!hubiPw()) return khalad(400, "Password-ku waa inuu ka badnaadaa 9 xaraf.");
    const qayb = Number(b.qayb_id);
    const { data: q } = await db.from("qaybo").select("id").eq("id", qayb).maybeSingle();
    if (!q) return khalad(400, "Qaybtaas ma jirto.");
    const u = await samee();
    if (!u.id) return khalad(400, u.khalad!);
    const { error } = await db.from("xubno").insert({
      user_id: u.id, email, magac: String(b.magac ?? "").trim().slice(0, 80),
      doorka: "qasnaji", qayb_id: qayb, wax_qori: b.wax_qori === true,
    });
    if (error) { await db.auth.admin.deleteUser(u.id); return khalad(400, "Lama kaydin karin."); }
    return jawaab(200, { ok: true });
  }

  if (b.ficil === "password" || b.ficil === "ka_saar") {
    const { data: x } = await db.from("xubno").select("user_id, doorka").eq("user_id", String(b.user_id ?? "")).maybeSingle();
    if (!x || x.doorka !== "qasnaji") return khalad(404, "Qofkaas lama helin.");
    if (b.ficil === "ka_saar") {
      const { error } = await db.auth.admin.deleteUser(x.user_id); // xubno: on delete cascade
      return error ? khalad(400, "Lama tiri karin.") : jawaab(200, { ok: true });
    }
    if (!hubiPw()) return khalad(400, "Password-ku waa inuu ka badnaadaa 9 xaraf.");
    const { error } = await db.auth.admin.updateUserById(x.user_id, { password });
    return error ? khalad(400, "Password-ka lama beddeli karin.") : jawaab(200, { ok: true });
  }
  return khalad(400, "Ficil lama yaqaan.");
});

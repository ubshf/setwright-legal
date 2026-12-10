import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import webpush from "npm:web-push@3.6.7";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors, "Content-Type": "application/json" },
});

async function config() {
  const { data, error } = await admin.from("setwright_push_config").select("*").eq("id", true).single();
  if (error || !data) throw error ?? new Error("Push-Konfiguration fehlt");
  return data;
}

async function vapidKeys() {
  let current = await config();
  if (current.vapid_public && current.vapid_private) return current;
  const generated = (webpush as any).generateVAPIDKeys();
  await admin.from("setwright_push_config").update({
    vapid_public: generated.publicKey,
    vapid_private: generated.privateKey,
  }).eq("id", true).is("vapid_public", null);
  current = await config();
  if (!current.vapid_public || !current.vapid_private) throw new Error("VAPID-Schlüssel konnten nicht initialisiert werden");
  return current;
}

async function signedInUser(req: Request) {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error ? null : data.user;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const body = await req.json();
    if (body?.action === "public-key") {
      const current = await vapidKeys();
      return json({ publicKey: current.vapid_public });
    }

    if (body?.action === "dispatch") {
      const current = await config();
      const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
      if (!token || token !== current.cron_token) return json({ error: "Unauthorized" }, 401);
      const { data: jobs, error } = await admin.from("setwright_push_jobs")
        .select("user_id,job_key,kind,attempts")
        .lte("due_at", new Date().toISOString())
        .order("due_at", { ascending: true })
        .limit(200);
      if (error) throw error;
      if (!jobs?.length) return json({ sent: 0 });
      (webpush as any).setVapidDetails("mailto:notifications@setwright.app", current.vapid_public, current.vapid_private);
      let sent = 0;
      for (const job of jobs) {
        const { data: subscriptions, error: subError } = await admin.from("setwright_push_subscriptions")
          .select("endpoint,p256dh,auth").eq("user_id", job.user_id);
        if (subError) throw subError;
        let failed = false;
        for (const sub of subscriptions ?? []) {
          const payload = JSON.stringify({
            title: job.kind === "rest" ? "Satzpause beendet" : "Weiter trainieren?",
            body: job.kind === "rest" ? "Deine Satzpause ist vorbei." : "Trainierst du noch? Deine Einheit läuft seit drei Stunden.",
            tag: job.job_key,
            url: "./",
          });
          try {
            await (webpush as any).sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload, { TTL: 3600, urgency: "high" });
            sent++;
          } catch (error) {
            const status = (error as { statusCode?: number }).statusCode;
            if (status === 404 || status === 410) {
              await admin.from("setwright_push_subscriptions").delete().eq("endpoint", sub.endpoint);
            } else failed = true;
          }
        }
        if (!subscriptions?.length || !failed) {
          await admin.from("setwright_push_jobs").delete().eq("user_id", job.user_id).eq("job_key", job.job_key);
        } else if (job.attempts >= 20) {
          await admin.from("setwright_push_jobs").delete().eq("user_id", job.user_id).eq("job_key", job.job_key);
        } else {
          await admin.from("setwright_push_jobs").update({ attempts: job.attempts + 1 }).eq("user_id", job.user_id).eq("job_key", job.job_key);
        }
      }
      return json({ sent });
    }

    const user = await signedInUser(req);
    if (!user) return json({ error: "Bitte melde dich an." }, 401);
    if (body?.action === "subscribe") {
      const sub = body.subscription;
      const endpoint = new URL(String(sub?.endpoint ?? ""));
      if (endpoint.protocol !== "https:" || !sub?.keys?.p256dh || !sub?.keys?.auth) return json({ error: "Ungültiges Geräteabo." }, 400);
      const { error } = await admin.from("setwright_push_subscriptions").upsert({
        endpoint: endpoint.href,
        user_id: user.id,
        p256dh: sub.keys.p256dh,
        auth: sub.keys.auth,
        updated_at: new Date().toISOString(),
      }, { onConflict: "endpoint" });
      if (error) throw error;
      return json({ subscribed: true });
    }
    if (body?.action === "unsubscribe") {
      const { error } = await admin.from("setwright_push_subscriptions").delete().eq("user_id", user.id).eq("endpoint", String(body.endpoint ?? ""));
      if (error) throw error;
      return json({ unsubscribed: true });
    }
    if (body?.action === "schedule" || body?.action === "cancel") {
      const jobKey = String(body.jobKey ?? "");
      if (!/^(rest|workout):[a-zA-Z0-9_-]{1,80}$/.test(jobKey)) return json({ error: "Ungültiger Timer." }, 400);
      if (body.action === "cancel") {
        const { error } = await admin.from("setwright_push_jobs").delete().eq("user_id", user.id).eq("job_key", jobKey);
        if (error) throw error;
        return json({ cancelled: true });
      }
      const kind = jobKey.startsWith("rest:") ? "rest" : "workout";
      const dueAt = new Date(Number(body.dueAt));
      if (!Number.isFinite(dueAt.getTime()) || dueAt.getTime() < Date.now() - 86400000 || dueAt.getTime() > Date.now() + 8 * 3600000) return json({ error: "Ungültige Fälligkeit." }, 400);
      const { error } = await admin.from("setwright_push_jobs").upsert({ user_id: user.id, job_key: jobKey, kind, due_at: dueAt.toISOString(), attempts: 0 }, { onConflict: "user_id,job_key" });
      if (error) throw error;
      return json({ scheduled: true });
    }
    return json({ error: "Unbekannte Aktion." }, 400);
  } catch (error) {
    console.error("push-notifications", error);
    return json({ error: "Benachrichtigung konnte nicht eingerichtet werden." }, 500);
  }
});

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

const defaults = { plan_enabled: true, plan_time: "09:00", plan_days: [] as number[], plan_names: {} as Record<string, string>, timezone: "Europe/Berlin", friend_enabled: true, friend_mode: "immediate", friend_time: "09:00", friend_request_enabled: true, reaction_enabled: true, mention_enabled: true };
async function preferences(userId: string) {
  const { data, error } = await admin.from("setwright_push_preferences").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return { ...defaults, ...data };
}
function localParts(date: Date, zone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  return Object.fromEntries(parts.map(part => [part.type, part.value]));
}
function nextLocalTime(time: string, zone: string) {
  const now = Date.now();
  for (let minute = 0; minute <= 25 * 60; minute++) {
    const date = new Date(now + minute * 60000);
    const parts = localParts(date, zone);
    if (`${parts.hour}:${parts.minute}` === time && date.getTime() > now + 30000) return date.toISOString();
  }
  return new Date(now + 86400000).toISOString();
}
async function queueEvent(userId: string, key: string, category: string, title: string, body: string, dueAt = new Date().toISOString()) {
  const { error } = await admin.from("setwright_push_events").upsert({ user_id: userId, event_key: key, category, title: title.slice(0, 100), body: body.slice(0, 180), due_at: dueAt }, { onConflict: "user_id,event_key", ignoreDuplicates: true });
  if (error) throw error;
}
async function sendToUser(userId: string, payload: { title: string; body: string; tag: string; url?: string }) {
  const { data: subscriptions, error } = await admin.from("setwright_push_subscriptions").select("endpoint,p256dh,auth").eq("user_id", userId);
  if (error) throw error;
  let sent = 0, failed = false;
  for (const sub of subscriptions ?? []) {
    try {
      await (webpush as any).sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify({ ...payload, url: payload.url ?? "./" }), { TTL: 3600, urgency: "high" });
      sent++;
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) await admin.from("setwright_push_subscriptions").delete().eq("endpoint", sub.endpoint);
      else failed = true;
    }
  }
  return { sent, failed };
}
const excerpt = (value: unknown) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, 100);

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
      (webpush as any).setVapidDetails("mailto:notifications@setwright.app", current.vapid_public, current.vapid_private);
      let sent = 0;
      for (const job of jobs) {
        const result = await sendToUser(job.user_id, {
          title: job.kind === "rest" ? "Satzpause beendet" : "Weiter trainieren?",
          body: job.kind === "rest" ? "Deine Satzpause ist vorbei." : "Trainierst du noch? Deine Einheit läuft seit drei Stunden.",
          tag: job.job_key,
          url: "./?open=training",
        });
        sent += result.sent;
        if (!result.failed || job.attempts >= 20) {
          await admin.from("setwright_push_jobs").delete().eq("user_id", job.user_id).eq("job_key", job.job_key);
        } else {
          await admin.from("setwright_push_jobs").update({ attempts: job.attempts + 1 }).eq("user_id", job.user_id).eq("job_key", job.job_key);
        }
      }
      const { data: reminders, error: prefsError } = await admin.from("setwright_push_preferences").select("user_id,plan_days,plan_names,plan_time,timezone").eq("plan_enabled", true);
      if (prefsError) throw prefsError;
      for (const pref of reminders ?? []) {
        try {
          const local = localParts(new Date(), pref.timezone);
          const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(local.weekday);
          const currentMinute = Number(local.hour) * 60 + Number(local.minute);
          const dueMinute = Number(pref.plan_time.slice(0, 2)) * 60 + Number(pref.plan_time.slice(3));
          if (pref.plan_days?.includes(day) && currentMinute >= dueMinute && currentMinute - dueMinute < 5) {
            const name = excerpt(pref.plan_names?.[String(day)] || ""),variant = (Number(local.year) * 13 + Number(local.month) * 7 + Number(local.day)) % 3;
            const titles = name ? [`Heute steht ${name} an 💪`, `Bereit für ${name}?`, `Dein Training heute: ${name}`] : ["Heute ist Trainingstag 💪", "Zeit für dein Training", "Dein Training wartet auf dich"];
            const messages = ["Ein Satz nach dem anderen. Du kannst heute anfangen.", "Dein Plan ist bereit. Starte, wenn es für dich passt.", "Heute zählt jeder Satz. Viel Spaß beim Training!"];
            await queueEvent(pref.user_id, `plan:${local.year}-${local.month}-${local.day}`, "plan", titles[variant], messages[variant]);
          }
        } catch (error) { console.error("Plan reminder", error); }
      }
      const { data: events, error: eventsError } = await admin.from("setwright_push_events").select("*").is("sent_at", null).lte("due_at", new Date().toISOString()).order("due_at", { ascending: true }).limit(200);
      if (eventsError) throw eventsError;
      for (const event of events ?? []) {
        const pref = await preferences(event.user_id);
        const enabled = event.category === "plan" ? pref.plan_enabled : event.category === "friend" ? pref.friend_enabled : event.category === "friend_request" ? pref.friend_request_enabled : event.category === "reaction" ? pref.reaction_enabled : pref.mention_enabled;
        const postId = event.event_key.split(":")[1];
        const url = event.category === "plan" ? "./?open=dashboard" : event.category === "friend_request" ? event.event_key.startsWith("friend-accepted:") ? `./?open=social&friend=${encodeURIComponent(postId)}` : "./?open=social&requests=incoming" : `./?open=social&post=${encodeURIComponent(postId)}`;
        const result = enabled ? await sendToUser(event.user_id, { title: event.title, body: event.body, tag: event.event_key, url }) : { sent: 0, failed: false };
        sent += result.sent;
        if (!result.failed || event.attempts >= 20) await admin.from("setwright_push_events").update({ sent_at: new Date().toISOString() }).eq("user_id", event.user_id).eq("event_key", event.event_key);
        else await admin.from("setwright_push_events").update({ attempts: event.attempts + 1 }).eq("user_id", event.user_id).eq("event_key", event.event_key);
      }
      return json({ sent });
    }

    if (body?.action === "expire-messages") {
      const current = await config();
      const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
      if (!token || token !== current.cron_token) return json({ error: "Unauthorized" }, 401);
      const cutoff = new Date(Date.now() - 7 * 86400000).toISOString();
      const { data: expired, error } = await admin.from("social_posts_test").select("id,author,body")
        .in("kind", ["message", "workout"]).lt("created_at", cutoff).order("created_at", { ascending: true }).limit(200);
      if (error) throw error;
      const { data: oldWorkouts, error: workoutError } = await admin.from("social_posts_test").select("id,author,body")
        .eq("kind", "workout").lt("body->>completedAt", cutoff).order("created_at", { ascending: true }).limit(200);
      if (workoutError) throw workoutError;
      const due = [...new Map([...(expired ?? []), ...(oldWorkouts ?? [])].map(post => [post.id, post])).values()];
      const ids = due.map(post => post.id);
      if (!ids.length) return json({ deleted: 0 });
      const paths = due.flatMap(post => Array.isArray(post.body?.attachments)
        ? post.body.attachments.map((file: { path?: string }) => file?.path).filter((path: string | undefined): path is string => typeof path === "string" && path.startsWith(`${post.author}/${post.id}/`))
        : []);
      if (paths.length) {
        const { error: storageError } = await admin.storage.from("social-message-files").remove(paths);
        if (storageError) console.error("Expired social attachment cleanup", storageError);
      }
      const { error: deleteError } = await admin.from("social_posts_test").delete().in("id", ids).in("kind", ["message", "workout"]);
      if (deleteError) throw deleteError;
      return json({ deleted: ids.length });
    }

    const user = await signedInUser(req);
    if (!user) return json({ error: "Bitte melde dich an." }, 401);
    if (body?.action === "get-preferences") return json({ preferences: await preferences(user.id) });
    if (body?.action === "set-preferences") {
      const current = await preferences(user.id);
      const patch = body.preferences ?? {};
      const next: Record<string, any> = Object.fromEntries(Object.keys(defaults).map(key => [key, key in patch ? patch[key] : current[key as keyof typeof defaults]]));
      if (!["plan_enabled", "friend_enabled", "friend_request_enabled", "reaction_enabled", "mention_enabled"].every(key => typeof next[key] === "boolean") ||
        !["plan_time", "friend_time"].every(key => /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(String(next[key]))) ||
        !Array.isArray(next.plan_days) || next.plan_days.some((day: unknown) => !Number.isInteger(day) || Number(day) < 0 || Number(day) > 6) ||
        !next.plan_names || typeof next.plan_names !== "object" || Array.isArray(next.plan_names) || Object.entries(next.plan_names).some(([day, name]) => !/^[0-6]$/.test(day) || typeof name !== "string" || name.length > 80) ||
        !["immediate", "daily"].includes(String(next.friend_mode)) || typeof next.timezone !== "string" || next.timezone.length > 64) return json({ error: "Ungültige Einstellungen." }, 400);
      try { new Intl.DateTimeFormat("en", { timeZone: next.timezone }); } catch { return json({ error: "Ungültige Zeitzone." }, 400); }
      const { error } = await admin.from("setwright_push_preferences").upsert({ user_id: user.id, ...next, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
      if (error) throw error;
      return json({ preferences: next });
    }
    if (body?.action === "notify-friend-request" || body?.action === "notify-friend-accepted") {
      const friendId = String(body.friendId ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(friendId) || friendId === user.id) return json({ queued: 0 });
      const accepted = body.action === "notify-friend-accepted";
      const { data: friendship, error } = await admin.from("social_friends_test").select("sender,recipient,status")
        .eq("sender", accepted ? friendId : user.id).eq("recipient", accepted ? user.id : friendId)
        .eq("status", accepted ? "accepted" : "pending").maybeSingle();
      if (error) throw error;
      if (!friendship) return json({ queued: 0 });
      const recipient = accepted ? friendId : friendship.recipient;
      if (!(await preferences(recipient)).friend_request_enabled) return json({ queued: 0 });
      const { data: actor } = await admin.from("social_profiles_test").select("name").eq("id", user.id).maybeSingle();
      const name = excerpt(actor?.name || "Jemand");
      await queueEvent(recipient, `${accepted ? "friend-accepted" : "friend-request"}:${user.id}:${new Date().toISOString().slice(0, 10)}`, "friend_request",
        accepted ? `${name} hat deine Anfrage angenommen` : `${name} möchte dein Freund sein`,
        accepted ? "Ihr seid jetzt auf Setwright befreundet." : "Öffne die Anfrage in Social.");
      return json({ queued: 1 });
    }
    if (body?.action === "notify-reaction") {
      const postId = String(body.postId ?? "");
      const { data: reaction } = await admin.from("social_reactions_test").select("emoji").eq("post_id", postId).eq("user_id", user.id).maybeSingle();
      const { data: post } = await admin.from("social_posts_test").select("id,author,kind,body").eq("id", postId).maybeSingle();
      if (!reaction || !post || post.author === user.id) return json({ queued: 0 });
      const pref = await preferences(post.author);
      if (!pref.reaction_enabled) return json({ queued: 0 });
      const { data: actor } = await admin.from("social_profiles_test").select("name").eq("id", user.id).maybeSingle();
      const name = excerpt(actor?.name || "Jemand");
      const subject = post.kind === "workout" ? `dein Training „${excerpt(post.body?.name)}“` : `deine Nachricht „${excerpt(post.body?.text || post.body?.attachments?.[0]?.name || "Anhang") || "Anhang"}“`;
      await queueEvent(post.author, `reaction:${postId}:${user.id}:${reaction.emoji}`, "reaction", `${name} hat reagiert ${reaction.emoji}`, `Auf ${subject}`);
      return json({ queued: 1 });
    }
    if (body?.action === "notify-message") {
      const postId = String(body.postId ?? "");
      const { data: post } = await admin.from("social_posts_test").select("id,author,kind,body").eq("id", postId).maybeSingle();
      if (!post || post.author !== user.id || post.kind !== "message") return json({ queued: 0 });
      const { data: actor } = await admin.from("social_profiles_test").select("name").eq("id", user.id).maybeSingle();
      const name = excerpt(actor?.name || "Jemand"), snippet = excerpt(post.body?.text || post.body?.attachments?.[0]?.name || "Anhang");
      const recipients = new Map<string, "mention" | "reply">();
      const mentions = Array.isArray(post.body?.mentions) ? post.body.mentions : [];
      const text = String(post.body?.text || "");
      for (const id of mentions.slice(0, 20)) {
        if (typeof id !== "string" || id === user.id) continue;
        const { data: person } = await admin.from("social_profiles_test").select("handle").eq("id", id).maybeSingle();
        if (person?.handle && text.toLocaleLowerCase().includes(`@${String(person.handle).replace(/^@/, "").toLocaleLowerCase()}`)) recipients.set(id, "mention");
      }
      if (post.body?.replyTo) {
        const { data: target } = await admin.from("social_posts_test").select("author").eq("id", post.body.replyTo).maybeSingle();
        if (target?.author && target.author !== user.id && !recipients.has(target.author)) recipients.set(target.author, "reply");
      }
      let queued = 0;
      for (const [recipient, category] of recipients) {
        const pref = await preferences(recipient);
        if (!pref.mention_enabled) continue;
        await queueEvent(recipient, `${category}:${postId}`, category, category === "mention" ? `${name} hat dich erwähnt` : `${name} hat dir geantwortet`, snippet);
        queued++;
      }
      return json({ queued });
    }
    if (body?.action === "notify-workout") {
      const postId = String(body.postId ?? "");
      const { data: post } = await admin.from("social_posts_test").select("id,author,kind,body").eq("id", postId).maybeSingle();
      if (!post || post.author !== user.id || post.kind !== "workout") return json({ queued: 0 });
      const { data: actor } = await admin.from("social_profiles_test").select("name").eq("id", user.id).maybeSingle();
      const { data: friends, error } = await admin.from("social_friends_test").select("sender,recipient").eq("status", "accepted").or(`sender.eq.${user.id},recipient.eq.${user.id}`);
      if (error) throw error;
      let queued = 0;
      for (const friend of friends ?? []) {
        const recipient = friend.sender === user.id ? friend.recipient : friend.sender, pref = await preferences(recipient);
        if (!pref.friend_enabled) continue;
        const due = pref.friend_mode === "daily" ? nextLocalTime(pref.friend_time, pref.timezone) : new Date().toISOString();
        await queueEvent(recipient, `friend:${postId}`, "friend", `${excerpt(actor?.name || "Ein Freund")} hat trainiert 💪`, `${excerpt(post.body?.name || "Training")} abgeschlossen. Wann bist du dran?`, due);
        queued++;
      }
      return json({ queued });
    }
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

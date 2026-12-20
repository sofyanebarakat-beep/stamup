# Marketing Commerce · Suivi des e-mails (Tracking)

Pour enregistrer les ouvertures (`1×1 GIF`) et clics CTA (`302 redirect`) depuis la section **Marketing Commerce** (`#marketing`) du Super Admin, exécutez ces 3 étapes dans le dashboard Supabase :

## 1. Table SQL `marketing_email_tracking`

```sql
create table if not exists public.marketing_email_tracking (
  id uuid primary key default gen_random_uuid(),
  tracking_token text unique not null,
  client_name text not null,
  to_email text not null,
  establishment_id uuid references public.butcher_profiles(id) on delete set null,
  subject text not null,
  cta_url text,
  template_key text default 'custom',
  html_preview text,
  sent_at timestamptz not null default now(),
  open_count integer not null default 0,
  first_opened_at timestamptz,
  last_opened_at timestamptz,
  click_count integer not null default 0,
  first_clicked_at timestamptz,
  last_clicked_at timestamptz,
  last_clicked_url text
);

alter table public.marketing_email_tracking enable row level security;

drop policy if exists "Admin read marketing email tracking" on public.marketing_email_tracking;
create policy "Admin read marketing email tracking"
  on public.marketing_email_tracking
  for select
  to authenticated
  using (public.is_platform_admin());
```

## 2. Nouvelle Edge Function publique `loyalty-track` (Verify JWT = OFF)

```ts
// Edge Function: loyalty-track (Settings -> Verify JWT = OFF)
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

const GIF = Uint8Array.from(
  atob("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"),
  (c) => c.charCodeAt(0),
);

Deno.serve(async (req) => {
  const u = new URL(req.url);
  const openTok = u.searchParams.get("open") || "";
  const clickTok = u.searchParams.get("click") || "";
  const dest = u.searchParams.get("u") || "https://stamup.app";
  const safeDest = /^https?:\/\//i.test(dest) ? dest : "https://stamup.app";
  const now = new Date().toISOString();

  if (openTok) {
    const { data: row } = await db
      .from("marketing_email_tracking")
      .select("open_count,first_opened_at")
      .eq("tracking_token", openTok)
      .maybeSingle();
    if (row) {
      await db
        .from("marketing_email_tracking")
        .update({
          open_count: (row.open_count || 0) + 1,
          first_opened_at: row.first_opened_at || now,
          last_opened_at: now,
        })
        .eq("tracking_token", openTok);
    }
    return new Response(GIF, {
      headers: {
        "Content-Type": "image/gif",
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    });
  }

  if (clickTok) {
    const { data: row } = await db
      .from("marketing_email_tracking")
      .select("click_count,first_clicked_at")
      .eq("tracking_token", clickTok)
      .maybeSingle();
    if (row) {
      await db
        .from("marketing_email_tracking")
        .update({
          click_count: (row.click_count || 0) + 1,
          first_clicked_at: row.first_clicked_at || now,
          last_clicked_at: now,
          last_clicked_url: safeDest,
        })
        .eq("tracking_token", clickTok);
    }
    return Response.redirect(safeDest, 302);
  }

  return new Response("ok");
});
```

## 3. Ajouter l’action `send_marketing_email` dans `loyalty-admin`

Ajoutez ce bloc avant `return json({error:"Action inconnue"},400);` dans `loyalty-admin/index.ts` :

```ts
if (body.action === "send_marketing_email") {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return json({ error: "RESEND_API_KEY non configurée" }, 500);
  const trackingToken = clean(body.tracking_token, 120);
  const clientName = clean(body.client_name, 140) || "Client";
  const subject = clean(body.subject, 180);
  const html = typeof body.html === "string" ? body.html : "";
  const htmlPreview = typeof body.html_preview === "string" ? body.html_preview : html;
  const shopId = clean(body.establishment_id, 60) || null;
  let toEmail = Array.isArray(body.to) && body.to[0] ? clean(body.to[0], 254).toLowerCase() : "";
  if (!toEmail && shopId) {
    const client = await getClient(admin, shopId);
    toEmail = client.email;
  }
  if (!toEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(toEmail)) {
    return json({ error: "Adresse e-mail destinataire requise" }, 400);
  }
  if (!subject || !html) return json({ error: "Objet et contenu requis" }, 400);
  const ccList = Array.isArray(body.cc) ? body.cc.map((x: unknown) => clean(x, 254)).filter(Boolean) : [];
  const replyTo = clean(body.reply_to, 254) || "sofyanebarakat@gmail.com";
  const fromAddr = clean(body.from, 160) || FROM;
  const resendRes = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: fromAddr,
      to: [toEmail],
      reply_to: [replyTo],
      cc: ccList.length ? ccList : [replyTo],
      subject,
      html,
    }),
  });
  const resendOut = await resendRes.json().catch(() => ({}));
  if (!resendRes.ok) return json({ error: resendOut.message || `Envoi impossible (${resendRes.status})` }, 500);

  if (trackingToken) {
    await admin.from("marketing_email_tracking").insert({
      tracking_token: trackingToken,
      client_name: clientName,
      to_email: toEmail,
      establishment_id: shopId,
      subject,
      cta_url: clean(body.cta_url, 500) || null,
      template_key: clean(body.template_key, 40) || "custom",
      html_preview: htmlPreview,
    });
  }
  return json({ ok: true, sent: 1, to_email: toEmail, tracking_token: trackingToken });
}
```

## 4. Onglet Réponses (`marketing_email_replies` + `loyalty-email-inbound`)

Pour recevoir automatiquement les réponses des commerces directement dans l’onglet **📥 Réponses** du Super Admin (`#marketing`), exécutez ce SQL et déployez la fonction `loyalty-email-inbound` (**Verify JWT = OFF**) puis branchez le webhook Resend `email.received` :

```sql
create table if not exists public.marketing_email_replies (
  id uuid primary key default gen_random_uuid(),
  resend_email_id text unique,
  from_email text not null,
  from_name text,
  to_email text,
  subject text not null,
  body_text text,
  body_html text,
  establishment_id uuid references public.butcher_profiles(id) on delete set null,
  tracking_id uuid references public.marketing_email_tracking(id) on delete set null,
  is_read boolean not null default false,
  replied_at timestamptz,
  received_at timestamptz not null default now()
);

alter table public.marketing_email_replies enable row level security;

drop policy if exists "Admin manage marketing email replies" on public.marketing_email_replies;
create policy "Admin manage marketing email replies"
  on public.marketing_email_replies
  for all
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());
```

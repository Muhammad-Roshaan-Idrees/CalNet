import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

type NotificationRow = {
  id: string;
  user_id: string;
  kind?: string | null;
  title: string;
  body: string | null;
  link: string | null;
};

type WebhookPayload = {
  type: 'INSERT';
  table: string;
  schema: string;
  record: NotificationRow;
};

Deno.serve(async (req) => {
  try {
    const payload = (await req.json()) as WebhookPayload;
    const record = payload?.record;
    if (!record?.user_id || !record?.title) {
      return new Response(JSON.stringify({ skipped: true }), { status: 200 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: tokens, error } = await supabase
      .from('push_tokens')
      .select('token')
      .eq('user_id', record.user_id);

    if (error) throw error;
    if (!tokens || tokens.length === 0) {
      return new Response(JSON.stringify({ sent: 0 }), { status: 200 });
    }

    const messages = tokens.map((row) => ({
      to: row.token,
      sound: 'default',
      title: record.title,
      body: record.body ?? '',
      data: {
        notificationId: record.id,
        kind: record.kind ?? null,
        link: record.link ?? null,
      },
    }));

    const pushRes = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(messages),
    });

    const result = await pushRes.json();

    // Clean up any uninstalled/invalid tokens Expo reports back.
    const invalidTokens: string[] = [];
    if (Array.isArray(result?.data)) {
      result.data.forEach((ticket: { status?: string; details?: { error?: string } }, index: number) => {
        if (ticket?.status === 'error' && ticket?.details?.error === 'DeviceNotRegistered') {
          invalidTokens.push(tokens[index].token);
        }
      });
    }
    if (invalidTokens.length > 0) {
      await supabase.from('push_tokens').delete().in('token', invalidTokens);
    }

    return new Response(JSON.stringify({ sent: messages.length, result }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
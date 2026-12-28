// delete-account: lets a signed-in member delete their own account.
// Cancels any active Stripe subscription, then deletes the auth user. Foreign keys to auth.users cascade to
// profiles, saved_analyses, advisor_sessions, cert_progress, challenge_streaks, feature_usage and the feedback
// tables; feature_events keeps its rows with the user id set to null. Stripe keeps its own payment records.
// The caller is identified from the verified JWT, never from the request body.
// Deploy with JWT verification on: supabase functions deploy delete-account
import Stripe from 'https://esm.sh/stripe@12.18.0?target=deno&deno-std=0.132.0&no-check';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2?target=deno';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2024-06-20',
  httpClient: Stripe.createFetchHttpClient(),
});

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: auth } = await supabase.auth.getUser(token);
    const userId = auth?.user?.id;
    if (!userId) return json({ error: 'Please sign in again.' }, 401);

    const { confirm } = await req.json().catch(() => ({}));
    if (confirm !== 'DELETE') return json({ error: 'Confirmation missing.' }, 400);

    // Stop billing first. If this fails we do not delete, so nobody is charged for an account that no longer exists.
    const { data: profile } = await supabase
      .from('profiles')
      .select('stripe_customer_id')
      .eq('id', userId)
      .maybeSingle();

    const customerId = profile?.stripe_customer_id;
    if (customerId) {
      const subs = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 100 });
      for (const sub of subs.data) {
        if (sub.status !== 'canceled' && sub.status !== 'incomplete_expired') {
          await stripe.subscriptions.cancel(sub.id);
        }
      }
    }

    const { error } = await supabase.auth.admin.deleteUser(userId);
    if (error) {
      console.error('[delete-account] deleteUser failed', error.message);
      return json({ error: 'Could not delete the account. Please email hello@infosecdeck.com.' }, 500);
    }

    console.log(`[delete-account] deleted user ${userId}`);
    return json({ ok: true });
  } catch (err) {
    console.error(err);
    return json({ error: 'Could not delete the account. Please email hello@infosecdeck.com.' }, 500);
  }
});

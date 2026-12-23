import { createClient } from 'https://esm.sh/@supabase/supabase-js@2?target=deno';

const JSEARCH_API_KEY = Deno.env.get('JSEARCH_API_KEY')!;
const JSEARCH_HOST = 'jsearch.p.rapidapi.com';
const CRON_SECRET = Deno.env.get('CRON_SECRET') || '';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
};

// Skills to auto-detect in job descriptions. Word boundaries matter: bare substrings matched
// "laws" as AWS, "assoc." as SOC and "Siam" as IAM.
const SKILL_PATTERNS: [RegExp, string][] = [
  [/\bsplunk\b/i, 'Splunk'],
  [/\bsiem\b/i, 'SIEM'],
  [/\bpython\b/i, 'Python'],
  [/\baws\b|amazon web services/i, 'AWS'],
  [/\bazure\b/i, 'Azure'],
  [/\bgcp\b|google cloud/i, 'GCP'],
  [/kubernetes|\bk8s\b/i, 'Kubernetes'],
  [/\bterraform\b/i, 'Terraform'],
  [/\bcissp\b/i, 'CISSP'],
  [/\bcism\b/i, 'CISM'],
  [/\bceh\b/i, 'CEH'],
  [/security\+|\bsec\+/i, 'Security+'],
  [/\boscp\b/i, 'OSCP'],
  [/\bpentest|penetration test/i, 'Penetration Testing'],
  [/\bsoc\b(?![\s-]?2\b)/i, 'SOC'],
  [/incident response|\bdfir\b/i, 'DFIR'],
  [/threat intel/i, 'Threat Intelligence'],
  [/zero trust/i, 'Zero Trust'],
  [/devsecops/i, 'DevSecOps'],
  [/\biam\b|identity (and|&) access/i, 'IAM'],
  [/\bokta\b/i, 'Okta'],
  [/crowdstrike/i, 'CrowdStrike'],
  [/palo alto/i, 'Palo Alto'],
  [/fortinet/i, 'Fortinet'],
  [/\bnessus\b/i, 'Nessus'],
  [/burp suite/i, 'Burp Suite'],
  [/metasploit/i, 'Metasploit'],
  [/wireshark/i, 'Wireshark'],
  [/iso[\s/-]?27001/i, 'ISO 27001'],
  [/\bnist\b/i, 'NIST'],
  [/\bsoc[\s-]?2\b/i, 'SOC 2'],
  [/\bhipaa\b/i, 'HIPAA'],
  [/pci[\s-]?dss/i, 'PCI DSS'],
  [/\bgdpr\b/i, 'GDPR'],
  [/\bgit\b/i, 'Git'],
  [/\blinux\b/i, 'Linux'],
  [/\bdocker\b/i, 'Docker'],
  [/\bpowershell\b/i, 'PowerShell'],
  [/\bbash\b|shell script/i, 'Bash'],
];

function detectSkills(text: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const [pattern, label] of SKILL_PATTERNS) {
    if (pattern.test(text) && !seen.has(label)) {
      found.push(label);
      seen.add(label);
    }
  }
  return found;
}

// The search term is a single word, so it also returns sales, marketing and management jobs at
// security companies and the odd non-job notice. Keep security roles only.
const SECURITY_TITLE = /secur|cyber|infosec|\bsoc\b|penetration|pentest|vulnerab|incident|threat|identity|\biam\b|\bgrc\b|compliance|risk|devsecops|forensic|malware|crypt|firewall|siem|detection|privacy|ciso|red team|blue team|appsec|zero trust|offensive|\bdfir\b/i;
const BUSINESS_TITLE = /\b(sales|account (executive|manager)|business development|marketing|recruiter|recruiting|growth (executive|leader|manager)|customer success|public notice|flyer|notice of)\b/i;

function isSecurityTitle(title: string): boolean { return SECURITY_TITLE.test(title); }
function isBusinessRole(title: string): boolean { return BUSINESS_TITLE.test(title); }

// The same posting often arrives under several job_ids; company + title identifies it.
function dedupeKey(company: string, title: string): string {
  return `${(company || '').trim().toLowerCase()}|${(title || '').trim().toLowerCase()}`;
}

interface JSearchJob {
  job_id: string;
  job_title: string;
  employer_name: string;
  employer_logo?: string;
  job_description?: string;
  job_apply_link: string;
  job_is_remote?: boolean;
  job_employment_type?: string;
  job_min_salary?: number;
  job_max_salary?: number;
  job_salary_currency?: string;
  job_posted_at_datetime_utc?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  // Scheduled-only: each call spends JSearch/RapidAPI quota, so reject anything without the cron secret.
  // Fails closed — if CRON_SECRET is not set, nothing may call this.
  if (!CRON_SECRET || req.headers.get('x-cron-secret') !== CRON_SECRET) {
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403, headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Fetch cybersecurity remote jobs from JSearch
    const params = new URLSearchParams({
      query: 'cybersecurity',
      page: '1',
      num_pages: '5',
      remote_jobs_only: 'true',
      date_posted: '3days',
    });

    const jsearchRes = await fetch(`https://${JSEARCH_HOST}/search?${params}`, {
      headers: {
        'X-RapidAPI-Key': JSEARCH_API_KEY,
        'X-RapidAPI-Host': JSEARCH_HOST,
      },
      signal: AbortSignal.timeout(20000),
    });

    if (!jsearchRes.ok) {
      const errText = await jsearchRes.text();
      throw new Error(`JSearch API error ${jsearchRes.status}: ${errText}`);
    }

    const data = await jsearchRes.json();
    const jobs: JSearchJob[] = data.data || [];

    if (jobs.length === 0) {
      return new Response(JSON.stringify({ message: 'No jobs returned from JSearch', inserted: 0 }), {
        headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    // Keep security roles only, one per company + title.
    const relevant = jobs.filter((j) =>
      j.job_id && j.job_title && j.job_apply_link && j.employer_name &&
      isSecurityTitle(j.job_title) && !isBusinessRole(j.job_title));

    const batchSeen = new Set<string>();
    const unique = relevant.filter((j) => {
      const k = dedupeKey(j.employer_name, j.job_title);
      if (batchSeen.has(k)) return false;
      batchSeen.add(k);
      return true;
    });

    // A repost under a new job_id refreshes the live listing instead of adding a copy of it.
    const { data: live } = await supabaseAdmin
      .from('jobs').select('external_id, title, company_name').eq('is_active', true);
    const liveByKey = new Map<string, string>();
    for (const r of live ?? []) liveByKey.set(dedupeKey(r.company_name, r.title), r.external_id);
    const refreshIds: string[] = [];
    const fresh = unique.filter((j) => {
      const existing = liveByKey.get(dedupeKey(j.employer_name, j.job_title));
      if (existing && existing !== j.job_id) { refreshIds.push(existing); return false; }
      return true;
    });
    if (refreshIds.length > 0) {
      await supabaseAdmin.from('jobs')
        .update({ last_seen_at: new Date().toISOString() })
        .in('external_id', refreshIds);
    }

    const rows = fresh.map((j) => {
      const descText = j.job_description || '';
      return {
        external_id: j.job_id,
        title: j.job_title,
        company_name: j.employer_name,
        company_logo_url: j.employer_logo || null,
        description: descText.substring(0, 5000),
        apply_url: j.job_apply_link,
        // Only trust an explicit true. The API's remote filter is unreliable, and this used to default to true.
        is_remote: j.job_is_remote === true,
        location_type: j.job_is_remote === true ? 'remote' : 'onsite',
        salary_min: j.job_min_salary || null,
        salary_max: j.job_max_salary || null,
        skills_detected: detectSkills(j.job_title + ' ' + descText),
        is_active: true,
        last_seen_at: new Date().toISOString(),
      };
    });

    let count: number | null = 0;
    if (rows.length > 0) {
      const res = await supabaseAdmin
        .from('jobs')
        .upsert(rows, { onConflict: 'external_id', count: 'exact' })
        .select('id');
      if (res.error) throw new Error(`DB upsert error: ${res.error.message}`);
      count = res.count;
    }

    // Expire jobs not refreshed in the last 14 days
    const expiryDate = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
    await supabaseAdmin
      .from('jobs')
      .update({ is_active: false })
      .lt('last_seen_at', expiryDate)
      .eq('is_active', true);

    console.log(`ingest-remote-jobs: ${jobs.length} returned, ${relevant.length} security roles, ${rows.length} new, ${refreshIds.length} refreshed, upserted ${count ?? 0}`);

    return new Response(JSON.stringify({
      message: 'Ingest complete',
      returned: jobs.length,
      kept: relevant.length,
      processed: rows.length,
      refreshed: refreshIds.length,
      upserted: count ?? 0,
    }), { headers: { ...CORS, 'Content-Type': 'application/json' } });

  } catch (err) {
    console.error('ingest-remote-jobs error:', err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500, headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }
});

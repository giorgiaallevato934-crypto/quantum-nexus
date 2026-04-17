import crypto from 'crypto';

function sha256(message) {
  return crypto.createHash('sha256').update(message).digest('hex');
}

function hmacSha256(key, message) {
  return crypto.createHmac('sha256', key).update(message).digest();
}

function getVolcAuthHeaders(volcAk, volcSk, host, region, service, method, path, query, bodyStr) {
  const now = new Date();
  const xDate = now.toISOString().replace(/[:\-]/g, '').split('.')[0] + 'Z';
  const shortDate = xDate.substring(0, 8);
  const headers = { 'Host': host, 'X-Date': xDate, 'Content-Type': 'application/json' };
  const canonicalQueryString = Object.keys(query).sort().map(k => `${encodeURIComponent(k)}=${encodeURIComponent(query[k])}`).join('&');
  const signedHeaders = 'content-type;host;x-date';
  const canonicalHeaders = `content-type:${headers['Content-Type']}\nhost:${headers['Host']}\nx-date:${headers['X-Date']}\n`;
  const hashedPayload = sha256(bodyStr);
  const canonicalRequest = [method, path, canonicalQueryString, canonicalHeaders, signedHeaders, hashedPayload].join('\n');
  const credentialScope = `${shortDate}/${region}/${service}/request`;
  const stringToSign = ['HMAC-SHA256', xDate, credentialScope, sha256(canonicalRequest)].join('\n');

  const kDate = hmacSha256(volcSk, shortDate);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const signingKey = hmacSha256(kService, 'request');
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');

  headers['Authorization'] = `HMAC-SHA256 Credential=${volcAk}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  return headers;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const volcAk = process.env.VOLC_AK;
  const volcSk = process.env.VOLC_SK;
  const host = process.env.VOLC_HOST || 'visual.volcengineapi.com';
  const region = process.env.VOLC_REGION || 'cn-north-1';
  const service = process.env.VOLC_SERVICE || 'cv';

  if (!volcAk || !volcSk) {
    return res.status(500).json({ error: 'VOLC_AK / VOLC_SK not configured' });
  }

  try {
    const { action, payload } = req.body;
    if (!action || !payload) {
      return res.status(400).json({ error: 'Missing action or payload' });
    }

    const query = { Action: action, Version: '2022-08-31' };
    const bodyStr = JSON.stringify(payload);
    const headers = getVolcAuthHeaders(volcAk, volcSk, host, region, service, 'POST', '/', query, bodyStr);
    const url = `https://${host}/?Action=${query.Action}&Version=${query.Version}`;

    const upstream = await fetch(url, { method: 'POST', headers, body: bodyStr });
    const data = await upstream.json();
    res.status(upstream.status).json(data);
  } catch (err) {
    console.error('[Proxy /api/volc]', err.message);
    res.status(500).json({ error: err.message });
  }
}

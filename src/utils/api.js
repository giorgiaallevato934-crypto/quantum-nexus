import { HOST, REGION, SERVICE, VOLC_AK, VOLC_SK, DEEPSEEK_API_KEY } from '../config/constants.js';

const USE_DEEPSEEK_PROXY = !DEEPSEEK_API_KEY;
const USE_VOLC_PROXY = !VOLC_AK || !VOLC_SK;
import { imageCache, updateImageCache } from './imageCache.js';
import { httpLimiter, taskLimiter } from './requestQueue.js';


async function sha256(message) {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}
async function hmacSha256(key, message, returnHex = false) {
  const keyObj = await crypto.subtle.importKey('raw', typeof key === 'string' ? new TextEncoder().encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', keyObj, new TextEncoder().encode(message));
  return returnHex ? Array.from(new Uint8Array(signature)).map(b => b.toString(16).padStart(2, '0')).join('') : new Uint8Array(signature);
}

async function getVolcAuthHeaders(method, path, query, bodyStr) {
  if (!window.crypto || !window.crypto.subtle) throw new Error("Web Crypto API 缺失");
  const now = new Date();
  const xDate = now.toISOString().replace(/[:-]/g, '').split('.')[0] + 'Z';
  const shortDate = xDate.substring(0, 8);
  const headers = { 'Host': HOST, 'X-Date': xDate, 'Content-Type': 'application/json' };
  const canonicalQueryString = Object.keys(query).sort().map(k => `${encodeURIComponent(k)}=${encodeURIComponent(query[k])}`).join('&');
  const signedHeaders = 'content-type;host;x-date';
  const canonicalHeaders = `content-type:${headers['Content-Type']}\nhost:${headers['Host']}\nx-date:${headers['X-Date']}\n`;
  const hashedPayload = await sha256(bodyStr);
  const canonicalRequest = [method, path, canonicalQueryString, canonicalHeaders, signedHeaders, hashedPayload].join('\n');
  const credentialScope = `${shortDate}/${REGION}/${SERVICE}/request`;
  const stringToSign = ['HMAC-SHA256', xDate, credentialScope, await sha256(canonicalRequest)].join('\n');
  const kDate = await hmacSha256(VOLC_SK, shortDate);
  const kRegion = await hmacSha256(kDate, REGION);
  const kService = await hmacSha256(kRegion, SERVICE);
  const signingKey = await hmacSha256(kService, 'request');
  const signature = await hmacSha256(signingKey, stringToSign, true);
  headers['Authorization'] = `HMAC-SHA256 Credential=${VOLC_AK}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  return headers;
}

const fetchVolcengineAPI = async (action, payload) => {
  return httpLimiter.add(async () => {
    // 如果环境变量中没有 AK/SK，走服务端代理
    if (USE_VOLC_PROXY) {
      const res = await fetch('/api/volc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      if (data.code === 50429 || data.code === 50430) throw new Error(`Rate Limit Hit: ${data.message}`);
      return data;
    }

    const query = { Action: action, Version: '2022-08-31' };
    const bodyStr = JSON.stringify(payload);
    const headers = await getVolcAuthHeaders('POST', '/', query, bodyStr);
    const url = `https://${HOST}/?Action=${query.Action}&Version=${query.Version}`;
    
    let res;
    try {
      res = await fetch(url, { method: 'POST', headers, body: bodyStr });
    } catch (e) {
      console.warn("Direct Volcengine request blocked by CORS or Network issue. Engaging proxy fallback...", e.message);
      const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(url)}`;
      res = await fetch(proxyUrl, { method: 'POST', headers, body: bodyStr });
    }

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Volcengine API Error (${res.status}): ${errText}`);
    }
    
    const data = await res.json();
    if (data.code === 50429 || data.code === 50430) throw new Error(`Rate Limit Hit: ${data.message}`);
    return data;
  });
};

const triggerImageGen = async (node) => {
  const state = imageCache.get(node.id);
  if (state?.status === 'loading' || state?.status === 'success') return;
  updateImageCache(node.id, { status: 'loading', url: null, errorMsg: '' });
  try {
    const finalUrl = await taskLimiter.add(async () => {
      const submitPayload = { 
        req_key: "jimeng_t2i_v40", 
        prompt: `Concept art of ${node.en}, high quality, cinematic lighting, dark sci-fi background`, 
        width: 1024, 
        height: 1024, 
        force_single: true, 
        scale: 0.5
      };
      
      let submitData;
      for (let i = 0; i < 3; i++) {
        try { submitData = await fetchVolcengineAPI('CVSync2AsyncSubmitTask', submitPayload); break; } 
        catch(err) { if (i === 2) throw err; await new Promise(r => setTimeout(r, 2000)); }
      }
      if (submitData.code !== 10000) throw new Error(`[SubmitTask Error ${submitData.code}] ${submitData.message}`);
      const taskId = submitData.data.task_id;
      
      for (let i = 0; i < 30; i++) {
        await new Promise(r => setTimeout(r, 2000));
        try {
          const queryPayload = { 
            req_key: "jimeng_t2i_v40", 
            task_id: taskId,
            req_json: JSON.stringify({
              return_url: true,
              logo_info: { add_logo: false }
            })
          };
          
          const queryData = await fetchVolcengineAPI('CVSync2AsyncGetResult', queryPayload);
          
          if (queryData.code === 10000) {
            const apiStatus = queryData.data?.status;
            if (apiStatus === 'done') {
               if (queryData.data.image_urls && queryData.data.image_urls.length > 0) {
                 return queryData.data.image_urls[0];
               }
               if (queryData.data.binary_data_base64 && queryData.data.binary_data_base64.length > 0) {
                 return "data:image/png;base64," + queryData.data.binary_data_base64[0];
               }
               throw new Error("No image data found in response");
            }
            if (apiStatus === 'failed' || apiStatus === 'not_found' || apiStatus === 'expired') {
              throw new Error(`[GetResult Error] API Status: ${apiStatus}`);
            }
          } else {
             throw new Error(`[GetResult Error ${queryData.code}] ${queryData.message}`);
          }
        } catch (err) { 
          if (err.message.includes('Error') || err.message.includes('No image data')) throw err; 
        }
      }
      throw new Error("Generation Polling Timeout (exceeded 60 seconds)");
    });
    updateImageCache(node.id, { status: 'done', url: finalUrl });
  } catch (error) {
    console.error('[Jimeng AI]', error.message);
    updateImageCache(node.id, { status: 'error', errorMsg: error.message });
  }
};

const fetchDeepSeek = async (messages, options = {}) => {
  const url = USE_DEEPSEEK_PROXY ? '/api/deepseek' : 'https://api.deepseek.com/chat/completions';
  const headers = USE_DEEPSEEK_PROXY
    ? { 'Content-Type': 'application/json' }
    : { 'Authorization': `Bearer ${DEEPSEEK_API_KEY}`, 'Content-Type': 'application/json' };
  const body = { model: 'deepseek-chat', messages, ...options };
  
  return fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
};

const fetchJsonDeepSeek = async (messages, retries = 3) => {
  try {
    const response = await fetchDeepSeek(messages, { response_format: { type: "json_object" } });
    const data = await response.json();
    let text = data.choices[0].message.content;
    const startIdx = text.indexOf('{');
    const endIdx = text.lastIndexOf('}');
    if (startIdx !== -1 && endIdx !== -1) {
      text = text.substring(startIdx, endIdx + 1);
    }
    return JSON.parse(text);
  } catch (e) {
    if(retries > 0) { await new Promise(r => setTimeout(r, 2000)); return fetchJsonDeepSeek(messages, retries - 1); }
    console.error('[DeepSeek AI]', e.message);
    throw e;
  }
};

export { sha256, hmacSha256, getVolcAuthHeaders, fetchVolcengineAPI, triggerImageGen, fetchJsonDeepSeek, fetchDeepSeek };

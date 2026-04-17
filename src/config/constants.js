const DEEPSEEK_API_KEY = import.meta.env.VITE_DEEPSEEK_API_KEY || '';

const USE_PROXY = import.meta.env.VITE_USE_PROXY === 'true';
const PROXY_URL = import.meta.env.VITE_PROXY_URL || 'http://localhost:3001/api';

const VOLC_AK = import.meta.env.VITE_VOLC_AK || '';
const VOLC_SK = import.meta.env.VITE_VOLC_SK || '';
const REGION = import.meta.env.VITE_REGION || 'cn-north-1';
const SERVICE = import.meta.env.VITE_SERVICE || 'cv';
const HOST = import.meta.env.VITE_HOST || 'visual.volcengineapi.com';

export { DEEPSEEK_API_KEY, USE_PROXY, PROXY_URL, VOLC_AK, VOLC_SK, REGION, SERVICE, HOST };

import { setupTracking } from './tracking.js';

let campaign = {};
try { campaign = JSON.parse(document.getElementById('campaign-config').textContent); } catch { /* Generic UTM fallback. */ }
setupTracking(document,window,campaign);

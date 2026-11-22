const KEYS = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];

export function decorateUrl(baseUrl, search, ctaId, campaign = {}) {
  const url = new URL(baseUrl);
  const incoming = new URLSearchParams(search);
  const defaults = {utm_source:campaign.utm_source || 'lp',utm_medium:campaign.utm_medium || 'owned',utm_campaign:campaign.utm_campaign || 'seasonal_promo',utm_content:ctaId || 'lp_cta'};
  for (const key of KEYS) {
    const value = incoming.get(key)?.trim() ? incoming.get(key) : defaults[key];
    if (value) url.searchParams.set(key,value);
    else url.searchParams.delete(key);
  }
  return url.toString();
}

export function setupTracking(document, win, campaign) {
  for (const a of document.querySelectorAll('a[data-base-url]')) {
    a.href = decorateUrl(a.dataset.baseUrl,win.location.search,a.dataset.ctaId,campaign);
  }
  // No analytics tags, requests or persistent storage. Events remain in memory only.
  document.addEventListener('click', event => {
    const a = event.target.closest?.('a[data-base-url]');
    if (!a) return;
    try {
      win.dataLayer = win.dataLayer || [];
      win.dataLayer.push({event:`click_${a.dataset.ctaId}`,cta_id:a.dataset.ctaId,campaign_id:campaign.campaign_name || '',product_id:a.dataset.productId,destination_url:a.href});
    } catch { /* Tracking must never block navigation. */ }
  });
}

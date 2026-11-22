import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const root = new URL('../oseibo_2026/', import.meta.url);
export const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e = escapeHtml;
const br = s => e(s).replaceAll('\n', '<br>');

export async function renderPage() {
  const c = JSON.parse(await readFile(new URL('data/campaign.json', root)));
  const d = JSON.parse(await readFile(new URL('data/products.json', root)));
  const gift = d.products.find(p => p.id === 'giftset');
  const product = id => d.products.find(p => p.id === id);
  const content = id => c.product_content.find(p => p.id === id);
  const img = (path, alt, cls = '', eager = false, width = 1080, height = 1080) => `<img src="${e(path)}" alt="${e(alt)}" class="${cls}" width="${width}" height="${height}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  const cta = (label, id, cls = '', productId = 'giftset') => {
    const url = new URL(gift.url);
    for (const [key, val] of Object.entries({utm_source:c.utm_source, utm_medium:c.utm_medium, utm_campaign:c.utm_campaign, utm_content:id})) url.searchParams.set(key,val);
    return `<a class="button ${cls}" href="${e(url)}" data-base-url="${e(gift.url)}" data-cta-id="${id}" data-product-id="${productId}">${e(label)}</a>`;
  };
  const placeholder = (id, name, cls = '') => `<div class="photo-placeholder ${cls}" data-asset-slot="${e(id)}" role="img" aria-label="${e(name)}の写真掲載予定"><span class="plate" aria-hidden="true"></span><span class="placeholder-name">${e(name)}</span><span class="placeholder-note">写真掲載予定</span></div>`;
  const photo = (item, cls='') => {
    if (!item.image) return placeholder(item.id, item.name, cls);
    const image = img(item.image, item.alt || item.name, cls, false, item.width || 1080, item.height || 1080);
    return `${item.imageFit === 'contain' ? `<div class="service-image">${image}</div>` : image}${item.caption ? `<p class="image-caption">${e(item.caption)}</p>` : ''}`;
  };
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${e(c.page_title)}</title>
  <meta name="description" content="${e(c.meta_description)}">
  ${c.preview ? '<meta name="robots" content="noindex, nofollow">' : ''}
  <link rel="canonical" href="${e(c.public_url)}">
  <meta property="og:type" content="website"><meta property="og:locale" content="ja_JP">
  <meta property="og:title" content="${e(c.page_title)}"><meta property="og:description" content="${e(c.meta_description)}">
  <meta property="og:url" content="${e(c.public_url)}"><meta property="og:site_name" content="ネオフクオカ">
  <meta property="og:image" content="${e(c.public_url)}assets/images/ogp.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="ネオフクオカの選べる3本ギフトセット">
  <meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#93282d">
  <link rel="icon" href="assets/icons/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="styles/main.css">
  <script id="campaign-config" type="application/json">${JSON.stringify({campaign_name:c.campaign_name,utm_campaign:c.utm_campaign,utm_source:c.utm_source,utm_medium:c.utm_medium}).replaceAll('<','\\u003c')}</script>
  <script type="module" src="scripts/main.js"></script>
</head>
<body>
<a class="skip-link" href="#main">本文へ移動</a>
<header class="site-header"><a class="wordmark" href="#top" aria-label="ネオフクオカ ページ上部へ">ネオフクオカ</a><p>いつものごはんを、ちょっと楽しく。</p><a class="header-link" href="#gift">お歳暮ギフト</a></header>
<main id="main">
<section class="hero" id="top" aria-labelledby="hero-title">
  <div class="hero-rules" aria-hidden="true"></div><div class="fan fan-left" aria-hidden="true"></div><div class="fan fan-right" aria-hidden="true"></div>
  <div class="hero-inner">
    <div class="hero-copy"><p class="hero-label">${e(c.campaign_label)}</p><h1 id="hero-title"><span>${e(c.h1.slice(0,4))}</span><span>${e(c.h1.slice(4))}</span></h1><p class="hero-sub">${c.sub_copy.map(e).join('<br>')}</p><div class="hero-action">${cta(c.cta_label,'fv_cta','button-cream')}<p class="hero-caption">専用ボックス・食べ方カード付き</p></div></div>
    <figure class="hero-visual"><div class="hero-photo">${img(gift.localImagePath,'黒と金のギフトボックスに入ったネオ柚子胡椒、もつ鍋醤油味、激辛ネオ柚子胡椒','',true)}</div><figcaption><span>好きな味を、好きな組み合わせで。</span><strong>選べる3本ギフト</strong></figcaption><div class="gift-seal" aria-hidden="true">感謝を<br>込めて</div></figure>
  </div>
  <p class="hero-description">${e(c.hero_description)}</p>
</section>
<nav class="page-nav" aria-label="ページ内案内"><a href="#flavors">3つの味と食べ方</a><a href="#combinations">組み合わせ例</a><a href="#order">ご注文案内</a><a href="#faq">よくある質問</a></nav>

<section class="section gift-section" id="gift" aria-labelledby="gift-title"><div class="container gift-layout"><div class="gift-picture">${img(gift.localImagePath,'専用ギフトボックスと選べる3本の瓶')}<p>※写真は組み合わせの一例です。</p></div><div class="gift-copy"><p class="eyebrow">GIFT SELECTION</p><h2 id="gift-title">${br(c.gift.heading)}</h2>${c.gift.paragraphs.map(p=>`<p>${br(p)}</p>`).join('')}<ul class="gift-benefits">${c.gift.benefits.map(t=>`<li>${e(t)}</li>`).join('')}</ul><div class="price-block"><h3>【ギフト用】選べる3本ギフトセット</h3><p class="volume">${e(gift.content)}</p><p class="price"><span>¥</span>${gift.priceYen.toLocaleString('ja-JP')}<small>〜</small></p><p class="small">${e(gift.priceNote)}</p><p class="small">※もつ鍋醤油味は1本につき${gift.motsunabeSurchargeYen}円加算されます。</p></div>${cta('3本の組み合わせを選ぶ','giftset_cta')}<p class="cta-note">組み合わせは商品ページで選べます。</p></div></div></section>

<section class="flavors" id="flavors" aria-labelledby="flavors-title"><div class="container section-intro"><p class="eyebrow">冬の食卓に贈る、福岡の味</p><h2 id="flavors-title">${br(c.products_heading)}</h2><p>${br(c.products_intro)}</p><div class="flavor-links">${c.product_order.map(id=>`<a href="#${id}" class="flavor-link ${id}">${e(content(id).name)}</a>`).join('')}</div></div>
${c.product_order.map((id,i)=>{
 const p=content(id), pd=product(id);
 return `<article class="flavor-section ${id}" id="${id}" aria-labelledby="${id}-title"><div class="container"><div class="flavor-intro"><div class="product-photo">${img(pd.localImagePath,`${p.name}の瓶（写真は3本セット）`)}<p class="small">写真は同じ味の3本セットです。ギフトでは1本ずつ選べます。</p></div><div class="flavor-copy"><p class="flavor-kicker">${e(p.label)}</p><h3 id="${id}-title">${e(p.name)}</h3><p class="flavor-headline">${br(p.title)}</p><p>${e(p.description)}</p><ul class="taste-tags">${p.tastes.map(t=>`<li>${e(t)}</li>`).join('')}</ul></div></div><div class="recipe-grid">${p.recipes.map(r=>`<article class="recipe">${photo(r)}<div class="recipe-copy"><p class="recipe-name">${e(r.name)}</p><h4>${br(r.title)}</h4><p>${e(r.text)}</p></div></article>`).join('')}</div><div class="flavor-end"><p class="recommend"><span>こんな方への贈り物に</span>${e(p.for)}</p>${p.note?`<p class="small spice-note">※${e(p.note)}</p>`:''}${cta(p.cta,`product_card_0${i+1}`,'',id)}<p class="cta-note">組み合わせは商品ページで選べます。</p></div></div></article>`;
}).join('')}</section>

<section class="section combinations" id="combinations" aria-labelledby="combinations-title"><div class="container"><div class="section-intro"><p class="eyebrow">選ぶ時間も、贈り物。</p><h2 id="combinations-title">あの方なら、<br>どの3本？</h2><p>同じ味をそろえても、違う味を組み合わせても。<br>贈る相手の食卓を思い浮かべて選んでみませんか。</p></div><div class="combination-grid">${c.combinations.map(s=>`<article class="combination"><p class="combination-for">${e(s.for)}</p><div class="bottle-symbols" aria-hidden="true">${s.items.map(id=>`<span class="bottle ${id}"><span>${id==='neo'?'柚子':id==='spicy'?'激辛':'もつ鍋'}</span></span>`).join('')}</div><h3>${e(s.title)}</h3><ul>${[...new Set(s.items)].map(id=>`<li><span>${e(content(id).name)}</span><strong>× ${s.items.filter(x=>x===id).length}本</strong></li>`).join('')}</ul><p>${e(s.text)}</p></article>`).join('')}</div><div class="centered"><p>こちらは組み合わせの一例です。<br>3種類を1本ずつ選ぶこともできます。</p>${cta('好みに合わせて3本を選ぶ','combination_cta')}<p class="cta-note">商品ページで、お好きな3本を選べます。</p></div></div></section>

<section class="section gift-services" id="services" aria-labelledby="services-title"><div class="container"><div class="section-intro"><p class="eyebrow">贈るときも、届いてからも。</p><h2 id="services-title">きちんと贈れて、<br>届いてからも楽しめる。</h2></div><div class="service-grid">${c.gift_services.map(s=>`<article class="service">${photo(s)}<h3>${e(s.name)}</h3><p>${e(s.text)}</p>${s.note?`<p class="small">※${e(s.note)}</p>`:''}</article>`).join('')}</div></div></section>

<section class="section order-section" id="order" aria-labelledby="order-title"><div class="container narrow"><p class="eyebrow">ご注文の前に</p><h2 id="order-title">お歳暮として贈る前に。</h2><p>お届け先や、のしの指定などをご確認のうえ、<br class="desktop-break">公式オンラインストアからご注文ください。</p><aside class="shipping-notice"><p>年末年始の発送について</p><strong>12月24日までのご注文は年内発送</strong><span>以降は2027年1月4日から順次発送します。<br>※年内到着を保証するものではありません。</span></aside><dl class="order-list">${c.order_info.map(o=>`<div><dt>${e(o.name)}</dt><dd>${e(o.text)}</dd></div>`).join('')}</dl><p class="small">商品情報確認：${e(d.verifiedAt)}。最新の価格・配送条件は購入画面でもご確認ください。</p></div></section>

<section class="section faq-section" id="faq" aria-labelledby="faq-title"><div class="container narrow"><div class="section-intro"><p class="eyebrow">FAQ</p><h2 id="faq-title">よくあるご質問</h2></div><div class="faq-list">${c.faq.map(([q,a])=>`<details><summary><span class="q-mark" aria-hidden="true">Q</span><span>${e(q)}</span><span class="toggle" aria-hidden="true"></span></summary><div class="answer"><p>${e(a)}</p></div></details>`).join('')}</div><div class="centered">${cta(c.cta_label,'faq_cta')}<p><a class="text-link" href="#gift">ギフトセットの紹介に戻る</a></p></div></div></section>

<section class="bottom-section" aria-labelledby="bottom-title"><div class="container bottom-layout"><div><p class="eyebrow">ネオフクオカのお歳暮</p><h2 id="bottom-title">一年のありがとうを、<br>冬の食卓へ。</h2><p>ごはんやお酒が好きなあの方に。<br>今年は、甘くないお歳暮を贈りませんか。</p><p>好みに合わせて選ぶ、3本のギフト。<br>いつものごはんを、ちょっと楽しくする贈り物です。</p>${cta(c.cta_label,'bottom_cta','button-cream')}</div><div class="bottom-photo">${img(gift.localImagePath,'ネオフクオカの選べる3本ギフトセット')}</div></div></section>
</main>
<footer><p class="footer-motto">いつものごはんを、ちょっと楽しく。</p><p class="wordmark">ネオフクオカ</p><a href="#top" class="text-link">ページ上部へ</a></footer>
<div class="sticky-cta"><div><span>選べる3本ギフト</span><strong>¥${gift.priceYen.toLocaleString('ja-JP')}〜<small>税込・送料別</small></strong></div>${cta('ギフトセットを見る','sticky_cta')}</div>
</body></html>\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await writeFile(new URL('index.html',root),await renderPage());
  console.log('Built oseibo_2026/index.html from campaign and product data.');
}

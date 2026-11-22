import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { renderPage, root } from './build-oseibo.js';
import { decorateUrl, setupTracking } from '../oseibo_2026/scripts/tracking.js';
import { parseProduct } from './fetch-store-catalog.js';

const html = await readFile(new URL('index.html',root),'utf8');
assert.equal(html,await renderPage(),'Rebuild HTML after changing campaign data');
assert.equal((html.match(/<h1\b/g)||[]).length,1);
for(const name of ['豚しゃぶ','鮭ときのこのホイル焼き','ミートソースパスタ','ミートドリア','卵かけごはん','寄せ鍋の締めの卵雑炊','ごま油の香ばしさ']) assert(html.includes(name),name);
assert(!html.includes('あの人の好みまで、考えて贈る'));
assert(!/googletagmanager|google-analytics|connect\.facebook|fbq\(/.test(html));
const campaign=JSON.parse(await readFile(new URL('data/campaign.json',root),'utf8'));
const missingSlots=campaign.product_content.flatMap(p=>p.recipes).concat(campaign.gift_services).filter(s=>!s.image).length;
assert.equal((html.match(/data-asset-slot=/g)||[]).length,missingSlots);
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
for(const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
 const url=match[1];
 if(url.startsWith('#')) assert(ids.has(url.slice(1)),`Missing anchor ${url}`);
 else if(!url.startsWith('http')) assert((await stat(new URL(url,root))).isFile(),url);
}
for(const a of html.matchAll(/<a[^>]*data-base-url[^>]*>/g)) {
 const url=new URL(a[0].match(/href="([^"]+)"/)[1].replaceAll('&amp;','&'));
 assert.equal(url.pathname,'/items/134228204');
 assert.equal(url.searchParams.get('utm_campaign'),'oseibo_2026');
}
const base='https://store.neo-fukuoka.jp/items/134228204?option=keep&utm_source=old';
const c={utm_campaign:'test_campaign'};
for(const [search,expected] of [
 ['',{utm_source:'lp',utm_medium:'owned',utm_campaign:'test_campaign',utm_content:'fv_cta'}],
 ['?utm_source=line&utm_medium=message',{utm_source:'line',utm_medium:'message',utm_campaign:'test_campaign'}],
 ['?utm_source=instagram&utm_medium=stories',{utm_source:'instagram',utm_medium:'stories'}],
 ['?utm_source=meta&utm_medium=paid_social&utm_campaign=winter&utm_content=ad_a&utm_term=贈り物&email=private',{utm_source:'meta',utm_medium:'paid_social',utm_campaign:'winter',utm_content:'ad_a',utm_term:'贈り物'}],
 ['?utm_source=&utm_medium=%20%20',{utm_source:'lp',utm_medium:'owned'}]
]) {
 const url=new URL(decorateUrl(base,search,'fv_cta',c));
 assert.equal(url.searchParams.get('option'),'keep');
 assert(!url.searchParams.has('email'));
 for(const [k,v] of Object.entries(expected)) assert.equal(url.searchParams.get(k),v);
 assert.equal(url.searchParams.getAll('utm_source').length,1);
}
assert.equal(new URL(decorateUrl(base,'','fv_cta')).searchParams.get('utm_campaign'),'seasonal_promo');
let listener;
const a={dataset:{baseUrl:base,ctaId:'fv_cta',productId:'giftset'}};
const doc={querySelectorAll:()=>[a],addEventListener:(type,callback)=>{assert.equal(type,'click');listener=callback}};
const win={location:{search:'?utm_content=ad_a'},dataLayer:[{existing:true}]};
setupTracking(doc,win,c);
listener({target:{closest:()=>a}});
assert.equal(win.dataLayer.length,2);
assert.equal(win.dataLayer[1].cta_id,'fv_cta');
assert(new URL(win.dataLayer[1].destination_url).searchParams.get('utm_content')==='ad_a');
win.dataLayer={};assert.doesNotThrow(()=>listener({target:{closest:()=>a}}));
const parsed=parseProduct(`<meta content="写真&amp;x" property="og:image"><script type="application/ld+json">{"@type":"Product","name":"商品","offers":{"price":3216},"description":"説明"}</script>75g × 3本`,base);
assert.equal(parsed.price,3216);assert.equal(parsed.imageUrl,'写真&x');assert.equal(parsed.content,'75g × 3本');
console.log(`PASS: static content, ${missingSlots} asset slots, file/anchor references, 9 CTAs, UTM precedence/fallback/privacy, event isolation, product extraction.`);

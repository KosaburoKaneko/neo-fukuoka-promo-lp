import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../',import.meta.url));
const store = 'https://store.neo-fukuoka.jp';
const decode = s => s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
export function parseProduct(html,url) {
  const meta = {};
  for (const tag of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = Object.fromEntries([...tag[0].matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs)].map(a=>[a[1].toLowerCase(),decode(a[3])]));
    meta[attrs.property || attrs.name] = attrs.content;
  }
  let schema;
  for (const script of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(script[1]);
      const items = Array.isArray(parsed) ? parsed : [parsed,...(parsed['@graph'] || [])];
      schema = items.find(x=>[].concat(x['@type'] || []).includes('Product')) || schema;
    } catch { /* Record missing fields below instead of guessing. */ }
  }
  const offer = Array.isArray(schema?.offers) ? schema.offers[0] : schema?.offers;
  const image = Array.isArray(schema?.image) ? schema.image[0] : schema?.image;
  const plain = decode(html.replace(/<script\b[\s\S]*?<\/script>/gi,' ').replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ');
  return {url,name:schema?.name || meta['og:title'],imageUrl:(typeof image === 'string' ? image : image?.url) || meta['og:image'],price:offer?.price ?? offer?.lowPrice ?? meta['product:price:amount'],description:schema?.description || meta.description || meta['og:description'],content:schema?.weight?.value ? `${schema.weight.value} ${schema.weight.unitText || ''}` : plain.match(/\d+\s*g\s*[×x]\s*\d+本/)?.[0] || null};
}
async function get(url) {
  const response = await fetch(url,{signal:AbortSignal.timeout(20000),headers:{'user-agent':'Mozilla/5.0 (compatible; NeoFukuokaAssetFetcher/1.0)'}});
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
  return response;
}
export async function fetchCampaignAssets(campaign) {
  if (!/^[a-z0-9_-]+$/.test(campaign || '')) throw new Error('Invalid --campaign directory.');
  const dir = path.join(repo,campaign);
  const dataPath = path.join(dir,'data/products.json');
  const data = JSON.parse(await readFile(dataPath,'utf8'));
  const notes = [];
  const found = new Set();
  try {
    const home = await (await get(`${store}/`)).text();
    const urls = html => [...html.matchAll(/href=["']([^"']+)["']/gi)].map(m=>new URL(decode(m[1]),store)).filter(u=>u.origin===store);
    const links = urls(home);
    for (const u of links.filter(u=>/^\/items\/\d+$/.test(u.pathname))) found.add(u.href);
    // Store home may load products dynamically. Follow a bounded set of category links.
    for (const u of [...new Set(links.filter(u=>/\/categories\//.test(u.pathname)).map(u=>u.href))].slice(0,4)) {
      try { for (const item of urls(await (await get(u)).text()).filter(x=>/^\/items\/\d+$/.test(x.pathname))) found.add(item.href); }
      catch(error) { notes.push(`カテゴリ取得：${error.message}`); }
    }
  } catch(error) { notes.push(`公式トップ起点の発見：${error.message}`); }
  for (const p of data.products) {
    try {
      if (new URL(p.url).origin !== store) throw new Error('Only official product URLs are accepted');
      const catalog = parseProduct(await (await get(p.url)).text(),p.url);
      p.catalogSnapshot = {...catalog,checkedAt:new Date().toISOString(),discoveredFromHome:found.has(p.url)};
      for (const key of ['name','imageUrl','price','description','content']) if (!catalog[key]) notes.push(`${p.name}：${key}を自動取得できませんでした（${p.url}）`);
      if (!catalog.imageUrl) continue;
      const assetUrl = new URL(catalog.imageUrl);
      if (!['baseec-img-mng.akamaized.net','base-ec2.akamaized.net','store.neo-fukuoka.jp'].includes(assetUrl.hostname)) throw new Error('Unrecognized asset host');
      const destination = path.resolve(dir,p.localImagePath);
      if (!destination.startsWith(`${path.resolve(dir,'assets/images')}${path.sep}`)) throw new Error('Invalid image destination');
      await mkdir(path.dirname(destination),{recursive:true});
      const response = await get(assetUrl);
      if (!response.headers.get('content-type')?.startsWith('image/')) throw new Error('Not an image response');
      await writeFile(destination,Buffer.from(await response.arrayBuffer()));
      p.imageUrl=catalog.imageUrl;
      p.assetStatus='official-refetched';
    } catch(error) { notes.push(`${p.name}：${error.message}`); }
  }
  data.discoveredProductUrls = [...found];
  await writeFile(dataPath,JSON.stringify(data,null,2)+'\n');
  if (notes.length) {
    const report = path.join(repo,'reports/missing-assets.md');
    await writeFile(report,(await readFile(report,'utf8'))+`\n## ${campaign} 公式素材再取得結果\n\n`+notes.map(n=>`- ${n}`).join('\n')+'\n');
    process.exitCode=1;
  }
  console.log(`Discovered ${found.size} products. ${notes.length} unresolved fields/errors. Editable campaign copy and prices were preserved; review catalogSnapshot before applying updates.`);
}

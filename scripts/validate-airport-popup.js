import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";

const archived = process.argv.includes("--archive");
const root = resolve(archived ? "archive/fukuoka_airport_popup_2026_09" : "fukuoka_airport_popup_2026_12");
const htmlPath = resolve(root, "index.html");
const html = readFileSync(htmlPath, "utf8");
const campaign = JSON.parse(readFileSync(resolve(root, "data/campaign.json"), "utf8"));
const errors = [];
const displayDate = archived ? "9月2日(水)〜9月30日(水)" : "12月2日(水)〜12月31日(木)";

const requiredText = [
  "福岡空港 国内線旅客ターミナルビル 2F",
  displayDate,
  "9:00〜19:00",
  "ネオ柚子胡椒",
  "激辛ネオ柚子胡椒",
  "ごはんにかけるもつ鍋",
  "試食できます"
];

requiredText.forEach((text) => {
  if (!html.includes(text)) errors.push(`必須テキストがありません: ${text}`);
});

if (/(?:9|12)月(?:2|30|31)日（/.test(html)) errors.push("曜日表記に全角括弧が含まれています");
if (campaign.event.display_date !== displayDate || campaign.event.hours !== "9:00〜19:00") {
  errors.push("キャンペーン設定の開催期間または営業時間が一致しません");
}
if (!archived) {
  if (/9月(?:2日|30日|限定)|9\.2 WED|9\.30 WED/.test(html)) errors.push("9月開催の表記が残っています");
  if (!html.includes("12.2 WED — 12.31 THU") || html.split(displayDate).length !== 5) {
    errors.push("開催期間の表示が不足しています");
  }
  if (campaign.event.start_date !== "2026-12-02" || campaign.event.end_date !== "2026-12-31") {
    errors.push("キャンペーン設定の開始日または終了日が一致しません");
  }
}
if (!html.includes('id="access"')) errors.push("アクセスアンカーがありません");
if (html.includes('class="mobile-sticky"')) errors.push("削除対象のスマートフォン固定CTAが残っています");
if (/明太子だけじゃない|明太子より|定番土産に飽きたら/.test(html)) errors.push("禁止コピーが含まれています");

const assetPattern = /(?:src|href)="([^"#][^"]*)"/g;
for (const match of html.matchAll(assetPattern)) {
  const asset = match[1];
  if (/^(?:https?:|mailto:|tel:)/.test(asset)) continue;
  const localPath = resolve(dirname(htmlPath), asset.split("?")[0]);
  if (!existsSync(localPath)) errors.push(`参照ファイルがありません: ${asset}`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log("福岡空港ポップアップLPの必須情報・曜日表記・ローカル参照を確認しました。");

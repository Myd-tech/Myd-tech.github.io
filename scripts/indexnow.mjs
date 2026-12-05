// ============================================================
// Ask search engines that support IndexNow (Bing, Yandex, Naver, ...) to re-crawl the homepage.
// Run it once the changed site is live. Google does not use IndexNow; it is reached through
// Google Search Console and through links from other sites.
//
// usage: node scripts/indexnow.mjs
// Zero dependencies, Node.js 18+.
// ============================================================
const HOST = "myd-tech.github.io";
// The key is public by design. It must also be served at https://<HOST>/<KEY>.txt (file in the site root).
const KEY = "b6698bc0bc4de1bfcbb085e60e546e42";
const URLS = [`https://${HOST}/`];

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "text/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: URLS }),
  signal: AbortSignal.timeout(30000),
});
// 200: submitted. 202: accepted, the key is still being verified.
const ok = res.status === 200 || res.status === 202;
console.log(`IndexNow: HTTP ${res.status}${ok ? " (ok)" : " (failed)"}`);
console.log((await res.text()).trim());
process.exit(ok ? 0 : 1);

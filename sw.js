/* Service Worker do jogo Pokémon
 * - Sprites/GIFs (GitHub PokéAPI + Showdown), SDK do Firebase e PokéAPI: cache-first (offline depois da 1ª vez)
 * - Arquivos do jogo (html/js/css/img/música): rede primeiro (com timeout), cai pro cache se a internet falhar
 * - Firebase Realtime DB / Auth NÃO passam por aqui (precisam de internet de verdade)
 * Para forçar todo mundo a baixar de novo, aumente CACHE_VERSION.
 */
const CACHE_VERSION = "v1";
const CACHE_SPRITES = "pk-sprites-" + CACHE_VERSION; // o mesmo nome é usado em offline-preload.js
const CACHE_APP = "pk-app-v121"; // v2: limpa cópias antigas dos scripts (versão velha do hunter.js etc.)

const HOSTS_CACHE_FIRST = [
  "raw.githubusercontent.com",
  "play.pokemonshowdown.com",
  "www.gstatic.com",      // SDK do Firebase (módulos JS)
  "cdn.jsdelivr.net",
  "pokeapi.co",
  "static.wikia.nocookie.net" // treinadores animados (avatares)
];
const TIMEOUT_REDE_MS = 8000; // internet lenta = usa a cópia salva DA MESMA VERSÃO do arquivo

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const nomes = await caches.keys();
    await Promise.all(nomes
      .filter((n) => (n.startsWith("pk-sprites-") && n !== CACHE_SPRITES) || (n.startsWith("pk-app-") && n !== CACHE_APP))
      .map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  if (url.origin === self.location.origin) {
    e.respondWith(appRequest(req));
  } else if (HOSTS_CACHE_FIRST.includes(url.hostname)) {
    e.respondWith(cacheFirst(req));
  }
  // qualquer outro host (firebaseio, googleapis...) segue direto pra rede
});

async function cacheFirst(req) {
  const cache = await caches.open(CACHE_SPRITES);
  const salvo = await cache.match(req.url);
  if (salvo) return salvo;
  try {
    // refaz como CORS: resposta "opaca" ocupa muita cota de armazenamento
    const res = await fetch(req.url, { mode: "cors", credentials: "omit" });
    if (res.ok) cache.put(req.url, res.clone());
    return res;
  } catch (_) {
    try { return await fetch(req); } catch (__) { return Response.error(); }
  }
}

function comTimeout(promessa, ms) {
  return new Promise((ok, erro) => {
    const t = setTimeout(() => erro(new Error("timeout")), ms);
    promessa.then((v) => { clearTimeout(t); ok(v); }, (er) => { clearTimeout(t); erro(er); });
  });
}

async function appRequest(req) {
  const cache = await caches.open(CACHE_APP);
  const ehMidia = /\.(mp3|ogg|wav|mp4)$/i.test(new URL(req.url).pathname);

  // Música/imagens pesadas: cache primeiro (não mudam) e suporte a Range (o <audio> pede pedaços)
  if (ehMidia || /\.(png|webp|svg|jpg|jpeg|gif)$/i.test(new URL(req.url).pathname)) {
    const salvo = await cache.match(req.url, { ignoreSearch: true });
    if (salvo) return req.headers.has("range") ? fatiar(req, salvo) : salvo;
    try {
      const res = await fetch(req.headers.has("range") ? req.url : req);
      if (res.ok && res.status === 200) {
        cache.put(req.url, res.clone());
        return req.headers.has("range") ? fatiar(req, res) : res;
      }
      return res;
    } catch (_) { return Response.error(); }
  }

  // HTML/JS/CSS: o ?v=... do arquivo identifica a versão.
  // - Se já tenho essa MESMA versão salva: tenta a rede (com timeout) e, se demorar, usa a salva.
  // - Se não tenho (arquivo novo/atualizado): espera a rede; só usa cópia de outra versão se estiver sem internet.
  const exato = await cache.match(req.url);
  try {
    const res = exato ? await comTimeout(fetch(req), TIMEOUT_REDE_MS) : await fetch(req);
    if (res.ok) cache.put(req.url, res.clone());
    return res;
  } catch (_) {
    if (exato) return exato;
    const qualquer = await cache.match(req.url, { ignoreSearch: true });
    if (qualquer) return qualquer;
    if (req.mode === "navigate") {
      const pagina = await cache.match("Jogar.html", { ignoreSearch: true });
      if (pagina) return pagina;
    }
    return Response.error();
  }
}

async function fatiar(req, resposta) {
  const buf = await resposta.clone().arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") || "");
  const ini = m && m[1] ? parseInt(m[1], 10) : 0;
  const fim = m && m[2] ? Math.min(parseInt(m[2], 10), buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(ini, fim + 1), {
    status: 206,
    headers: {
      "Content-Type": resposta.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": `bytes ${ini}-${fim}/${buf.byteLength}`,
      "Content-Length": String(fim - ini + 1)
    }
  });
}

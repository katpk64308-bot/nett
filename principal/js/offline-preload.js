/* Pré-carregamento offline: ao entrar no jogo baixa todos os sprites/animações
 * pro cache do navegador (mesmo cache que o sw.js usa). Depois disso o jogo
 * continua mostrando tudo mesmo se a internet cair.
 * Precisa ser carregado DEPOIS de pokemons.js e mega.js. */
(function () {
  "use strict";
  if (!("serviceWorker" in navigator) || !("caches" in window)) return;

  const CACHE_SPRITES = "pk-sprites-v1"; // igual ao sw.js
  const CACHE_APP = "pk-app-v2";         // igual ao sw.js
  const FLAG = "pkPreloadCompleto_v1";
  const FLAG_VISTA = "pkPreloadTelaVista_v1";   // mude o sufixo pra obrigar a baixar tudo de novo
  const PARALELO = 3;   // leve: antes 8 buscas juntas disputavam a CPU do celular com a tela do jogo
  const MAX_ESPECIE = 1025;

  // ---------- 1) registra o Service Worker ----------
  navigator.serviceWorker.register("sw.js").catch(() => {});
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (_) {}

  // ---------- 2) monta a lista de arquivos ----------
  function listaApp() {
    const urls = new Set([location.href.split("#")[0]]);
    document.querySelectorAll("script[src],link[rel=stylesheet]").forEach((el) => urls.add(new URL(el.src || el.href, location.href).href));
    const base = new URL("principal/", location.href).href;
    ["normal1", "normal2", "normal3", "trop1", "trop2", "trop3", "gelo1", "gelo2", "gelo3"].forEach((n) => urls.add(base + "img/" + n + ".webp"));
    urls.add(base + "img/piso.png");
    ["normal", "fire", "water", "electric", "grass", "ice", "fighting", "poison", "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy"]
      .forEach((t) => urls.add(base + "img/tipos/" + t + ".svg"));
    ["Dano", "GameOver", "selecionar", "trocarDePokemon", "iRmenu", "Batalha"].forEach((n) => urls.add(base + "musica/" + n + ".mp3"));
    return [...urls];
  }

  function listaEssencial() {
    const urls = [];
    ["normal", "fighting", "flying", "poison", "ground", "rock", "bug", "ghost", "steel", "fire", "water", "grass", "electric", "psychic", "ice", "dragon", "dark", "fairy"]
      .forEach((t) => urls.push("https://pokeapi.co/api/v2/type/" + t));
    return urls;
  }

  function listaSprites() {
    const urls = [];
    const mapa = typeof POKEMONS_POR_ID !== "undefined" ? POKEMONS_POR_ID : {};
    const gif = typeof spriteGif === "function" ? spriteGif : null;
    const shinyOff = typeof SHINY_OFFSET !== "undefined" ? SHINY_OFFSET : 200000;
    if (!gif) return urls;
    for (let e = 1; e <= MAX_ESPECIE; e++) {
      if (!mapa[e]) continue;
      try {
        urls.push(gif(e, false), gif(e, true), gif(shinyOff + e, false), gif(shinyOff + e, true));
      } catch (_) {}
    }
    // Megas e Gigantamax
    const git = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/";
    [typeof MEGA_FORMAS !== "undefined" ? MEGA_FORMAS : null, typeof GMAX_FORMAS !== "undefined" ? GMAX_FORMAS : null].forEach((tab) => {
      if (!tab) return;
      Object.values(tab).forEach((formas) => (formas || []).forEach((f) => { if (f && f.id) { urls.push(git + f.id + ".gif", git + "shiny/" + f.id + ".gif"); if (typeof ehIdGmax === "function" && ehIdGmax(f.id)) urls.push(spriteForma(f.id, false), spriteForma(f.id, true), spriteForma(f.id, false, true), spriteForma(f.id, true, true)); } }));
    });
    return [...new Set(urls.filter(Boolean))];
  }

  // ---------- 3) baixa com progresso ----------
  let cancelado = false, ui = null;
  const estado = { feito: 0, total: 0, falhou: 0, rodando: false };

  async function baixarLista(urls, cache, aoProgresso) {
    let i = 0;
    const trabalhador = async () => {
      while (!cancelado) {
        // não compete com a tela: enquanto o inventário/menus estão abertos (ou a aba escondida), espera
        while (!cancelado && (document.hidden || document.querySelector(".inventory.open, .game-menu.open, .pokedex.open, .mp-modal.open"))) await new Promise((r) => setTimeout(r, 1000));
        if (!(i % 20)) await new Promise((r) => setTimeout(r, 0));   // respira de vez em quando
        const url = urls[i++];
        if (!url) return;
        try {
          if (!(await cache.match(url))) {
            const res = await fetch(url, { mode: "cors", credentials: "omit" });
            if (res.ok) await cache.put(url, res); else estado.falhou++;
          }
        } catch (_) {
          estado.falhou++;
          if (!navigator.onLine) { cancelado = true; return; }
        }
        estado.feito++;
        aoProgresso();
      }
    };
    await Promise.all(Array.from({ length: PARALELO }, trabalhador));
  }

  async function executar(comTela) {
    if (estado.rodando) return;
    estado.rodando = true; cancelado = false;
    estado.feito = 0; estado.falhou = 0;
    try {
      const [cSprites, cApp] = await Promise.all([caches.open(CACHE_SPRITES), caches.open(CACHE_APP)]);
      const lApp = listaApp(), lEss = listaEssencial(), lSpr = listaSprites();
      estado.total = lApp.length + lEss.length + lSpr.length;
      const att = () => ui && ui.atualizar();
      await baixarLista(lApp, cApp, att);
      await baixarLista(lEss, cSprites, att);
      await baixarLista(lSpr, cSprites, att);
      if (!cancelado) {
        // poucas falhas (404 de sprites que não existem) são normais; só marca como completo se quase tudo veio
        if (estado.falhou <= Math.max(30, estado.total * 0.02)) { try { localStorage.setItem(FLAG, "1"); } catch (_) {} }
        ui && ui.fim(estado.falhou);
      }
    } catch (_) {
      ui && ui.erro();
    } finally {
      estado.rodando = false;
    }
  }

  // ---------- 4) tela de progresso ----------
  function criarUI() {
    const css = document.createElement("style");
    css.textContent = `
      #pk-pre{position:fixed;inset:0;z-index:2147483000;background:#0a0e1e;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;font-family:system-ui,sans-serif}
      #pk-pre .bola{width:56px;height:56px;border-radius:50%;background:linear-gradient(#e53935 0 46%,#111 46% 54%,#fff 54%);border:3px solid #111;position:relative;animation:pk-gira 1.1s linear infinite}
      #pk-pre .bola::after{content:"";position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:#fff;border:3px solid #111;box-sizing:border-box}
      @keyframes pk-gira{to{transform:rotate(360deg)}}
      #pk-pre .barra{width:min(240px,60vw);height:8px;border-radius:6px;background:#232a48;overflow:hidden}
      #pk-pre .barra i{display:block;height:100%;width:0;background:#ffcb05;border-radius:6px;transition:width .2s}
      #pk-pre #pk-pct{font-size:15px;font-weight:600;letter-spacing:.5px;opacity:.9}
      #pk-pre button{margin-top:10px;padding:6px 14px;border:0;background:none;color:#fff;opacity:.55;font-size:13px;text-decoration:underline}
      #pk-mini{position:fixed;left:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:2147482000;background:rgba(10,14,30,.85);color:#fff;font:12px system-ui,sans-serif;padding:5px 9px;border-radius:10px;pointer-events:none}`;
    document.head.appendChild(css);

    const tela = document.createElement("div");
    tela.id = "pk-pre";
    tela.innerHTML = `<div class="bola"></div>
      <div class="barra"><i id="pk-bar"></i></div>
      <div id="pk-pct">0%</div>
      <button id="pk-bg" type="button">Pular</button>`;
    const mini = document.createElement("div");
    mini.id = "pk-mini"; mini.hidden = true;

    const pct = () => (estado.total ? Math.floor((estado.feito / estado.total) * 100) : 0);
    const api = {
      mostrar() { document.body.appendChild(tela); document.body.appendChild(mini); },
      atualizar() {
        const p = pct();
        const b = tela.querySelector("#pk-bar"); if (b) b.style.width = p + "%";
        const t = tela.querySelector("#pk-pct"); if (t) t.textContent = p + "%";
        mini.textContent = "⬇ " + p + "%";
      },
      fim() {
        tela.remove();
        mini.hidden = false;
        mini.textContent = "✓ Pronto";
        setTimeout(() => mini.remove(), 2500);
      },
      erro() {
        const t = tela.querySelector("#pk-pct");
        if (t) t.textContent = "Sem internet, continuo depois";
        mini.textContent = "⚠ Pausado";
      }
    };
    tela.querySelector("#pk-bg").onclick = () => { tela.remove(); mini.hidden = false; };
    return api;
  }

  // ---------- 5) começa ----------
  function iniciar() {
    let completo = false, jaViu = false;
    try { completo = localStorage.getItem(FLAG) === "1"; jaViu = localStorage.getItem(FLAG_VISTA) === "1"; } catch (_) {}
    const economia = navigator.connection && navigator.connection.saveData;

    if (!navigator.onLine) return;              // sem internet: usa só o cache
    if (completo) return;                        // tudo já está no cache: não varre milhares de arquivos a cada abertura
    if (jaViu) { executar(false); return; } // já mostrou a tela uma vez: o resto baixa quieto, sem tela
    if (economia) return;                       // "economia de dados" ligada: só o cache normal do SW

    try { localStorage.setItem(FLAG_VISTA, "1"); } catch (_) {} // a tela só aparece na 1ª vez, mesmo se fechar o jogo antes de terminar
    ui = criarUI(); ui.mostrar(); ui.atualizar();
    executar(true);
  }

  // internet voltou: retoma de onde parou (o que já está no cache não baixa de novo)
  window.addEventListener("online", () => { if (!estado.rodando) executar(false); });

  // só começa depois que o jogo carregou e a CPU está livre (antes começava junto com o carregamento)
  const quandoLivre = () => { if (window.requestIdleCallback) requestIdleCallback(iniciar, { timeout: 15000 }); else setTimeout(iniciar, 5000); };
  const arrancar = () => setTimeout(quandoLivre, 4000);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar); else arrancar();
})();

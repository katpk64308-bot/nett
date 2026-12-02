(function () {
  const PASTA = "principal/musica/";
  const mk = (arq, loop, vol) => {
    const a = new Audio(PASTA + arq);
    a.loop = loop; a.volume = vol; a.preload = "auto";
    return a;
  };
  let ctx = null;
  function criarEfeito(arq, vol) {
    const e = { arq, vol, buffer: null, audio: null };
    e.carregar = async () => {
      try {
        const r = await fetch(PASTA + arq);
        e.buffer = await ctx.decodeAudioData(await r.arrayBuffer());
      } catch (_) { e.audio = mk(arq, false, vol); }
    };
    e.tocar = (aoFim) => {
      try {
        if (e.buffer && ctx) {
          if (ctx.state !== "running") ctx.resume().catch(() => {});
          const g = ctx.createGain(); g.gain.value = e.vol; g.connect(ctx.destination);
          const s = ctx.createBufferSource(); s.buffer = e.buffer; s.connect(g);
          s.onended = () => { try { g.disconnect(); } catch (_) {} if (aoFim) aoFim(); };
          s.start(0);
          return true;
        }
        const a = e.audio || (e.audio = mk(arq, false, vol));
        try { a.currentTime = 0; } catch (_) {}
        a.onended = aoFim || null;
        a.play().catch(() => { if (aoFim) aoFim(); });
        return true;
      } catch (_) { if (aoFim) aoFim(); return false; }
    };
    return e;
  }
  let som = {};

  let liberado = false;
  let gameOverTocando = false;

  function efeito(e) {
    if (!liberado || !e) return;
    e.tocar();
  }

  function criarFaixa(arq, vol) {
    const f = { arq, vol, buffer: null, fonte: null, gain: null, inicio: 0, offset: 0, tocando: false, fallback: null };
    f.carregar = async () => {
      try {
        const r = await fetch(PASTA + arq);
        const dados = await r.arrayBuffer();
        f.buffer = await ctx.decodeAudioData(dados);
      } catch (_) {
        f.fallback = mk(arq, true, vol);
      }
      if (f.querTocar) f.tocar();
    };
    f.tocar = () => {
      f.querTocar = true;
      if (f.tocando) return;
      if (f.fallback) { f.fallback.play().catch(() => {}); f.tocando = true; return; }
      if (!f.buffer) return;
      if (ctx.state === "suspended") ctx.resume();
      f.gain = ctx.createGain(); f.gain.gain.value = f.vol; f.gain.connect(ctx.destination);
      f.fonte = ctx.createBufferSource();
      f.fonte.buffer = f.buffer; f.fonte.loop = true; f.fonte.connect(f.gain);
      f.fonte.start(0, f.offset % f.buffer.duration);
      f.inicio = ctx.currentTime - f.offset;
      f.tocando = true;
    };
    f.pausar = () => {
      f.querTocar = false;
      if (!f.tocando) return;
      if (f.fallback) { f.fallback.pause(); f.tocando = false; return; }
      f.offset = (ctx.currentTime - f.inicio) % f.buffer.duration;
      try { f.fonte.stop(); } catch (_) {}
      f.fonte.disconnect(); f.gain.disconnect();
      f.tocando = false;
    };
    return f;
  }
  let batalha = null, menu = null, selecionar = null;

  // getClientRects() força o layout SÍNCRONO da página inteira (com milhares de cards no inventário = segundos de trava em celular).
  // checkVisibility() só precisa do estilo, não do layout. Mesmo resultado para display:none / content-visibility.
  const _vis = (el) => !!el && (typeof el.checkVisibility === "function" ? el.checkVisibility() : el.getClientRects().length > 0);

  function menuAberto() {
    return [...document.querySelectorAll(".open")].some((el) =>
      el.id !== "teamHud" && !el.closest("#teamHud") && !el.matches(".filter-panel, #pnSuggest")
      && _vis(el));
  }

  function escolhendoEquipe() {
    const visivel = _vis;
    const algumVisivel = (seletor) => [...document.querySelectorAll(seletor)].some(visivel);
    return visivel(document.getElementById("teamChoices"))
      || visivel(document.getElementById("mpSelected"))
      || visivel(document.getElementById("raidChoices"))
      || algumVisivel(".raid-draw")
      || algumVisivel(".raid-ok");
  }

  function atualizarMusica() {
    if (!liberado || !batalha) return;
    if (ctx && !document.hidden && ctx.state !== "running") ctx.resume().catch(() => {});
    const parar = document.hidden || gameOverTocando;
    const alvo = parar ? null : (selecionar && escolhendoEquipe() ? selecionar : (menuAberto() ? menu : batalha));
    [batalha, menu, selecionar].forEach((f) => {
      if (!f) return;
      if (f === alvo) f.tocar();
      else { f.pausar(); if (f === selecionar) f.offset = 0; }
    });
  }

  function prepararAudio() {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (_) {}
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    batalha = criarFaixa("Batalha.mp3", 0.35);
    menu = criarFaixa("iRmenu.mp3", 0.35);
    selecionar = criarFaixa("selecionar.mp3", 0.35);
    som = { dano: criarEfeito("Dano.mp3", 0.8), gameOver: criarEfeito("GameOver.mp3", 0.9), troca: criarEfeito("trocarDePokemon.mp3", 0.8) };
    batalha.carregar(); menu.carregar(); selecionar.carregar();
    Object.values(som).forEach((e) => e.carregar());
    setInterval(atualizarMusica, 1000);
  }

  function destravarFallback() {
    [batalha, menu, selecionar].forEach((f) => {
      if (!f || !f.fallback || f.fallback.__ok) return;
      f.fallback.__ok = true;
      const a = f.fallback, v = a.volume;
      a.volume = 0;
      a.play().then(() => { if (!f.tocando) a.pause(); a.volume = v; }).catch(() => { a.volume = v; a.__ok = false; });
    });
  }

  function entrarTelaCheia() {
    try {
      const root = document.documentElement;
      if (document.fullscreenElement || document.webkitFullscreenElement) return;
      if (window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches) return; // PC: sem tela cheia automática
      const pedir = root.requestFullscreen || root.webkitRequestFullscreen;
      if (!pedir) return;
      const r = pedir.call(root);
      const travar = () => { try { screen.orientation?.lock?.("landscape")?.catch?.(() => {}); } catch (_) {} };
      if (r && r.then) r.then(travar).catch(() => {}); else travar();
    } catch (_) {  }
  }

  function liberarAudio(e) {
    if (!ctx) prepararAudio();
    destravarFallback();
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    const tela = document.getElementById("audioStart");
    if (tela) {
      if (!e || e.type !== "click") return;
      liberado = true;
      entrarTelaCheia();
      tela.remove();
      atualizarMusica();
      return;
    }
    if (liberado) return;
    liberado = true;
    atualizarMusica();
  }

  function mostrarTelaToque() {
    if (document.getElementById("audioStart")) return;
    const d = document.createElement("div");
    d.id = "audioStart";
    d.textContent = "TOQUE PARA COMEÇAR";
    d.style.cssText = "position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:rgba(0,0,0,.72);color:#fff;font:800 20px sans-serif;letter-spacing:1px;text-align:center;";
    d.addEventListener("click", () => { if (ctx) ctx.resume().catch(() => {}); liberado = true; entrarTelaCheia(); d.remove(); atualizarMusica(); });
    document.body.appendChild(d);
  }

  function iniciarAudio() {
    prepararAudio();
    ctx.resume().catch(() => {});
    setTimeout(() => {
      if (ctx.state === "running") { liberado = true; document.getElementById("audioStart")?.remove(); atualizarMusica(); }
      else { liberado = false; mostrarTelaToque(); }
    }, 150);
  }

  ["pointerdown", "touchend", "click", "keydown"].forEach((ev) =>
    window.addEventListener(ev, liberarAudio, { passive: true }));
  document.addEventListener("visibilitychange", () => {
    if (ctx && !document.hidden && ctx.state !== "running") ctx.resume().catch(() => {});
    atualizarMusica();
  });

  function tocarGameOver() {
    if (!liberado || gameOverTocando) return;
    gameOverTocando = true;
    atualizarMusica();
    const fim = () => { if (!gameOverTocando) return; gameOverTocando = false; atualizarMusica(); };
    setTimeout(fim, 20000);
    if (!som.gameOver || !som.gameOver.tocar(fim)) fim();
  }

  let ultimaTroca = 0;
  function tocarTroca() {
    const t = Date.now();
    if (t - ultimaTroca < 400) return;
    ultimaTroca = t;
    efeito(som.troca);
  }

  let ultimoDano = 0;
  function tocarDano() {
    const t = Date.now();
    if (t - ultimoDano < 120) return;
    ultimoDano = t;
    efeito(som.dano);
  }

  function observarVida(id, idNome) {
    const el = document.getElementById(id);
    const nomeEl = document.getElementById(idNome);
    if (!el) return;
    const ler = () => Number((el.textContent.match(/Vida:\s*(\d+)/) || [])[1]);
    let antes = ler();
    let nomeAntes = nomeEl ? nomeEl.textContent : "";
    new MutationObserver(() => {
      const agora = ler();
      const nome = nomeEl ? nomeEl.textContent : "";
      if (nome === nomeAntes && Number.isFinite(antes) && Number.isFinite(agora) && agora < antes) tocarDano();
      antes = agora; nomeAntes = nome;
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }

  function iniciar() {
    observarVida("playerHealthText", "playerName");
    observarVida("enemyHealthText", "enemyName");

    // Antes: cada mudança de classe/nó em QUALQUER lugar da página rodava atualizarMusica() (que mede o layout
    // várias vezes) -> travava a batalha. Agora só 1 checagem a cada 400 ms, e a derrota continua imediata.
    let _musTm = 0;
    new MutationObserver((muts) => {
      for (const m of muts) {
        m.addedNodes.forEach((n) => {
          if (n.nodeType === 1 && n.classList?.contains("mp-modal") && (n.querySelector("h2")?.textContent || "").trim() === "DERROTA") tocarGameOver();
        });
      }
      // mudanças só dentro da barra de filtro / lista de cards (lotes de cards, abrir "Filtros") não mudam a música
      if (muts.every((m) => { const t = m.target; return t && t.nodeType === 1 && t.closest && t.closest(".filter-bar, #inventoryList") && !(t.classList && t.classList.contains("inventory")); })) return;
      if (_musTm) return;
      _musTm = setTimeout(() => { _musTm = 0; atualizarMusica(); }, 400);
    }).observe(document.body, { attributes: true, attributeFilter: ["class"], subtree: true, childList: true });

    const status = document.getElementById("statusText");
    if (status) {
      let textoAntes = status.textContent;
      new MutationObserver(() => {
        const t = status.textContent;
        if (t !== textoAntes && /trocou .+ por /.test(t) && document.querySelector(".game.multiplayer-active")) tocarTroca();
        textoAntes = t;
      }).observe(status, { childList: true, characterData: true, subtree: true });
    }

    if (typeof trocarPokemonEquipe === "function") {
      const original = trocarPokemonEquipe;
      window.trocarPokemonEquipe = function (id) {
        const antes = playerId;
        const r = original.apply(this, arguments);
        if (playerId !== antes) tocarTroca();
        return r;
      };
    }

    if (typeof encerrarModoEquipe === "function") {
      const original = encerrarModoEquipe;
      window.encerrarModoEquipe = function () {
        tocarGameOver();
        return original.apply(this, arguments);
      };
    }

    if (typeof trocarAutomaticamente === "function") {
      const original = trocarAutomaticamente;
      window.trocarAutomaticamente = function () {
        const r = original.apply(this, arguments);
        if (r) tocarTroca();
        return r;
      };
    }
    document.getElementById("equipButton")?.addEventListener("click", () => {
      const antes = playerId;
      setTimeout(() => { if (playerId !== antes) tocarTroca(); }, 0);
    });
  }

  function arrancar() { iniciar(); iniciarAudio(); }
  arrancar();
})();

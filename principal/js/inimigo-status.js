/* Status dos Pokémon inimigos selvagens.
   A cada 20 níveis o inimigo ganha 1 ponto; cada ponto cai ao ACASO (com PRIORIDADE para a Sorte) em um destes 5 status:
   Vida · Dano · Energia · Q.I/Esquiva · Precisão (= Sorte do jogador).
   Pesos do sorteio: Sorte 10 contra 5 de cada um dos outros 4 (Sorte ≈ 33,3% · demais ≈ 16,7% cada).
   Cada ponto vale o mesmo que um ponto de UP do jogador. Se o jogador capturar o Pokémon,
   ele vem com exatamente esses status (e os pontos já contam como gastos). */
(function () {
  const NIVEIS_POR_PONTO = 20;
  const PONTOS_POR_MARCO_INIMIGO = 3; // inimigo normal: 3 pontos a cada 20 níveis, igual ao jogador (Mega/G-Max continua com a regra antiga: 1 por marco + extras)
  const PONTOS_EXTRA_MEGA = 200; // Mega/G-Max selvagem ganha +200 pontos além dos que vêm do nível (sorteados entre os 5 status do mesmo jeito)
  // Mega/G-Max usa o Pokémon do jogador como referência: ganha os 200 pontos básicos + (FATOR × os pontos gastos pelo Pokémon em campo).
  // FATOR 1 = Mega/G-Max quase nivelado com o jogador; 0,8 = um pouco mais fácil; 1,2 = mais difícil.
  const MEGA_FATOR = 1;
  function pontosDoJogador() {
    try {
      const s = pokemonStats[playerId] || {};
      const sorte = Math.round(Number(s.sorte || 0) * 10);
      return ["vida", "forca", "energia", "esquiva"].reduce((t, k) => t + (Number(manualUsado(playerId, k)) || 0), 0) + sorte;
    } catch (e) { return 0; }
  }
  function extraMega() { return PONTOS_EXTRA_MEGA + Math.round(pontosDoJogador() * MEGA_FATOR); }
  const TETO_PTS_ESQUIVA = 400, TETO_PTS_PRECISAO = 400;
  // Tetos de pontos por status do inimigo = mesmos limites do jogador (Vida 10.000 · Dano 10.000 · Energia 500 · Esquiva 400 · Sorte 400)
  const TETOS = { vida: 10000, forca: 10000, energia: 500, esquiva: TETO_PTS_ESQUIVA, precisao: TETO_PTS_PRECISAO };
  const VALOR = { vida: 10.2, forca: 5, energia: 25, esquiva: 0.1, precisao: 0.1 }; // ganho por ponto
  const CHAVES = ["vida", "forca", "energia", "esquiva", "precisao"];
  // prioridade para a Sorte (precisao): peso 10 contra 5 dos outros. Para mudar a proporção, altere só estes números.
  const PESOS = { vida: 10, forca: 9, energia: 8, esquiva: 7, precisao: 12 };
  const PESO_TOTAL = CHAVES.reduce((soma, k) => soma + PESOS[k], 0);
  function escolherStatus() {
    let r = Math.random() * PESO_TOTAL;
    for (const k of CHAVES) { r -= PESOS[k]; if (r < 0) return k; }
    return CHAVES[CHAVES.length - 1];
  }
  const emMp = () => !!document.querySelector(".game")?.classList.contains("multiplayer-active");
  let S = null;

  const PONTOS_EXTRA_TREINADOR_MIN = 350, PONTOS_EXTRA_TREINADOR_MAX = 1500; // Pokémon de treinador (modo normal): sorteia de 350 a 1500 pontos extras além dos do nível
  const sortearExtraTreinador = () => PONTOS_EXTRA_TREINADOR_MIN + Math.floor(Math.random() * (PONTOS_EXTRA_TREINADOR_MAX - PONTOS_EXTRA_TREINADOR_MIN + 1));
  function sortear(level, extra, bonusFixo, totalFixo) {
    const porMarco = (Number(extra) || 0) > 0 ? 1 : PONTOS_POR_MARCO_INIMIGO;
    let total = Math.floor(Math.max(0, Number(level) || 0) / NIVEIS_POR_PONTO) * porMarco + Math.max(0, Number(extra) || 0) + Math.max(0, Number(bonusFixo) || 0);
    if (totalFixo != null) total = Math.max(0, Math.floor(Number(totalFixo) || 0)); // Raid (chefe): total = pontos do Pokémon mais forte do(s) jogador(es)
    const pts = { vida: 0, forca: 0, energia: 0, esquiva: 0, precisao: 0 };
    for (let i = 0; i < total; i++) pts[escolherStatus()]++;
    // o que passar do teto de um status volta para os outros que ainda têm espaço (assim os pontos não se perdem)
    for (let volta = 0; volta < 6; volta++) {
      let sobra = 0;
      CHAVES.forEach((k) => { if (pts[k] > TETOS[k]) { sobra += pts[k] - TETOS[k]; pts[k] = TETOS[k]; } });
      if (sobra <= 0) break;
      const livres = CHAVES.filter((k) => pts[k] < TETOS[k]);
      if (!livres.length) break;
      const pesoLivre = livres.reduce((t, k) => t + PESOS[k], 0);
      for (let i = 0; i < sobra; i++) {
        let r = Math.random() * pesoLivre, esc = livres[livres.length - 1];
        for (const k of livres) { r -= PESOS[k]; if (r < 0) { esc = k; break; } }
        pts[esc]++;
      }
    }
    return { pts, total };
  }
  function bonusDe(p) {
    p = Object.assign({}, p, { esquiva: Math.min(p.esquiva, TETO_PTS_ESQUIVA), precisao: Math.min(p.precisao, TETO_PTS_PRECISAO) });
    return { vida: Math.round(VALOR.vida * p.vida), forca: VALOR.forca * p.forca, energia: VALOR.energia * p.energia, esquiva: p.esquiva / 10, precisao: Math.round(p.precisao * 15) / 100 }; // Sorte do inimigo: 0,15% por ponto
  }
  function novo() {
    const tn = window.treinadorNormal?.estado, extraTreinador = tn && (tn.fase === "luta") ? sortearExtraTreinador() : 0;
    const rp = window.raidInimigoPontos?.(); // Raid solo: +50 por raid (até 200); chefe = pontos do Pokémon mais forte do jogador
    const { pts, total } = rp ? sortear(enemyLevel, 0, rp.extra || 0, rp.total != null ? rp.total : null) : sortear(enemyLevel, window.megaInimigoAtivo ? extraMega() : 0, extraTreinador);
    S = { id: enemyId, level: enemyLevel, pts, total, bonus: bonusDe(pts), maxVida: null, maxEnergia: null };
    return S;
  }
  // status do inimigo atual (se o nível/espécie mudou sem passar pelo "novo inimigo", sorteia de novo só os efeitos de combate)
  function atual() {
    if (emMp()) return null;
    if (!S || S.id !== enemyId || S.level !== enemyLevel) novo();
    return S;
  }

  // um inimigo novo apareceu: sorteia e aplica Vida/Energia
  (function () {
    const o = window.resetarEfeitosInimigo;
    if (typeof o !== "function") return;
    window.resetarEfeitosInimigo = function (...a) {
      const r = o.apply(this, a);
      try {
        if (!emMp()) {
          const E = novo(), b = E.bonus;
          if (b.vida > 0) { enemyMaxHealth += b.vida; enemyHealth += b.vida; E.maxVida = enemyMaxHealth; }
          if (b.energia > 0) { enemyMaxEnergy += b.energia; enemyEnergy += b.energia; E.maxEnergia = enemyMaxEnergy; }
        }
      } catch (e) { console.warn("status do inimigo:", e); }
      return r;
    };
  })();

  window.inimigoBonusForca = () => atual()?.bonus.forca || 0;      // somado ao dano máximo do inimigo
  window.inimigoEvasao = () => atual()?.bonus.esquiva || 0;         // % de esquiva natural
  window.inimigoPrecisao = () => atual()?.bonus.precisao || 0;      // reduz a esquiva do jogador
  window.inimigoStatusAtual = atual;

  // sorteio "puro" (sem mexer no inimigo atual) — usado pelos modos multiplayer/raid em dupla
  window.inimigoSortearStatus = function (level, op) {
    const { pts, total } = sortear(level, 0, op && op.extra, op && op.total != null ? op.total : null);
    return { pts, total, bonus: bonusDe(pts) };
  };
  // o nível/vida/energia do inimigo foi refeito por fora (ex.: caçada): sorteia de novo e reaplica Vida/Energia por cima da base
  window.inimigoReaplicarStatus = function () {
    if (emMp()) return null;
    const E = novo(), b = E.bonus;
    if (b.vida > 0) { enemyMaxHealth += b.vida; enemyHealth += b.vida; E.maxVida = enemyMaxHealth; }
    if (b.energia > 0) { enemyMaxEnergy += b.energia; enemyEnergy += b.energia; E.maxEnergia = enemyMaxEnergy; }
    return E;
  };

  // captura: o Pokémon vem com os status que tinha
  window.inimigoAplicarCaptura = function (chave) {
    try {
      const s = pokemonStats[chave], E = atual();
      if (!s || !E || !E.total) return;
      const b = E.bonus, p = E.pts;
      const vidaJa = E.maxVida != null && enemyMaxHealth === E.maxVida;
      const energiaJa = E.maxEnergia != null && enemyMaxEnergy === E.maxEnergia;
      s.healthBonus = b.vida;
      if (!vidaJa && b.vida > 0) { s.maxHealth = Number(s.maxHealth) + b.vida; s.health = Number(s.health) + b.vida; }
      s.forcaBonus = b.forca;
      s.energiaBonus = b.energia;
      const baseE = Math.max(1, enemyMaxEnergy - (energiaJa ? b.energia : 0));
      s.maxEnergy = Math.min(baseE, ENERGIA_MAX_NIVEL) + b.energia;
      s.energy = Math.min(Number(enemyEnergy), s.maxEnergy);
      s.sorte = b.precisao;
      s.manual = { vida: p.vida, forca: p.forca, energia: p.energia, esquiva: p.esquiva, sorte: p.precisao };
      if (b.esquiva > 0) { evasaoPokemon[chave] = b.esquiva; localStorage.setItem("evasaoPokemon", JSON.stringify(evasaoPokemon)); }
    } catch (e) { console.warn("captura com status:", e); }
  };
  // ---- TESTE: mini gráfico (pentágono) com os status do inimigo, ao lado do Tipo ----
  // Mesma ordem/cores da tela de Status do jogador: Vida · Dano · Energia · Q.I · Sorte(Precisão). Escala = limite de cada status.
  (function () {
    const COR = { vida: "#3ee08f", forca: "#ff9f43", energia: "#35b8ff", esquiva: "#b06bff", precisao: "#ffd43b" };
    const NOME = { vida: "Vida", forca: "Dano", energia: "Energia", esquiva: "Q.I", precisao: "Sorte" };
    const SZ = 46, NS = "http://www.w3.org/2000/svg";
    let svg = null, ultimo = "", ultimoLay = "";
    const ponto = (i, r) => { const a = (-90 + i * 72) * Math.PI / 180; return (24 + r * Math.cos(a)).toFixed(1) + "," + (24 + r * Math.sin(a)).toFixed(1); };
    function criar() {
      const np = document.querySelector(".nameplate.enemy"); if (!np) return null;
      if (getComputedStyle(np).position === "static") np.style.position = "relative";
      const el = document.createElementNS(NS, "svg");
      el.id = "miniRadarInimigo"; el.setAttribute("viewBox", "0 0 48 48");
      el.style.cssText = "position:absolute;top:4px;right:8px;width:" + SZ + "px;height:" + SZ + "px;pointer-events:none;z-index:2";
      if (!document.getElementById("miniRadarCss")) { const st = document.createElement("style"); st.id = "miniRadarCss"; st.textContent = ".nameplate.enemy #enemyName{padding-right:52px;box-sizing:border-box}.nameplate.enemy #enemyType{max-width:calc(100% - 58px)}"; document.head.appendChild(st); }
      np.appendChild(el); return el;
    }
    function desenharMini() {
      try {
        if (document.hidden) return;
        if (!svg || !svg.isConnected) { svg = criar(); ultimo = ""; ultimoLay = ""; }
        if (!svg) return;
        const ok = S && !emMp() && S.id === enemyId && S.level === enemyLevel;
        svg.style.visibility = ok ? "visible" : "hidden";
        // empurra a barra de vida para baixo, se precisar, para o gráfico nunca ficar na frente dela
        const tEl = document.getElementById("enemyType");
        const chaveLay = ok ? (enemyId + "|" + enemyLevel + "|" + (tEl ? tEl.innerHTML.length : 0) + "|" + window.innerWidth) : "off";
        if (chaveLay !== ultimoLay) {   // mede o layout só quando algo mudou (evita recalcular a tela a cada tique)
          ultimoLay = chaveLay;
          const hb = document.querySelector(".nameplate.enemy .health-bar");
          if (hb) {
            hb.style.removeProperty("margin-top");
            if (ok) {
              const base = parseFloat(getComputedStyle(hb).marginTop) || 0;
              const falta = (4 + SZ + 3) - hb.offsetTop;
              if (falta > 0) hb.style.setProperty("margin-top", (base + falta) + "px", "important");
            }
          }
        }
        if (!ok) return;
        const chave = JSON.stringify(S.pts);
        if (chave === ultimo) return;
        ultimo = chave;
        // escala por raiz quadrada + zoom automático: com poucos pontos o desenho cresce (a maior ponta chega a pelo menos 60%) e dá pra ver a diferença entre os status
        const fr = CHAVES.map((k) => Math.sqrt(Math.min(1, S.pts[k] / TETOS[k])));
        const zoom = Math.max(1, 0.6 / (Math.max.apply(null, fr) || 0.01));
        const raios = fr.map((f) => 19 * Math.max(0.12, Math.min(1, f * zoom)));
        let h = '<polygon points="' + [0,1,2,3,4].map((i) => ponto(i, 19)).join(" ") + '" fill="#0d1626cc" stroke="#6f8cb8" stroke-width="1"/>';
        h += '<polygon points="' + [0,1,2,3,4].map((i) => ponto(i, 9.5)).join(" ") + '" fill="none" stroke="#34496b" stroke-width=".6"/>';
        [0,1,2,3,4].forEach((i) => { h += '<line x1="24" y1="24" x2="' + ponto(i, 19).replace(",", '" y2="') + '" stroke="#34496b" stroke-width=".6"/>'; });
        h += '<polygon points="' + raios.map((r, i) => ponto(i, r)).join(" ") + '" fill="#3ee08f55" stroke="#2fe08f" stroke-width="1.3" stroke-linejoin="round"/>';
        CHAVES.forEach((k, i) => { h += '<circle cx="' + ponto(i, raios[i]).replace(",", '" cy="') + '" r="0.9" fill="' + COR[k] + '"/>'; });
        h += "<title>" + CHAVES.map((k) => NOME[k] + " " + S.pts[k]).join(" · ") + "</title>";
        svg.innerHTML = h;
      } catch (e) { /* teste: nunca atrapalha o jogo */ }
    }
    setInterval(desenharMini, 1000);

    // ---- Mesmo mini gráfico no card do INIMIGO dos modos Raid / Equipe / Duelo / Raid em dupla ----
    function marcacaoRadar(pts) {
      const fr = CHAVES.map((k) => Math.sqrt(Math.min(1, (Number(pts[k]) || 0) / TETOS[k])));
      const zoom = Math.max(1, 0.6 / (Math.max.apply(null, fr) || 0.01));
      const raios = fr.map((f) => 19 * Math.max(0.12, Math.min(1, f * zoom)));
      let h = '<polygon points="' + [0,1,2,3,4].map((i) => ponto(i, 19)).join(" ") + '" fill="#0d1626cc" stroke="#6f8cb8" stroke-width="1"/>';
      h += '<polygon points="' + [0,1,2,3,4].map((i) => ponto(i, 9.5)).join(" ") + '" fill="none" stroke="#34496b" stroke-width=".6"/>';
      [0,1,2,3,4].forEach((i) => { h += '<line x1="24" y1="24" x2="' + ponto(i, 19).replace(",", '" y2="') + '" stroke="#34496b" stroke-width=".6"/>'; });
      h += '<polygon points="' + raios.map((r, i) => ponto(i, r)).join(" ") + '" fill="#3ee08f55" stroke="#2fe08f" stroke-width="1.3" stroke-linejoin="round"/>';
      CHAVES.forEach((k, i) => { h += '<circle cx="' + ponto(i, raios[i]).replace(",", '" cy="') + '" r="0.9" fill="' + COR[k] + '"/>'; });
      h += "<title>" + CHAVES.map((k) => NOME[k] + " " + (Number(pts[k]) || 0)).join(" · ") + "</title>";
      return h;
    }
    let cardSvg = null, cardUltimo = "";
    window.inimigoRadarCard = function (pts) {
      try {
        const card = document.querySelector(".team-hud .team-active-card"); if (!card) return;
        if (!cardSvg || !cardSvg.isConnected) {
          cardSvg = document.createElementNS(NS, "svg");
          cardSvg.id = "miniRadarCard"; cardSvg.setAttribute("viewBox", "0 0 48 48");
          cardSvg.style.cssText = "position:absolute;top:30px;right:8px;width:" + SZ + "px;height:" + SZ + "px;pointer-events:none;z-index:2";
          if (!document.getElementById("miniRadarCardCss")) { const st = document.createElement("style"); st.id = "miniRadarCardCss"; st.textContent = ".team-active-card #teamActiveType{max-width:calc(100% - 54px)}"; document.head.appendChild(st); }
          card.appendChild(cardSvg); cardUltimo = "";
        }
        if (!pts) { cardSvg.style.visibility = "hidden"; return; }
        cardSvg.style.visibility = "visible";
        const chave = JSON.stringify(pts);
        if (chave === cardUltimo) return;
        cardUltimo = chave; cardSvg.innerHTML = marcacaoRadar(pts);
      } catch (e) { /* nunca atrapalha o jogo */ }
    };
    // pontos gastos de um Pokémon do jogador (para o Duelo, onde o adversário é um jogador)
    window.inimigoPtsDeMon = function (id) {
      try {
        const s = pokemonStats[id] || {};
        return { vida: Number(manualUsado(id, "vida")) || 0, forca: Number(manualUsado(id, "forca")) || 0, energia: Number(manualUsado(id, "energia")) || 0, esquiva: Number(manualUsado(id, "esquiva")) || 0, precisao: Math.round(Number(s.sorte || 0) * 10) };
      } catch (e) { return null; }
    };
  })();
})();

(() => {
  const NIVEL_POR_REGIAO = 200;
  const CHANCE_OUTRA_REGIAO = 0.04;
  const RECOMPENSA_DIAMANTES = 200;
  const RECOMPENSA_MOEDAS = 1000000;
  const CHAVE_DESBLOQ = "regioesDesbloqueadas";
  const CHAVE_ATUAL = "regiaoAtual";
  const CHAVE_PREMIO = "regioesPremio900";

  const faixa = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const REGIOES = [
    { n: 1, rom: "I",    nome: "Kanto",  ids: faixa(1, 151) },
    { n: 2, rom: "II",   nome: "Johto",  ids: faixa(152, 251) },
    { n: 3, rom: "III",  nome: "Hoenn",  ids: faixa(252, 386) },
    { n: 4, rom: "IV",   nome: "Sinnoh", ids: faixa(387, 493) },
    { n: 5, rom: "V",    nome: "Unova",  ids: faixa(494, 649) },
    { n: 6, rom: "VI",   nome: "Kalos",  ids: faixa(650, 721) },
    { n: 7, rom: "VII",  nome: "Alola",  ids: faixa(722, 809) },
    { n: 8, rom: "VIII", nome: "Galar",  ids: faixa(810, 905) },
    { n: 9, rom: "IX",   nome: "Paldea", ids: faixa(906, 1025) }
  ];
  const TOTAL = REGIOES.length;
  window.REGIOES_JOGO = REGIOES.map((r) => ({ n: r.n, rom: r.rom, nome: r.nome, ids: r.ids.slice() }));
  const lerNum = (k, padrao) => { try { const v = Number(localStorage.getItem(k)); return Number.isFinite(v) && v > 0 ? v : padrao; } catch (_) { return padrao; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (_) {} };

  let desbloqueadas = Math.min(TOTAL, Math.max(1, Math.floor(lerNum(CHAVE_DESBLOQ, 1))));
  let atual = Math.min(desbloqueadas, Math.max(1, Math.floor(lerNum(CHAVE_ATUAL, 1))));

  const idsValidos = (r) => r.ids.filter((n) => POKEMONS_POR_ID[n]);
  const regiao = () => REGIOES[atual - 1];
  const emMultiplayer = () => !!document.querySelector(".game")?.classList.contains("multiplayer-active");

  const conjuntos = REGIOES.map((r) => new Set(r.ids));
  function nivelNaRegiao(n) {
    const set = conjuntos[n - 1];
    let m = 0;
    const ler = (k, nv) => { nv = Number(nv) || 0; if (nv > m && set.has(especieDe(k))) m = nv; };
    try { for (const k in pokemonStats) ler(k, pokemonStats[k]?.level); } catch (_) {}
    try { for (const k in pokemonLevels) ler(k, pokemonLevels[k]); } catch (_) {}
    try { ler(playerId, playerLevel); } catch (_) {}
    return m;
  }
  const nivelParaLiberar = (n) => n * NIVEL_POR_REGIAO;

  function aviso(texto) {
    const el = document.createElement("div");
    el.className = "region-toast";
    el.textContent = texto;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 5000);
    const st = document.getElementById("statusText");
    if (st) st.textContent = texto;
  }

  const CHAVE_REGRA = "regioesRegra";
  function migrar() {
    if (localStorage.getItem(CHAVE_REGRA) === "4") return;
    try { void pokemonStats; void pokemonLevels; } catch (_) { return; }
    let correto = 1;
    for (let n = 1; n < TOTAL; n++) { if (nivelNaRegiao(n) >= nivelParaLiberar(n)) correto = n + 1; else break; }
    desbloqueadas = correto;
    gravar(CHAVE_DESBLOQ, desbloqueadas);
    if (atual > desbloqueadas) { atual = desbloqueadas; gravar(CHAVE_ATUAL, atual); }
    gravar(CHAVE_REGRA, "4");
  }

  function verificar(silencioso) {
    migrar();
    if (atual === desbloqueadas && desbloqueadas < TOTAL && nivelNaRegiao(atual) >= nivelParaLiberar(atual)) {
      desbloqueadas = atual + 1;
      gravar(CHAVE_DESBLOQ, desbloqueadas);
      if (!silencioso) aviso(`🔓 Região desbloqueada: ${REGIOES[desbloqueadas - 1].rom} · ${REGIOES[desbloqueadas - 1].nome}!`);
    }
    if (atual === TOTAL && nivelNaRegiao(TOTAL) >= nivelParaLiberar(TOTAL) && !localStorage.getItem(CHAVE_PREMIO)) {
      try {
        moedas += RECOMPENSA_MOEDAS;
        itens.diamante = Number(itens.diamante || 0) + RECOMPENSA_DIAMANTES;
        salvarInventario();
        gravar(CHAVE_PREMIO, 1);
        aviso(`🎁 Nível ${nivelParaLiberar(TOTAL)} alcançado! +${RECOMPENSA_DIAMANTES} 💠 e +${RECOMPENSA_MOEDAS.toLocaleString("pt-BR")} moedas`);
      } catch (_) {  }
    }
    if (document.getElementById("regionsPanel")?.classList.contains("open")) desenhar();
  }

  const sortearRaroOriginal = window.sortearRaro;
  window.sortearRaro = function (min = 1, max = 1025) {
    if (min !== 1 || max !== 1025 || emMultiplayer()) return sortearRaroOriginal.call(this, min, max);
    const r = regiao();
    const nativos = idsValidos(r);
    const setNativos = new Set(nativos);

    if (Math.random() < CHANCE_OUTRA_REGIAO) {
      const fora = [];
      for (let n = 1; n <= 1025; n++) if (POKEMONS_POR_ID[n] && !setNativos.has(n)) fora.push(n);
      if (fora.length) return sortearPonderado(fora, true);
    }
    const bonusChance = Number(window.BONUS_TIPO_CENARIO || 0);
    if (bonusChance > 0 && Math.random() < bonusChance) {
      const pool = (window.idsDoCenario?.() || []).filter((n) => setNativos.has(n));
      if (pool.length) return sortearPonderado(pool, true);
    }
    return nativos.length ? sortearPonderado(nativos, true) : sortearRaroOriginal.call(this, min, max);
  };

  const painel = () => document.getElementById("regionsPanel");

  function desenhar() {
    const grade = document.getElementById("regionsGrid");
    const info = document.getElementById("regionsInfo");
    if (!grade) return;
    info.textContent = "Para avançar: jogue na região e tenha um Pokémon dela com o nível pedido.";
    grade.innerHTML = "";
    REGIOES.forEach((r) => {
      const livre = r.n <= desbloqueadas;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "region-card" + (livre ? "" : " locked") + (r.n === atual ? " current" : "");
      btn.disabled = !livre;
      const pedido = nivelParaLiberar(r.n);
      const ant = REGIOES[r.n - 2];
      let linha;
      if (!livre) linha = `🔒 Em ${ant.nome}, tenha um Pokémon de ${ant.nome} LV ${nivelParaLiberar(r.n - 1)}`;
      else if (r.n === atual) linha = "✅ Você está aqui";
      else linha = "Toque para jogar";
      const melhor = nivelNaRegiao(r.n);
      let extra;
      if (r.n < TOTAL) extra = `Próxima: Pokémon de ${r.nome} LV ${pedido} (melhor: ${melhor})`;
      else extra = localStorage.getItem(CHAVE_PREMIO) ? `🎁 Recompensa LV ${pedido} já recebida` : `🎁 Pokémon de ${r.nome} LV ${pedido}: ${RECOMPENSA_DIAMANTES} 💠 + ${RECOMPENSA_MOEDAS.toLocaleString("pt-BR")} moedas (melhor: ${melhor})`;
      btn.innerHTML = `<span class="region-rom">${r.rom}</span><strong>${r.nome}</strong><small>${linha}</small><small class="region-extra">${extra}</small>`;
      if (livre) btn.addEventListener("click", () => escolher(r.n));
      grade.appendChild(btn);
    });
  }

  let vindoDoHunter = false;
  function abrir() {
    verificar(false);
    desenhar();
    painel()?.classList.add("open");
  }
  function fechar(voltarAoMenu) {
    if (vindoDoHunter) voltarAoMenu = false;
    vindoDoHunter = false;
    painel()?.classList.remove("open");
    if (voltarAoMenu) document.getElementById("exitMenu")?.classList.add("open");
  }

  function escolher(n) {
    if (n > desbloqueadas) return;
    const mudou = n !== atual;
    atual = n;
    gravar(CHAVE_ATUAL, atual);
    fechar(false);
    verificar(false);
    if (mudou) {
      try { document.getElementById("changeButton").click(); } catch (_) {}
    }
    const st = document.getElementById("statusText");
    if (st) st.textContent = `Região ${regiao().rom} · ${regiao().nome}. Boa aventura!`;
  }

  document.getElementById("playButton")?.addEventListener("click", () => { vindoDoHunter = false; abrir(); });
  window.abrirRegioesHunter = () => { vindoDoHunter = true; abrir(); };
  document.getElementById("closeRegions")?.addEventListener("click", () => fechar(true));

  window.regiaoAtual = () => atual;
  window.regioesDesbloqueadas = () => desbloqueadas;
  window.regiaoNome = () => regiao().nome;

  window.regioesDe = (id) => {
    const esp = typeof especieDe === "function" ? especieDe(id) : Number(id);
    const lista = REGIOES.filter((r) => r.ids.includes(esp)).map((r) => r.nome);
    if (!lista.length && esp > 905) lista.push("Paldea");
    return lista;
  };
  window.textoRegiao = (id) => window.regioesDe(id).join(" / ") || "Desconhecida";
  window.regiaoDoInimigo = (id) => {
    const lista = window.regioesDe(id);
    if (lista.includes(regiao().nome)) return regiao().nome;
    return lista[0] || regiao().nome;
  };

  setTimeout(() => verificar(true), 500);
  setInterval(() => verificar(false), 2000);
})();

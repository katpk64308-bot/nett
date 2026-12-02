(() => {
  "use strict";

  const CHAVE = "missaoDiaria";
  const DIAS = 7;

  const ITENS_CAIXA = 15;
  const CAIXA_DIARIA = [
    { peso: 24, tipo: "moedas",    min: 2000, max: 8000, icone: "🪙", nome: "Moedas" },
    { peso: 22, tipo: "diamantes", min: 5,    max: 20,   icone: "💠", nome: "Diamantes" },
    { peso: 10, tipo: "amuleto",                         icone: "🔮", nome: "Amuleto de evolução" },
    { peso: 10, tipo: "pedra",                           icone: "💎", nome: "Pedra de evolução" },
    { peso: 13, tipo: "pokemon",   raridade: "lendario", icone: "🟡", nome: "Pokémon lendário" },
    { peso: 5,  tipo: "pokemon",   raridade: "mitico",   icone: "🟣", nome: "Pokémon mítico" },
    { peso: 8,  tipo: "doce",      qtd: 1,               icone: "🍬", nome: "Doce (Bala Rara Suprema)" },
    { peso: 6,  tipo: "ponto",     qtd: 1,               icone: "🥏", nome: "Ponto (+1 ponto de UP)" },
    { peso: 8,  tipo: "shiny",                           icone: "✨", nome: "Pokémon SHINY (comum a mítico)" }
  ];
  const PREMIOS_DIA = {
    1: { tipo: "moedas",    qtd: 300, icone: "🪙", nome: "300 moedas" },
    2: { tipo: "item",      chave: "pocaoCura1", qtd: 1, icone: "🧪", nome: "Poção de cura nv. 1" },
    3: { tipo: "diamantes", qtd: 2,   icone: "💠", nome: "2 diamantes" },
    4: { tipo: "moedas",    qtd: 600, icone: "🪙", nome: "600 moedas" },
    5: { tipo: "item",      chave: "pocaoCura2", qtd: 1, icone: "🧪", nome: "Poção de cura nv. 2" },
    6: { tipo: "diamantes", qtd: 5,   icone: "💠", nome: "5 diamantes" }
  };

  const PESOS_SHINY = { comum: 35, incomum: 28, raro: 20, lendario: 12, mitico: 5 };
  const MOEDAS_SE_LOTADO = 10000;

  const RANK = { comum: 0, incomum: 1, raro: 2, lendario: 3, mitico: 4 };
  const safe = (f, padrao) => { try { return f(); } catch (_) { return padrao; } };
  const LER = {
    itens: () => itens, moedas: () => moedas, inventario: () => inventario, playerId: () => playerId,
    playerLevel: () => playerLevel, playerHealth: () => playerHealth, teamMode: () => teamMode,
    enemyId: () => enemyId, enemyLevel: () => enemyLevel, enemyDerrotado: () => enemyDerrotado,
    itemSelecionado: () => itemSelecionado, TEAM_SIZE: () => TEAM_SIZE, PRECO_CAIXA_L1: () => PRECO_CAIXA_L1,
    CHAVES_ITENS_EVOLUCAO: () => CHAVES_ITENS_EVOLUCAO, CHAVES_PEDRAS: () => CHAVES_PEDRAS, PEDRAS: () => PEDRAS
  };
  const g = (nome) => safe(LER[nome], undefined);
  const totalItensUsaveis = () => {
    const it = g("itens") || {};
    return ["pocaoCura1", "pocaoCura2", "pocaoCura3", "pocaoCura4", "pocaoCura5", "xpPocao1", "xpPocao2", "xpPocao3",
      "forca3Turnos", "defesa3Turnos", "pocaoEspinho"].reduce((t, k) => t + Number(it[k] || 0), 0);
  };
  const temPokebola = () => { const it = g("itens") || {}; return Number(it.pokebola1 || 0) + Number(it.pokebola2 || 0) + Number(it.pokebola3 || 0) > 0; };
  const moedasAgora = () => Number(g("moedas")) || 0;
  const reqCaptura = () => (temPokebola() || moedasAgora() >= 250);
  const reqVenda = () => {
    const inv = g("inventario") || [], eq = g("playerId");
    const fav = (id) => safe(() => (typeof ehFavorito === "function") && ehFavorito(id), false);
    return inv.filter((id) => id !== eq && !fav(id)).length >= 3;
  };
  const reqItem = () => totalItensUsaveis() >= 1 || moedasAgora() >= 300;
  const reqEquipe = () => (g("inventario") || []).length >= (g("TEAM_SIZE") || 5);
  const reqCaixa = () => moedasAgora() >= (Number(g("PRECO_CAIXA_L1")) || 450);
  const reqEvolucao = () => { const it = g("itens") || {}, ks = g("CHAVES_ITENS_EVOLUCAO") || []; return ks.some((k) => Number(it[k] || 0) > 0); };

  const MISSOES = [];
  const m = (tipo, meta, icone, desc, req) => MISSOES.push({ id: MISSOES.length + 1, tipo, meta, icone, desc, req });

  m("vitoria", 3, "⚔️", "Vença 3 batalhas");
  m("vitoria", 5, "⚔️", "Vença 5 batalhas");
  m("vitoria", 8, "⚔️", "Vença 8 batalhas");
  m("vitoria", 10, "⚔️", "Vença 10 batalhas");
  m("vitoria", 15, "⚔️", "Vença 15 batalhas");
  m("vitoria", 20, "⚔️", "Vença 20 batalhas");
  m("seguida", 3, "🔥", "Vença 3 batalhas seguidas, sem nenhum Pokémon seu ser derrotado");
  m("seguida", 5, "🔥", "Vença 5 batalhas seguidas, sem nenhum Pokémon seu ser derrotado");
  m("seguida", 8, "🔥", "Vença 8 batalhas seguidas, sem nenhum Pokémon seu ser derrotado");
  m("acima5", 2, "💪", "Derrote 2 inimigos com 5 ou mais níveis acima do seu Pokémon");
  m("acima5", 5, "💪", "Derrote 5 inimigos com 5 ou mais níveis acima do seu Pokémon");
  m("acima10", 2, "🦾", "Derrote 2 inimigos com 10 ou mais níveis acima do seu Pokémon");
  m("acima10", 4, "🦾", "Derrote 4 inimigos com 10 ou mais níveis acima do seu Pokémon");
  m("acima15", 1, "🏔️", "Derrote 1 inimigo com 15 ou mais níveis acima do seu Pokémon");
  m("acima15", 3, "🏔️", "Derrote 3 inimigos com 15 ou mais níveis acima do seu Pokémon");
  m("comum", 5, "⚪", "Derrote 5 Pokémon comuns");
  m("incomum", 2, "🟢", "Derrote 2 Pokémon incomuns (ou mais raros)");
  m("incomum", 4, "🟢", "Derrote 4 Pokémon incomuns (ou mais raros)");
  m("raro", 1, "🔵", "Derrote 1 Pokémon raro, lendário ou mítico");
  m("raro", 2, "🔵", "Derrote 2 Pokémon raros, lendários ou míticos");
  m("captura", 1, "🎯", "Capture 1 Pokémon", reqCaptura);
  m("captura", 2, "🎯", "Capture 2 Pokémon", reqCaptura);
  m("captura", 3, "🎯", "Capture 3 Pokémon", reqCaptura);
  m("capturaInc", 1, "🟢", "Capture 1 Pokémon incomum (ou mais raro)", reqCaptura);
  m("capturaRaro", 1, "🔵", "Capture 1 Pokémon raro, lendário ou mítico", reqCaptura);
  m("xp", 200, "⭐", "Ganhe 200 de XP em batalhas");
  m("xp", 500, "⭐", "Ganhe 500 de XP em batalhas");
  m("xp", 1000, "⭐", "Ganhe 1.000 de XP em batalhas");
  m("nivel", 1, "📈", "Faça seus Pokémon subirem 1 nível");
  m("nivel", 2, "📈", "Faça seus Pokémon subirem 2 níveis");
  m("nivel", 4, "📈", "Faça seus Pokémon subirem 4 níveis");
  m("moedas", 500, "🪙", "Ganhe 500 moedas em batalhas");
  m("moedas", 2000, "💰", "Ganhe 2.000 moedas em batalhas");
  m("venda", 1, "🏷️", "Venda 1 Pokémon", reqVenda);
  m("venda", 2, "🏷️", "Venda 2 Pokémon", reqVenda);
  m("item", 1, "🧪", "Use 1 item em um Pokémon", reqItem);
  m("item", 3, "🧪", "Use 3 itens em seus Pokémon", reqItem);
  m("compra", 1, "🛒", "Compre 1 item na loja", () => moedasAgora() >= 200);
  m("compra", 3, "🛒", "Compre 3 itens na loja", () => moedasAgora() >= 600);
  m("equipe", 1, "🛡️", "Vença 1 batalha no modo EQUIPE", reqEquipe);
  m("equipe", 2, "🛡️", "Vença 2 batalhas no modo EQUIPE", reqEquipe);
  m("caixa", 1, "📦", "Abra 1 caixa da loja", reqCaixa);
  m("evolucao", 1, "🔮", "Evolua 1 Pokémon", reqEvolucao);
  m("ataque", 15, "👊", "Ataque 15 vezes em batalha");
  m("ataque", 30, "👊", "Ataque 30 vezes em batalha");
  m("ataque", 60, "👊", "Ataque 60 vezes em batalha");
  m("ataque", 100, "👊", "Ataque 100 vezes em batalha");
  m("captura", 5, "🎯", "Capture 5 Pokémon", reqCaptura);
  m("xp", 2000, "🌟", "Ganhe 2.000 de XP em batalhas");
  m("acima10", 6, "🦾", "Derrote 6 inimigos com 10 ou mais níveis acima do seu Pokémon");

  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const ontemDe = (str) => { const [y, mo, d] = str.split("-").map(Number); const dt = new Date(y, mo - 1, d); dt.setDate(dt.getDate() - 1); return ymd(dt); };

  function estadoPadrao() {
    return { dia: 1, data: "", missao: 0, prog: 0, feita: false, caixa: false, usadas: [], seq: 0, ultimoVisto: "", ciclos: 0 };
  }
  let s = estadoPadrao();
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE) || "null");
    if (salvo && typeof salvo === "object") s = { ...estadoPadrao(), ...salvo };
  } catch (_) {}
  s.dia = Math.min(DIAS, Math.max(1, Math.floor(Number(s.dia)) || 1));
  s.usadas = Array.isArray(s.usadas) ? s.usadas.map(Number) : [];

  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(s)); } catch (_) {} }
  const porId = (id) => MISSOES.find((x) => x.id === id) || null;
  const missaoAtual = () => porId(s.missao);

  function sortearMissao() {
    const possiveis = MISSOES.filter((x) => !x.req || safe(x.req, true));
    let pool = possiveis.filter((x) => !s.usadas.includes(x.id));
    if (!pool.length) pool = possiveis.length ? possiveis : MISSOES;
    const ultima = missaoAtual();
    const variada = ultima ? pool.filter((x) => x.tipo !== ultima.tipo) : pool;
    if (variada.length) pool = variada;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function novaMissao() {
    const escolhida = sortearMissao();
    s.missao = escolhida.id;
    s.prog = 0;
    s.feita = false;
    s.seq = 0;
    if (!s.usadas.includes(escolhida.id)) s.usadas.push(escolhida.id);
  }

  function atualizarDia() {
    let hoje = ymd(new Date());
    if (s.ultimoVisto && hoje < s.ultimoVisto) hoje = s.ultimoVisto;
    if (!s.data || !missaoAtual()) {
      if (!s.data) { s.dia = 1; s.usadas = []; }
      s.data = hoje;
      novaMissao();
    } else if (hoje > s.data) {
      if (s.feita && s.data === ontemDe(hoje)) {
        if (s.dia >= DIAS) { s.dia = 1; s.usadas = []; } else s.dia++;
      } else {
        s.dia = 1;
        s.usadas = [];
      }
      s.data = hoje;
      novaMissao();
    } else {
      s.ultimoVisto = hoje;
      return false;
    }
    s.ultimoVisto = hoje;
    salvar();
    return true;
  }

  const toast = document.createElement("div");
  toast.className = "achievement-toast daily-toast";
  document.body.appendChild(toast);
  let toastTimer = null;
  function avisar(topo, texto, sub) {
    toast.innerHTML = `<small>${topo}</small>${texto}${sub ? `<small>${sub}</small>` : ""}`;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3800);
  }

  function entregarPremioDia(dia) {
    const pr = PREMIOS_DIA[dia];
    if (!pr) return null;
    try {
      if (pr.tipo === "moedas") moedas += pr.qtd;
      else if (pr.tipo === "diamantes") itens.diamante = (itens.diamante || 0) + pr.qtd;
      else if (pr.tipo === "item") itens[pr.chave] = (itens[pr.chave] || 0) + pr.qtd;
      else return null;
      try { salvarInventario(); atualizarInventario(); } catch (_) {}
      return pr;
    } catch (e) { console.error("missao diaria (premio):", e); return null; }
  }

  function concluir(mis) {
    s.feita = true;
    s.prog = mis.meta;
    if (s.dia >= DIAS) s.caixa = true;
    salvar();
    if (s.dia >= DIAS) { avisar("🎁 SEQUÊNCIA COMPLETA!", `${mis.icone} Missão do dia ${s.dia}/${DIAS} concluída`, "Abra a CAIXA DOS 7 DIAS em MISSÃO DIÁRIA"); return; }
    const pr = entregarPremioDia(s.dia);
    const proximo = PREMIOS_DIA[s.dia + 1];
    const amanha = proximo ? `Amanhã: ${proximo.icone} ${proximo.nome}` : (s.dia + 1 === DIAS ? "Amanhã: 🎁 CAIXA DOS 7 DIAS!" : `Volte amanhã para o dia ${s.dia + 1}`);
    avisar("✅ MISSÃO DIÁRIA CONCLUÍDA", pr ? `${pr.icone} Você ganhou ${pr.nome}!` : `${mis.icone} Dia ${s.dia}/${DIAS}`, amanha);
  }

  function registrar(tipo, n = 1) {
    try {
      n = Number(n);
      if (!(n > 0)) return;
      atualizarDia();
      const mis = missaoAtual();
      if (!mis || s.feita || mis.tipo !== tipo) return;
      s.prog = Math.min(mis.meta, s.prog + n);
      if (s.prog >= mis.meta) concluir(mis); else salvar();
      atualizarTudo();
    } catch (e) { console.error("missao diaria:", e); }
  }

  function registrarSequencia() {
    try {
      atualizarDia();
      s.seq++;
      const mis = missaoAtual();
      if (!mis || s.feita || mis.tipo !== "seguida") { salvar(); return; }
      s.prog = Math.min(mis.meta, s.seq);
      if (s.prog >= mis.meta) concluir(mis); else salvar();
      atualizarTudo();
    } catch (e) { console.error("missao diaria:", e); }
  }
  function quebrarSequencia() {
    try {
      s.seq = 0;
      const mis = missaoAtual();
      if (mis && !s.feita && mis.tipo === "seguida" && s.prog) { s.prog = 0; }
      salvar();
      atualizarTudo();
    } catch (_) {}
  }

  const embrulha = (nome, fn) => {
    const original = window[nome];
    if (typeof original !== "function") return;
    window[nome] = function (...a) { return fn.call(this, original, ...a); };
  };
  const emMultiplayer = () => !!document.querySelector(".game")?.classList.contains("multiplayer-active");
  const rankDe = (id) => RANK[safe(() => raridadePokemon(id), "comum")] ?? 0;

  embrulha("tratarVitoria", function (o, status) {
    let antes = null;
    try { antes = { derrotado: !!g("enemyDerrotado"), id: g("enemyId"), lvl: Number(g("enemyLevel")), plvl: Number(g("playerLevel")), equipe: !!g("teamMode"), mp: emMultiplayer() }; } catch (_) {}
    const r = o.call(this, status);
    try {
      if (antes && !antes.equipe && !antes.mp && !antes.derrotado && g("enemyDerrotado")) {
        registrar("vitoria");
        registrarSequencia();
        const dif = antes.lvl - antes.plvl;
        if (dif >= 5) registrar("acima5");
        if (dif >= 10) registrar("acima10");
        if (dif >= 15) registrar("acima15");
        const rk = rankDe(antes.id);
        if (rk === 0) registrar("comum");
        if (rk >= 1) registrar("incomum");
        if (rk >= 2) registrar("raro");
      }
    } catch (e) { console.error("missao diaria:", e); }
    return r;
  });

  embrulha("verificarJogadorDerrotado", function (o, status) {
    let caiu = false, id = null, solo = false;
    try { caiu = Number(g("playerHealth")) <= 0; id = g("playerId"); solo = !g("teamMode") && !emMultiplayer(); } catch (_) {}
    const r = o.call(this, status);
    try {
      if (caiu && solo && (g("playerId") !== id || Number(g("playerHealth")) <= 0)) quebrarSequencia();
    } catch (_) {}
    return r;
  });

  embrulha("ganharXp", function (o, ...a) {
    const antes = Number(g("playerLevel")) || 0;
    const xp = o.apply(this, a);
    try {
      registrar("xp", xp);
      const sobe = (Number(g("playerLevel")) || 0) - antes;
      if (sobe > 0) registrar("nivel", sobe);
    } catch (_) {}
    return xp;
  });
  embrulha("darUmNivel", function (o, ...a) { const r = o.apply(this, a); registrar("nivel", 1); return r; });

  embrulha("sortearDrops", function (o, ...a) { const ganho = o.apply(this, a); registrar("moedas", ganho); return ganho; });

  embrulha("registrarCaptura", function (o, id, ...a) {
    const r = o.call(this, id, ...a);
    registrar("captura");
    const rk = rankDe(id);
    if (rk >= 1) registrar("capturaInc");
    if (rk >= 2) registrar("capturaRaro");
    return r;
  });
  embrulha("registrarVenda", function (o, ...a) { const r = o.apply(this, a); registrar("venda"); return r; });

  embrulha("aplicarItem", function (o, ...a) {
    const k = g("itemSelecionado");
    const antes = k ? Number((g("itens") || {})[k] || 0) : 0;
    const r = o.apply(this, a);
    try { if (k && Number((g("itens") || {})[k] || 0) < antes) registrar("item"); } catch (_) {}
    return r;
  });
  embrulha("evoluirPokemon", async function (o, ...a) {
    const r = await o.apply(this, a);
    if (r) { registrar("evolucao"); registrar("item"); }
    return r;
  });

  embrulha("abrirCaixa", function (o, ...a) { const r = o.apply(this, a); registrar("caixa"); return r; });
  embrulha("abrirCaixaDiamante", function (o, ...a) { const r = o.apply(this, a); registrar("caixa"); return r; });

  embrulha("concederRecompensasEquipe", function (o, ...a) {
    const raid = !!(typeof RAID !== "undefined" && RAID.ativo);
    const antes = moedasAgora();
    const r = o.apply(this, a);
    if (!raid) { registrar("equipe"); registrar("moedas", moedasAgora() - antes); }
    return r;
  });

  embrulha("resolverTurnoInimigo", function (o, ...a) { if (!emMultiplayer()) registrar("ataque"); return o.apply(this, a); });

  window.missaoRegistrar = registrar;

  function sortearPonderado(lista, pesoDe) {
    const total = lista.reduce((t, x) => t + pesoDe(x), 0);
    let r = Math.random() * total;
    for (const x of lista) { r -= pesoDe(x); if (r < 0) return x; }
    return lista[lista.length - 1];
  }
  const inteiroEntre = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  function entregarPokemon(raridade, shiny) {
    const sorteia = () => { const id = sortearPorRaridade({ [raridade]: 1 }); return shiny ? chaveShiny(id) : id; };
    let alvo = sorteia();
    for (let t = 0; t < 300 && copiasDe(alvo) >= MAX_COPIAS; t++) alvo = sorteia();
    if (copiasDe(alvo) >= MAX_COPIAS) return null;
    const chave = chaveLivreParaCopia(alvo);
    if (chave === null || chave === undefined) return null;
    const level = sortearNivelCaixa(raridade);
    const vida = calcularVidaMaxima(chave, level);
    const energia = energiaDoNivel(level);
    inventario.push(chave);
    if (typeof habilidadeInicial === "function") habilidadeInicial(chave);
    pokemonLevels[chave] = level;
    pokemonStats[chave] = { health: vida, maxHealth: vida, energy: energia, maxEnergy: energia, level, xp: 0 };
    localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
    localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
    const nome = pegarPokemon(chave).replace(/-/g, " ");
    return `${shiny ? "✨ SHINY " : ""}${nome} (${RARIDADES[raridade].nome}) - Nível ${level}!`;
  }

  function darPremio(acc) {
    const premio = sortearPonderado(CAIXA_DIARIA, (x) => x.peso);
    if (premio.tipo === "moedas") { const n = inteiroEntre(premio.min, premio.max); moedas += n; acc.moedas += n; return; }
    if (premio.tipo === "diamantes") { const n = inteiroEntre(premio.min, premio.max); itens.diamante = (itens.diamante || 0) + n; acc.diamantes += n; return; }
    if (premio.tipo === "doce") { itens.balaRara = (itens.balaRara || 0) + premio.qtd; acc.doces += premio.qtd; return; }
    if (premio.tipo === "ponto") { itens.pontoUp = (itens.pontoUp || 0) + premio.qtd; acc.pontos += premio.qtd; return; }
    if (premio.tipo === "amuleto") { itens.amuletoEvolucao = (itens.amuletoEvolucao || 0) + 1; acc.amuletos++; return; }
    if (premio.tipo === "pedra") {
      const k = CHAVES_PEDRAS[Math.floor(Math.random() * CHAVES_PEDRAS.length)];
      itens[k] = (itens[k] || 0) + 1;
      const nome = `${PEDRAS[k].icone} ${PEDRAS[k].nome}`;
      acc.pedras[nome] = (acc.pedras[nome] || 0) + 1;
      return;
    }
    let raridade = premio.raridade, shiny = false;
    if (premio.tipo === "shiny") { shiny = true; raridade = sortearPonderado(Object.keys(PESOS_SHINY), (k) => PESOS_SHINY[k]); }
    const texto = entregarPokemon(raridade, shiny);
    if (texto) acc.pokemons.push(`${RARIDADES[raridade].icone} ${texto}`);
    else { moedas += MOEDAS_SE_LOTADO; acc.moedas += MOEDAS_SE_LOTADO; }
  }

  function premiarCaixa() {
    const acc = { moedas: 0, diamantes: 0, doces: 0, pontos: 0, amuletos: 0, pedras: {}, pokemons: [] };
    for (let i = 0; i < ITENS_CAIXA; i++) darPremio(acc);
    const fmt = (n) => (typeof fmtNum === "function" ? fmtNum(n) : String(n));
    const linhas = [];
    acc.pokemons.forEach((x) => linhas.push(x));
    if (acc.amuletos) linhas.push(`🔮 ${acc.amuletos}x Amuleto de evolução`);
    Object.entries(acc.pedras).forEach(([nome, q]) => linhas.push(`${q}x ${nome}`));
    if (acc.pontos) linhas.push(`🥏 ${acc.pontos}x Ponto (+1 ponto de UP)`);
    if (acc.doces) linhas.push(`🍬 ${acc.doces}x Bala Rara Suprema (doce)`);
    if (acc.diamantes) linhas.push(`💠 ${fmt(acc.diamantes)} diamantes`);
    if (acc.moedas) linhas.push(`🪙 ${fmt(acc.moedas)} moedas`);
    return linhas.join("\n");
  }

  function abrirCaixaDiaria() {
    atualizarDia();
    if (!s.caixa) return;
    s.caixa = false;
    s.ciclos = (Number(s.ciclos) || 0) + 1;
    salvar();
    let texto;
    try { texto = premiarCaixa(); } catch (e) { console.error(e); texto = "Algo deu errado ao abrir a caixa."; s.caixa = true; salvar(); }
    try { salvarInventario(); atualizarInventario(); } catch (_) {}
    if (typeof mostrarResultadoCaixa === "function") mostrarResultadoCaixa("🎁 CAIXA DOS 7 DIAS", `Você ganhou ${ITENS_CAIXA} prêmios:\n${texto}`);
    atualizarTudo();
  }

  const $ = (id) => document.getElementById(id);
  const painel = $("dailyPanel"), corpo = $("dailyBody"), botaoMenu = $("dailyButton");
  const fmtN = (n) => Number(n).toLocaleString("pt-BR");

  function tempoAteMeiaNoite() {
    const f = new Date(); f.setHours(24, 0, 0, 0);
    const seg = Math.max(0, Math.floor((f - Date.now()) / 1000));
    return `${pad(Math.floor(seg / 3600))}:${pad(Math.floor(seg % 3600 / 60))}:${pad(seg % 60)}`;
  }

  function chancesHtml() {
    const total = CAIXA_DIARIA.reduce((t, x) => t + x.peso, 0);
    const pct = (p) => (Math.round(p / total * 1000) / 10).toString().replace(".", ",") + "%";
    return CAIXA_DIARIA.map((x) => `<li><span>${x.icone} ${x.nome}</span><b>${pct(x.peso)}</b></li>`).join("");
  }

  function renderizar() {
    if (!corpo) return;
    const mis = missaoAtual();
    if (!mis) return;
    const dias = Array.from({ length: DIAS }, (_, i) => {
      const n = i + 1;
      const feito = n < s.dia || (n === s.dia && s.feita);
      const hojeEh = n === s.dia && !s.feita;
      const conteudo = feito ? "✓" : (n === DIAS ? "🎁" : n);
      const pr = PREMIOS_DIA[n];
      const premioTxt = pr ? `<span class="daily-prize" title="${pr.nome}">${pr.icone}<em>${pr.qtd > 1 && pr.tipo !== "item" ? fmtN(pr.qtd) : "×" + pr.qtd}</em></span>` : "";
      return `<div class="daily-day${feito ? " done" : ""}${hojeEh ? " today" : ""}${n === DIAS ? " last" : ""}"><b>${conteudo}</b><small>Dia ${n}</small>${premioTxt}</div>`;
    }).join("");
    const pct = Math.floor(Math.min(1, s.prog / mis.meta) * 100);
    let status;
    const prHoje = PREMIOS_DIA[s.dia], prAmanha = PREMIOS_DIA[s.dia + 1];
    if (!s.feita) status = `${prHoje ? `Prêmio de hoje: <b>${prHoje.icone} ${prHoje.nome}</b><br>` : ""}⏳ Conclua hoje ou a sequência volta para o DIA 1.<br>Termina em <b id="dailyClock">${tempoAteMeiaNoite()}</b>`;
    else if (s.dia < DIAS) status = `✅ Missão de hoje concluída${prHoje ? ` — você ganhou ${prHoje.icone} ${prHoje.nome}` : ""}!<br>Volte amanhã para o DIA ${s.dia + 1}: <b>${prAmanha ? `${prAmanha.icone} ${prAmanha.nome}` : "🎁 CAIXA DOS 7 DIAS"}</b>.<br><small>Faltou um dia? A sequência volta para o DIA 1.</small>`;
    else status = s.caixa ? "🏆 Sequência completa! Sua caixa está pronta." : "🏆 Sequência completa! Amanhã começa uma nova, no DIA 1.";
    const caixaPronta = s.caixa;
    corpo.innerHTML = `
      <div class="daily-days">${dias}</div>
      <div class="daily-card${s.feita ? " done" : ""}">
        <div class="daily-icon">${mis.icone}</div>
        <div class="daily-info">
          <span class="daily-tag">MISSÃO DO DIA ${s.dia}/${DIAS}</span>
          <span class="daily-name">${mis.desc}</span>
          <div class="daily-bar"><i style="width:${pct}%"></i></div>
          <span class="daily-count">${s.feita ? "✔ Concluída" : `${fmtN(s.prog)}/${fmtN(mis.meta)}`}</span>
        </div>
      </div>
      <div class="daily-status">${status}</div>
      <div class="daily-chest${caixaPronta ? " ready" : ""}">
        <div class="daily-chest-title">🎁 CAIXA DOS 7 DIAS</div>
        <div class="daily-chest-sub">${caixaPronta ? "Pronta para abrir!" : `Conclua os ${DIAS} dias seguidos e ganhe ${ITENS_CAIXA} prêmios!`}</div>
        <button id="dailyOpenChest" type="button"${caixaPronta ? "" : " disabled"}>${caixaPronta ? "ABRIR CAIXA" : "🔒 BLOQUEADA"}</button>
        <div class="daily-chest-sub">Chance de cada um dos ${ITENS_CAIXA} prêmios:</div><ul class="daily-odds">${chancesHtml()}</ul>
      </div>`;
    const abrir = $("dailyOpenChest");
    if (abrir) abrir.addEventListener("click", abrirCaixaDiaria);
  }

  function atualizarBotao() {
    if (!botaoMenu) return;
    const mis = missaoAtual();
    botaoMenu.textContent = `MISSÃO DIÁRIA · ${s.dia}/${DIAS}${s.caixa ? " 🎁" : s.feita ? " ✅" : ""}`;
    botaoMenu.classList.toggle("daily-alert", !!s.caixa || (!!mis && !s.feita));
    $("extrasButton")?.classList.toggle("daily-alert", !!s.caixa || (!!mis && !s.feita));
    botaoMenu.style.setProperty("--p", `${Math.min(100, Math.round((s.dia / DIAS) * 100))}%`);
  }
  function atualizarTudo() {
    atualizarBotao();
    if (painel?.classList.contains("open")) renderizar();
  }

  if (botaoMenu && painel) {
    botaoMenu.addEventListener("click", () => {
      $("exitMenu")?.classList.remove("open");
      $("extrasMenu")?.classList.remove("open");
      atualizarDia();
      renderizar();
      painel.classList.add("open");
    });
    $("closeDaily")?.addEventListener("click", () => painel.classList.remove("open"));
  }

  setInterval(() => {
    const virou = atualizarDia();
    if (virou) { atualizarTudo(); return; }
    const relogio = $("dailyClock");
    if (relogio && painel?.classList.contains("open")) relogio.textContent = tempoAteMeiaNoite();
  }, 1000);

  atualizarDia();
  atualizarBotao();

  window.missaoDiaria = { estado: () => s, missoes: MISSOES, registrar, atualizarDia, abrirCaixa: abrirCaixaDiaria, premiarCaixa, ITENS_CAIXA, PREMIOS_DIA };
})();

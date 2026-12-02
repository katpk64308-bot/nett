(() => {
  "use strict";

  const HUNTER_CONFIG = {
    horasPorRodada: 2,
    quantidade: 3,
    // chance de o alvo aparecer a cada inimigo novo, quando o Pokémon em campo é o da caçada (antes: 25% para todos)
    chanceComEquipado: { normal: 0.10, shiny: 0.04, mega: 0.02 },
    chanceDeAparecer: 0,
    chanceDoJogadorTer: 0.6,
    variantes: { normal: 70, shiny: 22, mega: 8 },
    dificuldades: {
      1: { nome: "Fácil",   estrelas: "⭐",       peso: 45, nivelMin: 0,  nivelMax: 3,  mult: 1 },
      2: { nome: "Médio",   estrelas: "⭐⭐",     peso: 35, nivelMin: 4,  nivelMax: 10, mult: 1.8 },
      3: { nome: "Difícil", estrelas: "⭐⭐⭐",   peso: 20, nivelMin: 11, nivelMax: 20, mult: 3 }
    },
    // Dificuldade pela variante: normal = Fácil, shiny = Médio, mega = Difícil
    difDaVariante: { normal: 1, shiny: 2, mega: 3 },
    // Pontos por variante e raridade do Pokémon procurado: [comum, incomum, raro, lendário, mítico]
    pontosTabela: { normal: [1, 2, 2, 3, 3], shiny: [6, 8, 8, 10, 10], mega: [12, 14, 14, 16, 16] },
    estrelasRaridade: [1, 2, 2, 3, 3],
    // Análise da dificuldade real (soma de "perigo"): < limiteMedio = ⭐ Fácil · < limiteDificil = ⭐⭐ Médio · resto = ⭐⭐⭐ Difícil
    analise: { mega: 4, shiny: 1.5, defesa: 20, imune: 2, resiste: 1.5, vantagem: 1, eleVantagem: 1, eleVantagem2: 2, forcaGrande: 1, forcaMedia: 0.5, limiteMedio: 1.5, limiteDificil: 3.5 },
    pontosPorEstrelaExtra: 2,
    // ao sortear, evita caçada Difícil que não seja Mega e garante pelo menos 1 Fácil entre as 3
    chanceRecusarDificil: 0.7,
    moedasPorPonto: 40000,
    diamantesPorPonto: 6,
    custoAtualizar: 50,
    pontosPorItemEvolucao: 2,
    pontosPorBalaRara: 3,
    pontosPorPontoUp: 4,
    rank: { pesos: { 1: 1, 2: 3, 3: 6 }, diasSemPerder: 2, perdaPorDia: 3 },
    vidaMega: 3.6 // 3 +20%
  };

  const CHAVE = "hunterCacas";
  const MS_RODADA = HUNTER_CONFIG.horasPorRodada * 3600000;
  const RAR_ORDEM = ["comum", "incomum", "raro", "lendario", "mitico"];
  const safe = (f, p) => { try { return f(); } catch (_) { return p; } };
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const fmtN = (n) => Number(n).toLocaleString("pt-BR");
  const nome = (k) => safe(() => pegarPokemon(k).replace(/-/g, " "), "?");
  const nivelDe = (k) => Number(safe(() => pokemonStats[k]?.level || pokemonLevels[k], 1)) || 1;
  const sorteio = (lista) => lista[Math.floor(Math.random() * lista.length)];
  // Sorteio equilibrado por região: primeiro escolhe uma região (entre as que têm candidatos), depois a espécie dentro dela
  const sorteioPorRegiao = (lista) => {
    const R = window.REGIOES_JOGO;
    if (!R || !lista.length) return sorteio(lista);
    const grupos = R.map((r) => lista.filter((e) => r.ids.includes(e))).filter((g) => g.length);
    return grupos.length ? sorteio(sorteio(grupos)) : sorteio(lista);
  };
  const especieDeRegiaoAleatoria = () => {
    const R = window.REGIOES_JOGO;
    if (!R || typeof sortearPonderado !== "function") return especieDe(sortearRaro());
    const ids = sorteio(R).ids.filter((n) => POKEMONS_POR_ID[n] && n !== 493);
    return ids.length ? especieDe(sortearPonderado(ids, true)) : especieDe(sortearRaro());
  };
  const inteiroEntre = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function ponderado(obj, pesoDe = (v) => v) {
    const ks = Object.keys(obj);
    let r = Math.random() * ks.reduce((t, k) => t + pesoDe(obj[k]), 0);
    for (const k of ks) { r -= pesoDe(obj[k]); if (r < 0) return k; }
    return ks[ks.length - 1];
  }

  let s = { slot: 0, cacas: [], seq: 0, ativa: null, rank: { base: 0, ultima: 0 } };
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE) || "null");
    if (salvo && typeof salvo === "object") s = { ...s, ...salvo };
  } catch (_) {}
  if (!Array.isArray(s.cacas)) s.cacas = [];
  if (!s.rank || typeof s.rank !== "object") s.rank = { base: 0, ultima: 0 };
  const ativaCaca = () => s.cacas.find((c) => c.id === s.ativa && !c.feita) || null;
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(s)); } catch (_) {} };

  let spawnada = null;
  let atacantes = new Set();
  let ultimaVida = null;
  let forcar = null;

  const todasEspecies = () => { const l = []; for (let n = 1; n <= 1025; n++) if (n !== 493 && POKEMONS_POR_ID[n]) l.push(n); return l; };
  function melhorCopia(esp) {
    const inv = safe(() => inventario, []).filter((k) => especieDe(k) === esp);
    if (!inv.length) return null;
    const vivos = inv.filter((k) => !(Number(safe(() => pokemonStats[k]?.health, 1)) <= 0));
    return (vivos.length ? vivos : inv).sort((x, y) => nivelDe(y) - nivelDe(x))[0];
  }

  // maior level entre as cópias do Pokémon da caçada que o jogador tem (é o Pokémon que ele tem que usar)
  function nivelBaseCaca(esp) {
    const lv = safe(() => inventario, []).filter((k) => especieDe(k) === esp).map(nivelDe);
    return lv.length ? Math.max(...lv) : 0;
  }

  function gerarCaca(usadosReq, usadasEsp) {
    const minhas = [...new Set(safe(() => inventario, []).map(especieDe))].filter((e) => !usadosReq.includes(e));
    let reqEsp;
    if (minhas.length && Math.random() < HUNTER_CONFIG.chanceDoJogadorTer) reqEsp = sorteioPorRegiao(minhas);
    else {
      const todas = todasEspecies().filter((e) => !usadosReq.includes(e));
      reqEsp = sorteioPorRegiao(todas.length ? todas : todasEspecies());
    }
    if (!reqEsp || !safe(() => POKEMONS_POR_ID[reqEsp], null)) return null;

    let variante = ponderado(HUNTER_CONFIG.variantes);
    let especie = null;
    if (variante === "mega") {
      const lista = Object.keys(MEGA_FORMAS).map(Number).filter((n) => POKEMONS_POR_ID[n] && n !== reqEsp && !usadasEsp.includes(n));
      if (lista.length) especie = sorteio(lista); else variante = "normal";
    }
    if (especie === null) {
      for (let t = 0; t < 40; t++) {
        const e = especieDeRegiaoAleatoria();
        if (e !== reqEsp && !usadasEsp.includes(e)) { especie = e; break; }
      }
      if (especie === null) especie = especieDe(sortearRaro());
    }
    const dif = HUNTER_CONFIG.difDaVariante[variante] || 1;
    return {
      id: `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
      reqEsp, especie, variante, dif,
      raridade: safe(() => raridadePokemon(especie), "comum"),
      feita: false
    };
  }

  const idxRar = (c) => Math.max(0, RAR_ORDEM.indexOf(c.raridade));
  // Faixa de níveis acima do seu Pokémon: continua pela variante (normal / shiny / mega)
  const difVariante = (c) => HUNTER_CONFIG.difDaVariante[c.variante] || 1;
  const nivelCfgDe = (c) => HUNTER_CONFIG.dificuldades[difVariante(c)];

  // Dificuldade REAL do confronto (é ela que vira as ⭐ e o nome Fácil/Médio/Difícil do cartão):
  // variante + raridade (defesa) + tipos (quem tem vantagem) + força base. Mega é sempre ⭐⭐⭐.
  const TIPOS_SEGUROS = (k) => safe(() => tiposPokemon(k), ["normal"]);
  function analisar(c) {
    const D = HUNTER_CONFIG.analise;
    let p = 0; const m = [];
    if (c.variante === "mega") { p += D.mega; m.push("⚡ Mega"); }
    else if (c.variante === "shiny") { p += D.shiny; m.push("✨ Shiny é mais forte"); }
    const def = Number(safe(() => defesaEspecial(c.especie), 0)) || 0;
    if (def > 0) { p += def * D.defesa; if (def >= 0.06) m.push("🛡️ Defesa alta (raridade)"); }
    const eT = TIPOS_SEGUROS(c.especie), rT = TIPOS_SEGUROS(c.reqEsp);
    const mult = (atq, alvo) => Number(safe(() => multiplicadorTipo(atq, alvo), 1));
    const meuMelhor = Math.max(...rT.map((a) => mult(a, eT)));
    const eleMelhor = Math.max(...eT.map((a) => mult(a, rT)));
    if (meuMelhor === 0) { p += D.imune; m.push("🚫 Seu tipo não afeta o alvo"); }
    else if (meuMelhor < 1) { p += D.resiste; m.push("🔻 Alvo resiste ao seu tipo"); }
    else if (meuMelhor >= 2) { p -= D.vantagem; m.push("✅ Você tem vantagem de tipo"); }
    if (eleMelhor >= 4) { p += D.eleVantagem2; m.push("⚠️ Alvo tem vantagem dupla de tipo"); }
    else if (eleMelhor >= 2) { p += D.eleVantagem; m.push("⚠️ Alvo tem vantagem de tipo"); }
    const fa = Number(safe(() => pegarForcaBase(c.especie), 0)), fr = Number(safe(() => pegarForcaBase(c.reqEsp), 0));
    if (fa - fr >= 60) { p += D.forcaGrande; m.push("💪 Alvo bem mais forte que o seu"); }
    else if (fa - fr >= 30) { p += D.forcaMedia; }
    else if (fr - fa >= 40) { p -= D.forcaMedia; }
    let dif = p < D.limiteMedio ? 1 : p < D.limiteDificil ? 2 : 3;
    dif = Math.max(dif, c.variante === "mega" ? 3 : c.variante === "shiny" ? 2 : 1);
    return { dif, motivos: m, p: Math.round(p * 10) / 10 };
  }
  // guarda a análise na caçada (fica estável; caçadas antigas são analisadas na primeira vez que aparecem)
  function infoDe(c) {
    if (c.an && Number.isFinite(c.an.dif)) return c.an;
    let r;
    try { r = analisar(c); } catch (_) { r = { dif: difVariante(c), motivos: [], p: 0 }; }
    // só guarda quando os tipos dos dois já carregaram (senão recalcula na próxima vez)
    if (safe(() => !!(TIPOS_POKEMON[c.especie] && TIPOS_POKEMON[c.reqEsp]), false)) c.an = r;
    return r;
  }
  const difDe = (c) => infoDe(c).dif;
  const estrelasDe = (c) => "⭐".repeat(difDe(c));
  function pontosDe(c) {
    const tab = HUNTER_CONFIG.pontosTabela[c.variante] || HUNTER_CONFIG.pontosTabela.normal;
    const base = tab[idxRar(c)] || tab[0];
    // confronto mais difícil que o normal da variante rende mais pontos
    return base + Math.max(0, difDe(c) - difVariante(c)) * HUNTER_CONFIG.pontosPorEstrelaExtra;
  }
  // 1º lugar no ranking: todas as recompensas (menos os pontos do rank) valem 2x
  const DOBRO_1_LUGAR = 2;
  function recompensaDe(c) {
    const p = pontosDe(c);
    const r = {
      pontos: p,
      moedas: Math.round(p * HUNTER_CONFIG.moedasPorPonto),
      diamantes: Math.max(1, Math.round(p * HUNTER_CONFIG.diamantesPorPonto)),
      evolucao: Math.min(8, Math.floor(p / HUNTER_CONFIG.pontosPorItemEvolucao)),
      balas: Math.min(8, Math.floor(p / HUNTER_CONFIG.pontosPorBalaRara)),
      pontosUp: Math.min(5, Math.floor(p / HUNTER_CONFIG.pontosPorPontoUp))
    };
    if (window.hunterEhPrimeiro) { ["moedas", "diamantes", "evolucao", "balas", "pontosUp"].forEach((k) => { r[k] *= DOBRO_1_LUGAR; }); r.dobro = true; }
    return r;
  }
  function chipsRecompensa(c, r = recompensaDe(c)) {
    const l = [`🪙 ${fmtN(r.moedas)}`, `💠 ${r.diamantes}`];
    if (r.evolucao) l.push(`🔮 ${r.evolucao}`);
    if (r.balas) l.push(`🍬 ${r.balas}`);
    if (r.pontosUp) l.push(`🥏 ${r.pontosUp}`);
    if (r.dobro) l.push("👑 2x (1º lugar)");
    return l;
  }
  const textoRecompensa = (c, r) => chipsRecompensa(c, r).join(" · ");

  function sortearCacas() {
    const novas = [], reqs = [], esps = [], N = HUNTER_CONFIG.quantidade;
    for (let i = 0; i < N; i++) {
      let c = null;
      for (let t = 0; t < 25; t++) {
        const x = gerarCaca(reqs, esps);
        if (!x) continue;
        c = x;
        const dif = difDe(x);
        const ultima = i === N - 1 && !novas.some((n) => difDe(n) === 1);
        if (ultima) { if (dif === 1) break; continue; }                       // garante pelo menos 1 caçada Fácil
        if (dif === 3 && x.variante !== "mega" && Math.random() < HUNTER_CONFIG.chanceRecusarDificil) continue; // Difícil que não é Mega é raro
        break;
      }
      if (!c) break;
      novas.push(c); reqs.push(c.reqEsp); esps.push(c.especie);
    }
    return novas;
  }

  function atualizarPago() {
    const custo = HUNTER_CONFIG.custoAtualizar;
    if ((Number(safe(() => itens.diamante, 0)) || 0) < custo) { avisar("🎯 HUNTER", `Você precisa de ${custo} 💠 para atualizar.`, ""); return; }
    const confirmar = typeof window.jogoConfirmar === "function" ? window.jogoConfirmar(`Gastar ${custo} diamantes para sortear 3 caçadas novas?`) : Promise.resolve(true);
    confirmar.then((ok) => {
      if (!ok) return;
      if ((Number(safe(() => itens.diamante, 0)) || 0) < custo) return;
      const novas = sortearCacas();
      if (!novas.length) { avisar("🎯 HUNTER", "Não foi possível sortear agora. Nada foi cobrado.", ""); return; }
      itens.diamante -= custo;
      s.cacas = novas; s.ativa = null; spawnada = null;
      salvar();
      safe(() => { salvarInventario(); atualizarInventario(); });
      renderizar(); atualizarBotao(); atualizarBadge();
      avisar("🎯 HUNTER", "Caçadas atualizadas!", `-${custo} 💠`);
    });
  }

  function atualizar() {
    const slot = Math.floor(Date.now() / MS_RODADA);
    if (s.slot && slot < s.slot) return false;
    let mudou = false;
    const quebrada = (c) => !c || !c.reqEsp || !c.especie || !safe(() => POKEMONS_POR_ID[c.reqEsp], null) || !safe(() => POKEMONS_POR_ID[c.especie], null);
    if (s.slot === slot && !s.cacas.some((c) => c.feita) && s.cacas.some(quebrada)) s.slot = 0;
    if (s.slot !== slot) {
      const novas = sortearCacas();
      if (!novas.length) return false;
      s.slot = slot; s.cacas = novas; s.ativa = null; mudou = true;
    }
    if (mudou) salvar();
    return mudou;
  }


  const DIA_MS = 86400000;
  const agoraRank = () => Number(safe(() => window.hunterRankAgora(), 0)) || Date.now();
  function rankPerda(r, t) {
    if (!r || !r.ultima) return 0;
    const dias = Math.floor((t - r.ultima) / DIA_MS);
    const R = HUNTER_CONFIG.rank;
    if (dias < R.diasSemPerder) return 0;
    const n = dias - R.diasSemPerder + 1; // dia 1 de perda: -3, dia 2: -6, dia 3: -9... (somando 3, 9, 18, 30...)
    return R.perdaPorDia * n * (n + 1) / 2;
  }
  const rankEfetivo = (r, t) => Math.max(0, (Number(r?.base) || 0) - rankPerda(r, t));
  // ===== Ranking SEMANAL: zera todo domingo 23:59 (horário de Brasília), contado pelo relógio do SERVIDOR (Firebase) =====
  // Sem sincronizar com o servidor não troca de semana: mexer na hora do aparelho não adianta nada.
  const semanaAtualRank = () => { const w = safe(() => window.hunterRankSemana(), null); return Number.isFinite(w) ? w : null; };
  function rankAjustarSemana() {
    const w = semanaAtualRank();
    if (w === null) return false;
    const atual = s.rank.semana;
    if (atual === w || (Number.isFinite(atual) && atual > w)) return false;
    s.rank = { base: 0, ultima: 0, semana: w }; // semana nova (ou 1ª vez com o ranking semanal): pontos zerados
    salvar();
    safe(() => window.hunterRankPublicar && window.hunterRankPublicar(true));
    return true;
  }
  function rankSomar(c) {
    rankAjustarSemana();
    const t = agoraRank();
    const peso = pontosDe(c);
    s.rank = { base: rankEfetivo(s.rank, t) + peso, ultima: t, semana: s.rank.semana };
    salvar();
    safe(() => window.hunterRankPublicar && window.hunterRankPublicar(true));
  }

  const toast = document.createElement("div");
  toast.className = "achievement-toast daily-toast";
  document.body.appendChild(toast);
  let toastTimer = null;
  function avisar(topo, texto, sub) {
    toast.innerHTML = `<small>${topo}</small>${texto}${sub ? `<small>${sub}</small>` : ""}`;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 5200);
  }

  function entregar(c) {
    const r = recompensaDe(c);
    moedas += r.moedas;
    itens.diamante = (itens.diamante || 0) + r.diamantes;
    if (r.balas) itens.balaRara = (itens.balaRara || 0) + r.balas;
    if (r.pontosUp) itens.pontoUp = (itens.pontoUp || 0) + r.pontosUp;
    for (let i = 0; i < r.evolucao; i++) {
      const k = Math.random() < 0.5 ? "amuletoEvolucao" : sorteio(CHAVES_PEDRAS);
      itens[k] = (itens[k] || 0) + 1;
    }
    safe(() => { salvarInventario(); atualizarInventario(); });
    return r;
  }

  async function concluir(c) {
    c.feita = true;
    if (s.ativa === c.id) s.ativa = null;
    salvar();
    // confere se está em 1º lugar ANTES de somar os pontos desta caçada (cache de até 60 s; senão consulta o ranking, no máx. 1,5 s)
    try {
      if (window.hunterRankPrimeiro && Date.now() - (window.hunterPrimeiroEm || 0) > 60000) {
        await Promise.race([window.hunterRankPrimeiro(), new Promise((res) => setTimeout(res, 1500))]);
      }
    } catch (_) {}
    safe(() => rankSomar(c));
    safe(() => { registrarEvento(c.variante === "shiny" ? "huntersShiny" : c.variante === "mega" ? "huntersMega" : "hunters_normal"); registrarEvento("hunters"); });
    let r = null;
    try { r = entregar(c); } catch (e) { console.error("hunter (recompensa):", e); }
    const st = $("statusText");
    const txt = r ? textoRecompensa(c, r) : "";
    if (st && r) st.textContent += ` 🎯 HUNTER CONCLUÍDO! ${txt}`;
    avisar("🎯 HUNTER CONCLUÍDO", `${nome(c.especie)} derrotado!`, txt);
    atualizarBadge();
    atualizarBotao();
    if ($("hunterPanel")?.classList.contains("open")) renderizar();
  }

  const badge = document.createElement("div");
  badge.className = "hunter-badge";
  document.body.appendChild(badge);

  const emMultiplayer = () => !!document.querySelector(".game")?.classList.contains("multiplayer-active");
  const modoSolo = () => !safe(() => teamMode, false) && !safe(() => RAID.ativo, false) && !(window.RD && window.RD.ativo) && !emMultiplayer();
  const chaveAlvo = (c) => (c.variante === "shiny" ? chaveShiny(c.especie) : c.especie);
  const destravada = (c) => !c.feita && melhorCopia(c.reqEsp) !== null;

  function caçadaDoInimigo() {
    const e = safe(() => enemyId, null);
    if (e === null) return null;
    // forma do inimigo: Mega e G-Max são diferentes (a caçada de Mega só conta Mega, a de G-Max só G-Max)
    const forma = window.megaInimigoAtivo ? (window.megaInimigoTipo === "gmax" ? "gmax" : "mega") : null;
    const shiny = safe(() => ehShiny(e), false);
    return s.cacas.find((c) => !c.feita && c.especie === especieDe(e) && (c.variante === "mega" || c.variante === "gmax" ? forma === c.variante : c.variante === "shiny" ? (shiny && !forma) : (!shiny && !forma))) || null;
  }

  function caçadaParecida() {
    const e = safe(() => enemyId, null);
    if (e === null || caçadaDoInimigo()) return null;
    const a = ativaCaca();
    return a && a.especie === especieDe(e) ? a : null;
  }
  const nomeVariante = (c) => (c.variante === "shiny" ? "SHINY ✨" : c.variante === "mega" ? "MEGA ⚡" : "NORMAL");

  function atualizarBadge() {
    const par = modoSolo() ? caçadaParecida() : null;
    if (par) {
      badge.textContent = `🎯 HUNTER · este ${nome(par.especie)} NÃO é o da caçada (pede ${nomeVariante(par)})`;
      badge.classList.remove("ok"); badge.classList.add("show");
      return;
    }
    const c = modoSolo() ? caçadaDoInimigo() : null;
    if (!c || c.id !== s.ativa) { badge.classList.remove("show"); return; }
    const errou = [...atacantes].some((e) => e !== c.reqEsp);
    const certo = !errou && especieDe(safe(() => playerId, 0)) === c.reqEsp;
    badge.textContent = errou ? `🎯 HUNTER · não vale nesta luta (atacou com outro). Procure o alvo de novo com ${nome(c.reqEsp)}` : certo ? "🎯 HUNTER · alvo na tela, vale!" : `🎯 HUNTER · alvo na tela! use ${nome(c.reqEsp)} do início ao fim`;
    badge.classList.toggle("ok", certo);
    badge.classList.add("show");
  }

  function sortearAparicao() {
    if (!modoSolo()) return null;
    atualizar();
    const eq = especieDe(safe(() => playerId, 0));
    const lista = s.cacas.filter((c) => destravada(c) && c.reqEsp === eq).sort(() => Math.random() - 0.5);
    const ch = HUNTER_CONFIG.chanceComEquipado;
    const chanceDe = (c) => (typeof ch === "object" ? Number(ch[c.variante] ?? ch.normal) || 0 : Number(ch) || 0);
    return lista.find((c) => Math.random() < chanceDe(c)) || null;
  }

  const _prepararVidaHunter = prepararVida;
  prepararVida = function () {
    _prepararVidaHunter.apply(this, arguments);
    if (!forcar) return;
    const c = forcar; forcar = null;
    const base = melhorCopia(c.reqEsp);
    if (base === null) return;
    const d = nivelCfgDe(c);
    enemyId = chaveAlvo(c);
    enemyLevel = Math.max(1, Math.min(NIVEL_MAXIMO, (nivelBaseCaca(c.reqEsp) || nivelDe(base)) + inteiroEntre(d.nivelMin, d.nivelMax)));
    enemyMaxHealth = Math.round(calcularVidaInimigo(enemyId, enemyLevel) * (c.variante === "mega" ? HUNTER_CONFIG.vidaMega : 1));
    enemyHealth = enemyMaxHealth;
    enemyMaxEnergy = sortearEnergia(enemyLevel);
    enemyEnergy = enemyMaxEnergy;
    window.megaInimigoAtivo = c.variante === "mega";
    window.megaInimigoDerrotas = 0;
    spawnada = c;
  };

  // Caçada equipada e o alvo apareceu no modo normal: o level do inimigo segue o Pokémon da caçada de maior level (e não o que está em campo)
  function ajustarNivelCaca() {
    if (spawnada || !modoSolo()) return null;
    const c = caçadaDoInimigo();
    if (!c || c.id !== s.ativa) return null;
    const base = nivelBaseCaca(c.reqEsp);
    if (!base) return null;
    const d = nivelCfgDe(c);
    const mult = enemyMaxHealth / Math.max(1, calcularVidaInimigo(enemyId, enemyLevel)); // mantém o multiplicador de vida (ex.: Mega)
    enemyLevel = Math.max(1, Math.min(NIVEL_MAXIMO, base + inteiroEntre(d.nivelMin, d.nivelMax)));
    enemyMaxHealth = Math.round(calcularVidaInimigo(enemyId, enemyLevel) * mult);
    enemyHealth = enemyMaxHealth;
    enemyMaxEnergy = sortearEnergia(enemyLevel);
    enemyEnergy = enemyMaxEnergy;
    safe(() => window.inimigoReaplicarStatus && window.inimigoReaplicarStatus()); // mantém os status do inimigo (Vida/Energia/Dano/Esquiva/Precisão)
    safe(atualizarVida);
    return { c, base };
  }

  const _novoInimigoNormalHunter = novoInimigoNormal;
  novoInimigoNormal = function () {
    spawnada = null;
    atacantes = new Set(); ultimaVida = null;
    forcar = sortearAparicao();
    let r;
    try { r = _novoInimigoNormalHunter.apply(this, arguments); } finally { forcar = null; }
    let ajuste = null;
    try { ajuste = ajustarNivelCaca(); } catch (e) { console.error("hunter:", e); }
    ultimaVida = safe(() => enemyHealth, null);
    try {
      if (ajuste) {
        const st = $("statusText");
        if (st) st.textContent = `🎯 HUNTER: alvo na tela! Nv ${enemyLevel} (segue o seu ${nome(ajuste.c.reqEsp)} de maior level, Nv ${ajuste.base}). Use ${nome(ajuste.c.reqEsp)} do início ao fim.`;
      }
      if (spawnada) {
        const st = $("statusText");
        if (st) st.textContent = `🎯 HUNTER: um ${nome(spawnada.especie)}${spawnada.variante === "shiny" ? " ✨ SHINY" : spawnada.variante === "mega" ? " ⚡ MEGA" : ""} apareceu! (Nv ${enemyLevel}) Ataque só com ${nome(spawnada.reqEsp)}, do início ao fim, para valer a caçada.`;
      }
      atualizarBadge();
    } catch (e) { console.error("hunter:", e); }
    return r;
  };

  const embrulha = (nomeFn, fn) => {
    const original = window[nomeFn];
    if (typeof original !== "function") return;
    window[nomeFn] = function (...a) { return fn.call(this, original, ...a); };
  };

  function registrarDano() {
    const h = safe(() => enemyHealth, null);
    if (h === null) return;
    if (ultimaVida !== null && h < ultimaVida && modoSolo()) {
      const e = especieDe(safe(() => playerId, 0));
      if (!atacantes.has(e)) { atacantes.add(e); safe(atualizarBadge); }
    }
    ultimaVida = h;
  }
  embrulha("atualizarVida", function (o, ...a) { const r = o.apply(this, a); registrarDano(); return r; });
  setInterval(registrarDano, 400);   // já roda também a cada atualizarVida()

  embrulha("tratarVitoria", function (o, status) {
    registrarDano();
    const c = modoSolo() ? caçadaDoInimigo() : null;
    const par = !c && modoSolo() ? caçadaParecida() : null;
    const antes = safe(() => !!enemyDerrotado, true);
    const r = o.call(this, status);
    try {
      if (par && !antes && safe(() => enemyDerrotado, false)) {
        avisar("🎯 HUNTER", `Esse ${nome(par.especie)} não conta`, `A caçada pede o ${nome(par.especie)} ${nomeVariante(par)}. Continue procurando.`);
      }
    } catch (e) { console.error("hunter:", e); }
    try {
      if (c && !antes && safe(() => enemyDerrotado, false)) {
        if (atacantes.size > 0 && [...atacantes].every((e) => e === c.reqEsp)) Promise.resolve(concluir(c)).catch((e) => console.error("hunter:", e));
        else if (c.id === s.ativa) {
          const quem = [...atacantes].filter((e) => e !== c.reqEsp).map((e) => nome(e)).join(", ");
          status.textContent += ` 🎯 Era alvo do Hunter, mas precisava ser derrotado atacando só com ${nome(c.reqEsp)}, do início ao fim. A caçada continua valendo.`;
          avisar("🎯 HUNTER", "Não contou!", quem ? `${quem} também atacou nesta luta. Só ${nome(c.reqEsp)} pode atacar, do início ao fim.` : `Só ${nome(c.reqEsp)} pode atacar, do início ao fim.`);
        }
      }
    } catch (e) { console.error("hunter:", e); }
    return r;
  });

  const _megaRecompensa = window.megaInimigoRecompensa;
  if (typeof _megaRecompensa === "function") {
    window.megaInimigoRecompensa = function (...a) { if (spawnada) return; return _megaRecompensa.apply(this, a); };
  }
  const _megaCaiu = window.megaInimigoJogadorCaiu;
  if (typeof _megaCaiu === "function") {
    window.megaInimigoJogadorCaiu = function (...a) { if (spawnada) return false; return _megaCaiu.apply(this, a); };
  }

  function equiparReq(c) {
    if (s.ativa === c.id) {
      s.ativa = null; salvar(); renderizar(); atualizarBadge();
      avisar("🎯 HUNTER", "Caçada solta", "Nenhuma caçada equipada.");
      return;
    }
    s.ativa = c.id; salvar();
    const st = $("statusText");
    if (st) st.textContent = `🎯 Caçada equipada: procure ${nome(c.especie)} e use ${nome(c.reqEsp)} do início ao fim. O inimigo vem de acordo com o seu ${nome(c.reqEsp)} de maior level (Nv ${nivelBaseCaca(c.reqEsp)}).`;
    $("hunterPanel")?.classList.remove("open");
    atualizarBadge();
    window.abrirRegioesHunter?.();
  }

  const equipar = $("equipButton");
  if (equipar) equipar.addEventListener("click", () => setTimeout(atualizarBadge, 0));

  const painel = $("hunterPanel"), corpo = $("hunterBody"), botao = $("hunterButton");

  function tempoRestante() {
    const seg = Math.max(0, Math.floor(((Math.floor(Date.now() / MS_RODADA) + 1) * MS_RODADA - Date.now()) / 1000));
    return `${pad(Math.floor(seg / 3600))}:${pad(Math.floor(seg % 3600 / 60))}:${pad(seg % 60)}`;
  }

  function cartaoHtml(c) {
    const d = nivelCfgDe(c), dr = HUNTER_CONFIG.dificuldades[difDe(c)];
    const rar = safe(() => RARIDADES[c.raridade], { nome: c.raridade, icone: "", cor: "#9CA3AF" });
    const tag = c.variante === "shiny" ? "✨ SHINY" : c.variante === "mega" ? "⚡ MEGA" : "NORMAL";
    const copia = melhorCopia(c.reqEsp);
    const tem = copia !== null;
    const nvBase = tem ? (nivelBaseCaca(c.reqEsp) || nivelDe(copia)) : 0;
    // Mega / G-Max: mostra o sprite da forma (e não o Pokémon base)
    const formaCaca = (x) => {
      try {
        const tab = x.variante === "gmax" ? GMAX_FORMAS : x.variante === "mega" ? MEGA_FORMAS : null;
        const f = tab && tab[x.especie] && tab[x.especie][0];
        return f && f.id ? f.id : x.especie;
      } catch (_) { return x.especie; }
    };
    const img = (k) => `<img src="${spritePng(k)}" alt="" draggable="false" onerror="this.onerror=null;this.style.visibility='hidden'">`;
    const nivelAlvo = tem ? `Nv ${Math.min(NIVEL_MAXIMO, nvBase + d.nivelMin)}–${Math.min(NIVEL_MAXIMO, nvBase + d.nivelMax)}` : `Nv +${d.nivelMin}–${d.nivelMax}`;
    let botao;
    if (c.feita) botao = `<button type="button" class="hunter-go" disabled>CONCLUÍDA</button>`;
    else if (!tem) botao = `<button type="button" class="hunter-go" disabled>🔒 VOCÊ NÃO TEM ${nome(c.reqEsp).toUpperCase()}</button>`;
    else botao = `<button type="button" class="hunter-go${c.id === s.ativa ? " ativa" : ""}" data-hunter="${c.id}">${c.id === s.ativa ? "✅ CAÇADA EQUIPADA · soltar" : "🎯 EQUIPAR CAÇADA"}</button>`;
    const mot = infoDe(c).motivos; const dica = mot.length ? `<div class="hunter-dica">${mot.join(" · ")}</div>` : "";
    const regiao = safe(() => textoRegiao(c.especie), "");
    return `<div class="hunter-card ${c.variante}${c.feita ? " done" : ""}${c.id === s.ativa ? " ativa" : ""}${!tem && !c.feita ? " travada" : ""}" style="--cor:${rar.cor}">
      <div class="hunter-head"><span class="hunter-tag">${tag}</span><span class="hunter-dif">${estrelasDe(c)} ${dr.nome} · ${pontosDe(c)} pts</span></div>
      <div class="hunter-duelo">
        <div class="hunter-lado alvo"><em>PROCURE</em><div class="hunter-orb">${img(c.variante === "shiny" ? chaveShiny(c.especie) : formaCaca(c))}</div><b>${nome(c.especie)}</b><small>${nivelAlvo}</small><small class="hunter-rar" style="color:${rar.cor}">${rar.icone} ${rar.nome}</small>${regiao ? `<small class="hunter-reg">📍 ${regiao}</small>` : ""}</div>
        <div class="hunter-vs">⚔️</div>
        <div class="hunter-lado voce"><em>USE</em><div class="hunter-orb">${img(copia !== null ? copia : c.reqEsp)}</div><b>${nome(c.reqEsp)}</b><small>${tem ? `Nv ${nvBase}` : "Você não tem"}</small></div>
      </div>
      ${dica}
      <div class="hunter-premio">${chipsRecompensa(c).map((t) => `<span>${t}</span>`).join("")}</div>
      ${botao}
    </div>`;
  }

  function renderizar() {
    if (!corpo) return;
    atualizar();
    const feitas = s.cacas.filter((c) => c.feita).length;
    corpo.innerHTML = s.cacas.length
      ? `<div class="hunter-topo"><span class="hunter-relogio">⏳ Novas caçadas em <b id="hunterClock">${tempoRestante()}</b></span><span class="hunter-conta">${feitas}/${s.cacas.length} concluídas</span><button type="button" id="hunterRefresh" class="hunter-refresh hunter-refresh-icone" title="Atualizar · ${HUNTER_CONFIG.custoAtualizar} 💠" aria-label="Atualizar caçadas">🔄</button><button type="button" id="hunterRankBtn" class="hunter-rank-btn">🏆 Rank</button></div><div class="hunter-lista">${s.cacas.map(cartaoHtml).join("")}</div>`
      : `<p class="hunter-vazio">Você precisa ter pelo menos 1 Pokémon para caçar.</p>`;
    $("hunterRefresh")?.addEventListener("click", atualizarPago);
    $("hunterRankBtn")?.addEventListener("click", () => {
      if (typeof window.hunterRankAbrir === "function") window.hunterRankAbrir();
      else avisar("🏆 RANK", "O ranking precisa de conta e internet.", "");
    });
    corpo.querySelectorAll("[data-hunter]").forEach((b) => { b.onclick = () => { const c = s.cacas.find((x) => x.id === b.dataset.hunter); if (c) equiparReq(c); }; });
  }

  function atualizarBotao() {
    if (!botao) return;
    const pendentes = s.cacas.filter((c) => !c.feita).length;
    const liberadas = s.cacas.filter(destravada).length;
    botao.textContent = `HUNTER${s.cacas.length ? ` · ${s.cacas.length - pendentes}/${s.cacas.length}` : ""}`;
    botao.classList.toggle("hunter-alert", liberadas > 0);
    botao.style.setProperty("--p", `${s.cacas.length ? Math.round((s.cacas.length - pendentes) / s.cacas.length * 100) : 0}%`);
  }

  if (botao && painel) {
    botao.addEventListener("click", () => {
      $("exitMenu")?.classList.remove("open");
      $("extrasMenu")?.classList.remove("open");
      renderizar();
      painel.classList.add("open");
    });
    $("closeHunter")?.addEventListener("click", () => painel.classList.remove("open"));
  }

  setInterval(() => {
    const mudou = atualizar();
    if (mudou) { atualizarBotao(); if (painel?.classList.contains("open")) renderizar(); return; }
    const relogio = $("hunterClock");
    if (relogio && painel?.classList.contains("open")) relogio.textContent = tempoRestante();
  }, 1000);

  atualizar();
  atualizarBotao();
  setInterval(atualizarBotao, 5000);

  setTimeout(rankAjustarSemana, 4000);
  setInterval(rankAjustarSemana, 15000);

  window.hunter = { rankDados: () => ({ base: Number(s.rank.base) || 0, ultima: Number(s.rank.ultima) || 0, semana: Number.isFinite(s.rank.semana) ? s.rank.semana : null, efetivo: rankEfetivo(s.rank, agoraRank()) }), rankAjustarSemana, rankEfetivo, rankPerda, estado: () => s, config: HUNTER_CONFIG, atualizar, recompensaDe, gerarCaca, melhorCopia };
})();

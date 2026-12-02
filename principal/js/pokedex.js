(() => {
  "use strict";

  const tela = document.getElementById("pokedex");
  if (!tela) return;
  const el = (id) => document.getElementById(id);
  const SPRITES = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon";
  const CHAVE = "pokedexPremios";

  const MULT_SHINY = 3;
  const GERACOES = [
    { n: 1, romano: "I",    regiao: "Kanto",  de: 1,   ate: 151,  moedas: 25000, diamantes: 30 },
    { n: 2, romano: "II",   regiao: "Johto",  de: 152, ate: 251,  moedas: 20000, diamantes: 25 },
    { n: 3, romano: "III",  regiao: "Hoenn",  de: 252, ate: 386,  moedas: 30000, diamantes: 35 },
    { n: 4, romano: "IV",   regiao: "Sinnoh", de: 387, ate: 493,  moedas: 30000, diamantes: 35 },
    { n: 5, romano: "V",    regiao: "Unova",  de: 494, ate: 649,  moedas: 50000, diamantes: 55 },
    { n: 6, romano: "VI",   regiao: "Kalos",  de: 650, ate: 721,  moedas: 25000, diamantes: 30 },
    { n: 7, romano: "VII",  regiao: "Alola",  de: 722, ate: 809,  moedas: 30000, diamantes: 35 },
    { n: 8, romano: "VIII", regiao: "Galar",  de: 810, ate: 905,  moedas: 40000, diamantes: 45 },
    { n: 9, romano: "IX",   regiao: "Paldea", de: 906, ate: 1025, moedas: 50000, diamantes: 55 }
  ];

  const num3 = (n) => String(n).padStart(3, "0");
  const bonito = (nome) => String(nome).replace(/-/g, " ");
  const fmt = (n) => (typeof fmtNum === "function" ? fmtNum(n) : Number(n).toLocaleString("pt-BR"));
  const existe = (id) => !!POKEMONS_POR_ID[id];
  const nomeDe = (id) => bonito(POKEMONS_POR_ID[id]?.nome || `#${id}`);
  const idsDaGeracao = (g) => {
    const lista = [];
    for (let id = g.de; id <= g.ate; id++) if (existe(id)) lista.push(id);
    return lista;
  };
  const BUFF_POKEDEX_MOEDAS = 20, BUFF_POKEDEX_DIAMANTES = 4;
  GERACOES.forEach((g) => { g.moedas *= BUFF_POKEDEX_MOEDAS; g.diamantes *= BUFF_POKEDEX_DIAMANTES; });
  GERACOES.forEach((g) => { g.ids = idsDaGeracao(g); });

  function lerPremios() {
    try { return JSON.parse(localStorage.getItem(CHAVE) || "{}") || {}; } catch (_) { return {}; }
  }
  const premios = lerPremios();
  const salvarPremios = () => { try { localStorage.setItem(CHAVE, JSON.stringify(premios)); } catch (_) {  } };

  const CHAVE_NORMAL = "pokedexNormal";
  const guardadoNormal = (() => { try { return localStorage.getItem(CHAVE_NORMAL); } catch (_) { return null; } })();
  const normalVistos = new Set((() => { try { return JSON.parse(guardadoNormal || "[]"); } catch (_) { return []; } })().map(Number));
  let normalMigrado = guardadoNormal !== null;
  const salvarNormal = () => { try { localStorage.setItem(CHAVE_NORMAL, JSON.stringify([...normalVistos])); } catch (_) {  } };
  function marcarNormal(especie) {
    especie = Number(especie);
    if (especie >= 1 && !normalVistos.has(especie)) { normalVistos.add(especie); salvarNormal(); }
  }
  function registradosNormal() {
    let novo = false, novoUnico = false;
    try {
      if (!normalMigrado) {
        const shiny = registradosShiny();
        (dadosConquistas.unicos || []).map(Number).forEach((e) => { if (e >= 1 && !shiny.has(e)) normalVistos.add(e); });
        normalMigrado = true; novo = true;
      }
      inventario.forEach((chave) => {
        const e = especieDe(chave);
        if (!(e >= 1)) return;
        if (!ehShiny(chave) && !normalVistos.has(e)) { normalVistos.add(e); novo = true; }
        if (!dadosConquistas.unicos.includes(e)) { dadosConquistas.unicos.push(e); novoUnico = true; }
      });
    } catch (_) {  }
    if (novo) salvarNormal();
    if (novoUnico) { try { salvarConquistas(); } catch (_) {  } }
    return normalVistos;
  }

  const CHAVE_SHINY = "pokedexShiny";
  const shinyVistos = new Set((() => { try { return JSON.parse(localStorage.getItem(CHAVE_SHINY) || "[]"); } catch (_) { return []; } })().map(Number));
  const salvarShiny = () => { try { localStorage.setItem(CHAVE_SHINY, JSON.stringify([...shinyVistos])); } catch (_) {  } };
  function marcarShiny(especie) {
    especie = Number(especie);
    if (especie >= 1 && !shinyVistos.has(especie)) { shinyVistos.add(especie); salvarShiny(); }
  }
  function registradosShiny() {
    let novo = false;
    try {
      inventario.forEach((chave) => {
        const e = especieDe(chave);
        if (ehShiny(chave) && e >= 1 && !shinyVistos.has(e)) { shinyVistos.add(e); novo = true; }
      });
    } catch (_) {  }
    if (novo) salvarShiny();
    return shinyVistos;
  }
  if (typeof window.registrarCaptura === "function") {
    const original = window.registrarCaptura;
    window.registrarCaptura = function (id, ...resto) {
      try { if (ehShiny(id)) marcarShiny(especieDe(id)); else marcarNormal(especieDe(id)); } catch (_) {  }
      return original.call(this, id, ...resto);
    };
  }

  const registrados = (shiny) => (shiny ? registradosShiny() : registradosNormal());
  const contar = (g, set) => g.ids.reduce((t, id) => t + (set.has(id) ? 1 : 0), 0);
  const chavePremio = (g, shiny) => (shiny ? `s${g.n}` : String(g.n));
  const valorPremio = (g, shiny) => ({ moedas: g.moedas * (shiny ? MULT_SHINY : 1), diamantes: g.diamantes * (shiny ? MULT_SHINY : 1) });

  function textoPremio(g, shiny) {
    const v = valorPremio(g, shiny);
    return `🪙 ${fmt(v.moedas)} · 💠 ${fmt(v.diamantes)}`;
  }

  function verificarPokedex() {
    let pagou = false;
    [false, true].forEach((shiny) => {
      const set = registrados(shiny);
      GERACOES.forEach((g) => {
        const k = chavePremio(g, shiny);
        if (premios[k] || !g.ids.length) return;
        if (contar(g, set) < g.ids.length) return;
        const v = valorPremio(g, shiny);
        premios[k] = Date.now();
        moedas += v.moedas;
        itens.diamante = (itens.diamante || 0) + v.diamantes;
        pagou = true;
        avisar(g, shiny, v);
      });
    });
    if (pagou) {
      salvarPremios();
      try { salvarInventario(); } catch (_) {  }
    }
    if (tela.classList.contains("open")) desenhar();
  }

  function avisar(g, shiny, v) {
    const aviso = {
      icone: shiny ? "✨" : "📕", nome: `Pokédex ${shiny ? "shiny " : ""}de ${g.regiao} completa!`, premio: v.moedas,
      titulo: `🎉 GERAÇÃO ${g.romano}${shiny ? " SHINY" : ""} COMPLETA`, linha: `+${fmt(v.moedas)} moedas · +${fmt(v.diamantes)} 💠`
    };
    if (typeof filaToast !== "undefined" && typeof mostrarProximoToast === "function") {
      filaToast.push(aviso);
      mostrarProximoToast();
    }
  }

  let geracaoAtual = 1;
  let soFaltam = false;
  let modoShiny = false;
  let voltarPara = null;

  function geracaoInicial(set) {
    const g = GERACOES.find((x) => contar(x, set) < x.ids.length);
    return (g || GERACOES[0]).n;
  }

  function desenhar() {
    const set = registrados(modoShiny);
    tela.classList.toggle("pd-shiny", modoShiny);
    el("pdTitulo").textContent = modoShiny ? "✨ POKÉDEX SHINY" : "📕 POKÉDEX";
    const total = GERACOES.reduce((t, g) => t + g.ids.length, 0);
    const tenho = GERACOES.reduce((t, g) => t + contar(g, set), 0);
    el("pdTotal").textContent = `${fmt(tenho)} / ${fmt(total)}`;
    el("pdTotalBar").style.width = `${total ? Math.floor((tenho / total) * 100) : 0}%`;

    el("pdTabs").innerHTML = GERACOES.map((g) => {
      const c = contar(g, set), completa = c >= g.ids.length;
      return `<button type="button" class="pd-tab${g.n === geracaoAtual ? " ativa" : ""}${completa ? " completa" : ""}" data-gen="${g.n}">
        <b>${g.romano}</b><small>${g.regiao}</small><i>${completa ? "✔" : `${c}/${g.ids.length}`}</i></button>`;
    }).join("") + (modoShiny
      ? `<button type="button" class="pd-tab pd-modo" data-modo="normal"><b>📕</b><small>Voltar</small><i>Normal</i></button>`
      : `<button type="button" class="pd-tab pd-modo" data-modo="shiny"><b>✨</b><small>Shiny</small><i>${registradosShiny().size}/${total}</i></button>`);
    el("pdTabs").querySelectorAll(".pd-tab[data-gen]").forEach((b) => b.addEventListener("click", () => {
      geracaoAtual = Number(b.dataset.gen);
      desenhar();
      el("pdGrid").scrollTop = 0;
    }));
    el("pdTabs").querySelector(".pd-modo").addEventListener("click", () => {
      modoShiny = !modoShiny;
      desenhar();
      el("pdGrid").scrollTop = 0;
      el("pdTabs").scrollLeft = 0;
    });

    const g = GERACOES.find((x) => x.n === geracaoAtual) || GERACOES[0];
    const c = contar(g, set), faltam = g.ids.length - c;
    const paga = !!premios[chavePremio(g, modoShiny)];
    el("pdReward").className = `pd-reward${paga ? " paga" : ""}`;
    el("pdReward").innerHTML = `
      <div class="pd-reward-info">
        <strong>${modoShiny ? "✨ " : ""}Geração ${g.romano} · ${g.regiao}${modoShiny ? " (shiny)" : ""}</strong>
        <span>${paga ? "✔ Prêmio recebido" : `🎁 Prêmio ao completar: ${textoPremio(g, modoShiny)}`}</span>
        <div class="pd-bar"><i style="width:${g.ids.length ? Math.floor((c / g.ids.length) * 100) : 0}%"></i></div>
      </div>
      <div class="pd-reward-count">${paga || !faltam ? "Completa!" : `Faltam <b>${faltam}</b>`}<small>${c}/${g.ids.length}</small></div>`;

    el("pdFilter").classList.toggle("on", soFaltam);
    el("pdFilter").textContent = soFaltam ? "👁 Só os que faltam" : "👁 Mostrar todos";

    const lista = g.ids.filter((id) => !soFaltam || !set.has(id));
    el("pdGrid").innerHTML = lista.length ? lista.map((id) => {
      const tem = set.has(id);
      const r = typeof raridadePokemon === "function" ? raridadePokemon(id) : "comum";
      return `<button type="button" class="pd-cell ${tem ? "got" : "miss"} r-${r}" data-id="${id}" aria-label="${tem ? nomeDe(id) : "Não capturado"}${modoShiny ? " shiny" : ""} número ${id}">
        <span class="pd-num">#${num3(id)}</span>
        <img src="${SPRITES}/${modoShiny ? "shiny/" : ""}${id}.png" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
        <span class="pd-name">${nomeDe(id)}</span>
        ${tem ? "" : `<em class="pd-lock">${modoShiny ? "sem shiny" : "não capturado"}</em>`}
      </button>`;
    }).join("") : '<p class="pd-vazio">🎉 Nada faltando nesta geração!</p>';
    el("pdGrid").querySelectorAll(".pd-cell").forEach((b) => b.addEventListener("click", () => {
      if (typeof window.abrirPokenet === "function") window.abrirPokenet(Number(b.dataset.id));
    }));
  }

  function abrir(origem) {
    voltarPara = origem || null;
    verificarPokedex();
    modoShiny = false;
    geracaoAtual = geracaoInicial(registrados(false));
    el("exitMenu")?.classList.remove("open");
    el("extrasMenu")?.classList.remove("open");
    tela.classList.add("open");
    tela.setAttribute("aria-hidden", "false");
    desenhar();
    el("pdGrid").scrollTop = 0;
  }

  function fechar() {
    tela.classList.remove("open");
    tela.setAttribute("aria-hidden", "true");
    if (voltarPara === "exitMenu" || voltarPara === "extrasMenu") el(voltarPara)?.classList.add("open");
    voltarPara = null;
  }

  window.abrirPokedex = abrir;
  window.pokedexRegistradosNormal = registradosNormal;
  el("pokedexButton")?.addEventListener("click", () => abrir("extrasMenu"));
  el("closePokedex").addEventListener("click", fechar);
  el("pdFilter").addEventListener("click", () => { soFaltam = !soFaltam; desenhar(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && tela.classList.contains("open") && !document.getElementById("pokenet")?.classList.contains("open")) fechar();
  });

  el("pnPokedex")?.addEventListener("click", () => {
    el("closePokenet")?.click();
    abrir(null);
  });

  setInterval(() => (window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 2500 }) : (f) => setTimeout(f, 0))(verificarPokedex), 3000);
  verificarPokedex();
})();

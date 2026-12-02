const RAID_CONFIG = {
  totalRaids: 5,
  raidsPuladas: 5,
  bonusNivelSolo: 8,
  bonusNivelDupla: 4,
  passoNivel: 4,
  limiteMinutos: 40,
  chefe: { defesa: 0.35, nivelExtra: 25, vida: 1.6, dano: 1.3 },
  segundosSorteio: 10,
  dificuldade: { max: 5, nivelExtra: 2 },
  recompensaSolo:  { moedas: 250000, diamantes: 50,  balas: 50,  pokemons: 5, evolucao: 1 },
  recompensasDificuldade: {
    2: { moedas: 400000,  diamantes: 80,  balas: 80,  pokemons: 6,  evolucao: 2 },
    3: { moedas: 600000,  diamantes: 120, balas: 120, pokemons: 7,  evolucao: 3 },
    4: { moedas: 850000,  diamantes: 170, balas: 170, pokemons: 8,  evolucao: 4 },
    5: { moedas: 1200000, diamantes: 250, balas: 250, pokemons: 10, evolucao: 6 }
  },
  recompensasDificuldadeDupla: {
    2: { moedas: 800000,  diamantes: 240, balas: 240, pokemons: 9,  evolucao: 6 },
    3: { moedas: 1200000, diamantes: 360, balas: 360, pokemons: 10, evolucao: 7 },
    4: { moedas: 1700000, diamantes: 510, balas: 510, pokemons: 11, evolucao: 8 },
    5: { moedas: 2400000, diamantes: 750, balas: 750, pokemons: 13, evolucao: 10 }
  },
  recompensaDupla: { moedas: 500000, diamantes: 150, balas: 150, pokemons: 8, evolucao: 5 },
  opcoesPorEscolha: 2,
  pesosRecompensa: { incomum: 25, raro: 25, lendario: 25, mitico: 25 },
  nivelExtraRecompensa: { 1: 0, 2: 5, 3: 10, 4: 15, 5: 25 }
};
const RAID = { ativo: false, numero: 0, soma: 0, tipo: "solo", niveis: [], dificuldade: 1 };
function raidRecompensaSolo(dif = RAID.dificuldade) { return (dif > 1 && RAID_CONFIG.recompensasDificuldade[dif]) || RAID_CONFIG.recompensaSolo; }
function raidRecompensaDupla(dif = 1) { return (dif > 1 && RAID_CONFIG.recompensasDificuldadeDupla[dif]) || RAID_CONFIG.recompensaDupla; }
function raidRecompensaTipo(tipo, dif) { return tipo === "dupla" ? raidRecompensaDupla(dif) : raidRecompensaSolo(dif); }
function raidNivelExtra() { return RAID.tipo === "solo" ? Math.max(0, (RAID.dificuldade || 1) - 1) * RAID_CONFIG.dificuldade.nivelExtra : 0; }
function raidQtdChefes() { return RAID.tipo === "solo" ? Math.min(TEAM_SIZE, Math.max(1, RAID.dificuldade || 1)) : 1; }

function raidNivelDe(id) { return Number(pokemonStats[id]?.level || pokemonLevels[id] || 1); }
function raidSomaNiveis() { return Math.max(1, ...teamMembers.map(raidNivelDe)); }
const raidEhChefe = (num = RAID.numero) => Number(num) === RAID_CONFIG.totalRaids;
// Level NORMAL: inimigos (e chefe) no mesmo level do Pokémon mais forte da equipe (+ estrelas de dificuldade, se houver).
// A força extra vem dos PONTOS DE STATUS (raidInimigoPontos), não do level.
function raidFaixa(num) {
  const n = RAID.soma + raidNivelExtra();
  return [n, n];
}
// Pontos de status extras do inimigo (Raid solo): +50 na 1ª raid, +50 a cada raid, máx. 200 (raid 4).
// Chefe (última raid): total = pontos gastos do Pokémon com MAIS status da equipe do jogador.
const RAID_PTS_SOLO = { passo: 50, max: 200 };
function raidPontosDe(id) { const p = window.inimigoPtsDeMon?.(id); return p ? Object.values(p).reduce((t, v) => t + (Number(v) || 0), 0) : 0; }
const RAID_PTS_FORTE = 50; // 1 Pokémon sorteado em CADA raid vem com +50 pontos de status
window.raidInimigoPontos = function () {
  if (!RAID.ativo || RAID.tipo === "dupla") return null;
  const mais = teamEnemyIndex === RAID.indiceForte ? RAID_PTS_FORTE : 0;
  if (raidEhChefe()) return { total: Math.max(0, ...teamMembers.map(raidPontosDe)) + mais };
  return { extra: Math.min(RAID_PTS_SOLO.max, RAID_PTS_SOLO.passo * Math.max(1, RAID.numero)) + mais };
};
const raidTextoFaixa = (num) => { const [a, b] = raidFaixa(num); return a === b ? String(a) : `${a} a ${b}`; };
function raidNivelInimigo() { return raidFaixa(RAID.numero)[1]; }
function raidNivelSorteado() {
  const i = teamEnemyIndex;
  if (RAID.niveis[i] === undefined) { const [a, b] = raidFaixa(RAID.numero); RAID.niveis[i] = a + Math.floor(Math.random() * (b - a + 1)); }
  return RAID.niveis[i];
}

const _prepararVidaOriginal = prepararVida;
prepararVida = function () {
  _prepararVidaOriginal();
  if (!RAID.ativo) return;
  enemyLevel = raidNivelSorteado();
  enemyMaxHealth = calcularVidaInimigo(enemyId, enemyLevel);
  if (raidEhChefe()) enemyMaxHealth = Math.round(enemyMaxHealth * RAID_CONFIG.chefe.vida);
  enemyHealth = enemyMaxHealth;
  enemyMaxEnergy = sortearEnergia(enemyLevel);
  enemyEnergy = enemyMaxEnergy;
};

const _danoDoInimigoRaid = danoDoInimigo;
danoDoInimigo = function (level) {
  const d = _danoDoInimigoRaid(level);
  return (RAID.ativo && raidEhChefe()) ? Math.floor(d * RAID_CONFIG.chefe.dano) : d;
};

const _aplicarDefesaEspecialRaid = aplicarDefesaEspecial;
aplicarDefesaEspecial = function (id, dano, mult) {
  let r = _aplicarDefesaEspecialRaid(id, dano, mult);
  if (RAID.ativo && raidEhChefe() && id === enemyId && id !== playerId && r > 0) r = Math.max(1, Math.floor(r * (1 - RAID_CONFIG.chefe.defesa)));
  return r;
};
const _avisoDefesaEspecialRaid = avisoDefesaEspecial;
avisoDefesaEspecial = function (id, mult) {
  const t = _avisoDefesaEspecialRaid(id, mult);
  return (RAID.ativo && raidEhChefe() && id === enemyId && id !== playerId && mult > 0) ? t + ` 👑 Chefe (-${Math.round(RAID_CONFIG.chefe.defesa * 100)}%)!` : t;
};

const raidBadge = document.createElement("div");
raidBadge.className = "raid-badge";
document.querySelector(".game").appendChild(raidBadge);
function raidAtualizarSelo() {
  raidBadge.classList.toggle("open", RAID.ativo);
  raidBadge.textContent = `RAID ${RAID.numero}/${RAID_CONFIG.totalRaids}` + (raidEhChefe() ? " · 👑 CHEFE" : "") + (RAID.dificuldade > 1 ? ` · ⭐ DIF ${RAID.dificuldade}` : "") + (RAID.ativo && RAID.fim ? ` · ⏱ ${raidFmtTempo(RAID.fim - Date.now())}` : "");
}
function raidFmtTempo(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
let raidRelogio = null;
function raidIniciarRelogio() {
  RAID.fim = Date.now() + RAID_CONFIG.limiteMinutos * 60000;
  clearInterval(raidRelogio);
  raidRelogio = setInterval(() => {
    if (!RAID.ativo || RAID.tipo !== "solo") { clearInterval(raidRelogio); raidRelogio = null; RAID.fim = 0; return; }
    if (Date.now() >= RAID.fim) { clearInterval(raidRelogio); raidRelogio = null; raidTempoEsgotado(); return; }
    raidAtualizarSelo();
  }, 1000);
}
function raidTempoEsgotado() {
  if (!RAID.ativo) return;
  document.querySelectorAll(".raid-draw, .raid-ok").forEach((e) => e.closest("section")?.remove());
  window.batalhaEpoca++;
  attacking = false;
  RAID.expirado = Date.now(); RAID.motivo = "tempo";
  encerrarModoEquipe();
}

const raidButton = document.createElement("button");
raidButton.type = "button";
raidButton.id = "raidButton";
raidButton.textContent = "RAID";
teamButton.insertAdjacentElement("afterend", raidButton);

const raidSetup = document.createElement("section");
raidSetup.className = "mp-modal";
raidSetup.innerHTML = `<div class="mp-box"><h2>⚔️ RAID</h2>
<div class="raid-tabs"><button type="button" id="raidTabSolo" class="active">Solo</button><button type="button" id="raidTabDupla">Dupla</button><button type="button" id="raidTabEspera">Esperando</button></div>
<div id="raidPortaBox" style="display:none"><p>Os dois jogadores digitam a mesma porta (mínimo 4 caracteres: letras e números).</p><input id="raidPorta" inputmode="text" maxlength="12" placeholder="Porta (ex.: 1234 ou ABCD)" autocapitalize="off" spellcheck="false" autocomplete="off"></div>
<div id="raidEsperaBox" style="display:none"><p>Jogadores esperando parceiro (toque em ENTRAR e escolha seus ${TEAM_SIZE} Pokémon):</p><div id="raidEsperaLista" class="espera-lista"></div></div>
<p class="escolha-dica">Escolha ${TEAM_SIZE} Pokémon. ${RAID_CONFIG.totalRaids} raids de ${TEAM_SIZE} inimigos cada.</p>
<div id="raidChoices" class="mp-choices"></div><div class="escolha-barra"><div class="escolha-linha"><span class="escolha-slots"></span><p id="raidSelectedText" class="escolha-cont">0/${TEAM_SIZE} selecionados</p></div><div class="escolha-acoes"><button id="cancelRaidButton" type="button" class="escolha-voltar">Voltar</button><button id="startRaidButton" type="button" disabled>Iniciar raid</button></div></div></div>`;
document.body.appendChild(raidSetup);

let raidEscolhidos = [];
let raidTipoSel = "solo";
let raidEsperaOff = null;
function raidPararEspera() { if (raidEsperaOff) { raidEsperaOff(); raidEsperaOff = null; } }
function raidTrocarAba(tipo) {
  raidPararEspera();
  const espera = tipo === "espera";
  raidTipoSel = espera ? "dupla" : tipo;
  document.getElementById("raidTabSolo").classList.toggle("active", tipo === "solo");
  document.getElementById("raidTabDupla").classList.toggle("active", tipo === "dupla");
  document.getElementById("raidTabEspera").classList.toggle("active", espera);
  document.getElementById("raidPortaBox").style.display = tipo === "dupla" ? "block" : "none";
  document.getElementById("raidEsperaBox").style.display = espera ? "block" : "none";
  document.getElementById("startRaidButton").textContent = raidTipoSel === "dupla" ? "Entrar na sala" : "Iniciar raid";
  if (!espera) return;
  const lista = document.getElementById("raidEsperaLista");
  lista.innerHTML = '<div class="espera-vazio">Procurando jogadores...</div>';
  if (!window.esperaListar) { lista.innerHTML = '<div class="espera-vazio">Lista indisponível agora.</div>'; return; }
  raidEsperaOff = window.esperaListar("raid", (l) => window.esperaRender(lista, l, (it) => {
    document.getElementById("raidPorta").value = it.porta;
    if (raidEscolhidos.length === TEAM_SIZE) { raidPararEspera(); document.getElementById("startRaidButton").click(); return; }
    raidTrocarAba("dupla");
    alert(`Porta ${it.porta} preenchida. Escolha ${TEAM_SIZE} Pokémon e toque em ENTRAR NA SALA.`);
  }));
}
document.getElementById("raidTabSolo").addEventListener("click", () => raidTrocarAba("solo"));
document.getElementById("raidTabDupla").addEventListener("click", () => raidTrocarAba("dupla"));
document.getElementById("raidTabEspera").addEventListener("click", () => raidTrocarAba("espera"));
raidButton.addEventListener("click", () => {
  if (inventario.length < TEAM_SIZE) { alert(`Você precisa de pelo menos ${TEAM_SIZE} Pokémon no inventário.`); return; }
  const choices = document.getElementById("raidChoices");
  choices.innerHTML = inventarioFavoritosPrimeiro().map((id) => `<button type="button" class="mp-choice" data-id="${id}"><img src="${spritePng(id)}" alt="${pegarPokemon(id)}" loading="lazy" decoding="async"><span>${pegarPokemon(id).replace(/-/g, " ")}</span><small class="inventory-types" data-tipos="${id}">${htmlTiposPokemon(id)}</small></button>`).join("");
  Promise.all(inventario.map((id) => carregarTiposPokemon(id))).then(() => choices.querySelectorAll("[data-tipos]").forEach((el) => el.innerHTML = htmlTiposPokemon(Number(el.dataset.tipos))));
  if (window.melhorarEscolha) window.melhorarEscolha(choices);
  raidEscolhidos = [];
  raidTrocarAba("solo");
  document.getElementById("raidSelectedText").textContent = `0/${TEAM_SIZE} selecionados`;
  document.getElementById("startRaidButton").disabled = true;
  choices.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    const id = Number(b.dataset.id);
    if (raidEscolhidos.includes(id)) { raidEscolhidos = raidEscolhidos.filter((x) => x !== id); b.classList.remove("selected"); }
    else if (raidEscolhidos.length < TEAM_SIZE) { raidEscolhidos.push(id); b.classList.add("selected"); }
    document.getElementById("raidSelectedText").textContent = `${raidEscolhidos.length}/${TEAM_SIZE} selecionados`;
    document.getElementById("startRaidButton").disabled = raidEscolhidos.length !== TEAM_SIZE;
  }));
  document.getElementById("exitMenu").classList.remove("open");
  raidSetup.classList.add("open");
});
document.getElementById("cancelRaidButton").addEventListener("click", () => {
  raidPararEspera();
  raidSetup.classList.remove("open");
  document.getElementById("exitMenu").classList.add("open");
});

// Chefes de raid: Mega e Gigantamax. Quem tem as duas é decidido pela espécie (igual nos dois jogadores da raid dupla).
function raidTipoChefe(esp) {
  const m = MEGA_FORMAS[esp], g = typeof GMAX_FORMAS !== "undefined" ? GMAX_FORMAS[esp] : null;
  return m && g ? (esp % 2 ? "gmax" : "mega") : g ? "gmax" : "mega";
}
// Referência do chefe: espécies com Mega/Gmax dos Pokémon EQUIPADOS, do mais forte para o mais fraco
// (nível, depois força, depois vida). Solo = sua equipe; dupla = equipes dos 2 jogadores juntas.
function raidEspeciesRef(cands) {
  const formas = new Set([...Object.keys(MEGA_FORMAS), ...(typeof GMAX_FORMAS !== "undefined" ? Object.keys(GMAX_FORMAS) : [])].map(Number));
  const ord = (cands || []).filter((c) => c && c.id).slice().sort((a, b) =>
    (b.level - a.level) || (b.strength - a.strength) || (b.maxHealth - a.maxHealth));
  const out = [];
  ord.forEach((c) => { const e = especieDe(c.id); if (formas.has(e) && !out.includes(e)) out.push(e); });
  return out;
}
function raidCandsEquipe(ids) {
  return ids.map((id) => {
    const level = raidNivelDe(id);
    return { id, level, strength: calcularForcaNivel(id, level), maxHealth: Number(pokemonStats[id]?.maxHealth) || calcularVidaMaxima(id, level) };
  });
}
function raidEspecieMega(ref = [], jaTem = []) {
  const prox = ref.find((e) => !jaTem.includes(e));
  if (prox) return prox;
  const lista = [...new Set([...Object.keys(MEGA_FORMAS), ...(typeof GMAX_FORMAS !== "undefined" ? Object.keys(GMAX_FORMAS) : [])].map(Number))];
  const bonus = especieDe(sortearBonusCenario() || 0);
  return lista.includes(bonus) ? bonus : lista[Math.floor(Math.random() * lista.length)];
}
function raidChefeEmMega() { return (typeof RAID !== "undefined" && RAID.ativo && raidEhChefe()) || !!window.raidDuplaChefe; }

function raidMontarInimigos() {
  window.sortearCenario?.();
  if (raidEhChefe()) {
    const chefes = [], qtd = raidQtdChefes(), ref = raidEspeciesRef(raidCandsEquipe(teamMembers));
    for (let t = 0; chefes.length < qtd && t < 200; t++) {
      const esp = raidEspecieMega(ref, chefes.map(especieDe));
      if (!chefes.some((c) => especieDe(c) === esp)) chefes.push(chaveShiny(esp));
    }
    teamEnemies = chefes;
  } else teamEnemies = Array.from({ length: TEAM_SIZE }, () => sortearInimigoEquipe());
  teamEnemyIndex = 0;
  teamEnemyLevels = [];
  RAID.indiceForte = Math.floor(Math.random() * teamEnemies.length); // este inimigo vem com +50 pontos
  enemyId = teamEnemies[0];
  RAID.soma = raidSomaNiveis();
  RAID.niveis = [];
  prepararVida();
  if (typeof resetarEfeitosInimigo === "function") resetarEfeitosInimigo();
  teamEnemyLevels.push(enemyLevel);
  atualizarVida();
  mostrarPokemon(playerId, "player");
  mostrarPokemon(enemyId, "enemy");
  Promise.all([...teamMembers, ...teamEnemies].map((id) => carregarTiposPokemon(id))).then(atualizarHudEquipe);
  atualizarHudEquipe();
  raidAtualizarSelo();
}

function raidLiberarControles() {
  attacking = false;
  enemyDerrotado = false;
  const atk = document.getElementById("attackButton");
  if (atk) atk.disabled = playerHealth <= 0 || enemyHealth <= 0;
  ["attackButton2", "attackButton3"].forEach((id) => { const b = document.getElementById(id); if (b) b.disabled = false; });
}

function raidSorteio() {
  // durante a contagem: card do INIMIGO continua visível; só o painel TROCAR POKÉMON fica escondido
  teamHud.classList.add("open");
  document.querySelector(".game")?.classList.add("sorteio-ativo");
  const box = document.createElement("section");
  box.className = "mp-modal open";
  box.innerHTML = `<div class="mp-box raid-draw"><h2>RAID ${RAID.numero}/${RAID_CONFIG.totalRaids}</h2>${RAID.dificuldade > 1 ? `<p>⭐ Dificuldade <b>${RAID.dificuldade}</b> (+${raidNivelExtra()} níveis)</p>` : ""}<p>Nível dos inimigos: <b>${raidTextoFaixa(RAID.numero)}</b></p><p>Sorteando quem começa...</p><div id="raidDrawFace" class="raid-draw-face">?</div><div id="raidDrawTime" class="raid-draw-time">${RAID_CONFIG.segundosSorteio}</div></div>`;
  document.body.appendChild(box);
  const comecaJogador = Math.random() < 0.5;
  const face = box.querySelector("#raidDrawFace"), tempo = box.querySelector("#raidDrawTime");
  let restante = RAID_CONFIG.segundosSorteio, alterna = false;
  const giro = setInterval(() => { alterna = !alterna; face.textContent = alterna ? "VOCÊ" : "INIMIGO"; }, 250);
  const relogio = setInterval(() => {
    restante--;
    tempo.textContent = Math.max(0, restante);
    if (restante > 0) return;
    clearInterval(relogio); clearInterval(giro);
    face.textContent = comecaJogador ? "VOCÊ COMEÇA!" : "INIMIGO COMEÇA!";
    tempo.textContent = "";
    setTimeout(() => {
      box.remove();
      if (!RAID.ativo) return;
      document.querySelector(".game")?.classList.remove("sorteio-ativo"); // contagem terminou: painel de trocar Pokémon liberado
      const status = document.getElementById("statusText");
      // começa o 1º turno (quem ganhou o sorteio)
      const iniciarTurno = () => {
        if (!RAID.ativo) return;
        raidLiberarControles();
        if (comecaJogador) { status.textContent = "Você começa! Escolha seu ataque."; return; }
        status.textContent = `${pegarPokemon(enemyId)} começa a Raid!`;
        attacking = true;
        resolverTurnoInimigo(status);
        setTimeout(() => { if (RAID.ativo) raidLiberarControles(); }, TEMPO_FIM_TURNO);
      };
      // como na Raid em dupla: só DEPOIS da contagem o jogador escolhe o Pokémon que entra (raid-treinador.js)
      if (typeof window.raidTreinadorEscolha === "function" && window.raidTreinadorEscolha(iniciarTurno)) return;
      iniciarTurno();
    }, 1800);
  }, 1000);
}

document.getElementById("startRaidButton").addEventListener("click", () => {
  const bloqueado = raidEscolhidos.find((id) => window.motivoIndisponivel?.(id));
  if (bloqueado) { alert(`${pegarPokemon(bloqueado).replace(/-/g, " ")} está ${window.motivoIndisponivel(bloqueado).toLowerCase()}. Escolha outro Pokémon.`); return; }
  if (raidTipoSel === "dupla") {
    const porta = document.getElementById("raidPorta").value.trim().toLowerCase();
    if (!/^[a-z0-9]{4,12}$/.test(porta)) { alert("A porta precisa ter de 4 a 12 caracteres (só letras e números, sem espaço nem acento)."); return; }
    if (typeof window.raidDuplaEntrar !== "function") { alert("A Raid em dupla ainda está carregando. Tente de novo em alguns segundos."); return; }
    raidPararEspera();
    const entrar = (dif) => { raidSetup.classList.remove("open"); window.raidDuplaEntrar(porta, [...raidEscolhidos], dif); };
    const consulta = typeof window.raidDuplaInfoSala === "function"
      ? Promise.race([window.raidDuplaInfoSala(porta), new Promise((res) => setTimeout(() => res(null), 4000))])
      : Promise.resolve(null);
    consulta.then((info) => { if (info && info.ocupada) entrar(); else raidEscolherDificuldade(entrar, "dupla"); }).catch(() => raidEscolherDificuldade(entrar, "dupla"));
    return;
  }
  raidEscolherDificuldade(raidIniciarSolo);
});

let raidDificuldadeSel = 1;
const raidDifBox = document.createElement("section");
raidDifBox.className = "mp-modal";
document.body.appendChild(raidDifBox);
function raidEscolherDificuldade(aoEscolher, tipo = "solo") {
  const D = RAID_CONFIG.dificuldade;
  const linha = (n) => {
    const extra = (n - 1) * D.nivelExtra;
    const desc = n === 1 ? "Como sempre: chefe único na raid 10." : `+${extra} níveis em todos os inimigos · raid 10 com ${n} shinies`;
    const r = raidRecompensaTipo(tipo, n);
    const premio = `🪙 ${fmtNum(r.moedas)} · 💠 ${r.diamantes} · 🍬 ${r.balas} · ${r.pokemons} Pokémon · ${r.evolucao} itens de evolução`;
    return `<button type="button" class="raid-dif${n === raidDificuldadeSel ? " sel" : ""}" data-n="${n}"><b>${n === 1 ? "1 · NORMAL" : `${n} · ${"⭐".repeat(n - 1)}`}</b><small>${desc}</small><small class="raid-dif-premio">🎁 ${premio}</small></button>`;
  };
  raidDifBox.innerHTML = `<div class="mp-box"><h2>⚔️ DIFICULDADE</h2><p>Quanto maior a dificuldade, mais fortes os inimigos. Os níveis extras valem para todas as raids, em cima do aumento normal.${tipo === "dupla" ? " <b>Você foi o primeiro nesta porta: a dificuldade escolhida vale para a dupla toda.</b>" : ""}</p><div class="raid-dif-lista">${Array.from({ length: D.max }, (_, i) => linha(i + 1)).join("")}</div><button type="button" id="raidDifVoltar">VOLTAR</button></div>`;
  raidDifBox.classList.add("open");
  raidDifBox.querySelectorAll(".raid-dif").forEach((b) => b.addEventListener("click", () => {
    raidDificuldadeSel = Number(b.dataset.n);
    raidDifBox.classList.remove("open");
    aoEscolher(raidDificuldadeSel);
  }));
  raidDifBox.querySelector("#raidDifVoltar").addEventListener("click", () => raidDifBox.classList.remove("open"));
}

function raidIniciarSolo(dificuldade) {
  teamMembers = [...raidEscolhidos];
  RAID.ativo = true; RAID.numero = 1; RAID.tipo = "solo"; RAID.dificuldade = Math.min(RAID_CONFIG.dificuldade.max, Math.max(1, Number(dificuldade) || 1));
  teamMode = true;
  teamSwapCd = 0;
  // o painel TROCAR POKÉMON só abre quando o sorteio de quem começa terminar (ver raidSorteio)
  document.getElementById("attackButton3").textContent = "TROCAR";
  document.querySelector(".inventory").classList.remove("open");
  document.getElementById("mainMenu").classList.remove("open");
  raidSetup.classList.remove("open");
  document.getElementById("exitMenu").classList.remove("open");
  playerId = teamMembers[0];
  playerLevel = raidNivelDe(playerId);
  playerStrength = calcularForcaNivel(playerId, playerLevel);
  document.getElementById("captureButton").disabled = true;
  RAID.expirado = 0;
  raidMontarInimigos();
  raidIniciarRelogio();
  raidSorteio();
}

function raidCurarEquipe() {
  teamMembers.forEach((id) => {
    const s = pokemonStats[id] = pokemonStats[id] || {};
    const level = raidNivelDe(id);
    s.maxHealth = Number(s.maxHealth) > 0 ? Number(s.maxHealth) : calcularVidaMaxima(id, level) + Number(s.healthBonus || 0);
    s.maxEnergy = Number(s.maxEnergy) > 0 ? Number(s.maxEnergy) : energiaDoNivel(level);
    s.health = s.maxHealth;
    s.energy = s.maxEnergy;
    delete pokemonCooldowns[id];
    delete cooldownsAtaquePesado[id];
    if (typeof limparCooldownsHab === "function") limparCooldownsHab(id);
  });
  dotJogador = { dano: 0, turnos: 0 };
  localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
}

function raidLimpar() {
  RAID.ativo = false; RAID.numero = 0; RAID.fim = 0; RAID.dificuldade = 1;
  raidAtualizarSelo();
  teamMode = false; teamSwapCd = 0;
  teamMembers = []; teamEnemies = []; teamEnemyIndex = 0; teamEnemyLevels = [];
  teamHud.classList.remove("open");
  document.querySelector(".game")?.classList.remove("sorteio-ativo");
  document.querySelector(".team-roster")?.classList.remove("selecting");
  document.querySelector(".game").classList.remove("team-selecting");
  document.getElementById("captureButton").disabled = false;
  document.getElementById("attackButton3").textContent = "TROCAR";
  atualizarHudEquipe();
}
function raidMensagem(titulo, html, aoFechar) {
  const box = document.createElement("section");
  box.className = "mp-modal open";
  box.innerHTML = `<div class="mp-box"><h2>${titulo}</h2>${html}<button type="button" class="raid-ok">CONTINUAR</button></div>`;
  document.body.appendChild(box);
  box.querySelector(".raid-ok").onclick = () => { box.remove(); aoFechar?.(); };
}

window.raidDesistir = function () {
  if (!RAID.ativo || attacking) return;
  jogoConfirmar("Desistir da Raid? Você perde o progresso e não ganha recompensa.").then((ok) => {
    if (!ok || !RAID.ativo || attacking) return;
    atualizarVida();
    raidLimpar();
    if (typeof atualizarInventario === "function") atualizarInventario();
    document.getElementById("changeButton").click();
    document.getElementById("statusText").textContent = "Você desistiu da Raid.";
  });
};

const _encerrarModoEquipeOriginal = encerrarModoEquipe;
encerrarModoEquipe = function () {
  if (!RAID.ativo) return _encerrarModoEquipeOriginal();
  const raidPerdida = RAID.numero;
  const porTempo = RAID.motivo === "tempo"; RAID.motivo = null;
  RAID.ativo = false; RAID.numero = 0; RAID.fim = 0;
  raidAtualizarSelo();
  _encerrarModoEquipeOriginal();
  document.getElementById("exitMenu").classList.remove("open");
  teamMembers = []; teamEnemies = []; teamEnemyIndex = 0; teamEnemyLevels = [];
  raidMensagem(porTempo ? "⏰ TEMPO ESGOTADO" : "💀 RAID PERDIDA", porTempo ? `<p>Passaram os ${RAID_CONFIG.limiteMinutos} minutos na Raid ${raidPerdida}/${RAID_CONFIG.totalRaids}. A sala fechou e você foi derrotado.</p><p>Sem recompensa.</p>` : `<p>Sua equipe caiu na Raid ${raidPerdida}/${RAID_CONFIG.totalRaids}.</p><p>Sem recompensa. Cure seus Pokémon e tente de novo!</p>`, () => document.getElementById("changeButton").click());
};

document.getElementById("menuExit").addEventListener("click", () => {
  if (!RAID.ativo) return;
  RAID.ativo = false; RAID.numero = 0;
  raidAtualizarSelo();
});

function raidGerarOpcoes(qtd, dif = 1) {
  const nivelExtra = Number(RAID_CONFIG.nivelExtraRecompensa[dif]) || 0;
  const pesos = RAID_CONFIG.pesosRecompensa;
  const faixas = Object.keys(pesos);
  const sortearFaixa = (lista) => {
    let t = Math.random() * lista.reduce((s, f) => s + pesos[f], 0);
    return lista.find((f) => (t -= pesos[f]) < 0) || lista[lista.length - 1];
  };
  const opcoes = [];
  for (let i = 0; i < qtd; i++) {
    let restantes = [...faixas], id = null, faixa = null;
    while (restantes.length && id === null) {
      faixa = sortearFaixa(restantes);
      const todos = [];
      for (let n = 1; n <= 1025; n++) if (n !== 493 && POKEMONS_POR_ID[n] && raridadePokemon(n) === faixa && !opcoes.some((o) => o.id === n)) todos.push(n);
      const novos = todos.filter((n) => copiasDe(n) === 0);
      const lista = novos.length ? novos : todos.filter((n) => copiasDe(n) < MAX_COPIAS);
      if (lista.length) id = lista[Math.floor(Math.random() * lista.length)];
      else restantes = restantes.filter((f) => f !== faixa);
    }
    if (id === null) continue;
    const nivelBase = typeof sortearNivelCaixa === "function" ? sortearNivelCaixa(faixa) : 1;
    opcoes.push({ id, faixa, nivel: Math.min(NIVEL_MAXIMO, nivelBase + nivelExtra) });
  }
  return opcoes;
}
function raidEntregarPokemon({ id, faixa, nivel }) {
  if (copiasDe(id) >= MAX_COPIAS) return null;
  const chave = chaveLivreParaCopia(id);
  if (chave === null || chave === undefined) return null;
  const segunda = copiasDe(id) > 0;
  const vida = calcularVidaMaxima(chave, nivel);
  const energia = energiaDoNivel(nivel);
  inventario.push(chave);
  pokemonLevels[chave] = nivel;
  pokemonStats[chave] = { health: vida, maxHealth: vida, energy: energia, maxEnergy: energia, level: nivel, xp: 0 };
  if (typeof habilidadeInicial === "function") habilidadeInicial(chave);
  if (typeof registrarCaptura === "function") registrarCaptura(id);
  return { id, faixa, nivel, segunda };
}

const RAID_ESCOLHA_CHAVE = "raidEscolhaPendente";
function raidLerEscolhaPendente() {
  try {
    const p = JSON.parse(localStorage.getItem(RAID_ESCOLHA_CHAVE) || "null");
    return p && Array.isArray(p.opcoes) && p.opcoes.length ? p : null;
  } catch (_) { return null; }
}
const RAID_ORDEM_FAIXA = { mitico: 0, lendario: 1, raro: 2, incomum: 3, comum: 4 };
function raidAbrirEscolhaPendente(aoFechar) {
  const pend = raidLerEscolhaPendente();
  if (!pend) { aoFechar?.(); return; }
  if (document.querySelector(".raid-escolha-fundo")) return;
  const opcoes = [...pend.opcoes].sort((a, b) => (RAID_ORDEM_FAIXA[a.faixa] - RAID_ORDEM_FAIXA[b.faixa]) || (b.nivel - a.nivel));
  const livres = opcoes.filter((o) => copiasDe(o.id) < MAX_COPIAS).length;
  const alvo = Math.min(pend.escolher, livres);
  const escolhidos = new Set();
  const nomeDe = (id) => pegarPokemon(id).replace(/-/g, " ");

  const fundo = document.createElement("section");
  fundo.className = "mp-modal open raid-escolha-fundo";
  const cartas = opcoes.map((o, i) => {
    const r = RARIDADES[o.faixa];
    const cheio = copiasDe(o.id) >= MAX_COPIAS;
    const tipos = typeof tiposPokemon === "function" && typeof iconeTipo === "function" ? tiposPokemon(o.id).map((t) => iconeTipo(t)).join("") : "";
    return `<button type="button" class="raid-card${cheio ? " cheio" : ""}" data-i="${i}" style="--cor:${r.cor}" ${cheio ? "disabled" : ""}>
      <span class="raid-card-check">✓</span>
      <img src="${spritePng(o.id)}" alt="" loading="lazy" draggable="false" onerror="this.onerror=null;this.style.visibility='hidden'">
      <b class="raid-card-nome">${nomeDe(o.id)}</b>
      <span class="raid-card-raridade">${r.icone} ${r.nome}</span>
      <span class="raid-card-nivel">Nível ${o.nivel}</span>
      <span class="raid-card-tipos">${tipos}</span>
      ${cheio ? `<em>Já tem ${MAX_COPIAS} cópias</em>` : copiasDe(o.id) > 0 ? "<em>2ª cópia</em>" : ""}
    </button>`;
  }).join("");
  fundo.innerHTML = `<div class="mp-box raid-escolha">
    <h2>🎁 ESCOLHA SEUS POKÉMON</h2>
    <p class="raid-escolha-info">Escolha <b>${alvo}</b> entre os <b>${opcoes.length}</b> Pokémon. Toque no card para marcar ou desmarcar.</p>
    <div class="raid-escolha-grade">${cartas}</div>
    <div class="raid-escolha-barra"><span class="raid-escolha-cont"></span><button type="button" class="raid-escolha-ok" disabled>CONFIRMAR</button></div>
  </div>`;
  document.body.appendChild(fundo);

  const cont = fundo.querySelector(".raid-escolha-cont"), ok = fundo.querySelector(".raid-escolha-ok");
  const atualizar = () => {
    cont.textContent = `${escolhidos.size}/${alvo} escolhidos`;
    ok.disabled = escolhidos.size !== alvo;
    fundo.querySelectorAll(".raid-card").forEach((c) => c.classList.toggle("marcado", escolhidos.has(Number(c.dataset.i))));
  };
  fundo.querySelectorAll(".raid-card").forEach((c) => {
    c.onclick = () => {
      const i = Number(c.dataset.i);
      if (escolhidos.has(i)) escolhidos.delete(i);
      else if (escolhidos.size < alvo) escolhidos.add(i);
      else { cont.textContent = `Máximo de ${alvo}: desmarque um para trocar`; return; }
      atualizar();
    };
  });
  const terminar = (linhas) => {
    localStorage.removeItem(RAID_ESCOLHA_CHAVE);
    fundo.remove();
    salvarInventario();
    localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
    localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
    if (typeof atualizarInventario === "function") atualizarInventario();
    raidMensagem(linhas.length ? "✅ POKÉMON RECEBIDOS" : "🎁 ESCOLHA ENCERRADA", linhas.length ? `<p><b>${linhas.join("<br>")}</b></p>` : "<p>Você já tem todas as cópias possíveis desses Pokémon.</p>", aoFechar);
  };
  if (!alvo) { terminar([]); return; }
  ok.onclick = async () => {
    if (escolhidos.size !== alvo || ok.dataset.ocupado) return;
    const nomes = [...escolhidos].map((i) => nomeDe(opcoes[i].id)).join(", ");
    ok.dataset.ocupado = "1";
    const sim = await window.jogoConfirmar?.(`Confirmar estes ${alvo} Pokémon?\n${nomes}`);
    delete ok.dataset.ocupado;
    if (!sim) return;
    const linhas = [];
    [...escolhidos].forEach((i) => {
      const e = raidEntregarPokemon(opcoes[i]);
      if (e) linhas.push(`${RARIDADES[e.faixa].icone} ${nomeDe(e.id)} (${RARIDADES[e.faixa].nome}) - Nível ${e.nivel}${e.segunda ? " (2ª cópia)" : ""}`);
    });
    terminar(linhas);
  };
  atualizar();
}
window.addEventListener("load", () => setTimeout(() => { if (!RAID.ativo && !(window.RD && window.RD.ativo)) raidAbrirEscolhaPendente(); }, 1500));
const RESET_CHANCE_BASE = 0.4, RESET_CHANCE_POR_DIF = 0.1;
function raidDarRecompensa(tipo = RAID.tipo, dif = RAID.dificuldade) {
  if (typeof registrarEvento === "function") registrarEvento("raids");
  const r = raidRecompensaTipo(tipo, dif || 1);
  const linhas = [];
  moedas += r.moedas; linhas.push(`💰 ${fmtNum(r.moedas)} moedas`);
  itens.diamante = (itens.diamante || 0) + r.diamantes; linhas.push(`💠 ${r.diamantes} diamantes`);
  itens.balaRara = (itens.balaRara || 0) + r.balas; linhas.push(`🍬 ${r.balas} Bala Rara Suprema`);
  { // 🥏 Ponto garantido por dificuldade (normal 5 · ⭐15 · ⭐⭐30 · ⭐⭐⭐45 · ⭐⭐⭐⭐60); na dupla +10
    const pts = [5, 15, 30, 45, 60][Math.min(5, Math.max(1, Number(dif) || 1)) - 1] + (tipo === "dupla" ? 10 : 0);
    itens.pontoUp = (itens.pontoUp || 0) + pts; linhas.push(`🥏 ${pts}x Ponto (+1 ponto de UP cada)`);
  }
  // 💿 MT não são mais recompensa de Raid: só se compram dos treinadores ou vêm do prêmio semanal do Hunter (1º lugar)
  const contagem = {};
  for (let i = 0; i < r.evolucao; i++) {
    const chave = Math.random() < 0.5 ? "amuletoEvolucao" : CHAVES_PEDRAS[Math.floor(Math.random() * CHAVES_PEDRAS.length)];
    itens[chave] = (itens[chave] || 0) + 1;
    const nome = nomeItemEvolucao(chave);
    contagem[nome] = (contagem[nome] || 0) + 1;
  }
  Object.entries(contagem).forEach(([nome, q]) => linhas.push(`✨ ${q}x ${nome}`));
  // Cristal de Reset: só cai em raid (chance sobe com a dificuldade)
  if (Math.random() < Math.min(1, RESET_CHANCE_BASE + RESET_CHANCE_POR_DIF * Math.max(0, (dif || 1) - 1))) { itens.resetStatus = (itens.resetStatus || 0) + 1; linhas.push("🔄 1 Cristal de Reset"); }
  const opcoes = raidGerarOpcoes(r.pokemons * RAID_CONFIG.opcoesPorEscolha, dif || 1);
  if (opcoes.length) {
    localStorage.setItem(RAID_ESCOLHA_CHAVE, JSON.stringify({ escolher: Math.min(r.pokemons, opcoes.length), opcoes }));
    linhas.push(`🎁 Escolha ${Math.min(r.pokemons, opcoes.length)} entre ${opcoes.length} Pokémon na próxima tela`);
  }
  salvarInventario();
  localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
  localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
  return linhas;
}

const _concederRecompensasEquipeOriginal = concederRecompensasEquipe;
concederRecompensasEquipe = function (status) {
  if (RAID.expirado && Date.now() - RAID.expirado < 10000) return;
  if (!RAID.ativo) return _concederRecompensasEquipeOriginal(status);
  atualizarVida();
  if (RAID.numero < RAID_CONFIG.totalRaids) {
    const feita = RAID.numero;
    raidMensagem(`✅ RAID ${feita}/${RAID_CONFIG.totalRaids} CONCLUÍDA`, `<p>Sua equipe foi totalmente curada.</p><p>Próxima raid: inimigos com nível ${raidTextoFaixa(feita + 1)}.</p>${raidEhChefe(feita + 1) ? `<p>👑 <b>RAID FINAL:</b> ${raidQtdChefes() > 1 ? `${raidQtdChefes()} Pokémon shiny aleatórios` : "1 Pokémon shiny aleatório"} com ${Math.round(RAID_CONFIG.chefe.defesa * 100)}% de defesa contra todos os golpes!</p>` : ""}`, () => {
      if (!RAID.ativo) return;
      RAID.numero = feita + 1;
      raidCurarEquipe();
      teamSwapCd = 0;
      playerId = teamMembers[0];
      playerLevel = raidNivelDe(playerId);
      playerStrength = calcularForcaNivel(playerId, playerLevel);
      raidMontarInimigos();
      raidSorteio();
    });
    return;
  }
  const difFinal = RAID.dificuldade || 1;
  const linhas = raidDarRecompensa();
  raidLimpar();
  if (typeof atualizarInventario === "function") atualizarInventario();
  raidMensagem("🏆 RAID COMPLETA!", `<p>Você venceu as ${RAID_CONFIG.totalRaids} raids!${difFinal > 1 ? ` (dificuldade ${difFinal} ${"⭐".repeat(difFinal - 1)})` : ""}</p><p><b>${linhas.join("<br>")}</b></p>`, () => raidAbrirEscolhaPendente(() => document.getElementById("changeButton").click()));
};

// Convite de Raid (aba JOGADORES): abre a Raid em dupla já com a porta combinada
window.raidAbrirComPorta = function (porta) {
  try {
    if (typeof RAID !== "undefined" && RAID.ativo) return false;
    if (inventario.length < TEAM_SIZE) { alert(`Você precisa de pelo menos ${TEAM_SIZE} Pokémon no inventário.`); return false; }
    ["extrasMenu", "playersPanel", "mainMenu"].forEach((id) => document.getElementById(id)?.classList.remove("open"));
    document.getElementById("raidButton").click();
    raidTrocarAba("dupla");
    document.getElementById("raidPorta").value = String(porta).toLowerCase();
    return true;
  } catch (e) { return false; }
};


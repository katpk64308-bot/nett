import "./conta-gate.js?v=conta2";
import { desenharTreinador, avatarPorNome } from "./avatar.js?v=av10";
import { getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, get, onValue, onDisconnect, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const app = getApp();
const database = getDatabase(app);
const playerKey = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
let roomRef, playerRef, selected = [], unsubscribe = null, state = "idle", currentRoom = "", lastSeq = 0, lastData = null, busy = false, solo = null, shown = { p: null, e: null }, resultShown = false;
let playerName = (localStorage.getItem("pokemonPlayerName") || "").trim();


const $ = (id) => document.getElementById(id);
let oppAvNome = null;
function mostrarAvatarAdversario(nome, avSala) {
  const chave = nome + "|" + (avSala || "");
  if (chave === oppAvNome) return;
  oppAvNome = chave;
  if (avSala) { desenharTreinador("trainerEnemy", avSala, nome); return; }
  avatarPorNome(database, get, ref, nome).then((av) => { if (oppAvNome === chave) { desenharTreinador("trainerEnemy", av, nome); window.treinadorMp?.definir("outro", { nome, av }); } });
}
const game = () => document.querySelector(".game");
window.mpActive = () => game().classList.contains("multiplayer-active");
const nomeMon = (id) => pegarPokemon(id).replace(/-/g, " ");

const modal = document.createElement("section");
modal.className = "mp-modal";
modal.innerHTML = `<div class="mp-box"><h2 id="mpTitulo">Multiplayer</h2><div id="mpContent"></div></div>`;
document.body.appendChild(modal);
const content = modal.querySelector("#mpContent");

let esperaOff = null;
function stopEspera() { if (esperaOff) { esperaOff(); esperaOff = null; } }
function closeModal() { stopEspera(); modal.classList.remove("open"); game().classList.remove("multiplayer-waiting"); }
function resetModal() {
  stopEspera();
  content.innerHTML = `<div class="raid-tabs"><button type="button" id="mpTabSala" class="active">SALA</button><button type="button" id="mpTabEspera">⏳ ESPERANDO</button></div><div id="mpSalaBox"><p>Crie ou entre em uma sala para jogar.</p><input id="mpRoom" maxlength="8" placeholder="Nome da sala (até 8)"><div class="mp-actions"><button id="mpEnter">ENTRAR</button><button id="mpClose">CANCELAR</button></div></div><div id="mpEsperaBox" style="display:none"><p>Jogadores esperando alguém para jogar:</p><div id="mpEsperaLista" class="espera-lista"></div><button type="button" id="mpEsperaVoltar">CANCELAR</button></div>`;
  const abrirEspera = (on) => {
    stopEspera();
    content.querySelector("#mpSalaBox").style.display = on ? "none" : "";
    content.querySelector("#mpEsperaBox").style.display = on ? "" : "none";
    content.querySelector("#mpTabSala").classList.toggle("active", !on);
    content.querySelector("#mpTabEspera").classList.toggle("active", on);
    if (!on) return;
    const lista = content.querySelector("#mpEsperaLista");
    lista.innerHTML = '<div class="espera-vazio">Procurando jogadores...</div>';
    if (!window.esperaListar) { lista.innerHTML = '<div class="espera-vazio">Lista indisponível agora.</div>'; return; }
    esperaOff = window.esperaListar("mp", (l) => window.esperaRender(lista, l, (it) => {
      if (inventario.length < TEAM_SIZE) return alert(`Você precisa de pelo menos ${TEAM_SIZE} Pokémon no inventário.`);
      showChoices(it.sala);
    }));
  };
  content.querySelector("#mpTabSala").onclick = () => abrirEspera(false);
  content.querySelector("#mpTabEspera").onclick = () => abrirEspera(true);
  const sairLobby = () => { closeModal(); $("exitMenu").classList.add("open"); };
  content.querySelector("#mpEsperaVoltar").onclick = sairLobby;
  content.querySelector("#mpClose").onclick = sairLobby;
  content.querySelector("#mpEnter").onclick = () => {
    const room = content.querySelector("#mpRoom").value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "-").slice(0, 8);
    if (!room) return alert("Digite o nome do servidor.");
    if (inventario.length < TEAM_SIZE) return alert(`Você precisa de pelo menos ${TEAM_SIZE} Pokémon no inventário.`);
    showChoices(room);
  };
}
$("multiplayerButton")?.addEventListener("click", () => {
  if (!playerName) { alert("Entre na sua conta para jogar."); return; }
  if (state !== "idle") return;
  papelSala = "";
  $("exitMenu").classList.remove("open");
  game().classList.add("multiplayer-waiting");
  resetModal();
  modal.classList.add("open");
});

window.mpEstado = () => state;
// Relógio do servidor (para o temporizador ficar igual nos dois lados)
let offsetServidor = 0;
onValue(ref(database, ".info/serverTimeOffset"), (s) => { offsetServidor = Number(s.val()) || 0; });
window.mpAgora = () => Date.now() + offsetServidor;
let papelSala = "";
let regrasEscolhidas = { potions: true, timer: 0 };
const fmtTempo = (s) => { s = Number(s) || 0; return s < 60 ? `${s}s` : `${Math.floor(s / 60)}min${s % 60 ? ` ${s % 60}s` : ""}`; };
const textoRegras = (r) => `🧪 poções ${r && r.potions === false ? "bloqueadas" : "liberadas"} · ⏱️ ${r && Number(r.timer) > 0 ? fmtTempo(r.timer) + " por jogada" : "sem tempo"}`;
window.duelaoAbrir = (room, papel) => {
  papelSala = papel || "";
  if (!playerName) { alert("Entre na sua conta para jogar."); return false; }
  if (state !== "idle") return false;
  if (inventario.length < TEAM_SIZE) { alert(`Você precisa de pelo menos ${TEAM_SIZE} Pokémon no inventário.`); return false; }
  ["exitMenu", "extrasMenu", "playersPanel", "mainMenu"].forEach((id) => $(id)?.classList.remove("open"));
  game().classList.add("multiplayer-waiting");
  resetModal();
  modal.classList.add("open");
  showChoices(room);
  return true;
};

function showChoices(room) {
  stopEspera();
  selected = [];
  regrasEscolhidas = { potions: true, timer: 0 };
  let segundos = 60;
  const cartoes = `<div class="mp-regras">
    <div class="regra"><div class="regra-txt"><b>Poções</b><small id="rgPocoesTxt">Liberadas</small></div><button type="button" id="rgPocoes" class="sw" role="switch" aria-checked="true" aria-label="Poções liberadas"></button></div>
    <div class="regra"><div class="regra-txt"><b>Temporizador</b><small id="rgTempoTxt">Sem tempo</small></div><button type="button" id="rgTempo" class="sw" role="switch" aria-checked="false" aria-label="Temporizador"></button>
      <div id="rgTempoBox" class="regra-tempo" style="display:none"><input id="rgMin" type="number" inputmode="numeric" min="0" max="30" value="1" aria-label="Minutos"> min <input id="rgSeg" type="number" inputmode="numeric" min="0" max="59" value="0" aria-label="Segundos"> s<small>de 5s a 30min</small></div></div></div><p id="rgNota" class="regras-nota"></p>`;
  content.innerHTML = `<div class="escolha-cab"><h3>Sala ${room}</h3><p>Escolha ${TEAM_SIZE} Pokémon e confirme.</p></div>${cartoes}<div class="mp-choices"></div><div class="escolha-barra"><div class="escolha-linha"><span class="escolha-slots"></span><p id="mpSelected" class="escolha-cont">0/${TEAM_SIZE} selecionados</p></div><div class="escolha-acoes"><button id="mpLeave" class="escolha-voltar">Voltar</button><button id="mpConfirm" disabled>Confirmar e esperar</button></div></div>`;
  const rg = (id) => content.querySelector("#" + id);
  const lerTempo = () => { const v = (Number(rg("rgMin").value) || 0) * 60 + (Number(rg("rgSeg").value) || 0); return Math.max(5, Math.min(1800, Math.round(v))); };
  const pintarRegras = () => {
    rg("rgPocoes").setAttribute("aria-checked", String(regrasEscolhidas.potions));
    rg("rgPocoesTxt").textContent = regrasEscolhidas.potions ? "Liberadas" : "Bloqueadas";
    rg("rgTempo").setAttribute("aria-checked", String(regrasEscolhidas.timer > 0));
    rg("rgTempoTxt").textContent = regrasEscolhidas.timer > 0 ? "Ligado" : "Sem tempo";
    rg("rgTempoBox").style.display = regrasEscolhidas.timer > 0 ? "" : "none";
  };
  const travarRegras = (r, nota) => {
    regrasEscolhidas = { potions: !(r && r.potions === false), timer: Number(r && r.timer) > 0 ? Number(r.timer) : 0 };
    if (regrasEscolhidas.timer > 0) { rg("rgMin").value = Math.floor(regrasEscolhidas.timer / 60); rg("rgSeg").value = regrasEscolhidas.timer % 60; }
    pintarRegras();
    content.querySelectorAll(".mp-regras button, .mp-regras input").forEach((e) => { e.disabled = true; });
    rg("rgNota").textContent = nota;
  };
  rg("rgPocoes").onclick = () => { regrasEscolhidas.potions = !regrasEscolhidas.potions; pintarRegras(); };
  rg("rgTempo").onclick = () => { regrasEscolhidas.timer = regrasEscolhidas.timer > 0 ? 0 : (segundos = lerTempo() || 60); pintarRegras(); };
  const aoMudarTempo = () => { if (regrasEscolhidas.timer > 0) { regrasEscolhidas.timer = lerTempo(); rg("rgMin").value = Math.floor(regrasEscolhidas.timer / 60); rg("rgSeg").value = regrasEscolhidas.timer % 60; } };
  rg("rgMin").onchange = aoMudarTempo; rg("rgSeg").onchange = aoMudarTempo;
  pintarRegras();
  if (papelSala === "convidado") travarRegras(null, "As regras são definidas por quem te convidou (aparecem quando a partida começa).");
  else {
    rg("rgNota").textContent = papelSala === "convidante" ? "Você define as regras deste duelo." : "Quem criar a sala define as regras. Se não mexer, fica tudo como antes.";
    get(ref(database, `rooms/${room}`)).then((snap) => {
      const v = snap.val();
      if (papelSala !== "convidante" && v && v.rules && Object.keys(v.players || {}).length >= 1 && v.match?.status !== "finished") travarRegras(v.rules, "Regras definidas por quem criou a sala.");
      else if (papelSala === "convidado" && v && v.rules) travarRegras(v.rules, "Regras definidas por quem te convidou.");
    }).catch(() => {});
  }
  const grid = content.querySelector(".mp-choices");
  grid.innerHTML = inventarioFavoritosPrimeiro().map((id) => `<button class="mp-choice" data-id="${id}"><img src="${spritePng(id)}" alt="" loading="lazy" decoding="async"><span>${nomeMon(id)}</span><small class="inventory-types" data-tipos="${id}">${htmlTiposPokemon(id)}</small></button>`).join("");
  Promise.all(inventario.map((id) => carregarTiposPokemon(id))).then(() => grid.querySelectorAll("[data-tipos]").forEach((el) => el.innerHTML = htmlTiposPokemon(Number(el.dataset.tipos))));
  if (window.melhorarEscolha) window.melhorarEscolha(grid);
  // mesmo visual da aba Jogador: pontos de status no card + gráfico (pentágono) do Pokémon tocado
  if (window.pjGraficoSvg) {
    const somaPts = (k) => window.pjStatsDe(k).reduce((x, y) => x + y, 0);
    grid.querySelectorAll(".mp-choice[data-id]").forEach((c) => { if (!c.querySelector(".pj-st")) c.insertAdjacentHTML("beforeend", `<small class="pj-st">📊 ${somaPts(Number(c.dataset.id))} pts</small>`); });
    const gBox = document.createElement("div");
    gBox.className = "pj-grafico"; gBox.style.cssText = "display:none;margin:8px auto;max-width:190px";
    gBox.innerHTML = `<div class="pj-graf-svg"></div><div class="pj-legenda">${window.pjLegendaHtml()}</div>`;
    grid.parentNode.insertBefore(gBox, grid);
    grid.addEventListener("click", (ev) => {
      const c = ev.target.closest(".mp-choice[data-id]"); if (!c) return;
      gBox.style.display = ""; gBox.querySelector(".pj-graf-svg").innerHTML = window.pjGraficoSvg(window.pjStatsDe(Number(c.dataset.id)));
    });
  }
  grid.querySelectorAll("button").forEach((button) => button.onclick = () => {
    const id = Number(button.dataset.id);
    if (selected.includes(id)) selected = selected.filter((x) => x !== id);
    else if (selected.length < TEAM_SIZE) selected.push(id);
    button.classList.toggle("selected", selected.includes(id));
    content.querySelector("#mpSelected").textContent = `${selected.length}/${TEAM_SIZE} selecionados`;
    content.querySelector("#mpConfirm").disabled = selected.length !== TEAM_SIZE;
  });
  content.querySelector("#mpLeave").onclick = resetModal;
  content.querySelector("#mpConfirm").onclick = () => {
    const bloqueado = selected.find((id) => window.motivoIndisponivel?.(id));
    if (bloqueado) { alert(`${nomeMon(bloqueado)} está ${window.motivoIndisponivel(bloqueado).toLowerCase()}. Escolha outro Pokémon.`); return; }
    joinRoom(room);
  };
}

function buildMon(id) {
  const saved = pokemonStats[id] || {};
  const level = Number(saved.level || pokemonLevels[id] || 1);
  const maxHealth = Number(saved.maxHealth) > 0 ? Number(saved.maxHealth) : calcularVidaMaxima(id, level);
  const maxEnergy = Number(saved.maxEnergy) > 0 ? Number(saved.maxEnergy) : energiaDoNivel(level);
  return { id: especieDe(id), k: id, rgb: ehRGB(id) ? 1 : 0, pts: window.inimigoPtsDeMon?.(id) || null, level, health: maxHealth, maxHealth, energy: maxEnergy, maxEnergy, xp: Number(saved.xp || 0), strength: calcularForcaNivel(id, level), mgOk: { m: (typeof megaLiberada === "function" && megaLiberada(id)) ? 1 : 0, g: (typeof gmaxLiberada === "function" && gmaxLiberada(id)) ? 1 : 0 }, megaC: (typeof megaPodeTer === "function" && megaPodeTer(id)) ? MEGA_CONFIG.ataquesNecessarios : 0, cd: 0, cd1: 0, cd2: 0, cd3: 0, evasion: Math.min(40, Number(evasaoPokemon[id] || 0)), luck: Math.min(40, Number((pokemonStats[id]||{}).sorte||0)), skill: mpSlotsHabilidade(id)[0] || null, skills: mpSlotsHabilidade(id) };
}

async function joinRoom(room) {
  content.innerHTML = `<h3>SALA: ${room}</h3><p id="mpStatus">Conectando...</p>`;
  try {
    roomRef = ref(database, `rooms/${room}`);
    playerRef = ref(database, `rooms/${room}/players/${playerKey}`);
    const me = { name: playerName, av: localStorage.getItem("pokemonAvatar") || "", team: selected, mons: selected.map(buildMon), active: 0, joinedAt: Date.now() };
    const result = await runTransaction(roomRef, (cur) => {
      cur = cur || {};
      if (cur.match?.status === "finished") cur = {};
      const players = cur.players || {};
      if (!players[playerKey] && Object.keys(players).length >= 2) return;
      if (Object.keys(players).length < 2) delete cur.match;
      players[playerKey] = me;
      cur.players = players;
      const minhasRegras = { potions: regrasEscolhidas.potions !== false, timer: Number(regrasEscolhidas.timer) > 0 ? Math.max(5, Math.min(1800, Math.round(Number(regrasEscolhidas.timer)))) : 0 };
      if (papelSala === "convidante") cur.rules = minhasRegras;
      else if (papelSala !== "convidado" && !cur.rules) cur.rules = minhasRegras;
      const keys = Object.keys(players);
      if (keys.length === 2 && !cur.match) {
        const starter = keys[Math.random() < 0.5 ? 0 : 1];
        keys.forEach((k) => { players[k].escolher = true; });   // cada um escolhe o Pokémon inicial
        cur.match = { id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, status: "playing", starter, turn: starter, seq: 0, scene: 1 + Math.floor(Math.random() * (window.TOTAL_CENARIOS || 6)) };
        if (cur.rules && Number(cur.rules.timer) > 0) cur.match.deadline = window.mpAgora() + Number(cur.rules.timer) * 1000 + 4000;
      }
      return cur;
    });
    if (!result.committed) {
      content.innerHTML = `<h3>SALA CHEIA</h3><p>Essa sala já tem 2 jogadores. Escolha outro nome.</p><button id="mpBack">VOLTAR</button>`;
      content.querySelector("#mpBack").onclick = resetModal;
      return;
    }
    onDisconnect(playerRef).remove();
    currentRoom = room; state = "waiting"; lastSeq = 0; lastData = null; resultShown = false; shown = { p: null, e: null };
    content.innerHTML = `<h3>SALA: ${room}</h3><p id="mpStatus">Aguardando outro jogador...</p><button id="mpCancel">SAIR</button>`;
    content.querySelector("#mpCancel").onclick = async () => { await leaveRoom(); resetModal(); };
    unsubscribe = onValue(roomRef, (snap) => handleData(snap.val()));
  } catch (error) {
    console.error("Erro no multiplayer Firebase:", error);
    state = "idle";
    content.innerHTML = `<h3>ERRO AO ENTRAR</h3><p>Não foi possível conectar à sala.</p><small>${error.code || error.message || "Verifique a conexão e as regras do Firebase."}</small><br><button id="mpErrorClose">VOLTAR</button>`;
    content.querySelector("#mpErrorClose").onclick = resetModal;
  }
}

async function leaveRoom() {
  if (unsubscribe) { unsubscribe(); unsubscribe = null; }
  const r = roomRef, k = playerKey, pr = playerRef;
  state = "idle"; roomRef = null;
  if (!r) return;
  try {
    if (pr) await onDisconnect(pr).cancel().catch(() => {});
    await runTransaction(r, (cur) => {
      if (!cur) return cur;
      if (cur.players) delete cur.players[k];
      if (!cur.players || !Object.keys(cur.players).length) return null;
      return cur;
    });
  } catch (e) { console.warn("Falha ao sair da sala", e); }
}

function finish(winner, reason) {
  return runTransaction(roomRef, (cur) => {
    if (!cur?.match || cur.match.status !== "playing") return;
    cur.match.status = "finished"; cur.match.winner = winner; cur.match.reason = reason;
    return cur;
  });
}
window.multiplayerSurrender = () => {
  if (state !== "playing" || !roomRef || !lastData) return;
  jogoConfirmar("Deseja mesmo desistir da partida?").then((ok) => {
    if (!ok || state !== "playing" || !roomRef || !lastData) return;
    const opp = Object.keys(lastData.players || {}).find((k) => k !== playerKey);
    if (opp) { mudarHonra(-15, "desistiu"); finish(opp, "surrender"); }
  });
};

function handleData(data) {
  if (!data || state === "idle") return;
  lastData = data;
  const players = data.players || {};
  const count = Object.keys(players).length;
  if (state === "waiting") {
    if (count < 2 || data.match?.status !== "playing") return;
    startLocal(data);
    return;
  }
  if (data.match?.status === "finished") { showResult(data); return; }
  if (state === "playing" && count < 2) {
    finish(playerKey, "left");
    return;
  }
  if (state === "playing") render(data);
}

async function startLocal(data) {
  state = "playing";
  solo = { playerId, enemyId, cenario: window.cenarioAtual?.() };
  window.definirCenario?.(data.match.scene);
  closeModal();
  const g = game();
  g.classList.add("multiplayer-active");
  window.treinadorMp?.duelo(Object.entries(data.players).find(([k]) => k !== playerKey)?.[1]);   // meu treinador e o do adversário entram em campo
  ["exitMenu", "mainMenu"].forEach((id) => $(id).classList.remove("open"));
  document.querySelector(".inventory")?.classList.remove("open");
  teamMode = true;
  teamHud.classList.add("open");
  const ids = Object.values(data.players).flatMap((p) => p.mons.map((m) => m.id));
  // Não espera os tipos carregarem para mostrar a escolha do Pokémon: carrega em segundo plano e redesenha quando terminar
  const tiposProntos = Promise.race([Promise.all(ids.map((id) => carregarTiposPokemon(id))), new Promise((r) => setTimeout(r, 8000))]);
  const opp = Object.entries(data.players).find(([k]) => k !== playerKey)?.[1];
  const starterName = data.match.starter === playerKey ? playerName : opp?.name || "Adversário";
  lastSeq = Number(data.match.seq || 0);
  render(data, `Sorteio: ${starterName} começa! ${data.match.turn === playerKey ? "É sua vez." : "Aguarde sua vez."} Regras: ${textoRegras(data.rules)}.`);
  tiposProntos.then(() => { if (state === "playing" && lastData && lastData.match?.status === "playing") render(lastData); });
}

function render(data, message) {
  const players = data.players, oppKey = Object.keys(players).find((k) => k !== playerKey);
  const me = players[playerKey], opp = players[oppKey];
  if (!me || !opp) return;
  const mm = me.mons[me.active], om = opp.mons[opp.active];
  const m = data.match;
  const myTurn = m.status === "playing" && m.turn === playerKey && !me.escolher && !opp.escolher;

  playerId = mm.id; playerLevel = mm.level; playerStrength = mm.strength; playerXp = mm.xp;
  playerHealth = mm.health; playerMaxHealth = mm.maxHealth; playerEnergy = mm.energy; playerMaxEnergy = mm.maxEnergy;
  enemyId = om.id; enemyLevel = om.level; enemyHealth = om.health; enemyMaxHealth = om.maxHealth; enemyEnergy = om.energy; enemyMaxEnergy = om.maxEnergy;
  teamMembers = me.mons.map((x) => x.id); teamEnemies = opp.mons.map((x) => x.id); teamEnemyIndex = opp.active;

  const velhoP = me.mons.find((x) => x.id === shown.p), velhoE = opp.mons.find((x) => x.id === shown.e);
  if (mm.health <= 0 || (shown.p && shown.p !== mm.id && velhoP && velhoP.health <= 0)) window.desaparecerPokemon?.("player");
  if (om.health <= 0 || (shown.e && shown.e !== om.id && velhoE && velhoE.health <= 0)) window.desaparecerPokemon?.("enemy");
  const assP = (mm.k ?? mm.id) + "|" + (window.mpMegaFormaId?.(mm) || ""), assE = (om.k ?? om.id) + "|" + (window.mpMegaFormaId?.(om) || "");
  window.mpMegaForma = { player: window.mpMegaFormaId?.(mm) || null, enemy: window.mpMegaFormaId?.(om) || null };
  // mesma criatura com a forma Mega/G-Max mudando (entrou ou saiu): toca a animação de transformação, nos DOIS lados
  const mudouForma = (ant, atual) => !!ant && ant !== atual && ant.split("|")[0] === atual.split("|")[0];
  const transP = mudouForma(shown.pa, assP) && mm.health > 0, transE = mudouForma(shown.ea, assE) && om.health > 0;
  const imgP = $("playerSprite"), imgE = $("enemySprite"), srcP = imgP?.src, srcE = imgE?.src;
  if (!(me.escolher && mm.health > 0) && (shown.p !== mm.id || shown.pa !== assP)) { mostrarPokemon(mm.k ?? mm.id, "player"); shown.p = mm.id; shown.pa = assP; if (transP && imgP?.dataset.desaparecendo !== "1") window.animarTransformacaoBatalha?.(srcP, "player"); }
  if (!(opp.escolher && om.health > 0) && (shown.e !== om.id || shown.ea !== assE)) { window.rgbInimigo = !!om.rgb; window.rgbInimigoId = om.k ?? om.id; mostrarPokemon(om.k ?? om.id, "enemy"); shown.e = om.id; shown.ea = assE; if (transE && imgE?.dataset.desaparecendo !== "1") window.animarTransformacaoBatalha?.(srcE, "enemy"); }
  atualizarVida(); atualizarXp();
  $("enemyTrainerName").textContent = opp.name || "Adversário";
  mostrarAvatarAdversario(opp.name || "", opp.av);
  const icones = (mon, p) => (mon.dot && mon.dot.t > 0 ? ` 🔥${mon.dot.t}` : "") + (Number(p.stun) > 0 ? ` ⚡${p.stun}` : "") + (mon.reflect ? " 🪞" : "") + (typeof iconesFx === "function" ? iconesFx(mon.fx) : "") + (Number(mon.bF) > 0 ? ` 💪${mon.bF}` : "") + (Number(mon.bD) > 0 ? ` 🛡️${mon.bD}` : "");
  $("enemyInfo").textContent = `Nível ${om.level} • Vivos: ${mpMonVivos(opp)}/${opp.mons.length}` + icones(om, opp);
  $("playerInfo").textContent = `Nível ${mm.level} • Vivos: ${mpMonVivos(me)}/${me.mons.length}` + icones(mm, me);

  const adP = mpAdaptado(mm), adE = mpAdaptado(om);
  if (shown.adP !== adP) { shown.adP = adP; const el = document.getElementById("playerType"); if (el) el.innerHTML = `Tipo: ${adP ? '<span class="tipo-badge">❔ <b>???</b></span>' : htmlTiposPokemon(mm.id)}`; }
  if (shown.adE !== adE) { shown.adE = adE; const el = document.getElementById("enemyType"); if (el) el.innerHTML = `Tipo: ${adE ? '<span class="tipo-badge">❔ <b>???</b></span>' : htmlTiposPokemon(om.id)}`; }
  const cd = Number(mm.cd || 0);
  $("attackButton").textContent = mm.energy >= ENERGIA_ATAQUE_COMUM ? "Atacar!" : "Esforço!";
  $("attackButton3").textContent = "TROCAR";
  $("attackButton").disabled = !myTurn;
  $("attackButton3").disabled = !myTurn || me.mons.length < 2;
  $("potionButton").disabled = !myTurn || data.rules?.potions === false;
  $("potionButton").style.display = data.rules?.potions === false ? "none" : "";
  const sk = mm.skill && typeof HABILIDADES !== "undefined" ? HABILIDADES[mm.skill] : null;
  const heavyOk = myTurn && mm.energy >= (sk ? sk.energia : ENERGIA_ATAQUE_PESADO) && cd <= 0;
  $("attackButton2").textContent = sk ? (typeof GOLPES_ATIVOS !== "undefined" && GOLPES_ATIVOS && sk.golpe && typeof golpeRotulo === "function" ? golpeRotulo(mm.skill) : sk.nome.toUpperCase()) : "ATAQUE 2";
  $("attackButton2").disabled = !myTurn;
  $("attackButton2").classList.toggle("heavy-ready", heavyOk);
  $("attackButton2").classList.toggle("heavy-unready", !heavyOk);
  window.mpSlotsExtraUI?.(mm, myTurn);
  $("giveUpButton").disabled = false;
  {
    const par = { 311: 312, 312: 311 }[mm.id], emDupla = !!(mm.fx && mm.fx.dupla);
    const db = $("duoButton");
    if (db) { db.style.display = par && me.mons.some((m, i) => i !== me.active && m.id === par) ? "block" : "none"; db.disabled = !myTurn || emDupla; db.classList.toggle("duo-ativa", emDupla); }
    window.duoSprite?.(emDupla && par ? par : null);
    // o adversário também chamou o parceiro (Plusle/Minun): mostra os dois no lado dele
    const parO = { 311: 312, 312: 311 }[om.id], emDuplaO = !!(om.fx && om.fx.dupla) && om.health > 0;
    const outroO = parO ? (opp.mons.find((x) => x.id === parO && x.merged) || opp.mons.find((x) => x.id === parO)) : null;
    window.duoSpriteOutro?.("inimigo", "enemySprite", emDuplaO && parO ? (outroO?.k ?? parO) : null, "esq");
  }
  window.mpMegaBotaoUI?.(mm, myTurn);
  window.mpHud();

  const last = m.last;
  let texto = message || "";
  if (last && last.seq > lastSeq) {
    lastSeq = last.seq;
    texto = animate(last, me, opp);
  }
  window.treinadorMp?.escolha(!!me.escolher, mm.health > 0 ? 0 : 1300);   // abre a escolha do Pokémon
  const turno = me.escolher ? (mm.health > 0 ? "Escolha seu Pokémon inicial!" : "Escolha outro Pokémon!") : opp.escolher ? `${opp.name || "Adversário"} está escolhendo o Pokémon...` : myTurn ? "É a sua vez!" : `Vez de ${opp.name || "adversário"}...`;
  if (texto || !$("statusText").textContent) $("statusText").textContent = `${texto} ${turno}`.trim();
  else if (!message) $("statusText").textContent = $("statusText").textContent.replace(/(É a sua vez!|Vez de .*\.\.\.|Escolha seu Pokémon inicial!|Escolha outro Pokémon!|.* está escolhendo o Pokémon\.\.\.)$/, turno);
}

function animate(last, me, opp) {
  const mine = last.by === playerKey;
  const atk = $(mine ? "playerSprite" : "enemySprite"), def = $(mine ? "enemySprite" : "playerSprite");
  const atkName = nomeMon(last.from), defName = nomeMon(last.to);
  const who = mine ? "Você" : (opp.name || "Adversário");
  if (last.kind === "timeout") return `⏱️ ${who} demorou demais e perdeu a vez!`;
  if (last.kind === "potion") {
    let tp = `${who} usou Poção de cura ${last.nivel} em ${nomeMon(last.to)} e recuperou ${last.heal} de vida.`;
    if (last.dotDmg) tp += ` ${nomeMon(last.dotId)} sofreu ${last.dotDmg} de dano contínuo.` + (last.dotFainted ? " Foi derrotado!" : "");
    if (last.skipped) tp += " O adversário está paralisado e perdeu o turno!";
    return tp;
  }
  if (last.kind === "buff" || last.kind === "xp" || last.kind === "evolve") {
    let ti = last.kind === "buff"
      ? `${who} usou Poção de ${last.buff === "forca" ? "força em" : "defesa em"} ${nomeMon(last.to)}: ${last.buff === "forca" ? "+50% de dano nos próximos 3 ataques!" : "-50% de dano nos próximos 3 golpes!"}`
      : last.kind === "xp"
        ? `${who} deu ${last.ganho} de XP para ${nomeMon(last.to)}` + (last.subiu ? ` e ele subiu para o nível ${last.lvl}!` : ".")
        : `${who} usou o Amuleto de Evolução: ${nomeMon(last.was)} evoluiu para ${nomeMon(last.to)}!`;
    if (last.dotDmg) ti += ` ${nomeMon(last.dotId)} sofreu ${last.dotDmg} de dano contínuo.` + (last.dotFainted ? " Foi derrotado!" : "");
    if (last.skipped) ti += " O adversário está paralisado e perdeu o turno!";
    return ti;
  }
  if (last.kind === "dupla") {
    let td = `🪬 ${who}: ${atkName} chamou ${nomeMon(last.to)}! Juntos: 2,5× de dano (1,5× se o alvo resiste), 2× de defesa, vida e energia somadas!`;
    if (last.dotDmg) td += ` ${nomeMon(last.dotId)} sofreu ${last.dotDmg} de dano contínuo.` + (last.dotFainted ? " Foi derrotado!" : "");
    if (last.skipped) td += " O adversário está paralisado e perdeu o turno!";
    return td;
  }
  if (last.kind === "mega") {
    if (mine && typeof registrarEvento === "function") registrarEvento("megas");
    let tm = `${last.gmax ? "🦖" : "⚡"} ${who}: ${atkName} fez ${last.gmax ? "Gigantamax" : "Mega Evolução"}! +${MEGA_CONFIG.danoExtra}% de dano e -${MEGA_CONFIG.defesaExtra}% de dano recebido por ${last.turnos || MEGA_CONFIG.turnos} turnos.`;
    return tm;
  }
  if (last.kind === "swap") return `${who} trocou ${atkName} por ${nomeMon(last.to)}.`;
  if (last.kind === "escolha") return `${who} escolheu ${nomeMon(last.to)}!`;
  atk.classList.remove("attacking"); def.classList.remove("hit"); void atk.offsetWidth;
  atk.classList.add("attacking");
  setTimeout(() => { def.classList.add("hit"); mostrarEficacia(mine ? "enemy" : "player", last.dodged ? "esquivou" : last.mult); }, 230);
  if (last.superMG) setTimeout(() => window.megaAvisoSuperMG?.(mine ? "enemy" : "player"), 900);
  setTimeout(() => { atk.classList.remove("attacking"); def.classList.remove("hit"); }, 1200);
  const hab = last.kind === "skill" && typeof HABILIDADES !== "undefined" ? HABILIDADES[last.skill] : null;
  const golpe = hab ? hab.nome : last.kind === "heavy" ? "Ataque pesado" : last.weak ? "Esforço (sem energia)" : nomeGolpePorTipo(last.tipo).replace("!", "");
  let t = `${atkName} usou ${golpe}.`;
  if (last.reflected) t += ` ${defName} devolveu o ataque! ${last.dmg} de dano voltou para ${atkName}.` + (last.attFainted ? ` ${atkName} foi derrotado!` : "");
  else if (last.fxTxt) t += ` ${last.fxTxt}`;
  else if (hab && hab.refletir) t += " O próximo ataque recebido será devolvido!";
  else if (hab && hab.atordoar) t += ` ${defName} perde ${hab.atordoar} turnos!`;
  else if (last.dodged) t += ` ${defName} esquivou!`;
  else {
    t += ` Causou ${last.dmg} de dano em ${defName}.`;
    if (last.mult === 0) t += " Sem efeito!"; else if (last.mult > 1) t += " Super eficaz!"; else if (last.mult < 1) t += " Não muito eficaz...";
    if (last.sd > 0 && last.dmg > 0 && !last.dodged) t += ` 🛡️ Defesa especial (-${formatarDefesa(last.sd)})!`;
  }
  if (last.fxNote) t += last.fxNote;
  if (last.superMG) t += ` ⚡✨ SUPER MG! A transformação de ${atkName} ganhou +${last.superMG} turnos (${last.megaTurnos} restantes)!`;
  if (last.regen) t += ` 🌿 ${atkName} regenerou ${last.regen} de vida.`;
  if (last.dotOn) t += ` ${defName} vai sofrer ${hab.dot.dano} por ${hab.dot.turnos} turnos.`;
  if (last.fainted) t += ` ${defName} foi derrotado!`;
  if (last.dotDmg) t += ` ${nomeMon(last.dotId)} sofreu ${last.dotDmg} de dano contínuo.` + (last.dotFainted ? " Foi derrotado!" : "");
  if (last.skipped) t += " O adversário está paralisado e perdeu o turno!";
  return t;
}

// Temporizador do duelo (só aparece se a regra estiver ligada)
const relogio = document.createElement("div");
relogio.id = "mpTimer";
relogio.style.cssText = "position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:3000;padding:4px 12px;border-radius:999px;background:#000b;color:#fff;font-weight:800;font-size:14px;display:none;border:2px solid #79d9ff";
document.body.appendChild(relogio);
let ultimoTimeout = { seq: -1, quando: 0 };
setInterval(() => {
  const d = lastData;
  const ativo = state === "playing" && d && d.match && d.match.status === "playing" && Number(d.rules && d.rules.timer) > 0 && Number(d.match.deadline) > 0;
  if (!ativo) { relogio.style.display = "none"; return; }
  const resta = Number(d.match.deadline) - window.mpAgora();
  const s = Math.max(0, Math.ceil(resta / 1000));
  const minha = d.match.turn === playerKey;
  relogio.style.display = "block";
  relogio.style.borderColor = s <= 10 ? "#ff5a5a" : "#79d9ff";
  relogio.textContent = `⏱️ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} · ${minha ? "sua vez" : "vez do adversário"}`;
  if (resta < -400 && roomRef && (ultimoTimeout.seq !== d.match.seq || Date.now() - ultimoTimeout.quando > 4000)) {
    ultimoTimeout = { seq: d.match.seq, quando: Date.now() };
    runTransaction(roomRef, (cur) => mpApplyAction(cur, playerKey, { kind: "timeout", seq: d.match.seq, turn: d.match.turn })).catch(() => {});
  }
}, 500);

window.mpSwapCd = () => Number(lastData?.players?.[playerKey]?.swapCd || 0);
window.mpHud = () => {
  if (!lastData?.players) return;
  const oppKey = Object.keys(lastData.players).find((k) => k !== playerKey);
  const me = lastData.players[playerKey], opp = lastData.players[oppKey];
  if (!me || !opp) return;
  const om = opp.mons[opp.active], mm = me.mons[me.active];
  window.inimigoRadarCard?.(om.pts || null);
  $("teamActiveName").textContent = `${nomeMon(om.id)} (${opp.name || "Adversário"})`;
  $("teamActiveType").innerHTML = htmlTipoIcones(om.id, true);
  $("teamActiveInfo").textContent = `${opp.name || "Adversário"} • Vivos: ${mpMonVivos(opp)}/${opp.mons.length}` + (om.dot && om.dot.t > 0 ? ` 🔥${om.dot.t}` : "") + (Number(opp.stun) > 0 ? ` ⚡${opp.stun}` : "") + (om.reflect ? " 🪞" : "");
  $("teamActiveLevel").textContent = `LEVEL ${om.level}`;
  $("teamActiveHealth").textContent = `${om.health}/${om.maxHealth}`;
  $("teamActiveEnergy").textContent = `${om.energy}/${om.maxEnergy}`;
  $("teamActiveHealthBar").style.width = `${om.health / om.maxHealth * 100}%`;
  $("teamActiveEnergyBar").style.width = `${om.energy / om.maxEnergy * 100}%`;
  preencherReservas(opp.mons.map((m, i) => ({ id: m.id, k: m.k, rgb: !!m.rgb, especie: m.id, derrotado: m.health <= 0, i })).filter((x) => x.i !== opp.active));
  $("teamRosterName").textContent = nomeMon(mm.id);
  $("teamRosterLevel").textContent = `LEVEL ${mm.level}`;
  $("teamRosterXp").textContent = `XP: ${mm.xp}/100` + (Number(me.swapCd) > 0 ? ` • TROCA em ${me.swapCd}` : "");
  $("teamRosterEnergy").textContent = `ENERGIA: ${mm.energy}/${mm.maxEnergy}`;
  $("teamRosterType").innerHTML = htmlTiposPokemon(mm.id);
  $("teamRosterGrid").innerHTML = me.mons.map((m, i) => htmlCartaoTroca({ id: m.id, k: m.k, rgb: !!m.rgb, especie: m.id, nome: nomeMon(m.id), level: m.level, health: m.health, maxHealth: m.maxHealth, energy: m.energy, maxEnergy: m.maxEnergy, ativo: i === me.active, attr: `data-index="${i}"` })).join("");
  document.querySelectorAll(".team-roster-pokemon").forEach((b) => b.onclick = () => {
    if (lastData?.players?.[playerKey]?.escolher) { mpAction({ kind: "escolha", idx: Number(b.dataset.index) }); return; }   // escolha do Pokémon que entra
    if (lastData?.match?.turn !== playerKey) { $("statusText").textContent = "Você só pode trocar de Pokémon na sua vez!"; return; }
    const cdT = Number(lastData?.players?.[playerKey]?.swapCd || 0);
    if (cdT > 0) { $("statusText").textContent = `Você só poderá trocar de Pokémon de novo em ${cdT} turno${cdT > 1 ? "s" : ""} (ou se o seu Pokémon for derrotado).`; return; }
    mpAction({ kind: "swap", idx: Number(b.dataset.index) });
  });
};

const potionModal = document.createElement("section");
potionModal.className = "mp-modal";
potionModal.innerHTML = `<div class="mp-box"><h2>ITENS</h2><div id="potionContent"></div></div>`;
document.body.appendChild(potionModal);

const ITENS_MP = [
  ...[1, 2, 3, 4, 5].map((n) => ({ chave: `pocaoCura${n}`, ico: "🧪", nome: `Cura ${n}`, info: `+${n * 20}% de vida`, kind: "potion", nivel: n })),
  { chave: "forca3Turnos", ico: "💪", nome: "Força", info: "+50% dano por 3 ataques", kind: "buff", buff: "forca" },
  { chave: "defesa3Turnos", ico: "🛡️", nome: "Defesa", info: "-50% dano por 3 golpes", kind: "buff", buff: "defesa" },
  ...[1, 2, 3].map((n) => ({ chave: `xpPocao${n}`, ico: "⭐", nome: `XP ${n}`, info: `+${[50, 100, 200][n - 1]} XP`, kind: "xp", nivel: n }))
];
const chaveItemMp = (a) => a.kind === "potion" ? `pocaoCura${a.nivel}` : a.kind === "buff" ? (a.buff === "forca" ? "forca3Turnos" : "defesa3Turnos") : a.kind === "xp" ? `xpPocao${a.nivel}` : "amuletoEvolucao";
const ehItemMp = (a) => ["potion", "buff", "xp"].includes(a.kind);
function motivoAlvoItemMp(item, m) {
  if (m.health <= 0) return "DERROTADO";
  if (item.kind === "potion" && m.health >= m.maxHealth) return "Vida cheia";
  if (item.kind === "xp" && Number(m.level) >= NIVEL_MAXIMO) return "Nível máximo";
  return "";
}
function fecharItensMp() { potionModal.classList.remove("open"); }
function openPotionModal() {
  const status = $("statusText");
  if (state !== "playing" || !lastData) return;
  if (lastData.match.turn !== playerKey) { status.textContent = "Não é a sua vez!"; return; }
  const me = lastData.players[playerKey];
  const box = potionModal.querySelector("#potionContent");
  const disponiveis = ITENS_MP.filter((it) => Number(itens[it.chave] || 0) > 0);
  if (!disponiveis.length) {
    box.innerHTML = `<p>Você não tem itens para usar.</p><button id="potionClose" type="button">FECHAR</button>`;
    box.querySelector("#potionClose").onclick = fecharItensMp;
    potionModal.classList.add("open");
    return;
  }
  let item = disponiveis[0];
  box.innerHTML = `<p>Usar um item gasta a sua vez.</p><p>1. Escolha o item</p><div class="mp-choices" id="potionChoices">${disponiveis.map((it) => `<button type="button" class="mp-choice ${it === item ? "selected" : ""}" data-chave="${it.chave}"><i class="item-emoji">${it.ico || "📦"}</i><span>${it.nome}</span><small>${it.info}</small><small>x${itens[it.chave]}</small></button>`).join("")}</div><p>2. Escolha o Pokémon</p><div class="mp-choices" id="potionTargets"></div><button id="potionClose" type="button">CANCELAR</button>`;
  const desenharAlvos = () => {
    box.querySelector("#potionTargets").innerHTML = me.mons.map((m, i) => { const bloqueio = motivoAlvoItemMp(item, m); return `<button type="button" class="mp-choice" data-idx="${i}" ${bloqueio ? "disabled" : ""}><img src="${spritePng(m.k ?? m.id)}" alt="${nomeMon(m.id)}"><span>${nomeMon(m.id)}</span><small>${bloqueio || `Nv ${m.level} · Vida ${m.health}/${m.maxHealth}`}</small></button>`; }).join("");
    box.querySelectorAll("#potionTargets .mp-choice").forEach((b) => b.onclick = async () => {
      const idx = Number(b.dataset.idx);
      const acao = { kind: item.kind, idx };
      if (item.nivel) acao.nivel = item.nivel;
      if (item.buff) acao.buff = item.buff;
      if (item.kind === "evolve") {
        const id = me.mons[idx].id;
        const destino = typeof proximaEvolucao === "function" ? await proximaEvolucao(id) : null;
        if (!destino || !POKEMONS_POR_ID[destino]) { status.textContent = `${nomeMon(id)} não possui próxima evolução.`; return; }
        if (copiasDe(destino) >= MAX_COPIAS || me.mons.some((m) => m.id === destino)) { status.textContent = `Você já possui ${nomeMon(destino)}. O amuleto não foi gasto.`; return; }
        acao.to = destino;
      }
      fecharItensMp();
      mpAction(acao);
    });
  };
  box.querySelectorAll("#potionChoices .mp-choice").forEach((b) => b.onclick = () => {
    item = disponiveis.find((it) => it.chave === b.dataset.chave);
    box.querySelectorAll("#potionChoices .mp-choice").forEach((x) => x.classList.toggle("selected", x === b));
    desenharAlvos();
  });
  box.querySelector("#potionClose").onclick = fecharItensMp;
  desenharAlvos();
  potionModal.classList.add("open");
}
$("potionButton").addEventListener("click", openPotionModal);

async function mpAction(a) {
  const status = $("statusText");
  if (state !== "playing" || !lastData) return;
  if (a.kind === "escolha") {   // escolher o Pokémon: não depende da vez
    const eu = lastData.players[playerKey], alvoE = eu && eu.mons[a.idx];
    if (!eu || !eu.escolher || !alvoE) return;
    if (alvoE.health <= 0) { status.textContent = "Esse Pokémon está derrotado. Escolha um Pokémon vivo!"; return; }
    if (busy) return;
    busy = true;
    try {
      const rE = await runTransaction(roomRef, (cur) => mpApplyAction(cur, playerKey, { kind: "escolha", idx: a.idx }));
      if (!rE.committed) status.textContent = "Escolha não aceita. Tente de novo.";
    } catch (e) { console.error(e); status.textContent = "Erro de conexão ao enviar a escolha."; } finally { busy = false; }
    return;
  }
  if (lastData.match.turn !== playerKey) { status.textContent = "Não é a sua vez!"; return; }
  if (busy) return;
  if (lastData.rules?.potions === false && ["potion", "buff", "xp", "evolve"].includes(a.kind)) { status.textContent = "Poções estão bloqueadas neste duelo."; return; }
  busy = true;
  try {
    const me = lastData.players[playerKey], mm = me.mons[me.active];
    if (a.kind === "heavy") {
      if (Number(mm.cd || 0) > 0) { status.textContent = `Ataque pesado disponível em ${mm.cd} ataques.`; return; }
      if (mm.energy < ENERGIA_ATAQUE_PESADO) { status.textContent = "Energia insuficiente para o ataque pesado!"; return; }
    }
    if (a.kind === "mega") {
      const fs = typeof MEGA_FORMAS !== "undefined" ? MEGA_FORMAS[mm.id] : null;
      if (!fs) { status.textContent = "Esse Pokémon não tem Mega Evolução."; return; }
      if (typeof mpMegaPermitida === "function" && !mpMegaPermitida(mm)) { status.textContent = "Esse Pokémon ainda não liberou Mega Evolução."; return; }
      if (mm.mega && mm.mega.t > 0) { status.textContent = "Já está em Mega Evolução!"; return; }
      if (Number(mm.megaC || 0) < MEGA_CONFIG.ataquesNecessarios) { status.textContent = megaFaltaTexto(MEGA_CONFIG.ataquesNecessarios - Number(mm.megaC || 0)); return; }
      if (mm.energy < MEGA_CONFIG.energia) { status.textContent = `Energia insuficiente para a Mega Evolução! (${MEGA_CONFIG.energia})`; return; }
    }
    if (a.kind === "dupla") {
      const par = { 311: 312, 312: 311 }[mm.id];
      if (!par) { status.textContent = "Só Minun e Plusle podem chamar um parceiro."; return; }
      if (mm.fx && mm.fx.dupla) { status.textContent = "Os dois já estão lutando juntos!"; return; }
      if (!me.mons.some((m, i) => i !== me.active && m.id === par && m.health > 0 && !m.merged)) { status.textContent = `${nomeMon(par)} precisa estar na sua equipe (e com vida) para ser chamado!`; return; }
    }
    if (a.kind === "skill") {
      const hab = typeof HABILIDADES !== "undefined" ? HABILIDADES[a.skill] : null;
      const slot = Math.max(0, Math.min(3, Math.floor(Number(a.slot) || 0))), cdSlot = Number(mm[MP_CD_CAMPOS[slot]] || 0);
      if (!hab || mpSkillsDe(mm)[slot] !== a.skill) { status.textContent = "Habilidade não equipada."; return; }
      if (cdSlot > 0) { status.textContent = `${hab.nome} disponível em ${cdSlot} ataques.`; return; }
      if (mm.energy < hab.energia) { status.textContent = `Energia insuficiente para ${hab.nome}!`; return; }
    }
    if (ehItemMp(a)) {
      const alvo = me.mons[a.idx];
      if (!alvo) return;
      if (alvo.health <= 0) { status.textContent = "Esse Pokémon já foi derrotado. Não dá para usar item nele."; return; }
      if (a.kind === "potion" && alvo.health >= alvo.maxHealth) { status.textContent = "Esse Pokémon já está com a vida cheia."; return; }
      if (a.kind === "xp" && Number(alvo.level) >= NIVEL_MAXIMO) { status.textContent = "Esse Pokémon já está no nível máximo."; return; }
      if (a.kind === "evolve" && !a.to) return;
      if (!(Number(itens[chaveItemMp(a)]) > 0)) { status.textContent = "Você não tem esse item."; return; }
      document.querySelector(".team-roster").classList.remove("selecting");
      game().classList.remove("team-selecting");
    } else if (a.kind === "swap") {
      if (me.mons[a.idx]?.health <= 0) { status.textContent = "Esse Pokémon está derrotado."; return; }
      if (a.idx === me.active) { status.textContent = "Esse Pokémon já está em campo."; return; }
      document.querySelector(".team-roster").classList.remove("selecting");
      game().classList.remove("team-selecting");
    } else {
      const tipos = tiposPokemon(mm.id);
      a.tipo = tipos[Math.floor(Math.random() * tipos.length)] || "normal";
      a.r = Math.random(); a.r2 = Math.random() * 100; a.r3 = Math.random() * 100;
    }
    const alvoAntes = ehItemMp(a) ? { ...me.mons[a.idx] } : null;
    const res = await runTransaction(roomRef, (cur) => mpApplyAction(cur, playerKey, a));
    if (!res.committed) status.textContent = "Jogada não aceita (não é sua vez ou ação inválida).";
    else if (ehItemMp(a)) {
      const chave = chaveItemMp(a);
      if (a.kind === "evolve") {
        const velho = alvoAntes.k ?? alvoAntes.id;
        const novaChave = await evoluirPokemon(velho);
        selected = selected.map((x) => x === velho ? (novaChave || a.to) : x);
        if (lastData) render(lastData);
      } else {
        itens[chave] = Math.max(0, Number(itens[chave] || 0) - 1);
        if (a.kind === "xp") darXpPersistente(alvoAntes.k ?? alvoAntes.id, [50, 100, 200][a.nivel - 1]);
        salvarInventario();
      }
    }
  } catch (e) {
    console.error(e);
    status.textContent = "Erro de conexão ao enviar a jogada.";
  } finally { busy = false; }
}
window.mpAttack = (kind, skill, slot) => mpAction({ kind, skill, slot: Number(slot) || 0 });
// Pokémon que está em campo no duelo (com as habilidades guardadas na sala)
window.mpMonAtual = () => {
  try {
    if (state !== "playing" || !lastData || !lastData.players || !lastData.players[playerKey]) return null;
    const me = lastData.players[playerKey];
    return me.mons[me.active] || null;
  } catch (e) { return null; }
};
$("megaButton")?.addEventListener("click", () => {
  if (state !== "playing" || !lastData || lastData.match.turn !== playerKey) return;
  const me = lastData.players[playerKey], mm = me.mons[me.active];
  window.mpMegaClique?.(mm, (f) => mpAction({ kind: "mega", f }));
});

function concederRecompensas(matchId, derrotados = []) {
  if (localStorage.getItem("mpRewarded") === matchId) return null;
  localStorage.setItem("mpRewarded", matchId);
  if (typeof registrarEvento === "function") registrarEvento("mpVitorias");
  const ups = [];
  [...new Set(selected)].forEach((id) => {
    const antes = Number(pokemonStats[id]?.level || pokemonLevels[id] || 1);
    let depois = darUmNivel(id);
    for (let x = Math.round(bonusEvento("xp")) - 1; x > 0; x--) depois = darUmNivel(id);
    ups.push(`${nomeMon(id)}: LV ${antes} → ${depois}`);
  });
  const premioMoedas = Math.round(Math.max(MULT_MOEDAS_MULTIPLAYER * 500, pisoMoedasPorNivel(Math.max(0, ...derrotados.map((x) => Number(x.level) || 0)))) * bonusEvento("moedas"));
  moedas += premioMoedas;
  itens.diamante = (itens.diamante || 0) + DIAMANTES_EXTRA_MULTIPLAYER;
  if (typeof salvarInventario === "function") salvarInventario();
  const ganhos = typeof sortearItensEquipe === "function" ? sortearItensEquipe(typeof BONUS_DROP_MULTIPLAYER !== "undefined" ? BONUS_DROP_MULTIPLAYER : 0.25, typeof BONUS_BALA_MULTIPLAYER !== "undefined" ? BONUS_BALA_MULTIPLAYER : 0.0025) : [];
  ganhos.push(`💠 Diamante x${DIAMANTES_EXTRA_MULTIPLAYER}`);
  const pokemonGanho = typeof sortearPokemonDerrotado === "function" ? sortearPokemonDerrotado(derrotados) : null;
  if (pokemonGanho) ganhos.push(`Pokémon: ${nomeMon(pokemonGanho)}!`);
  localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
  localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
  localStorage.setItem("moedas", moedas);
  return { ups, ganhos, premioMoedas };
}

function showResult(data) {
  if (resultShown) return;
  resultShown = true; state = "finished";
  const m = data.match, won = m.winner === playerKey;
  const oponenteKey = Object.keys(data.players || {}).find((k) => k !== playerKey);
  const derrotados = ((oponenteKey && data.players[oponenteKey].mons) || []).map((x) => ({ id: x.id, level: x.level }));
  if (won) mudarHonra(5, "vitória"); else if (m.reason !== "surrender") mudarHonra(-1, "derrota");
  const recompensa = won ? concederRecompensas(m.id, derrotados) : null;
  const ups = recompensa ? recompensa.ups : null;
  const ganhos = recompensa ? recompensa.ganhos : [];
  const motivo = m.reason === "surrender" ? (won ? "O adversário desistiu." : "Você desistiu.") : m.reason === "left" ? (won ? "O adversário saiu da partida." : "") : (won ? "Os 3 Pokémon do adversário foram derrotados!" : "Seus 3 Pokémon foram derrotados.");
  if (lastData) render(data, motivo);
  ["attackButton", "attackButton2", "skillButton2", "skillButton3", "skillButton4", "attackButton3", "potionButton", "giveUpButton"].forEach((id) => { const el = $(id); if (el) el.disabled = true; });
  const box = document.createElement("section");
  box.className = "mp-modal open";
  box.innerHTML = `<div class="mp-box"><h2>${won ? "🏆 VITÓRIA!" : "DERROTA"}</h2><p>${motivo}</p>${won ? `<p>Cada um dos seus ${TEAM_SIZE} Pokémon ganhou <b>+1 level e +3 pontos de UP</b> e você ganhou <b>+${fmtNum(recompensa ? recompensa.premioMoedas : 500)} moedas</b>!</p>${ups ? `<p>${ups.join("<br>")}</p>` : ""}${ganhos.length ? `<p>Itens encontrados:<br><b>${ganhos.join("<br>")}</b></p>` : "<p>Nenhum item dessa vez.</p>"}` : "<p>Boa sorte na próxima!</p>"}<button id="mpResultOk">VOLTAR AO JOGO</button></div>`;
  document.body.appendChild(box);
  box.querySelector("#mpResultOk").onclick = async () => { box.remove(); await leaveRoom(); restoreSolo(); };
}

function restoreSolo() {
  window.treinadorMp?.limpar();
  window.duoSpriteOutro?.("inimigo", "enemySprite", null);
  game().classList.remove("multiplayer-active", "multiplayer-waiting", "team-selecting");
  teamMode = false; teamMembers = []; teamEnemies = []; teamEnemyIndex = 0; teamEnemyLevels = [];
  teamHud.classList.remove("open");
  document.querySelector(".team-roster")?.classList.remove("selecting");
  $("attackButton").textContent = "Atacar!";
  $("attackButton3").textContent = "TROCAR";
  document.querySelectorAll(".action-row button").forEach((b) => b.disabled = false);
  $("enemyTrainerName").textContent = "";
  oppAvNome = null; desenharTreinador("trainerEnemy", "", "");
  const salvo = solo?.playerId;
  playerId = inventario.includes(salvo) ? salvo : carregarPokemonInicial();
  playerLevel = Number(pokemonStats[playerId]?.level || pokemonLevels[playerId] || 1);
  playerStrength = calcularForcaNivel(playerId, playerLevel);
  enemyId = sortearRaro();
  prepararVida();
  if (typeof resetarEfeitosInimigo === "function") resetarEfeitosInimigo();
  enemyDerrotado = false; attacking = false;
  if (solo?.cenario) window.definirCenario?.(solo.cenario);
  atualizarVida(); atualizarXp(); atualizarInventario();
  mostrarPokemon(playerId, "player"); mostrarPokemon(enemyId, "enemy");
  $("statusText").textContent = "Escolha atacar ou trocar os Pokémon.";
  state = "idle"; lastData = null; solo = null;
}

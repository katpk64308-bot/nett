import "./conta-gate.js?v=conta2";
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, get, onValue, onDisconnect, runTransaction, update, goOffline, goOnline } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const app = getApps().length ? getApp() : initializeApp({
  apiKey: "AIzaSyA-dUlxRbAaFQwQ75xrAYmSgrZrr7CIgdc",
  authDomain: "pok-net.firebaseapp.com",
  databaseURL: "https://pok-net-default-rtdb.firebaseio.com",
  projectId: "pok-net", storageBucket: "pok-net.firebasestorage.app",
  messagingSenderId: "950177232956", appId: "1:950177232956:web:1c2d78eed6c0ffceffab39"
});
const database = getDatabase(app);
const playerKey = (() => {
  try {
    let k = sessionStorage.getItem("rdPlayerKey");
    if (!k) { k = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`; sessionStorage.setItem("rdPlayerKey", k); }
    return k;
  } catch (e) { return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`; }
})();
const EN = "__inimigo";
let rdOffset = 0;
onValue(ref(database, ".info/serverTimeOffset"), (s) => { rdOffset = Number(s.val()) || 0; });
const rdAgora = () => Date.now() + rdOffset;
// Batimento SEM set/update: um set()/update() dentro de rooms/<sala> cancela as transações pendentes da sala ("Error: set").
// Por isso o ping vai por transação numa folha e só se o meu nó existe (nunca recria nó "fantasma").
function rdPing() {
  if (typeof RD === "undefined" || !RD.sala || !rdConectado || !RD.dados?.players?.[playerKey]?.mons) return;
  const base = `rooms/${RD.sala}/players/${playerKey}`;
  runTransaction(ref(database, `${base}/ping`), () => rdAgora(), { applyLocally: false }).catch(() => {});
  if (RD.dados.players[playerKey].off) runTransaction(ref(database, `${base}/off`), (v) => (v ? null : undefined), { applyLocally: false }).catch(() => {});
}
// ===== Conexão instável: batimento + vigia =====
let rdConectado = true, rdConectouEm = Date.now(), rdSaindo = false;
const RD_PING_LIMITE = 60000; // sem sinal do parceiro por 60s = ele caiu
onValue(ref(database, ".info/connected"), (s) => {
  const on = s.val() === true;
  if (on && !rdConectado) rdConectouEm = Date.now();
  rdConectado = on;
  if (on && typeof RD !== "undefined" && RD.playerRef && RD.estado && RD.estado !== "idle" && RD.estado !== "finished") {
    onDisconnect(RD.playerRef).update({ off: true }).catch(() => {}); // o servidor só dispara 1 vez: precisa rearmar. Só marca "off": apagar o jogador impedia a volta
    rdPing();
  }
});
// Ressincroniza: derruba e religa a conexão com o Firebase (celular que dormiu/trocou de app fica com o socket "morto" e mostra dados velhos)
let rdUltimoSync = 0;
function rdForcarSync() {
  if (Date.now() - rdUltimoSync < 6000) return;
  rdUltimoSync = Date.now();
  try { goOffline(database); setTimeout(() => { try { goOnline(database); } catch (e) {} }, 400); } catch (e) { console.warn("rdForcarSync", e); }
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden || typeof RD === "undefined" || !RD.ativo) return;
  rdForcarSync();
  rdPing();
});
const $ = (id) => document.getElementById(id);
const game = () => document.querySelector(".game");
const nomeMon = (id) => pegarPokemon(id).replace(/-/g, " ");
const limpar = (o) => JSON.parse(JSON.stringify(o ?? null));

const RD = { ativo: false, estado: "idle", sala: "", roomRef: null, playerRef: null, unsub: null, dados: null, ultimaSeq: 0, mostrado: { p: null, e: null, ei: null }, ocupado: false, escolhidos: [], solo: null, sorteioId: null, timerInimigo: null, timerSorteio: null, resultado: false, cenario: 0 };
window.RD = RD;

function rdNome() { return (localStorage.getItem("pokemonPlayerName") || "").trim(); }

function rdBuildMon(id) {
  const saved = pokemonStats[id] || {};
  const level = Number(saved.level || pokemonLevels[id] || 1);
  const maxHealth = Number(saved.maxHealth) > 0 ? Number(saved.maxHealth) : calcularVidaMaxima(id, level);
  const maxEnergy = Number(saved.maxEnergy) > 0 ? Number(saved.maxEnergy) : energiaDoNivel(level);
  const slots = mpSlotsHabilidade(id);
  return { id: especieDe(id), k: id, rgb: ehRGB(id) ? 1 : 0, pts: window.inimigoPtsDeMon?.(id) || null, level, health: maxHealth, maxHealth, energy: maxEnergy, maxEnergy, xp: Number(saved.xp || 0), strength: calcularForcaNivel(id, level), mgOk: { m: (typeof megaLiberada === "function" && megaLiberada(id)) ? 1 : 0, g: (typeof gmaxLiberada === "function" && gmaxLiberada(id)) ? 1 : 0 }, megaC: (typeof megaPodeTer === "function" && megaPodeTer(id) && typeof megaCargaReal === "function") ? megaCargaReal(id) : 0, cd: 0, cd1: 0, cd2: 0, cd3: 0, evasion: Math.min(40, Number(evasaoPokemon[id] || 0)), luck: Math.min(40, Number((pokemonStats[id]||{}).sorte||0)), skill: slots[0] || null, skills: slots };
}
function rdMonInimigo(id, level, defChefe = 0, op = null) {
  const ch = defChefe ? RAID_CONFIG.chefe : null;
  const st = window.inimigoSortearStatus ? window.inimigoSortearStatus(level, op) : null, b = st ? st.bonus : { vida: 0, forca: 0, energia: 0, esquiva: 0, precisao: 0 };
  const maxHealth = Math.round(calcularVidaMaxima(id, level) * (ch ? ch.vida : 1)) + b.vida, maxEnergy = energiaDoNivel(level) + b.energia;
  return { id: defChefe ? id : especieDe(id), k: id, level, health: maxHealth, maxHealth, energy: maxEnergy, maxEnergy, xp: 0, pts: st ? st.pts : null, strength: Math.floor((pegarForcaBase(id) + (level - 1) * 15 + b.forca) * (ch ? ch.dano : 1)), cd: 0, evasion: b.esquiva, luck: b.precisao, skill: null, defChefe };
}
const rdDif = (R) => Math.min(RAID_CONFIG.dificuldade.max, Math.max(1, Number(R?.dif) || 1));
const rdNivelExtra = (R) => (rdDif(R) - 1) * RAID_CONFIG.dificuldade.nivelExtra;
// Level NORMAL (igual ao Pokémon mais forte da dupla + estrelas). Força extra = pontos de status (rdPontos).
function rdFaixa(R) {
  const n = Number(R.soma) + rdNivelExtra(R);
  return [n, n];
}
// Raid em dupla: +150 pontos na 1ª raid, +150 a cada raid (até 600 na raid 4). Chefe = pontos do Pokémon com mais status entre os dois jogadores.
const RD_PTS_PASSO = 150, RD_PTS_MAX = 600;
const RD_PTS_FORTE = 50; // 1 Pokémon sorteado em CADA raid vem com +50 pontos de status
function rdPontos(R, forte = false) {
  const mais = forte ? RD_PTS_FORTE : 0;
  if (Number(R.num) === RAID_CONFIG.totalRaids) return { total: Math.max(0, Number(R.somaPts) || 0) + mais };
  return { extra: Math.min(RD_PTS_MAX, RD_PTS_PASSO * Math.max(1, Number(R.num))) + mais };
}
function rdTextoFaixa(R) { const [a, b] = rdFaixa(R); return a === b ? String(a) : `${a} a ${b}`; }
function rdMontarInimigos(R) {
  const [a, b] = rdFaixa(R);
  const fi = Math.floor(Math.random() * TEAM_SIZE); // posição do inimigo com +50 pontos
  if (Number(R.num) === RAID_CONFIG.totalRaids) {
    const qtd = Math.min(TEAM_SIZE, rdDif(R)), chefes = [], ref = Array.isArray(R.refMega) ? R.refMega : [];
    for (let t = 0; chefes.length < qtd && t < 200; t++) {
      const esp = raidEspecieMega(ref, chefes.map(especieDe));
      if (!chefes.some((c) => especieDe(c) === esp)) chefes.push(chaveShiny(esp));
    }
    return { name: "Raid", cpu: true, mons: chefes.map((c, i) => rdMonInimigo(c, a, RAID_CONFIG.chefe.defesa, rdPontos(R, i === fi % chefes.length))), active: 0, swapCd: 0 };
  }
  const ids = Array.from({ length: TEAM_SIZE }, () => sortearBonusCenario() || sortear(1, 1025));
  return { name: "Raid", cpu: true, mons: ids.map((id, i) => rdMonInimigo(id, a + Math.floor(Math.random() * (b - a + 1)), 0, rdPontos(R, i === fi))), active: 0, swapCd: 0 };
}
function rdSortear(cur) {
  const R = cur.raid, [a, b] = R.order;
  const jogador = Math.random() < 0.5 ? a : b;
  const inimigoComeca = Math.random() < 0.5;
  R.starter = inimigoComeca ? "enemy" : jogador;
  R.next = inimigoComeca ? jogador : (jogador === a ? b : a);
  R.turn = R.starter;
}
function rdVivos(cur) { return (cur.raid.order || []).filter((k) => cur.players?.[k]?.mons && !cur.players[k].wiped && !cur.players[k].left); }
function rdProximo(cur, pref) { const v = rdVivos(cur); if (!v.length) return null; return v.includes(pref) ? pref : v[0]; }
function rdFalhou(cur) { cur.raid.status = "finished"; cur.raid.result = "fail"; return cur; }
function rdCurar(P) {
  (P.mons || []).forEach((m) => {
    if (m.duo) { m.maxHealth = m.duo.hp; m.maxEnergy = m.duo.ep; m.duo = null; }
    m.merged = false; m.fx = null; m.dot = null; m.reflect = null; m.bF = 0; m.bD = 0; m.cd = 0; m.cd1 = 0; m.cd2 = 0; m.cd3 = 0;
    m.health = m.maxHealth; m.energy = m.maxEnergy;
  });
  P.wiped = false; P.swapCd = 0; P.stun = null;
  if (!P.left) P.escolher = true;   // em cada Raid o jogador escolhe o Pokémon inicial
}
function rdVencerRaid(cur) {
  const R = cur.raid;
  R.seq = Number(R.seq || 0) + 1;
  if (R.num >= RAID_CONFIG.totalRaids) { R.status = "finished"; R.result = "clear"; R.last = { seq: R.seq, kind: "raidclear", num: R.num, dmg: 0, mult: 1 }; return cur; }
  R.num = Number(R.num) + 1;
  Object.values(cur.players).forEach(rdCurar);
  cur.enemy = rdMontarInimigos(R);
  R.scene = 1 + Math.floor(Math.random() * (window.TOTAL_CENARIOS || 6));
  R.drawId = Number(R.drawId || 0) + 1;
  R.status = "drawing";
  rdSortear(cur);
  R.last = { seq: R.seq, kind: "raidclear", num: R.num - 1, dmg: 0, mult: 1 };
  return cur;
}

function rdApplyPlayer(cur, me, a) {
  const R = cur?.raid, P = cur?.players?.[me];
  if (!R || R.status !== "playing" || R.turn !== me || !P || P.wiped || !cur.enemy) return;
  const view = { players: { [me]: P, [EN]: cur.enemy }, match: { status: "playing", turn: me, seq: Number(R.seq || 0) } };
  if (!mpApplyAction(view, me, a)) return;
  const m = view.match;
  R.seq = m.seq;
  if (m.last) R.last = limpar(m.last);
  const outro = R.order.find((k) => k !== me);
  if (m.last && m.last.kind === "skill" && R.last && typeof fxSuporteParceiro === "function") { // suporte: o parceiro também ganha o efeito
    const hs = typeof HABILIDADES !== "undefined" ? HABILIDADES[m.last.skill] : null, par = cur.players[outro];
    if (hs && par && !par.left && !par.wiped && fxSuporteParceiro(hs, P.mons[P.active], par)) R.last.fxTxt = ((R.last.fxTxt || "") + " 🤝 O parceiro também recebeu o efeito!").trim();
  }
  if (m.status === "finished") {
    if (m.winner === me) return rdVencerRaid(cur);
    P.wiped = true;
    const prox = rdProximo(cur, outro);
    if (!prox) return rdFalhou(cur);
    R.turn = prox;
    return cur;
  }
  if (m.last && (m.last.kind === "swap" || m.last.kind === "mega")) return cur;
  R.next = rdProximo(cur, outro) || me;
  R.turn = m.turn === me ? R.next : "enemy";
  return cur;
}

function rdEnemyAct(cur) {
  const R = cur?.raid;
  if (!R || R.status !== "playing" || R.turn !== "enemy" || !cur.enemy) return;
  const vivos = rdVivos(cur);
  if (!vivos.length) return rdFalhou(cur);
  const alvos = vivos.filter((k) => !cur.players[k].escolher);   // quem ainda não escolheu o Pokémon não é atacado
  if (!alvos.length) return;
  const alvo = alvos[Math.floor(Math.random() * alvos.length)];
  const T = cur.players[alvo], E = cur.enemy, att = E.mons[E.active];
  if (!att || att.health <= 0) return rdVencerRaid(cur);
  const tipos = tiposPokemon(att.id);
  const pesado = att.energy >= ENERGIA_ATAQUE_PESADO && !(Number(att.cd) > 0) && Math.random() < 0.2;
  const a = { kind: pesado ? "heavy" : "normal", tipo: tipos[Math.floor(Math.random() * tipos.length)] || "normal", r: Math.random(), r2: Math.random() * 100 };
  const view = { players: { [EN]: E, [alvo]: T }, match: { status: "playing", turn: EN, seq: Number(R.seq || 0) } };
  if (!mpApplyAction(view, EN, a)) { R.seq = Number(R.seq || 0) + 1; R.turn = rdProximo(cur, R.next); return cur; }
  R.seq = view.match.seq;
  const last = limpar(view.match.last); last.by = "enemy"; last.target = alvo; R.last = last;
  if (view.match.status === "finished") {
    if (view.match.winner === alvo) return rdVencerRaid(cur);
    T.wiped = true;
  }
  const prox = rdProximo(cur, R.next);
  if (!prox) return rdFalhou(cur);
  R.turn = prox;
  return cur;
}

function rdArrumarVez(cur) {
  const R = cur?.raid;
  if (!R || R.status !== "playing") return;
  const vivos = rdVivos(cur);
  if (!vivos.length) { R.seq = Number(R.seq || 0) + 1; return rdFalhou(cur); }
  if (R.turn === "enemy" || vivos.includes(R.turn)) return;
  R.seq = Number(R.seq || 0) + 1;
  R.turn = vivos[0];
  return cur;
}

const modal = document.createElement("section");
modal.className = "mp-modal";
modal.innerHTML = `<div class="mp-box"><h2>⚔️ RAID EM DUPLA</h2><div id="rdContent"></div></div>`;
document.body.appendChild(modal);
const content = modal.querySelector("#rdContent");

window.raidDuplaInfoSala = async function (porta) {
  try {
    const snap = await get(ref(database, `rooms/raid_${porta}`));
    const v = snap.val();
    const n = Object.values(v?.players || {}).filter((p) => p && !p.left).length;
    const ps = Object.values(v?.players || {});
    const morta = (v?.raid && (rdAgora() - Number(v.raid.inicio || 0)) > (RAID_CONFIG.limiteMinutos + 5) * 60000) || (!v?.raid && ps.length > 0 && ps.every((p) => Date.now() - Number(p?.joinedAt || 0) > 15 * 60000)) || (ps.length > 0 && ps.every((p) => p && (p.left || p.wiped)));
    return { ocupada: n > 0 && !morta && v?.raid?.status !== "finished", dif: Number(v?.dif || v?.raid?.dif || 1) };
  } catch (e) { return null; }
};
window.raidDuplaEntrar = async function (porta, escolhidos, dif) {
  if (RD.estado !== "idle") return;
  if (!rdNome()) { alert("Crie seu nome de jogador no Multiplayer antes de jogar em dupla."); return; }
  RD.escolhidos = [...escolhidos];
  RD.sala = `raid_${porta}`;
  content.innerHTML = `<h3>PORTA: ${porta}</h3><p id="rdStatus">Conectando...</p>`;
  modal.classList.add("open");
  try {
    RD.roomRef = ref(database, `rooms/${RD.sala}`);
    RD.playerRef = ref(database, `rooms/${RD.sala}/players/${playerKey}`);
    const eu = { name: rdNome(), av: localStorage.getItem("pokemonAvatar") || "", team: RD.escolhidos, mons: RD.escolhidos.map(rdBuildMon), active: 0, swapCd: 0, joinedAt: Date.now() };
    const res = await runTransaction(RD.roomRef, (cur) => {
      cur = cur || {};
      if (cur.players) Object.keys(cur.players).forEach((k) => { if (!cur.players[k] || !cur.players[k].mons) delete cur.players[k]; });
      if (cur.raid?.status === "finished") cur = {};
      {
        const ps = Object.values(cur.players || {});
        const raidMorta = cur.raid && (Number(rdAgora()) - Number(cur.raid.inicio || 0)) > (RAID_CONFIG.limiteMinutos + 5) * 60000;
        const esperaMorta = !cur.raid && ps.length > 0 && ps.every((p) => Date.now() - Number(p?.joinedAt || 0) > 15 * 60000);
        const todosFora = ps.length > 0 && ps.every((p) => p && (p.left || p.wiped));
        if (raidMorta || esperaMorta || todosFora) cur = {};
      }
      const players = cur.players || {};
      if (!Object.keys(players).length && cur.raid) cur = {};
      if (!players[playerKey] && cur.raid) return;
      if (!players[playerKey] && Object.keys(players).length >= 2) return;
      if (cur.dif === undefined || !Object.keys(players).length) { if (dif !== undefined || cur.dif === undefined) cur.dif = Math.min(RAID_CONFIG.dificuldade.max, Math.max(1, Number(dif) || 1)); }
      players[playerKey] = eu;
      cur.players = players;
      const keys = Object.keys(players);
      if (keys.length === 2 && !cur.raid) {
        const ordem = keys.sort((a, b) => players[a].joinedAt - players[b].joinedAt);
        const soma = Math.max(1, ...ordem.flatMap((k) => players[k].mons.map((m) => Number(m.level || 1))));
        const somaPts = Math.max(0, ...ordem.flatMap((k) => players[k].mons.map((m) => m.pts ? Object.values(m.pts).reduce((t, v) => t + (Number(v) || 0), 0) : 0)));
        const refMega = raidEspeciesRef(ordem.flatMap((k) => players[k].mons.map((m) => ({ id: m.id, level: Number(m.level || 1), strength: Number(m.strength || 0), maxHealth: Number(m.maxHealth || 0) }))));
        cur.raid = { refMega, inicio: rdAgora(), id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, status: "drawing", num: 1, dif: Math.min(RAID_CONFIG.dificuldade.max, Math.max(1, Number(cur.dif) || 1)), soma, somaPts, order: ordem, seq: 0, drawId: 1, scene: 1 + Math.floor(Math.random() * (window.TOTAL_CENARIOS || 6)) };
        Object.values(players).forEach((p) => { p.escolher = true; });   // cada jogador escolhe o Pokémon inicial
        cur.enemy = rdMontarInimigos(cur.raid);
        rdSortear(cur);
      }
      return cur;
    });
    if (!res.committed) {
      content.innerHTML = `<h3>PORTA INDISPONÍVEL</h3><p>Essa porta está cheia ou com uma Raid em andamento. Use outra porta.</p><button id="rdVoltar" type="button">VOLTAR</button>`;
      content.querySelector("#rdVoltar").onclick = () => { modal.classList.remove("open"); RD.estado = "idle"; $("exitMenu").classList.add("open"); };
      return;
    }
    onDisconnect(RD.playerRef).update({ off: true });
    RD.estado = "waiting"; RD.vistoId = null; RD.vistoNum = 0; RD.vistoSeq = 0; RD.vistoFim = false; RD.ultimaSeq = 0; RD.dados = null; RD.resultado = false; RD.sorteioId = null; RD.mostrado = { p: null, e: null, ei: null };
    content.innerHTML = `<h3>PORTA: ${porta}</h3><p>Aguardando o parceiro digitar a mesma porta...</p><button id="rdCancelar" type="button">SAIR</button>`;
    content.querySelector("#rdCancelar").onclick = async () => { await rdSair(); modal.classList.remove("open"); $("exitMenu").classList.add("open"); };
    RD.unsub = onValue(RD.roomRef, (snap) => rdDados(snap.val()));
  } catch (e) {
    console.error("Erro na Raid em dupla:", e);
    RD.estado = "idle";
    content.innerHTML = `<h3>ERRO AO ENTRAR</h3><p>Não foi possível conectar. Verifique a internet e as regras do Firebase.</p><button id="rdVoltar" type="button">VOLTAR</button>`;
    content.querySelector("#rdVoltar").onclick = () => { modal.classList.remove("open"); $("exitMenu").classList.add("open"); };
  }
};

async function rdSair(marcarSaida = false) {
  if (RD.unsub) { RD.unsub(); RD.unsub = null; }
  clearTimeout(RD.timerInimigo); clearTimeout(RD.timerSorteio);
  const r = RD.roomRef, pr = RD.playerRef;
  RD.estado = "idle"; RD.roomRef = null;
  if (!r) return;
  try {
    if (pr) await onDisconnect(pr).cancel().catch(() => {});
    await runTransaction(r, (cur) => {
      if (!cur) return cur;
      if (cur.players) Object.keys(cur.players).forEach((k) => { if (k !== playerKey && (!cur.players[k] || !cur.players[k].mons)) delete cur.players[k]; });
      if (marcarSaida && cur.players?.[playerKey]) { cur.players[playerKey].wiped = true; cur.players[playerKey].left = true; }
      else if (cur.players) delete cur.players[playerKey];
      if (!cur.players || !Object.keys(cur.players).length) return null;
      if (Object.values(cur.players).every((p) => p.left)) return null;
      if (cur.raid && cur.raid.status === "playing") {
        const arr = rdArrumarVez(cur);
        if (arr) return arr;
      }
      return cur;
    });
  } catch (e) { console.warn("Falha ao sair da Raid", e); }
}

function rdSouHost(data) {
  const online = (data.raid.order || []).filter((k) => data.players?.[k]?.mons && !data.players[k].left);
  return online[0] === playerKey;
}

function rdVelho(R) {
  if (!R) return false;
  if (RD.vistoId !== R.id) return false;
  const n = Number(R.num) || 0, q = Number(R.seq || 0);
  if (RD.vistoFim && R.status !== "finished") return true;
  return n < RD.vistoNum || (n === RD.vistoNum && q < RD.vistoSeq);
}
function rdMarcarVisto(R) {
  if (!R) return;
  if (RD.vistoId !== R.id) { RD.vistoId = R.id; RD.vistoNum = 0; RD.vistoSeq = 0; RD.vistoFim = false; }
  const n = Number(R.num) || 0, q = Number(R.seq || 0);
  if (n > RD.vistoNum || (n === RD.vistoNum && q > RD.vistoSeq)) { RD.vistoNum = n; RD.vistoSeq = q; }
  if (R.status === "finished") RD.vistoFim = true;
}
function rdDados(data) {
  if (!data || RD.estado === "idle") return;
  if (rdVelho(data.raid)) return; // dado mais antigo que o que já mostrei: ignorar
  rdMarcarVisto(data.raid);
  RD.dados = data;
  const R = data.raid;
  if (RD.estado === "waiting") {
    if (!R || Object.keys(data.players || {}).length < 2) return;
    rdIniciarLocal(data);
    return;
  }
  if (!R) return;
  if (R.status === "finished") { rdResultado(data); return; }
  const meuNo = data.players?.[playerKey];
  if (!meuNo || !meuNo.mons || (meuNo.left && R.status !== "finished" && !rdSaindo)) {
    if (RD.estado === "playing" && !rdSaindo) { rdSaindo = true; rdEncerrarLocal(false, "📶 Você foi desconectado da Raid por conexão instável.").finally(() => { rdSaindo = false; }); }
    return;
  }
  if (R.status === "drawing") { rdSorteioUI(data); return; }
  if (R.status === "playing") {
    rdFecharSorteio();
    teamHud.classList.add("open");
    document.querySelector(".game")?.classList.remove("sorteio-ativo");
    try { rdRender(data); } catch (e) { console.error("rdRender falhou", e); }
    if (R.turn === "enemy") rdAgendarInimigo(R.seq, rdSouHost(data) ? 2200 : 7000);
    else if (!rdVivos(data).includes(R.turn)) setTimeout(() => RD.roomRef && runTransaction(RD.roomRef, rdArrumarVez).catch(() => {}), 1500);
  }
}

function rdAgendarInimigo(seq, atraso) {
  if (RD.timerSeq === seq) return;
  RD.timerSeq = seq; RD.timerAt = Date.now();
  clearTimeout(RD.timerInimigo);
  RD.timerInimigo = setTimeout(() => {
    if (!RD.roomRef) return;
    runTransaction(RD.roomRef, (cur) => (cur?.raid?.status === "playing" && cur.raid.turn === "enemy" && Number(cur.raid.seq || 0) === Number(seq)) ? rdEnemyAct(cur) : undefined, { applyLocally: false }).catch((e) => { console.warn(e); RD.timerSeq = null; setTimeout(() => RD.roomRef && rdAgendarInimigo(seq, 100), 1200); });
  }, atraso);
}

async function rdIniciarLocal(data) {
  RD.estado = "playing"; RD.ativo = true;
  RD.solo = { playerId, enemyId, cenario: window.cenarioAtual?.() };
  closeWait();
  const g = game();
  g.classList.add("multiplayer-active");
  ["exitMenu", "mainMenu"].forEach((id) => $(id).classList.remove("open"));
  document.querySelector(".inventory")?.classList.remove("open");
  teamMode = true;
  teamHud.classList.add("open");
  RD.partnerEl.classList.add("open");
  RD.badge.classList.add("open");
  const ids = [...Object.values(data.players).flatMap((p) => p.mons.map((m) => m.id)), ...data.enemy.mons.map((m) => m.id)];
  // Não espera os tipos carregarem para começar: carrega em segundo plano e redesenha quando terminar
  const tiposProntos = Promise.race([Promise.all(ids.map((id) => carregarTiposPokemon(id))), new Promise((r) => setTimeout(r, 8000))]);
  RD.cenario = data.raid.scene;
  window.definirCenario?.(data.raid.scene);
  RD.ultimaSeq = Number(data.raid.seq || 0);
  rdDados(RD.dados);
  tiposProntos.then(() => { if (RD.estado === "playing" && RD.dados?.raid?.status === "playing") { try { rdRender(RD.dados, true); } catch (e) { console.error(e); } } });
}
function closeWait() { modal.classList.remove("open"); }

let sorteioBox = null;
function rdSorteioUI(data) {
  const R = data.raid;
  teamHud.classList.add("open"); // card do INIMIGO visível; só o painel de trocar Pokémon espera a contagem
  document.querySelector(".game")?.classList.add("sorteio-ativo");
  rdRender(data, true);
  if (RD.sorteioId === R.drawId) return;
  RD.sorteioId = R.drawId; RD.sorteioAt = Date.now();
  rdFecharSorteio();
  const nomeDe = (k) => k === "enemy" ? "INIMIGO" : k === playerKey ? "VOCÊ" : (data.players[k]?.name || "PARCEIRO").toUpperCase();
  const concluida = R.num > 1 ? `<p>✅ Raid ${R.num - 1} concluída! Todos os Pokémon foram curados.</p>` : "";
  const box = document.createElement("section");
  box.className = "mp-modal open";
  box.innerHTML = `<div class="mp-box raid-draw"><h2>RAID ${R.num}/${RAID_CONFIG.totalRaids}</h2>${concluida}${rdDif(R) > 1 ? `<p>⭐ Dificuldade <b>${rdDif(R)}</b> (+${rdNivelExtra(R)} níveis)</p>` : ""}<p>Nível dos inimigos: <b>${rdTextoFaixa(R)}</b></p><p>Sorteando quem começa...</p><div id="rdFace" class="raid-draw-face">?</div><div id="rdTempo" class="raid-draw-time">${RAID_CONFIG.segundosSorteio}</div></div>`;
  document.body.appendChild(box);
  sorteioBox = box;
  const face = box.querySelector("#rdFace"), tempo = box.querySelector("#rdTempo");
  const nomes = ["INIMIGO", ...R.order.map(nomeDe)];
  let i = 0, restante = RAID_CONFIG.segundosSorteio;
  const giro = setInterval(() => { face.textContent = nomes[i++ % nomes.length]; }, 250);
  const relogio = setInterval(() => {
    restante--; tempo.textContent = Math.max(0, restante);
    if (restante > 0) return;
    clearInterval(relogio); clearInterval(giro);
    face.textContent = `${nomeDe(R.starter)} COMEÇA!`; tempo.textContent = "";
  }, 1000);
  box._timers = [giro, relogio];
  clearTimeout(RD.timerSorteio);
  const quando = (RAID_CONFIG.segundosSorteio + 0.6) * 1000 + (rdSouHost(data) ? 0 : 3500);
  const drawId = R.drawId;
  RD.timerSorteio = setTimeout(() => {
    if (!RD.roomRef) return;
    runTransaction(RD.roomRef, (cur) => { if (cur?.raid?.status === "drawing" && cur.raid.drawId === drawId) { cur.raid.status = "playing"; return cur; } }).catch(() => {});
  }, quando);
}
function rdFecharSorteio() {
  if (!sorteioBox) return;
  const b = sorteioBox; sorteioBox = null;
  (b._timers || []).forEach(clearInterval);
  setTimeout(() => b.remove(), 900);
}

RD.badge = document.createElement("div"); RD.badge.className = "raid-badge"; game().appendChild(RD.badge);
RD.partnerEl = document.createElement("div"); RD.partnerEl.className = "raid-partner"; game().appendChild(RD.partnerEl);

const RP_POS = {
  direita: 0.85,
  acima: 0.58,
  tamanho: 0.50
};
function rdParceiroCardPosicionar() {
  const card = RD.partnerEl, painel = document.querySelector(".team-hud .team-active-card"), g = game();
  if (!card || !painel || !g || !card.classList.contains("open")) return;
  const rp = painel.getBoundingClientRect(), rg = g.getBoundingClientRect();
  if (!rp.width) return;
  card.style.left = Math.round(rp.left - rg.left) + "px";
  card.style.top = Math.round(rp.bottom - rg.top + 8) + "px";
}
function rdParceiroPosicionar() {
  const img = $("raidPartnerSprite"), ps = $("playerSprite"), piso = $("raidPartnerPiso");
  if (!img || !ps) return;
  const w = ps.offsetWidth || 120, h = ps.offsetHeight || w;
  const lado = Math.round(w * RP_POS.tamanho);
  const arenaW = (ps.offsetParent && ps.offsetParent.clientWidth) || 0;
  let left = ps.offsetLeft + w * (RP_POS.direita + ($("duoSprite") ? 0.3 : 0));
  if (arenaW) left = Math.min(left, arenaW - lado - 4);
  const top = Math.max(0, ps.offsetTop + h * (1 - RP_POS.acima) - lado);
  img.style.width = img.style.height = lado + "px";
  img.style.left = Math.round(left) + "px";
  img.style.top = Math.round(top) + "px";
  img.style.right = img.style.bottom = "auto";
  if (piso) {
    const IMG_W = 456, IMG_H = 256, ELIPSE_W = 360 / 456, CENTRO_Y = 132 / 256;
    const nw = img.naturalWidth, nh = img.naturalHeight;
    const rw = nw && nh ? nw * Math.min(lado / nw, lado / nh) : lado;
    const largura = Math.max(rw * 1.5, lado * 1.1) / ELIPSE_W, altura = largura * IMG_H / IMG_W;
    const pes = top + lado * 0.97;
    piso.style.width = Math.round(largura) + "px";
    piso.style.height = Math.round(altura) + "px";
    piso.style.left = Math.round(left + lado / 2 - largura / 2) + "px";
    piso.style.top = Math.round(pes - altura * CENTRO_Y) + "px";
  }
  window.duoPosicionarOutros?.();
}
function rdParceiroSprite(especie, imediato = false, base = null, especieBase = null, rgb = false) {
  let img = $("raidPartnerSprite"), piso = $("raidPartnerPiso");
  if (especie == null) {
    const tirar = () => { $("raidPartnerSprite")?.remove(); $("raidPartnerPiso")?.remove(); };
    if (!img) return;
    if (imediato) { clearTimeout(img._rm); return tirar(); }
    if (img.classList.contains("rp-some")) return;
    img.classList.remove("rp-entra", "rp-ataca", "rp-hit");
    img.classList.add("rp-some"); piso?.classList.add("rp-some");
    clearTimeout(img._rm); img._rm = setTimeout(tirar, 650);
    return;
  }
  const arena = document.querySelector(".arena");
  if (!arena || !$("playerSprite")) return;
  if (!img) {
    piso = document.createElement("div"); piso.id = "raidPartnerPiso"; piso.className = "rp-piso";
    img = document.createElement("img"); img.id = "raidPartnerSprite"; img.className = "raid-partner-sprite"; img.alt = ""; img.draggable = false;
    img.addEventListener("load", rdParceiroPosicionar);
    arena.appendChild(piso); arena.appendChild(img);
  } else if (img.classList.contains("rp-some")) {
    clearTimeout(img._rm); img.classList.remove("rp-some"); piso?.classList.remove("rp-some");
    img.dataset.base = "";
  }
  if (img.dataset.esp !== String(especie)) {
    // mesma criatura trocando só de forma (Mega/G-Max): anima a transformação em vez de "entrar" de novo
    const transforma = !!img.dataset.esp && !!base && img.dataset.base === String(base);
    const antes = img.src, ehForma = especieBase != null && Number(especie) !== Number(especieBase);
    img.dataset.esp = String(especie); img.dataset.base = base == null ? "" : String(base);
    if (ehForma) {
      const brilho = ehShiny(base) ? "shiny/" : "";
      img.onerror = () => { img.onerror = () => { img.onerror = null; img.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${brilho}${especie}.png`; }; img.src = `${baseUrl}${brilho}${especie}.gif` + (rgb && brilho ? "#rgb" : ""); };
      img.src = spriteForma(especie, !!brilho) + (rgb && brilho ? "#rgb" : "");
    } else {
      img.onerror = () => { img.onerror = null; img.src = spritePng(especie); };
      img.src = spriteGif(base != null ? base : especie, false, undefined, !!rgb);
    }
    if (transforma) { window.animarTransformacaoBatalha?.(antes, img); }
    else {
      img.classList.remove("rp-ataca", "rp-hit", "rp-entra"); void img.offsetWidth; img.classList.add("rp-entra");
      setTimeout(() => img.classList.remove("rp-entra"), 800);
    }
  }
  rdParceiroPosicionar();
}
function rdParceiroAnim(classe, ms) {
  const img = $("raidPartnerSprite"), en = $("enemySprite");
  if (!img || img.classList.contains("rp-some")) return;
  if (classe === "rp-ataca" && en) {
    const a = img.getBoundingClientRect(), b = en.getBoundingClientRect();
    img.style.setProperty("--dx", Math.round((b.left + b.width / 2 - (a.left + a.width / 2)) * 0.55) + "px");
    img.style.setProperty("--dy", Math.round((b.top + b.height / 2 - (a.top + a.height / 2)) * 0.55) + "px");
  }
  img.classList.remove("rp-entra", "rp-ataca", "rp-hit"); void img.offsetWidth; img.classList.add(classe);
  setTimeout(() => img.classList.remove(classe), ms);
  if (classe === "rp-ataca") window.duoAnimarOutro?.("parceiro", "duo-ataca", en); else if (classe === "rp-hit") window.duoAnimarOutro?.("parceiro", "duo-hit");
}
window.addEventListener("resize", () => { rdParceiroPosicionar(); rdParceiroCardPosicionar(); });
window.addEventListener("orientationchange", () => setTimeout(() => { rdParceiroPosicionar(); rdParceiroCardPosicionar(); }, 200));

function rdSeloTexto(R) {
  const rest = R.inicio ? RAID_CONFIG.limiteMinutos * 60000 - (rdAgora() - Number(R.inicio)) : null;
  return `RAID ${R.num}/${RAID_CONFIG.totalRaids} · DUPLA` + (Number(R.num) === RAID_CONFIG.totalRaids ? " · 👑 CHEFE" : "") + (rdDif(R) > 1 ? ` · ⭐ DIF ${rdDif(R)}` : "") + (rest !== null ? ` · ⏱ ${raidFmtTempo(rest)}` : "");
}
setInterval(() => {
  if (!RD.ativo || !RD.dados?.raid || !RD.roomRef) return;
  const R = RD.dados.raid;
  if (R.status !== "finished") rdPing();
  // vigia: parceiro sem sinal há 30s sai da raid (sem travar a vez) — só vale se EU estou conectado há um tempo
  if (rdConectado && Date.now() - rdConectouEm > 10000 && (R.status === "playing" || R.status === "drawing")) {
    const t = rdAgora();
    const caido = (R.order || []).some((k) => { const p = RD.dados.players?.[k]; return k !== playerKey && p && !p.left && Number(p.ping) > 0 && t - Number(p.ping) > RD_PING_LIMITE; });
    if (caido) runTransaction(RD.roomRef, (cur) => {
      if (!cur?.raid || cur.raid.status === "finished") return;
      const agora = rdAgora(); let mudou = false;
      (cur.raid.order || []).forEach((k) => { const p = cur.players?.[k]; if (k === playerKey || !p || p.left || !(Number(p.ping) > 0)) return; if (agora - Number(p.ping) > RD_PING_LIMITE) { p.wiped = true; p.left = true; mudou = true; } });
      if (!mudou) return;
      cur.raid.seq = Number(cur.raid.seq || 0) + 1;
      if (cur.raid.status === "drawing") { cur.raid.status = "playing"; }
      return rdArrumarVez(cur) || cur;
    }).catch(() => {});
  }
  if (R.status === "playing" || R.status === "drawing") {
    const parcK = (R.order || []).find((k) => k !== playerKey), parcNo = RD.dados.players?.[parcK], pp = Number(parcNo?.ping) || 0;
    if (!parcNo || parcNo.left) { RD.parcPing = null; RD.parcPingEm = Date.now(); } // parceiro já saiu: não há o que ressincronizar
    else if (pp !== RD.parcPing) { RD.parcPing = pp; RD.parcPingEm = Date.now(); }
    else if (Date.now() - (RD.parcPingEm || Date.now()) > 8000) rdForcarSync(); // 8s sem novidade do parceiro = meus dados podem estar velhos
  }
  if ((R.status === "playing" || R.status === "drawing") && !RD.conferindo && Date.now() - (RD.ultConf || 0) > 4000) {
    RD.conferindo = true; RD.ultConf = Date.now();
    const limite = new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 5000));
    Promise.race([get(RD.roomRef), limite]).then((snap) => {
      const v = snap.val(), a = RD.dados?.raid, b = v?.raid;
      if (!v || !a || !b) return;
      if (rdVelho(b)) { RD.difereAntes = false; return; } // o servidor devolveu algo mais velho que o meu estado: meu estado local é o mais novo
      const difere = Number(b.seq || 0) !== Number(a.seq || 0) || b.turn !== a.turn || b.status !== a.status || Number(b.num) !== Number(a.num) || Number(v.enemy?.active) !== Number(RD.dados.enemy?.active);
      if (difere) { console.warn("Raid: dados velhos detectados, ressincronizando"); rdDados(v); if (RD.difereAntes) rdForcarSync(); RD.difereAntes = true; } else RD.difereAntes = false;
    }).catch(() => { if (rdConectado) rdForcarSync(); }).finally(() => { RD.conferindo = false; });
  }
  if (R.status === "finished" || !R.inicio) return;
  RD.badge.textContent = rdSeloTexto(R);
  if (rdAgora() - Number(R.inicio) < RAID_CONFIG.limiteMinutos * 60000) return;
  runTransaction(RD.roomRef, (cur) => {
    if (!cur?.raid || cur.raid.status === "finished") return;
    cur.raid.seq = Number(cur.raid.seq || 0) + 1;
    cur.raid.status = "finished"; cur.raid.result = "fail"; cur.raid.reason = "tempo";
    return cur;
  }).catch(() => {});
}, 1000);

function rdRender(data, soAtualizar = false) {
  const R = data.raid, E = data.enemy, me = data.players[playerKey];
  if (!me || !me.mons || !E) return;
  const parceiroKey = R.order.find((k) => k !== playerKey), parceiroNo = data.players[parceiroKey], parceiro = (parceiroNo && Array.isArray(parceiroNo.mons) && parceiroNo.mons.length) ? parceiroNo : null;
  const mm = me.mons[me.active], em = E.mons[E.active];
  if (!mm || !em) return;
  const minhaVez = R.status === "playing" && R.turn === playerKey && !me.wiped && !me.escolher;
  if (RD.cenario !== R.scene) { RD.cenario = R.scene; window.definirCenario?.(R.scene); }

  playerId = mm.id; playerLevel = mm.level; playerStrength = mm.strength; playerXp = mm.xp;
  playerHealth = mm.health; playerMaxHealth = mm.maxHealth; playerEnergy = mm.energy; playerMaxEnergy = mm.maxEnergy;
  enemyId = em.id; enemyLevel = em.level; enemyHealth = em.health; enemyMaxHealth = em.maxHealth; enemyEnergy = em.energy; enemyMaxEnergy = em.maxEnergy;
  teamMembers = me.mons.map((x) => x.id); teamEnemies = E.mons.map((x) => x.id); teamEnemyIndex = E.active;

  // Treinadores em campo (meu e do parceiro): o Pokémon do parceiro só aparece depois do treinador dele
  const pmT = parceiro && parceiro.mons[parceiro.active];
  // Só depois da contagem do sorteio (status "playing"); a cada Raid nova os treinadores entram de novo
  const jogando = R.status === "playing";
  if (jogando && RD.rodadaMostrada !== R.drawId) { RD.rodadaMostrada = R.drawId; RD.mostrado.p = null; RD.mostrado.pa = null; }
  const seguraParceiro = jogando && !!window.treinadorMp?.raidDupla({
    rodada: R.drawId,
    nome: parceiro?.name || "", av: parceiro?.av || "",
    ausente: !parceiro || !!parceiro.left || !data.players[parceiroKey],
    vivo: !!(pmT && !parceiro.wiped && !parceiro.escolher && Number(pmT.health) > 0),
    idx: parceiro ? parceiro.active : null,
    saude: parceiro ? parceiro.mons.map((x) => Number(x.health)) : [],
    refazer: () => { if (RD.dados && RD.estado === "playing") rdRender(RD.dados, true); }
  });
  const sh = RD.mostrado;
  const velhoP = me.mons.find((x) => x.id === sh.p), velhoE = E.mons.find((x) => x.id === sh.e);
  if (mm.health <= 0 || (sh.p && sh.p !== mm.id && velhoP && velhoP.health <= 0)) window.desaparecerPokemon?.("player");
  if (em.health <= 0 || (sh.e && sh.e !== em.id && velhoE && velhoE.health <= 0) || (sh.ei != null && sh.ei !== E.active && E.mons[sh.ei] && Number(E.mons[sh.ei].health) <= 0)) window.desaparecerPokemon?.("enemy");
  const assP = (mm.k ?? mm.id) + "|" + (window.mpMegaFormaId?.(mm) || ""), assE = (em.k ?? em.id) + "|" + (window.mpMegaFormaId?.(em) || "");
  window.mpMegaForma = { player: window.mpMegaFormaId?.(mm) || null, enemy: null };
  {
    const mudouForma = !!sh.pa && sh.pa !== assP && sh.pa.split("|")[0] === assP.split("|")[0] && mm.health > 0;
    const imgP = $("playerSprite"), srcP = imgP?.src;
    if (!(me.escolher && mm.health > 0) && (sh.p !== mm.id || sh.pa !== assP)) { mostrarPokemon(mm.k ?? mm.id, "player"); sh.p = mm.id; sh.pa = assP; if (mudouForma && imgP?.dataset.desaparecendo !== "1") window.animarTransformacaoBatalha?.(srcP, "player"); }
  }
  window.raidDuplaChefe = Number(R.num) === RAID_CONFIG.totalRaids;
  if (sh.e !== em.id || sh.ei !== E.active) { mostrarPokemon(em.id, "enemy"); sh.e = em.id; sh.ei = E.active; }
  atualizarVida(); atualizarXp();

  const vivos = (p) => (p.mons || []).filter((m) => Number(m.health) > 0).length;
  const icones = (mon, p) => (mon.dot && mon.dot.t > 0 ? ` 🔥${mon.dot.t}` : "") + (Number(p.stun) > 0 ? ` ⚡${p.stun}` : "") + (mon.reflect ? " 🪞" : "") + (typeof iconesFx === "function" ? iconesFx(mon.fx) : "") + (Number(mon.bF) > 0 ? ` 💪${mon.bF}` : "") + (Number(mon.bD) > 0 ? ` 🛡️${mon.bD}` : "");
  $("enemyTrainerName").textContent = `Raid ${R.num}/${RAID_CONFIG.totalRaids}`;
  $("enemyInfo").textContent = `Nível ${em.level} • Vivos: ${vivos(E)}/${E.mons.length}` + icones(em, E);
  $("playerInfo").textContent = `Nível ${mm.level} • Vivos: ${vivos(me)}/${me.mons.length}` + icones(mm, me);
  RD.badge.textContent = rdSeloTexto(R);

  if (parceiro) {
    const pm = parceiro.mons[parceiro.active];
    const fora = parceiro.left || !data.players[parceiroKey];
    RD.partnerEl.innerHTML = `<img src="${(() => { const fm = window.mpMegaFormaId?.(pm); return fm ? spriteForma(fm, ehShiny(pm.k ?? pm.id)) : spritePng(pm.k ?? pm.id); })()}" alt=""><div><b>${parceiro.name || "Parceiro"}${R.turn === parceiroKey ? " 🎯" : ""}</b><small>${fora ? "saiu da Raid" : parceiro.wiped ? "equipe derrotada" : `${nomeMon(pm.id)} • Vivos ${vivos(parceiro)}/${parceiro.mons.length}`}</small><span class="rp-bar"><i style="width:${pm.maxHealth ? Math.max(0, pm.health / pm.maxHealth * 100) : 0}%"></i></span></div>`;
  } else RD.partnerEl.innerHTML = `<div><b>Parceiro</b><small>saiu da Raid</small></div>`;
  rdParceiroCardPosicionar();
  {
    const pm2 = parceiro && parceiro.mons && parceiro.mons[parceiro.active];
    const noCampo = !!(pm2 && !parceiro.left && !parceiro.wiped && data.players[parceiroKey] && Number(pm2.health) > 0) && !parceiro.escolher && !seguraParceiro;
    rdParceiroSprite(noCampo ? (window.mpMegaFormaId?.(pm2) || pm2.id) : null, false, noCampo ? (pm2.k ?? pm2.id) : null, noCampo ? pm2.id : null, noCampo ? !!pm2.rgb : false);
    // o parceiro chamou o segundo Pokémon (Plusle/Minun): mostra os dois ao lado dele
    const parP = pm2 ? { 311: 312, 312: 311 }[pm2.id] : null, emDuplaP = !!(pm2 && pm2.fx && pm2.fx.dupla);
    const outroP = parP && parceiro ? (parceiro.mons.find((x) => x.id === parP && x.merged) || parceiro.mons.find((x) => x.id === parP)) : null;
    window.duoSpriteOutro?.("parceiro", "raidPartnerSprite", noCampo && emDuplaP && parP ? (outroP?.k ?? parP) : null, "dir");
  }

  const adP = mpAdaptado(mm), adE = mpAdaptado(em);
  if (sh.adP !== adP) { sh.adP = adP; const el = $("playerType"); if (el) el.innerHTML = `Tipo: ${adP ? '<span class="tipo-badge">❔ <b>???</b></span>' : htmlTiposPokemon(mm.id)}`; }
  if (sh.adE !== adE) { sh.adE = adE; const el = $("enemyType"); if (el) el.innerHTML = `Tipo: ${adE ? '<span class="tipo-badge">❔ <b>???</b></span>' : htmlTiposPokemon(em.id)}`; }

  const cd = Number(mm.cd || 0), ativa = R.status === "playing";
  const liberado = minhaVez && ativa;
  $("attackButton").textContent = mm.energy >= ENERGIA_ATAQUE_COMUM ? "Atacar!" : "Esforço!";
  $("attackButton3").textContent = "TROCAR";
  $("attackButton").disabled = !liberado;
  $("attackButton3").disabled = !liberado;
  $("potionButton").disabled = !liberado;
  const sk = mm.skill && typeof HABILIDADES !== "undefined" ? HABILIDADES[mm.skill] : null;
  const pesadoOk = liberado && mm.energy >= (sk ? sk.energia : ENERGIA_ATAQUE_PESADO) && cd <= 0;
  $("attackButton2").textContent = sk ? (typeof GOLPES_ATIVOS !== "undefined" && GOLPES_ATIVOS && sk.golpe && typeof golpeRotulo === "function" ? golpeRotulo(mm.skill) : sk.nome.toUpperCase()) : "ATAQUE 2";
  $("attackButton2").disabled = !liberado;
  $("attackButton2").classList.toggle("heavy-ready", pesadoOk);
  $("attackButton2").classList.toggle("heavy-unready", !pesadoOk);
  window.mpSlotsExtraUI?.(mm, liberado);
  $("giveUpButton").disabled = false;
  {
    const par = { 311: 312, 312: 311 }[mm.id], emDupla = !!(mm.fx && mm.fx.dupla);
    const db = $("duoButton");
    if (db) { db.style.display = par && me.mons.some((m, i) => i !== me.active && m.id === par) ? "block" : "none"; db.disabled = !liberado || emDupla; db.classList.toggle("duo-ativa", emDupla); }
    window.duoSprite?.(emDupla && par ? par : null);
  }
  window.mpMegaBotaoUI?.(mm, liberado);
  window.mpHud();
  if (soAtualizar) return;

  const last = R.last;
  let texto = "";
  if (last && last.seq > RD.ultimaSeq) { RD.ultimaSeq = last.seq; texto = rdAnimar(last, data); }
  if (jogando) window.treinadorMp?.escolha(!!me.escolher, mm.health > 0 ? 0 : 1300);   // abre a escolha do Pokémon
  const vez = me.escolher ? (mm.health > 0 ? "Escolha seu Pokémon inicial!" : "Escolha outro Pokémon!") : me.wiped ? "Seus Pokémon caíram — torça pelo parceiro!" : R.turn === "enemy" ? "Vez do inimigo..." : minhaVez ? "É a sua vez!" : `Vez de ${data.players[R.turn]?.name || "parceiro"}...`;
  $("statusText").textContent = `${texto} ${vez}`.trim();
}

function rdAnimar(last, data) {
  const porMim = last.by === playerKey, porInimigo = last.by === "enemy";
  const quem = porInimigo ? "O inimigo" : porMim ? "Você" : (data.players[last.by]?.name || "Parceiro");
  if (last.kind === "raidclear") return last.num >= RAID_CONFIG.totalRaids ? "" : `✅ Raid ${last.num} concluída!`;
  const atkName = nomeMon(last.from || last.to), defName = nomeMon(last.to);
  const fimDot = (t) => { if (last.dotDmg) t += ` ${nomeMon(last.dotId)} sofreu ${last.dotDmg} de dano contínuo.` + (last.dotFainted ? " Foi derrotado!" : ""); if (last.skipped) t += " O inimigo está paralisado e perdeu o turno!"; return t; };
  if (last.kind === "potion") return fimDot(`${quem} usou Poção de cura ${last.nivel} em ${defName} e recuperou ${last.heal} de vida.`);
  if (last.kind === "buff") return fimDot(`${quem} usou Poção de ${last.buff === "forca" ? "força" : "defesa"} em ${defName}.`);
  if (last.kind === "xp") return fimDot(`${quem} deu ${last.ganho} de XP para ${defName}` + (last.subiu ? ` e ele subiu para o nível ${last.lvl}!` : "."));
  if (last.kind === "dupla") return fimDot(`🪬 ${quem}: ${atkName} chamou ${defName}!`);
  if (last.kind === "mega" && porMim && typeof registrarEvento === "function") registrarEvento("megas");
  if (last.kind === "mega") return fimDot(`${last.gmax ? "🦖" : "⚡"} ${quem}: ${atkName} fez ${last.gmax ? "Gigantamax" : "Mega Evolução"}! +${MEGA_CONFIG.danoExtra}% de dano e -${MEGA_CONFIG.defesaExtra}% de dano recebido por ${last.turnos || MEGA_CONFIG.turnos} turnos.`);
  if (last.kind === "swap") return `${quem} trocou ${atkName} por ${defName}.`;
  if (last.kind === "escolha") return `${quem} escolheu ${defName}!`;
  const meuSprite = $("playerSprite"), inimSprite = $("enemySprite");
  const parceiroKey = data.raid.order.find((k) => k !== playerKey);
  if (!porMim && !porInimigo && last.by === parceiroKey) rdParceiroAnim("rp-ataca", 750);
  if (porInimigo && last.target === parceiroKey) setTimeout(() => rdParceiroAnim("rp-hit", 450), 230);
  const atk = porMim ? meuSprite : porInimigo ? inimSprite : null;
  const def = porMim || !porInimigo ? inimSprite : (last.target === playerKey ? meuSprite : null);
  if (atk) { atk.classList.remove("attacking"); void atk.offsetWidth; atk.classList.add("attacking"); }
  if (def) { def.classList.remove("hit"); void def.offsetWidth; }
  setTimeout(() => { if (def) { def.classList.add("hit"); mostrarEficacia(def === inimSprite ? "enemy" : "player", last.dodged ? "esquivou" : last.mult); } }, 230);
  if (last.superMG) setTimeout(() => window.megaAvisoSuperMG?.(def === inimSprite ? "enemy" : "player"), 900);
  setTimeout(() => { atk?.classList.remove("attacking"); def?.classList.remove("hit"); }, 1200);
  const hab = last.kind === "skill" && typeof HABILIDADES !== "undefined" ? HABILIDADES[last.skill] : null;
  const golpe = hab ? hab.nome : last.kind === "heavy" ? "Ataque pesado" : last.weak ? "Esforço (sem energia)" : nomeGolpePorTipo(last.tipo).replace("!", "");
  let alvoTxt = defName;
  if (porInimigo && last.target && last.target !== playerKey) alvoTxt = `${defName} (${data.players[last.target]?.name || "parceiro"})`;
  let t = `${porInimigo ? atkName : `${quem}: ${atkName}`} usou ${golpe}.`;
  if (last.reflected) t += ` ${alvoTxt} devolveu o ataque! ${last.dmg} de dano voltou para ${atkName}.` + (last.attFainted ? ` ${atkName} foi derrotado!` : "");
  else if (last.fxTxt) t += ` ${last.fxTxt}`;
  else if (hab && hab.refletir) t += " O próximo ataque recebido será devolvido!";
  else if (hab && hab.atordoar) t += ` ${alvoTxt} perde ${hab.atordoar} turnos!`;
  else if (last.dodged) t += ` ${alvoTxt} esquivou!`;
  else {
    t += ` Causou ${last.dmg} de dano em ${alvoTxt}.`;
    if (last.mult === 0) t += " Sem efeito!"; else if (last.mult > 1) t += " Super eficaz!"; else if (last.mult < 1) t += " Não muito eficaz...";
    if (last.sd > 0 && last.dmg > 0 && !last.dodged) t += ` 🛡️ Defesa especial (-${formatarDefesa(last.sd)})!`;
  }
  if (last.fxNote) t += last.fxNote;
  if (last.superMG) t += ` ⚡✨ SUPER MG! A transformação de ${atkName} ganhou +${last.superMG} turnos (${last.megaTurnos} restantes)!`;
  if (last.regen) t += ` 🌿 ${atkName} regenerou ${last.regen} de vida.`;
  if (last.dotOn) t += ` ${alvoTxt} vai sofrer ${hab.dot.dano} por ${hab.dot.turnos} turnos.`;
  if (last.fainted) t += ` ${defName} foi derrotado!`;
  return fimDot(t);
}

const hudOriginal = window.mpHud, swapOriginal = window.mpSwapCd;
window.mpSwapCd = () => RD.ativo ? Number(RD.dados?.players?.[playerKey]?.swapCd || 0) : (swapOriginal ? swapOriginal() : 0);
window.mpHud = () => {
  if (!RD.ativo) return hudOriginal?.();
  const d = RD.dados; if (!d?.players) return;
  const R = d.raid, E = d.enemy, me = d.players[playerKey];
  if (!me || !E) return;
  const om = E.mons[E.active], mm = me.mons[me.active];
  const vivosE = E.mons.filter((m) => m.health > 0).length;
  window.inimigoRadarCard?.(om.pts || null);
  $("teamActiveName").textContent = `${nomeMon(om.id)} (Raid)`;
  $("teamActiveType").innerHTML = htmlTipoIcones(om.id, true);
  $("teamActiveInfo").textContent = `Raid ${R.num}/${RAID_CONFIG.totalRaids} • Vivos: ${vivosE}/${E.mons.length}` + (om.dot && om.dot.t > 0 ? ` 🔥${om.dot.t}` : "") + (Number(E.stun) > 0 ? ` ⚡${E.stun}` : "") + (om.reflect ? " 🪞" : "");
  $("teamActiveLevel").textContent = `LEVEL ${om.level}`;
  $("teamActiveHealth").textContent = `${om.health}/${om.maxHealth}`;
  $("teamActiveEnergy").textContent = `${om.energy}/${om.maxEnergy}`;
  $("teamActiveHealthBar").style.width = `${om.health / om.maxHealth * 100}%`;
  $("teamActiveEnergyBar").style.width = `${om.energy / om.maxEnergy * 100}%`;
  preencherReservas(E.mons.map((m, i) => ({ id: m.id, rgb: false, especie: m.id, derrotado: m.health <= 0, i })).filter((x) => x.i !== E.active));
  $("teamRosterName").textContent = nomeMon(mm.id);
  $("teamRosterLevel").textContent = `LEVEL ${mm.level}`;
  $("teamRosterXp").textContent = `XP: ${mm.xp}/100` + (Number(me.swapCd) > 0 ? ` • TROCA em ${me.swapCd}` : "");
  $("teamRosterEnergy").textContent = `ENERGIA: ${mm.energy}/${mm.maxEnergy}`;
  $("teamRosterType").innerHTML = htmlTiposPokemon(mm.id);
  $("teamRosterGrid").innerHTML = me.mons.map((m, i) => htmlCartaoTroca({ id: m.id, k: m.k, rgb: !!m.rgb, especie: m.id, nome: nomeMon(m.id), level: m.level, health: m.health, maxHealth: m.maxHealth, energy: m.energy, maxEnergy: m.maxEnergy, ativo: i === me.active, attr: `data-index="${i}"` })).join("");
  document.querySelectorAll(".team-roster-pokemon").forEach((b) => b.onclick = () => {
    if (RD.dados?.players?.[playerKey]?.escolher) { rdEscolher(Number(b.dataset.index)); return; }   // escolha do Pokémon que entra
    if (RD.dados?.raid?.turn !== playerKey) { $("statusText").textContent = "Você só pode trocar de Pokémon na sua vez!"; return; }
    const cdT = Number(RD.dados?.players?.[playerKey]?.swapCd || 0);
    if (cdT > 0) { $("statusText").textContent = `Você só poderá trocar de Pokémon de novo em ${cdT} turno${cdT > 1 ? "s" : ""} (ou se o seu Pokémon for derrotado).`; return; }
    rdAcao({ kind: "swap", idx: Number(b.dataset.index) });
  });
};

// Escolha do Pokémon que entra (início da Raid e depois de uma derrota). Não depende da vez e não gasta a vez.
async function rdEscolher(idx) {
  const status = $("statusText"), d = RD.dados;
  if (RD.estado !== "playing" || !d || RD.ocupado) return;
  const eu = d.players[playerKey], alvoE = eu && eu.mons[idx];
  if (!eu || !eu.escolher || !alvoE) return;
  if (Number(alvoE.health) <= 0) { status.textContent = "Esse Pokémon está derrotado. Escolha um Pokémon vivo!"; return; }
  RD.ocupado = true;
  try {
    const res = await runTransaction(RD.roomRef, (cur) => {
      const R = cur?.raid, P = cur?.players?.[playerKey];
      if (!R || R.status !== "playing" || !P || !P.escolher) return;
      const view = { players: { [playerKey]: P }, match: { status: "playing", turn: playerKey, seq: Number(R.seq || 0) } };
      if (!mpApplyAction(view, playerKey, { kind: "escolha", idx })) return;
      R.seq = view.match.seq;
      if (view.match.last) R.last = limpar(view.match.last);
      return cur;
    }, { applyLocally: false });
    if (!res.committed) status.textContent = "Escolha não aceita. Tente de novo.";
  } catch (e) { console.error(e); status.textContent = "Erro de conexão ao enviar a escolha."; } finally { RD.ocupado = false; }
}

async function rdAcao(a) {
  const status = $("statusText");
  const d = RD.dados;
  if (RD.estado !== "playing" || !d) return;
  if (d.raid.status !== "playing" || d.raid.turn !== playerKey) { status.textContent = "Não é a sua vez!"; return; }
  if (RD.ocupado) return;
  RD.ocupado = true;
  try {
    const me = d.players[playerKey], mm = me.mons[me.active];
    if (a.kind === "heavy") {
      if (Number(mm.cd || 0) > 0) { status.textContent = `Ataque pesado disponível em ${mm.cd} ataques.`; return; }
      if (mm.energy < ENERGIA_ATAQUE_PESADO) { status.textContent = "Energia insuficiente para o ataque pesado!"; return; }
    }
    if (a.kind === "mega") {
      const fs = typeof mpMegaLista === "function" ? mpMegaLista(mm.id) : [];
      if (!fs.length) { status.textContent = "Esse Pokémon não tem Mega Evolução nem Gigantamax."; return; }
      if (typeof mpMegaPermitida === "function" && !mpMegaPermitida(mm)) { status.textContent = "Esse Pokémon ainda não liberou Mega Evolução nem Gigantamax."; return; }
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
    const ehItem = ["potion", "buff", "xp"].includes(a.kind);
    if (ehItem) {
      const alvo = me.mons[a.idx];
      if (!alvo || alvo.health <= 0) { status.textContent = "Esse Pokémon já foi derrotado."; return; }
      if (a.kind === "potion" && alvo.health >= alvo.maxHealth) { status.textContent = "Esse Pokémon já está com a vida cheia."; return; }
      if (a.kind === "xp" && Number(alvo.level) >= NIVEL_MAXIMO) { status.textContent = "Esse Pokémon já está no nível máximo."; return; }
      if (!(Number(itens[chaveItem(a)]) > 0)) { status.textContent = "Você não tem esse item."; return; }
    } else if (a.kind === "swap") {
      if (me.mons[a.idx]?.health <= 0) { status.textContent = "Esse Pokémon está derrotado."; return; }
      if (a.idx === me.active) { status.textContent = "Esse Pokémon já está em campo."; return; }
    } else {
      const tipos = tiposPokemon(mm.id);
      a.tipo = tipos[Math.floor(Math.random() * tipos.length)] || "normal";
      a.r = Math.random(); a.r2 = Math.random() * 100; a.r3 = Math.random() * 100;
    }
    if (ehItem || a.kind === "swap") { document.querySelector(".team-roster").classList.remove("selecting"); game().classList.remove("team-selecting"); }
    const alvoAntes = ehItem ? { ...me.mons[a.idx] } : null;
    let res;
    try { res = await runTransaction(RD.roomRef, (cur) => rdApplyPlayer(cur, playerKey, a), { applyLocally: false }); }
    catch (e1) {
      console.warn("Jogada falhou, tentando de novo", e1);
      status.textContent = "Reconectando...";
      await new Promise((ok) => setTimeout(ok, 1500));
      if (RD.estado !== "playing" || !RD.roomRef) return;
      res = await runTransaction(RD.roomRef, (cur) => rdApplyPlayer(cur, playerKey, a), { applyLocally: false });
    }
    if (!res.committed) status.textContent = "Jogada não aceita (não é sua vez ou ação inválida).";
    else if (ehItem) {
      itens[chaveItem(a)] = Math.max(0, Number(itens[chaveItem(a)] || 0) - 1);
      if (a.kind === "xp") darXpPersistente(alvoAntes.k ?? alvoAntes.id, [50, 100, 200][a.nivel - 1]);
      salvarInventario();
    }
  } catch (e) {
    console.error(e);
    status.textContent = "Erro de conexão ao enviar a jogada.";
  } finally { RD.ocupado = false; }
}
const chaveItem = (a) => a.kind === "potion" ? `pocaoCura${a.nivel}` : a.kind === "buff" ? (a.buff === "forca" ? "forca3Turnos" : "defesa3Turnos") : `xpPocao${a.nivel}`;

const mpMonAtualOriginal = window.mpMonAtual;
window.mpMonAtual = () => {
  if (RD.ativo) { const me = RD.dados?.players?.[playerKey]; return (me && me.mons && me.mons[me.active]) || null; }
  return mpMonAtualOriginal?.() ?? null;
};
const mpAttackOriginal = window.mpAttack;
window.mpAttack = (kind, skill, slot) => RD.ativo ? rdAcao({ kind, skill, slot: Number(slot) || 0 }) : mpAttackOriginal?.(kind, skill, slot);
$("megaButton")?.addEventListener("click", () => {
  if (!RD.ativo || RD.estado !== "playing" || !RD.dados || RD.dados.raid.turn !== playerKey) return;
  const me = RD.dados.players[playerKey], mm = me.mons[me.active];
  window.mpMegaClique?.(mm, (f) => rdAcao({ kind: "mega", f }));
});

const itensModal = document.createElement("section");
itensModal.className = "mp-modal";
itensModal.innerHTML = `<div class="mp-box"><h2>ITENS</h2><div id="rdItensContent"></div></div>`;
document.body.appendChild(itensModal);
const ITENS_RD = [
  ...[1, 2, 3, 4, 5].map((n) => ({ chave: `pocaoCura${n}`, ico: "🧪", nome: `Cura ${n}`, info: `+${n * 20}% de vida`, kind: "potion", nivel: n })),
  { chave: "forca3Turnos", ico: "💪", nome: "Força", info: "+50% dano por 3 ataques", kind: "buff", buff: "forca" },
  { chave: "defesa3Turnos", ico: "🛡️", nome: "Defesa", info: "-50% dano por 3 golpes", kind: "buff", buff: "defesa" },
  ...[1, 2, 3].map((n) => ({ chave: `xpPocao${n}`, ico: "⭐", nome: `XP ${n}`, info: `+${[50, 100, 200][n - 1]} XP`, kind: "xp", nivel: n }))
];
$("potionButton").addEventListener("click", () => {
  if (!RD.ativo || !RD.dados) return;
  const status = $("statusText");
  if (RD.dados.raid.turn !== playerKey) { status.textContent = "Não é a sua vez!"; return; }
  const me = RD.dados.players[playerKey];
  const box = itensModal.querySelector("#rdItensContent");
  const disp = ITENS_RD.filter((it) => Number(itens[it.chave] || 0) > 0);
  if (!disp.length) {
    box.innerHTML = `<p>Você não tem itens para usar.</p><button id="rdItClose" type="button">FECHAR</button>`;
    box.querySelector("#rdItClose").onclick = () => itensModal.classList.remove("open");
    itensModal.classList.add("open"); return;
  }
  let item = disp[0];
  box.innerHTML = `<p>Usar um item gasta a sua vez.</p><div class="mp-choices" id="rdItChoices">${disp.map((it) => `<button type="button" class="mp-choice ${it === item ? "selected" : ""}" data-chave="${it.chave}"><i class="item-emoji">${it.ico || "📦"}</i><span>${it.nome}</span><small>${it.info}</small><small>x${itens[it.chave]}</small></button>`).join("")}</div><p>Escolha o Pokémon</p><div class="mp-choices" id="rdItAlvos"></div><button id="rdItClose" type="button">FECHAR</button>`;
  const alvos = () => {
    box.querySelector("#rdItAlvos").innerHTML = me.mons.map((m, i) => {
      const bloq = m.health <= 0 ? "DERROTADO" : (item.kind === "potion" && m.health >= m.maxHealth) ? "Vida cheia" : (item.kind === "xp" && Number(m.level) >= NIVEL_MAXIMO) ? "Nível máximo" : "";
      return `<button type="button" class="mp-choice" data-idx="${i}" ${bloq ? "disabled" : ""}><img src="${spritePng(m.k ?? m.id)}" alt=""><span>${nomeMon(m.id)}</span><small>${bloq || `${m.health}/${m.maxHealth}`}</small></button>`;
    }).join("");
    box.querySelectorAll("#rdItAlvos .mp-choice").forEach((b) => b.onclick = () => {
      const acao = { kind: item.kind, idx: Number(b.dataset.idx) };
      if (item.nivel) acao.nivel = item.nivel;
      if (item.buff) acao.buff = item.buff;
      itensModal.classList.remove("open");
      rdAcao(acao);
    });
  };
  box.querySelectorAll("#rdItChoices .mp-choice").forEach((b) => b.onclick = () => {
    item = disp.find((it) => it.chave === b.dataset.chave);
    box.querySelectorAll("#rdItChoices .mp-choice").forEach((x) => x.classList.toggle("selected", x === b));
    alvos();
  });
  box.querySelector("#rdItClose").onclick = () => itensModal.classList.remove("open");
  alvos();
  itensModal.classList.add("open");
});

const surrenderOriginal = window.multiplayerSurrender;
window.multiplayerSurrender = () => {
  if (!RD.ativo) return surrenderOriginal?.();
  if (RD.estado !== "playing") return;
  jogoConfirmar("Sair da Raid? Seu parceiro continua lutando, mas você perde a recompensa.").then((ok) => {
    if (ok && RD.ativo && RD.estado === "playing") rdEncerrarLocal(true, "Você saiu da Raid.");
  });
};

setInterval(() => {
  if (!RD.ativo || !RD.dados?.raid || !RD.roomRef) return;
  const R = RD.dados.raid;
  if (R.status === "playing" && R.turn === "enemy" && RD.timerSeq === R.seq && Date.now() - (RD.timerAt || 0) > 9000) { RD.timerSeq = null; rdAgendarInimigo(R.seq, 100); }
  if (R.status === "drawing" && RD.sorteioAt && Date.now() - RD.sorteioAt > (RAID_CONFIG.segundosSorteio + 6) * 1000) {
    RD.sorteioAt = Date.now();
    runTransaction(RD.roomRef, (cur) => { if (cur?.raid?.status === "drawing") { cur.raid.status = "playing"; return cur; } }).catch(() => {});
  }
}, 3000);

function rdResultado(data) {
  if (RD.resultado) return;
  RD.resultado = true; RD.estado = "finished";
  clearTimeout(RD.timerInimigo); clearTimeout(RD.timerSorteio);
  rdFecharSorteio();
  const R = data.raid, venceu = R.result === "clear";
  const euSai = !!data.players?.[playerKey]?.left;
  [ "attackButton", "attackButton2", "skillButton2", "skillButton3", "skillButton4", "attackButton3", "potionButton", "giveUpButton" ].forEach((id) => { const el = $(id); if (el) el.disabled = true; });
  let html;
  if (venceu && !euSai) {
    let linhas = [];
    if (localStorage.getItem("raidRecompensa") !== R.id) { localStorage.setItem("raidRecompensa", R.id); linhas = raidDarRecompensa("dupla", rdDif(R)); }
    html = `<h2>🏆 RAID COMPLETA!</h2><p>Vocês venceram as ${RAID_CONFIG.totalRaids} raids juntos!${rdDif(R) > 1 ? ` (dificuldade ${rdDif(R)} ${"⭐".repeat(rdDif(R) - 1)})` : ""}</p><p><b>${linhas.join("<br>") || "Recompensa já recebida."}</b></p>`;
  } else if (R.reason === "tempo") html = `<h2>⏰ TEMPO ESGOTADO</h2><p>Passaram os ${RAID_CONFIG.limiteMinutos} minutos na Raid ${R.num}/${RAID_CONFIG.totalRaids}. A sala fechou e os dois jogadores foram derrotados.</p><p>Sem recompensa.</p>`;
  else html = `<h2>💀 RAID PERDIDA</h2><p>Os dois jogadores ficaram sem Pokémon na Raid ${R.num}/${RAID_CONFIG.totalRaids}.</p><p>Sem recompensa. Tentem de novo!</p>`;
  const box = document.createElement("section");
  box.className = "mp-modal open";
  box.innerHTML = `<div class="mp-box">${html}<button type="button" class="raid-ok">CONTINUAR</button></div>`;
  document.body.appendChild(box);
  box.querySelector(".raid-ok").onclick = async () => { box.remove(); await rdEncerrarLocal(false); if (typeof raidAbrirEscolhaPendente === "function") raidAbrirEscolhaPendente(); };
}

async function rdEncerrarLocal(saiu, msg) {
  await rdSair(saiu);
  rdRestaurar();
  if (msg) $("statusText").textContent = msg;
}

function rdRestaurar() {
  RD.rodadaMostrada = null;
  window.treinadorMp?.limpar();
  RD.ativo = false; RD.estado = "idle"; RD.dados = null; RD.vistoId = null; RD.timerSeq = null; RD.cenario = 0;
  RD.badge.classList.remove("open"); RD.partnerEl.classList.remove("open");
  window.raidDuplaChefe = false;
  game().classList.remove("multiplayer-active", "multiplayer-waiting", "team-selecting", "sorteio-ativo");
  teamMode = false; teamMembers = []; teamEnemies = []; teamEnemyIndex = 0; teamEnemyLevels = [];
  teamHud.classList.remove("open");
  document.querySelector(".team-roster")?.classList.remove("selecting");
  $("attackButton").textContent = "Atacar!";
  $("attackButton3").textContent = "TROCAR";
  document.querySelectorAll(".action-row button").forEach((b) => b.disabled = false);
  $("enemyTrainerName").textContent = "";
  window.duoSprite?.(null);
  window.duoSpriteOutro?.("parceiro", "raidPartnerSprite", null);
  rdParceiroSprite(null, true);
  const salvo = RD.solo?.playerId;
  playerId = inventario.includes(salvo) ? salvo : carregarPokemonInicial();
  playerLevel = Number(pokemonStats[playerId]?.level || pokemonLevels[playerId] || 1);
  playerStrength = calcularForcaNivel(playerId, playerLevel);
  enemyId = sortearRaro();
  prepararVida();
  if (typeof resetarEfeitosInimigo === "function") resetarEfeitosInimigo();
  enemyDerrotado = false; attacking = false;
  if (RD.solo?.cenario) window.definirCenario?.(RD.solo.cenario);
  atualizarVida(); atualizarXp(); atualizarInventario();
  mostrarPokemon(playerId, "player"); mostrarPokemon(enemyId, "enemy");
  $("statusText").textContent = "Escolha atacar ou trocar os Pokémon.";
  RD.solo = null;
}

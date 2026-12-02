// DUELO e RAID EM DUPLA: o TREINADOR de cada jogador aparece no lugar do Pokémon dele, em campo,
// igual ao Modo Equipe / Raid solo (raid-treinador.js):
//  1) No início da partida, antes dos Pokémon entrarem.
//  2) Quando um Pokémon é derrotado, até o próximo entrar.
// Cada jogador vê o SEU treinador e o do outro (Duelo: o adversário / Raid em dupla: o parceiro).
// É só visual: não mexe em nada da sincronização do Firebase.
import { AVATAR_OK, imgAvatar, avatarPorNome } from "./avatar.js?v=av10";
import { getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, get } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const INTRO = 1200;           // ms que os treinadores ficam em campo no começo da partida
const DERROTA_ATRASO = 1300;  // espera a animação do Pokémon derrotado terminar (a dele dura 1,5s)
const DERROTA_DUR = 500;      // ms que o treinador fica em campo antes do próximo Pokémon entrar
const PARCEIRO_ATRASO = 700;  // o sprite do parceiro some em ~0,65s

const game = () => document.querySelector(".game");
const mpAtivo = () => !!game()?.classList.contains("multiplayer-active");
const raidDupla = () => !!document.querySelector(".raid-partner.open");
const esc = (s) => String(s || "").replace(/[&<>"']/g, "");

// eu = meu Pokémon | outro = Pokémon do adversário (Duelo) | parceiro = Pokémon do parceiro (Raid em dupla)
const CLASSE = { eu: "tmp-eu", outro: "tmp-outro", parceiro: "tmp-parceiro" };
const novo = () => ({ campo: null, ident: { nome: "", av: "" }, visivel: false, pend: false, pronto: false, fila: null, t1: null, t2: null, ini: false, hold: false, timerAtivo: false, ultIdx: null, refazer: null });
const L = { eu: novo(), outro: novo(), parceiro: novo() };

const spriteDe = (lado) => document.getElementById(lado === "outro" ? "enemySprite" : "playerSprite");

function garantirCampo(k) {
  const S = L[k];
  if (S.campo && S.campo.isConnected) return S.campo;
  const base = document.getElementById("playerSprite");
  const pai = base?.parentElement || document.querySelector(".arena");
  if (!pai) return null;
  const c = document.createElement("div");
  c.id = "trainerField_" + k;
  c.className = "trainer-field trainer-field-mp";
  pai.appendChild(c);
  return (S.campo = c);
}

function identidade(k) {
  if (k === "eu") return { nome: (localStorage.getItem("pokemonPlayerName") || "").trim(), av: localStorage.getItem("pokemonAvatar") || "" };
  return L[k].ident;
}

function posicionar(k) {
  const c = L[k].campo; if (!c) return;
  const sp = k === "outro" ? spriteDe("outro") : spriteDe("eu");
  if (!sp) return;
  if (k !== "parceiro") {
    // exatamente onde fica o Pokémon desse lado
    c.style.left = sp.offsetLeft + "px"; c.style.top = sp.offsetTop + "px";
    c.style.width = sp.offsetWidth + "px"; c.style.height = sp.offsetHeight + "px";
    return;
  }
  // Parceiro: mesma conta do sprite dele (raid-dupla.js → rdParceiroPosicionar / RP_POS)
  const w = sp.offsetWidth || 120, h = sp.offsetHeight || w;
  const lado = Math.round(w * 0.5);
  const arenaW = (sp.offsetParent && sp.offsetParent.clientWidth) || 0;
  let left = sp.offsetLeft + w * (0.85 + (document.getElementById("duoSprite") ? 0.3 : 0));
  if (arenaW) left = Math.min(left, arenaW - lado - 4);
  const topo = Math.max(0, sp.offsetTop + h * (1 - 0.58) - lado);
  const pes = topo + lado * 0.97;
  const alt = Math.round(lado * 1.45);
  c.style.width = lado + "px"; c.style.height = alt + "px";
  c.style.left = Math.round(left) + "px"; c.style.top = Math.max(0, Math.round(pes - alt)) + "px";
}

function desenhar(k) {
  const c = garantirCampo(k); if (!c) return;
  const { nome, av } = identidade(k);
  const img = AVATAR_OK(av) ? imgAvatar(av, "trainer-field-img") : '<span class="trainer-field-emoji">🧑</span>';
  c.classList.toggle("sem-nome", !nome);
  c.innerHTML = `${img}${nome ? `<small>${esc(nome)}</small>` : ""}`;
  posicionar(k);
}

function mostrar(k) {
  const S = L[k];
  if (!mpAtivo()) return;
  desenhar(k);
  const c = S.campo; if (!c) return;
  c.classList.remove("saindo", "on"); void c.offsetWidth; c.classList.add("on");
  S.visivel = true;
  game().classList.add(CLASSE[k]);   // esconde o Pokémon desse lado enquanto o treinador está ali
}

function esconder(k) {
  const S = L[k], c = S.campo;
  S.visivel = false;
  if (!c || !c.classList.contains("on")) return;
  c.classList.add("saindo");
  setTimeout(() => { if (!S.visivel) c.classList.remove("on", "saindo"); }, 260);
}

// Avatar de quem não mandou o avatar na sala: procura pelo nome (nomes/{chave} -> perfis/{uid}/avatar).
function buscarAvatar(k, nome) {
  let db; try { db = getDatabase(getApp()); } catch (_) { return; }
  avatarPorNome(db, get, ref, nome).then((av) => {
    const S = L[k];
    if (S.ident.nome !== nome || !av) return;
    S.ident.av = av;
    if (S.visivel) desenhar(k);
  }).catch(() => {});
}

function definir(k, { nome, av } = {}) {
  const S = L[k];
  if (nome != null) S.ident.nome = String(nome || "").trim();
  if (av) S.ident.av = String(av);
  else if (!S.ident.av && S.ident.nome) buscarAvatar(k, S.ident.nome);
  if (S.visivel) desenhar(k);
}

// ---------- Meu lado e lado do adversário: o Pokémon só volta depois do treinador ----------
function interlude(k, atraso, dur) {
  const S = L[k];
  clearTimeout(S.t1); clearTimeout(S.t2);
  S.pend = true; S.pronto = false;
  if (atraso > 0) S.t1 = setTimeout(() => { if (S.pend) mostrar(k); }, atraso); else mostrar(k);
  S.t2 = setTimeout(() => { S.pronto = true; tentar(k); }, atraso + dur);
}

function tentar(k) {
  const S = L[k];
  if (!S.pend || !S.pronto || !S.fila) return;
  const [id, lado] = S.fila;
  S.fila = null; S.pend = false; S.pronto = false;
  esconder(k);
  mostrarOriginal(id, lado);
  // Pokémon entra no lugar do treinador (se estava derrotado, o mostrarPokemon original já faz a entrada sozinho)
  const sp = spriteDe(k);
  if (sp && sp.dataset.desaparecendo !== "1") {
    sp.classList.remove("fainting", "entering"); void sp.offsetWidth; sp.classList.add("entering");
    setTimeout(() => sp.classList.remove("entering"), 800);
  }
  setTimeout(() => { if (!L[k].pend) game()?.classList.remove(CLASSE[k]); }, 80);
}

const mostrarOriginal = window.mostrarPokemon;
window.mostrarPokemon = function (id, lado) {
  const k = lado === "enemy" ? "outro" : "eu";
  if (!mpAtivo() || (k === "outro" && raidDupla()) || !L[k].pend) return mostrarOriginal.apply(this, arguments);
  // O MESMO Pokémon que acabou de cair sendo redesenhado (ex.: a forma Mega mudou ao ele cair): ignora,
  // senão o treinador some e o Pokémon derrotado volta para o campo enquanto o jogador ainda está escolhendo outro.
  const spAtual = spriteDe(k), nomeAtual = document.getElementById(lado === "enemy" ? "enemyName" : "playerName");
  if (spAtual && spAtual.dataset.desaparecendo === "1" && nomeAtual && String(nomeAtual.dataset.pid) === String(id)) return;
  L[k].fila = [id, lado];   // espera o treinador terminar a aparição
  tentar(k);
};

const desaparecerOriginal = window.desaparecerPokemon;
window.desaparecerPokemon = function (lado) {
  const r = desaparecerOriginal.apply(this, arguments);
  if (!mpAtivo()) return r;
  const k = lado === "enemy" ? "outro" : "eu";
  if (k === "outro" && raidDupla()) return r;   // na Raid em dupla o inimigo é o chefe, não tem treinador
  if (!L[k].pend) interlude(k, DERROTA_ATRASO, DERROTA_DUR);
  return r;
};

// ---------- Lado do parceiro (Raid em dupla): o sprite dele é controlado pelo raid-dupla.js ----------
function interludeParceiro(atraso, dur) {
  const S = L.parceiro;
  clearTimeout(S.t1); clearTimeout(S.t2);
  S.hold = true; S.timerAtivo = dur > 0;
  if (atraso > 0) S.t1 = setTimeout(() => { if (S.hold) mostrar("parceiro"); }, atraso); else mostrar("parceiro");
  if (dur > 0) S.t2 = setTimeout(() => {
    S.timerAtivo = false;
    if (!S.vivo) return;   // parceiro ainda não escolheu o Pokémon: o treinador continua em campo
    S.hold = false;
    esconder("parceiro");
    try { S.refazer?.(); } catch (e) { console.warn(e); }   // redesenha para o Pokémon do parceiro entrar
  }, atraso + dur);
}

let S_rodada = null;
// Chamado a cada atualização da Raid em dupla. Devolve true enquanto o sprite do parceiro deve ficar escondido.
function raidDuplaEstado(info) {
  if (!mpAtivo()) return false;
  const E = L.eu, P = L.parceiro;
  if (S_rodada !== info.rodada) {   // Raid nova: os treinadores entram de novo
    S_rodada = info.rodada;
    clearTimeout(P.t1); clearTimeout(P.t2);
    E.ini = false; P.ini = false; P.hold = false; P.timerAtivo = false; P.ultIdx = null;
  }
  if (!E.ini) { E.ini = true; interlude("eu", 0, INTRO); }
  P.refazer = info.refazer; P.vivo = !!info.vivo;
  definir("parceiro", { nome: info.nome, av: info.av });
  if (info.ausente) {   // parceiro saiu da Raid: sem treinador
    clearTimeout(P.t1); clearTimeout(P.t2);
    P.hold = false; P.timerAtivo = false; P.ultIdx = null;
    esconder("parceiro");
    game()?.classList.remove(CLASSE.parceiro);
    return false;
  }
  P.ultIdx = info.idx;
  if (!P.ini) { P.ini = true; interludeParceiro(0, INTRO); }
  else if (!info.vivo && !P.hold) interludeParceiro(PARCEIRO_ATRASO, 0);   // todos os Pokémon dele caíram: o treinador fica
  else if (info.vivo && P.hold && !P.timerAtivo) { P.hold = false; esconder("parceiro"); }
  return P.hold;
}

// ---------- Início do Duelo ----------
function duelo(opp) {
  limpar();
  definir("outro", { nome: opp?.name, av: opp?.av });
  interlude("eu", 0, INTRO);
  interlude("outro", 0, INTRO);
}

function limpar() {
  fecharEscolha();
  Object.keys(L).forEach((k) => {
    const S = L[k];
    clearTimeout(S.t1); clearTimeout(S.t2);
    S_rodada = null;
    Object.assign(S, { pend: false, pronto: false, fila: null, ini: false, hold: false, timerAtivo: false, ultIdx: null, visivel: false, refazer: null });
    if (k !== "eu") S.ident = { nome: "", av: "" };
    if (S.campo) S.campo.classList.remove("on", "saindo");
    game()?.classList.remove(CLASSE[k]);
  });
}

// ---------- Painel de escolha do Pokémon (igual ao Modo Equipe): abre quando é preciso escolher ----------
const ESC = { on: false, t: null };
function fecharEscolha() {
  clearTimeout(ESC.t); ESC.t = null; ESC.on = false;
  document.querySelector(".team-roster")?.classList.remove("selecting");
  game()?.classList.remove("team-selecting", "treinador-escolhendo");
}
function escolha(ativo, atraso = 0) {
  if (!mpAtivo()) return;
  if (!ativo) { if (ESC.on || ESC.t) fecharEscolha(); return; }
  if (ESC.on || ESC.t) return;
  ESC.t = setTimeout(() => {   // espera o treinador entrar em campo
    ESC.t = null;
    if (!mpAtivo()) return;
    ESC.on = true;
    document.querySelector(".team-roster")?.classList.add("selecting");
    game()?.classList.add("team-selecting", "treinador-escolhendo");
  }, atraso);
}

window.treinadorMp = { duelo, raidDupla: raidDuplaEstado, definir, limpar, escolha };

// Saiu do Duelo/Raid no meio de uma aparição: some com os treinadores e devolve os Pokémon.
setInterval(() => {
  if (mpAtivo()) return;
  if (Object.values(L).some((S) => S.pend || S.hold || S.visivel || S.ini)) limpar();
}, 400);
window.addEventListener("resize", () => Object.keys(L).forEach((k) => { if (L[k].visivel) posicionar(k); }));

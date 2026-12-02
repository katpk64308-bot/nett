import "./conta-gate.js?v=conta2";
import { getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { auth } from "./firebase-app.js?v=conta1";
import { getDatabase, ref, onValue, set, update, onDisconnect, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const config = {
  apiKey: "AIzaSyA-dUlxRbAaFQwQ75xrAYmSgrZrr7CIgdc",
  authDomain: "pok-net.firebaseapp.com",
  databaseURL: "https://pok-net-default-rtdb.firebaseio.com",
  projectId: "pok-net", storageBucket: "pok-net.firebasestorage.app",
  messagingSenderId: "950177232956", appId: "1:950177232956:web:1c2d78eed6c0ffceffab39"
};
const app = getApp();
const db = getDatabase(app);
const lista = (o) => Object.values(o || {});
let caixas = {}, eventos = {};

function eventoAberto(id) {
  if (!id) return true;
  const e = eventos[id];
  if (!e || !e.ativo) return false;
  const hoje = new Date().toISOString().slice(0, 10);
  return (!e.inicio || hoje >= e.inicio) && (!e.fim || hoje <= e.fim);
}
// Dados para a aba EVENTOS do menu (eventos.js)
window.eventosAdminDados = () => ({ eventos, caixas });
window.eventoAbertoAdmin = (id) => eventoAberto(id);
window.infoEventoAdmin = function (id) {
  const e = eventos[id] || {};
  const nome = e.nome || e.titulo || e.name || String(id || "").replace(/[-_]+/g, " ");
  return { id, nome, fim: e.fim || "" };
};
// Eventos em que o ADM marcou "RGB em modo normal": enquanto um deles estiver aberto, todo Pokémon RGB para de trocar de cor.
// Interruptor: false = o RGB troca de cor SEMPRE (o "Normal no evento" do painel ADM é ignorado). Mude para true para o modo normal voltar a valer.
const RGB_MODO_NORMAL_ATIVO = false;
function atualizarModoRGB() {
  const pausado = RGB_MODO_NORMAL_ATIVO && Object.entries(eventos).some(([id, e]) => e && e.rgbNormal && eventoAberto(id));
  window.rgbPausado = pausado;
  document.documentElement.classList.toggle("rgb-pausado", pausado);
}
window.rgbPausadoAgora = () => !!window.rgbPausado;
// Pokémon RGB do evento: o ADM escolhe espécies e, para cada uma, a chance (%) de ser RGB.
// Essa chance vale SÓ entre os SHINIES dessa espécie (a chance de aparecer e de ser shiny não mudam): ex. 20% = 1 a cada 5 shinies dela vem RGB.
// Vários eventos abertos ao mesmo tempo: vale a maior chance de cada espécie.
window.rgbEventoConfig = function () {
  const mapa = {};
  Object.entries(eventos).forEach(([id, e]) => {
    const r = e && e.rgbSpawn;
    if (!r || !r.pokemons || !eventoAberto(id)) return;
    const l = Array.isArray(r.pokemons) ? r.pokemons : Object.values(r.pokemons);
    l.forEach((x) => {
      const sp = Number(typeof x === "object" ? x.id : x), c = Number(typeof x === "object" ? x.chance : r.chance) || 0;
      if (sp > 0 && c > 0 && typeof POKEMONS_POR_ID !== "undefined" && POKEMONS_POR_ID[sp]) mapa[sp] = Math.min(100, Math.max(mapa[sp] || 0, c));
    });
  });
  return Object.keys(mapa).length ? mapa : null;
};
setInterval(atualizarModoRGB, 60000);   // o evento pode começar/terminar na virada do dia
function recalcular() {
  atualizarModoRGB();
  try { window.dispatchEvent(new Event("eventos-admin")); } catch (_) {}
  window.ADMIN_CAIXAS = lista(caixas).filter((c) => c && c.ativa && eventoAberto(c.evento) && lista(c.recompensas).length);
  const aberta = document.getElementById("shop");
  if (aberta && aberta.classList.contains("open") && typeof mostrarLoja === "function") mostrarLoja();
}

window.bonusAdmin = function (tipo) {
  let m = 1;
  Object.entries(eventos).forEach(([id, e]) => {
    if (e && e.bonus && e.bonus.tipo === tipo && eventoAberto(id)) m *= Math.max(1, Number(e.bonus.mult) || 1);
  });
  return m;
};

window.quantidadeCaixaAdmin = function (tipo) {
  const c = caixas[String(tipo).replace("caixaAdmin_", "")];
  return Math.max(1, Math.floor(Number(c && c.quantidade)) || 1);
};
window.tabelaCaixaAdmin = function (tipo) {
  const c = caixas[String(tipo).replace("caixaAdmin_", "")];
  if (!c) return null;
  return lista(c.recompensas).map((r) => {
    const [kind, valor] = String(r.ref || "").split(":");
    const qtd = Math.max(1, Math.min(9999, Math.floor(Number(r.qtd)) || 1));
    const premio = kind === "item" ? { item: valor, qtd } : { raridade: valor, qtd };
    return [Number(r.chance) || 0, premio];
  }).filter(([peso, p]) => peso > 0 && (p.item || p.raridade));
};

const MAPA = [
  ["economia/moedas100", () => MOEDAS_NIVEL_100, (v) => { MOEDAS_NIVEL_100 = v; }],
  ["economia/moedas200", () => MOEDAS_NIVEL_200, (v) => { MOEDAS_NIVEL_200 = v; }],
  ["economia/diamNormal", () => DIAMANTES_NORMAL, (v) => { DIAMANTES_NORMAL = v; }],
  ["economia/diamEquipe", () => DIAMANTES_EXTRA_EQUIPE, (v) => { DIAMANTES_EXTRA_EQUIPE = v; }],
  ["economia/diamMp", () => DIAMANTES_EXTRA_MULTIPLAYER, (v) => { DIAMANTES_EXTRA_MULTIPLAYER = v; }],
  ["economia/multEquipe", () => MULT_MOEDAS_EQUIPE, (v) => { MULT_MOEDAS_EQUIPE = v; }],
  ["economia/multMp", () => MULT_MOEDAS_MULTIPLAYER, (v) => { MULT_MOEDAS_MULTIPLAYER = v; }],
  ["drops/equipe", () => BONUS_DROP_EQUIPE, (v) => { BONUS_DROP_EQUIPE = v; }, 100],
  ["drops/mp", () => BONUS_DROP_MULTIPLAYER, (v) => { BONUS_DROP_MULTIPLAYER = v; }, 100],
  ["drops/amuleto", () => CHANCE_AMULETO_DROP, (v) => { CHANCE_AMULETO_DROP = v; }, 100],
  ["drops/pedra", () => CHANCE_PEDRA_DROP, (v) => { CHANCE_PEDRA_DROP = v; }, 100],
  ["drops/pedraCaixa", () => CHANCE_PEDRA_CAIXA, (v) => { CHANCE_PEDRA_CAIXA = v; }, 100],
  ["drops/itemLoja", () => CHANCE_ITEM_EVOLUCAO_LOJA, (v) => { CHANCE_ITEM_EVOLUCAO_LOJA = v; }, 100],
  ["drops/pokemon", () => CHANCE_DROP_POKEMON, (v) => { CHANCE_DROP_POKEMON = v; }, 100],
  ["loja/caixaL1", () => PRECO_CAIXA_L1, (v) => { PRECO_CAIXA_L1 = v; }],
  ["loja/caixaL2", () => PRECO_CAIXA_L2, (v) => { PRECO_CAIXA_L2 = v; }],
  ["loja/habilidade", () => PRECO_HABILIDADE_LOJA, (v) => { PRECO_HABILIDADE_LOJA = v; }],
  ["loja/itemEvolucao", () => PRECO_ITEM_EVOLUCAO_LOJA, (v) => { PRECO_ITEM_EVOLUCAO_LOJA = v; }],
  ["loja/arceus", () => DIAMANTES_ARCEUS, (v) => { DIAMANTES_ARCEUS = v; }],
  ["loja/lendarioMitico", () => DIAMANTES_LENDARIO_MITICO, (v) => { DIAMANTES_LENDARIO_MITICO = v; }],
  ["honra/limite", () => HONRA_LIMITE_BAIXA, (v) => { HONRA_LIMITE_BAIXA = v; }],
  ["honra/aumento", () => HONRA_AUMENTO_LOJA, (v) => { HONRA_AUMENTO_LOJA = v; }],
  ["honra/recuperaMin", () => HONRA_RECUPERA_MS, (v) => { HONRA_RECUPERA_MS = v; }, 1 / 60000]
];
const padrao = {
  mapa: MAPA.map((m) => m[1]()),
  descontos: JSON.parse(JSON.stringify(HONRA_DESCONTOS)),
  totais: { ...CHANCE_TOTAL_RARIDADE },
  arceus: CHANCE_FIXA[493]
};
const pegar = (o, caminho) => caminho.split("/").reduce((a, k) => (a == null ? a : a[k]), o);
const numero = (v) => (v === undefined || v === null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

function aplicarConfig(cfg) {
  cfg = cfg || {};
  MAPA.forEach(([caminho, , gravar, fator], i) => {
    const v = numero(pegar(cfg, caminho));
    gravar(v === null ? padrao.mapa[i] : v / (fator || 1));
  });
  const min = numero(pegar(cfg, "loja/intervalo"));
  if (min >= 1 && typeof definirDuracaoLoja === "function") definirDuracaoLoja(min);
  const faixas = lista(pegar(cfg, "honra/descontos")).map((d) => [numero(d && d.min), numero(d && d.pct)]).filter(([a, b]) => a !== null && b !== null);
  HONRA_DESCONTOS = faixas.length ? faixas.sort((a, b) => b[0] - a[0]) : JSON.parse(JSON.stringify(padrao.descontos));
  Object.keys(padrao.totais).forEach((k) => {
    const v = numero(pegar(cfg, "chances/totais/" + k));
    CHANCE_TOTAL_RARIDADE[k] = v !== null && v >= 0 ? v : padrao.totais[k];
  });
  const arc = numero(pegar(cfg, "chances/arceus"));
  CHANCE_FIXA[493] = arc !== null && arc >= 0 ? arc : padrao.arceus;
  PESO_ADMIN = {};
  Object.entries(pegar(cfg, "chances/pesos") || {}).forEach(([id, v]) => { if (numero(v) > 0) PESO_ADMIN[id] = Number(v); });
  _pesosAparecer = null;
  if (typeof atualizarHonraUI === "function") atualizarHonraUI();
  const aberta = document.getElementById("shop");
  if (aberta && aberta.classList.contains("open") && typeof mostrarLoja === "function") mostrarLoja();
  mostrarAviso(cfg.aviso);
}

function mostrarAviso(a) {
  const antigo = document.getElementById("avisoGlobalAdmin");
  const ok = a && a.ativo && a.texto && String(a.id) !== localStorage.getItem("avisoGlobalVisto");
  if (!ok) { if (antigo) antigo.remove(); return; }
  const el = antigo || document.createElement("div");
  el.id = "avisoGlobalAdmin";
  el.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:100000;display:flex;gap:10px;align-items:center;justify-content:space-between;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px;background:#1d4ed8;color:#fff;font:600 14px/1.3 sans-serif;box-shadow:0 2px 12px #0008";
  el.innerHTML = "";
  const t = document.createElement("span"); t.textContent = "📢 " + a.texto;
  const b = document.createElement("button"); b.textContent = "OK";
  b.style.cssText = "flex:none;border:0;border-radius:8px;padding:6px 12px;font:700 13px sans-serif;background:#fff;color:#1d4ed8";
  b.onclick = () => { localStorage.setItem("avisoGlobalVisto", String(a.id)); el.remove(); };
  el.append(t, b);
  if (!antigo) document.body.appendChild(el);
}

const hoje = () => new Date().toLocaleDateString("sv-SE");
window.registrarCaixaAberta = function () {
  runTransaction(ref(db, "poknet/stats/caixas/" + hoje()), (v) => (Number(v) || 0) + 1).catch(() => {});
};
const idPresenca = auth.currentUser.uid;
localStorage.setItem("presencaId", idPresenca);
const refPresenca = ref(db, "poknet/online/" + idPresenca);
onValue(ref(db, ".info/connected"), (s) => {
  if (!s.val()) return;
  onDisconnect(refPresenca).remove();
  set(refPresenca, Date.now()).catch(() => {});
});
setInterval(() => set(refPresenca, Date.now()).catch(() => {}), 60000);

const refJogador = ref(db, "poknet/jogadores/" + idPresenca);
function publicarJogador() {
  let nivel = 1;
  try { nivel = nivelMaisForteDoJogador(); } catch (_) {}
  const nome = (localStorage.getItem("pokemonPlayerName") || "").trim() || "(sem nome)";
  update(refJogador, { nome, visto: Date.now(), nivel, pokemon: typeof inventario !== "undefined" ? inventario.length : 0, conta: true }).catch(() => {});
}
onValue(ref(db, ".info/connected"), (s) => { if (s.val()) publicarJogador(); });
setInterval(publicarJogador, 60000);

const lerLista = (k) => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch (_) { return []; } };
const jaAplicado = (id) => lerLista("comandosAplicados").includes(id);
function lembrarAplicado(id) { localStorage.setItem("comandosAplicados", JSON.stringify([...lerLista("comandosAplicados"), id].slice(-300))); }
if (!localStorage.getItem("comandosDesde")) localStorage.setItem("comandosDesde", String(Date.now()));
const comandosDesde = Number(localStorage.getItem("comandosDesde")) || 0;
const fila = new Map();

function nomePokemon(sp) { try { return pegarPokemon(sp).replace(/-/g, " "); } catch (_) { return "#" + sp; } }
function nomeDoItem(chave) { return (typeof NOMES_ITENS_CAIXA !== "undefined" && NOMES_ITENS_CAIXA[chave]) || (PEDRAS[chave] ? PEDRAS[chave].icone + " " + PEDRAS[chave].nome : chave); }
function fmt(n) { return typeof fmtNum === "function" ? fmtNum(n) : String(n); }

function cmdPokemon(c) {
  const sp = Math.floor(Number(c.especie));
  let existe = false;
  try { existe = !!POKEMONS_POR_ID[sp]; } catch (_) {}
  if (!existe) return { ok: false, msg: "Pokémon #" + sp + " não existe no jogo." };
  const especieChave = sp + (c.shiny ? SHINY_OFFSET : 0);
  const nome = (c.rgb && c.shiny ? "🌈 " : "") + (c.shiny ? "✨ " : "") + nomePokemon(sp);
  const nivel = Math.max(1, Math.min(NIVEL_MAXIMO, Math.floor(Number(c.nivel)) || 1));
  if (copiasDe(especieChave) >= MAX_COPIAS) return { ok: false, msg: "O jogador já tem " + MAX_COPIAS + " " + nome + " (limite de cópias)." };
  const chave = chaveLivreParaCopia(especieChave);
  if (chave == null) return { ok: false, msg: "Não há espaço para outra cópia de " + nome + "." };
  const vida = calcularVidaMaxima(chave, nivel), energia = energiaDoNivel(nivel);
  inventario.push(chave);
  if (typeof habilidadeInicial === "function") habilidadeInicial(chave);
  // Gênero escolhido pelo ADM ("M"/"F"); "aleatorio" mantém o sorteio normal.
  // Espécies sem gênero ou de gênero único ignoram a escolha (generoDe já trata isso).
  try {
    if (c.genero === "M" || c.genero === "F") GENERO_FIXO[chave] = c.genero === "F" ? "♀" : "♂";
    else delete GENERO_FIXO[chave];
    localStorage.setItem("generoFixo", JSON.stringify(GENERO_FIXO));
  } catch (_) {}
  // matiz geral escolhida no ADM (só shiny)
  try { if (c.shiny && Number(c.matiz) > 0 && typeof definirMatiz === "function") definirMatiz(chave, Number(c.matiz)); } catch (_) {}
  // RGB 🌈 escolhido pelo ADM (só vale para shiny); limpa qualquer marca velha que a chave tenha deixado
  try { if (typeof definirRGB === "function") { if (c.rgb && c.shiny) definirRGB(chave); else limparRGB(chave); } } catch (_) {}
  pokemonLevels[chave] = nivel;
  pokemonStats[chave] = { health: vida, maxHealth: vida, energy: energia, maxEnergy: energia, level: nivel, xp: 0 };
  localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
  localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
  salvarInventario();
  return { ok: true, msg: nome + " (nível " + nivel + ")", jogador: "Você ganhou " + nome + " - Nível " + nivel + "!" };
}

function cmdItem(c) {
  const qtd = Math.max(1, Math.min(9999, Math.floor(Number(c.qtd)) || 1));
  const linhas = [];
  let ganhou = 0;
  for (let i = 0; i < qtd; i++) {
    let chave = c.item;
    if (chave === "pedraAleatoria") chave = CHAVES_PEDRAS[Math.floor(Math.random() * CHAVES_PEDRAS.length)];
    if (typeof NOMES_ITENS_CAIXA === "undefined" || (!NOMES_ITENS_CAIXA[chave] && !PEDRAS[chave])) return { ok: false, msg: "Item desconhecido: " + chave };
    if (typeof LIMITE_POKEBOLA !== "undefined" && LIMITE_POKEBOLA[chave] && espacoPokebola(chave) < 1) { linhas.push(chave); continue; }
    itens[chave] = (itens[chave] || 0) + 1; ganhou++;
  }
  salvarInventario();
  const nome = nomeDoItem(c.item === "pedraAleatoria" ? "pedraFogo" : c.item);
  const nomeFinal = c.item === "pedraAleatoria" ? "pedra evolutiva (aleatória)" : nome;
  if (!ganhou) return { ok: false, msg: "O jogador está no limite de " + nomeFinal + "." };
  const parcial = ganhou < qtd ? " (só " + ganhou + " couberam no limite)" : "";
  return { ok: true, msg: ganhou + "x " + nomeFinal + parcial, jogador: "Você ganhou " + ganhou + "x " + nomeFinal + "!" };
}

function cmdMoedas(c) {
  const n = Math.max(1, Math.floor(Number(c.qtd)) || 0);
  if (!n) return { ok: false, msg: "Quantidade inválida." };
  if (c.tipo === "diamantes") { itens.diamante = (itens.diamante || 0) + n; salvarInventario(); return { ok: true, msg: fmt(n) + " diamantes", jogador: "Você ganhou " + fmt(n) + " 💠 diamantes!" }; }
  moedas += n; salvarInventario();
  return { ok: true, msg: fmt(n) + " moedas", jogador: "Você ganhou " + fmt(n) + " moedas!" };
}

function cmdCaixa(c) {
  const qtd = Math.max(1, Math.min(20, Math.floor(Number(c.qtd)) || 1));
  const tipo = c.caixa;
  const antes = window.registrarCaixaAberta;
  window.registrarCaixaAberta = () => {};
  try {
    const textos = [];
    for (let i = 0; i < qtd; i++) {
      if (tipo === "diamante") textos.push(abrirCaixaDiamante());
      else {
        const t = abrirCaixa(tipo);
        if (t === "Esta caixa não está mais disponível.") return { ok: false, msg: "Caixa inexistente ou sem recompensas." };
        textos.push(t);
      }
    }
    salvarInventario();
    return { ok: true, msg: qtd + (qtd > 1 ? " caixas abertas" : " caixa aberta"), jogador: textos.join("\n———\n"), titulo: "🎁 CAIXA DE PRESENTE" + (qtd > 1 ? " (x" + qtd + ")" : "") };
  } finally { window.registrarCaixaAberta = antes; }
}

function cmdReset() {
  const manter = ["pokemonPlayerName", "presencaId", "contaUid", "contaRev", "contaHash", "contaPendente", "comandosAplicados", "comandosDesde", "avisoGlobalVisto"];
  const guardado = manter.map((k) => [k, localStorage.getItem(k)]).filter(([, v]) => v !== null);
  localStorage.clear();
  guardado.forEach(([k, v]) => localStorage.setItem(k, v));
  localStorage.setItem("resetPeloAdm", "1");
  Storage.prototype.setItem = function () {};
  location.reload();
}

const EXEC = { pokemon: cmdPokemon, item: cmdItem, moedas: cmdMoedas, caixa: cmdCaixa };
function jogadorOcupado() { try { return typeof emMultiplayer === "function" && emMultiplayer(); } catch (_) { return false; } }

async function aplicarComando(origem, id, c) {
  if (!c || jaAplicado(id)) { if (c && origem !== "_todos") set(ref(db, "poknet/comandos/" + origem + "/" + id), null).catch(() => {}); return; }
  if (origem === "_todos" && Number(c.criadoEm || 0) < comandosDesde) return;
  if (jogadorOcupado()) { fila.set(id, [origem, c]); return; }
  fila.delete(id);
  let r;
  try {
    if (c.tipo === "apagar") {
      if (origem === "_todos") return;
      lembrarAplicado(id);
      const nome = (localStorage.getItem("pokemonPlayerName") || "").trim();
      await Promise.race([
        Promise.all([
          set(ref(db, "poknet/historico/" + id), { jogador: nome, tipo: "apagar", resumo: "Conta apagada", ok: true, em: Date.now() }),
          set(ref(db, "poknet/comandos/" + origem + "/" + id), null)
        ]).catch(() => {}),
        new Promise((res) => setTimeout(res, 2500))
      ]);
      if (typeof window.pkApagarConta === "function") return window.pkApagarConta();
      return cmdReset();                               // fallback: sem a rotina de conta, ao menos zera o aparelho
    }
    if (c.tipo === "reset") {
      if (origem === "_todos") return;
      lembrarAplicado(id);
      const nome = (localStorage.getItem("pokemonPlayerName") || "").trim();
      await Promise.race([
        Promise.all([
          set(ref(db, "poknet/historico/" + id), { jogador: nome, tipo: "reset", resumo: "Conta resetada", ok: true, em: Date.now() }),
          set(ref(db, "poknet/comandos/" + origem + "/" + id), null)
        ]).catch(() => {}),
        new Promise((res) => setTimeout(res, 2500))
      ]);
      return cmdReset();
    }
    const f = c.tipo === "moedas" || c.tipo === "diamantes" ? cmdMoedas : EXEC[c.tipo];
    r = f ? f(c.tipo === "diamantes" ? { ...c, tipo: "diamantes" } : c) : { ok: false, msg: "Comando desconhecido: " + c.tipo };
  } catch (e) { r = { ok: false, msg: "Erro no jogo: " + (e && e.message || e) }; }
  lembrarAplicado(id);
  if (r.ok) {
    try { atualizarInventario(); } catch (_) {}
    try { mostrarResultadoCaixa(r.titulo || "🎁 PRESENTE DO ADM", r.jogador); } catch (_) {}
  }
  const nome = (localStorage.getItem("pokemonPlayerName") || "").trim();
  const chaveHist = origem === "_todos" ? id + "_" + idPresenca : id;
  set(ref(db, "poknet/historico/" + chaveHist), { jogador: nome, tipo: c.tipo, resumo: r.msg, ok: !!r.ok, em: Date.now() }).catch(() => {});
  if (origem !== "_todos") set(ref(db, "poknet/comandos/" + origem + "/" + id), null).catch(() => {});
}
function ouvirComandos(origem) {
  onValue(ref(db, "poknet/comandos/" + origem), (s) => {
    const v = s.val() || {};
    Object.entries(v).sort((a, b) => Number(a[1] && a[1].criadoEm || 0) - Number(b[1] && b[1].criadoEm || 0)).forEach(([id, c]) => aplicarComando(origem, id, c));
  });
}
ouvirComandos(idPresenca);
ouvirComandos("_todos");
setInterval(() => { [...fila.entries()].forEach(([id, [origem, c]]) => aplicarComando(origem, id, c)); }, 5000);

if (localStorage.getItem("resetPeloAdm")) {
  localStorage.removeItem("resetPeloAdm");
  setTimeout(() => { try { mostrarResultadoCaixa("🔄 CONTA RESETADA", "O administrador resetou o seu progresso. Você começa do zero com seus Pokémon iniciais."); } catch (_) {} }, 800);
}

onValue(ref(db, "poknet/caixas"), (s) => { caixas = s.val() || {}; recalcular(); });
onValue(ref(db, "poknet/eventos"), (s) => { eventos = s.val() || {}; recalcular(); });
onValue(ref(db, "poknet/configuracoes"), (s) => aplicarConfig(s.val()));

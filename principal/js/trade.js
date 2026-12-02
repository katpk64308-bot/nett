import "./conta-gate.js?v=conta2";
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, onValue, onDisconnect, runTransaction, get, set, remove } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const config = {
  apiKey: "AIzaSyA-dUlxRbAaFQwQ75xrAYmSgrZrr7CIgdc",
  authDomain: "pok-net.firebaseapp.com",
  databaseURL: "https://pok-net-default-rtdb.firebaseio.com",
  projectId: "pok-net", storageBucket: "pok-net.firebasestorage.app",
  messagingSenderId: "950177232956", appId: "1:950177232956:web:1c2d78eed6c0ffceffab39"
};
const app = getApps().find((a) => a.name === "[DEFAULT]") || initializeApp(config);
const db = getDatabase(app);

const MAX_OFERTA = 6, TOLERANCIA = 0.30, T_CANCELAR = 10000, T_TOTAL = 15000;
const COD_MIN = 4, COD_MAX = 8;

function limparCodigo(v) { return String(v || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, COD_MAX); }
function sufixoSala(code) {
  let h = 2166136261; const s = code + "|pok-net-troca";
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(36).padStart(5, "0").slice(-5);
}
function chaveSala(code) { return code + sufixoSala(code); }
function nomeEsp(sp) { return (ehShiny(sp) ? "✨ " : "") + String(pegarPokemon(Number(sp))).replace(/-/g, " "); }
const vals = (o) => (o ? Object.values(o) : []);
const lerJSON = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? def : v; } catch (_) { return def; } };

function valorEsp(sp, lv) {
  const shinyV = ehShiny(sp) ? 5 : 1; sp = especieDe(sp); lv = Math.max(1, Number(lv) || 1);
  const base = Math.max(50, Math.max(5, Math.ceil(sp / 10)) * 10 * lv);
  let mult = 1;
  try { mult = (RARIDADES[raridadePokemon(sp)] || {}).preco || 1; } catch (_) {}
  return Math.round(base * mult * shinyV);
}
// ===== Itens na troca =====
// "v" = valor em moedas de cada item (só serve para equilibrar a troca; mude aqui se achar justo).
// Os preços da loja foram a base; os que não vendem por moedas (pedras, amuleto, cristal) são estimativas.
// O 💠 diamante NÃO entra na lista, então não pode ser trocado.
const ITENS_TROCA = {
  pocaoCura1: { n: "Poção de cura nível 1", i: "🧪", v: 25 },
  pocaoCura2: { n: "Poção de cura nível 2", i: "🧪", v: 60 },
  pocaoCura3: { n: "Poção de cura nível 3", i: "🧪", v: 100 },
  pocaoCura4: { n: "Poção de cura nível 4", i: "🧪", v: 150 },
  pocaoCura5: { n: "Poção de cura nível 5", i: "🧪", v: 250 },
  pocaoEnergia: { n: "Poção de energia", i: "⚡", v: 40 },
  forca3Turnos: { n: "Poção de força", i: "💪", v: 100 },
  defesa3Turnos: { n: "Poção de defesa", i: "🛡️", v: 100 },
  pocaoEspinho: { n: "Poção de espinho", i: "🌵", v: 120 },
  xpPocao1: { n: "Poção de XP nível 1", i: "⭐", v: 50 },
  xpPocao2: { n: "Poção de XP nível 2", i: "⭐", v: 100 },
  xpPocao3: { n: "Poção de XP nível 3", i: "⭐", v: 200 },
  pocaoDinheiro1: { n: "Poção de dinheiro nível 1", i: "💰", v: 75 },
  pocaoDinheiro2: { n: "Poção de dinheiro nível 2", i: "💰", v: 150 },
  pocaoDinheiro3: { n: "Poção de dinheiro nível 3", i: "💰", v: 225 },
  pokebola1: { n: "Pokébola simples", i: "🔴", v: 50 },
  pokebola2: { n: "Pokébola", i: "🟠", v: 250 },
  pokebola3: { n: "Super Pokébola", i: "⚫", v: 20000 },
  amuletoEvolucao: { n: "Amuleto de evolução", i: "🔮", v: 20000 },
  balaRara: { n: "Bala Rara Suprema", i: "🍬", v: 250000 },
  pontoUp: { n: "Ponto", i: "🥏", v: 400000 },
  resetStatus: { n: "Cristal de Reset", i: "🔄", v: 50000 }
};
try { if (typeof PEDRAS !== "undefined") Object.keys(PEDRAS).forEach((k) => { ITENS_TROCA[k] = { n: PEDRAS[k].nome, i: PEDRAS[k].icone, v: 20000 }; }); } catch (_) {}
const MAX_QTD_ITEM = 9999;
const ehItem = (p) => !!(p && p.it);
const soPoke = (arr) => arr.filter((p) => !ehItem(p));
const soItens = (arr) => arr.filter(ehItem);
const itemValido = (p) => !!(p && ITENS_TROCA[p.it]) && Number.isInteger(Number(p.q)) && Number(p.q) >= 1 && Number(p.q) <= MAX_QTD_ITEM;
const temItem = (k) => Math.max(0, Math.floor(Number(typeof itens !== "undefined" ? itens[k] : 0) || 0));
const nomeItem = (k) => (ITENS_TROCA[k] ? ITENS_TROCA[k].n : String(k));
const valorItem = (k, q) => (ITENS_TROCA[k] ? ITENS_TROCA[k].v : 0) * Math.max(0, Number(q) || 0);
const valorEntrada = (p) => (ehItem(p) ? valorItem(p.it, p.q) : valorEsp(p.sp, p.lv));
const valorOferta = (arr) => arr.reduce((s, p) => s + valorEntrada(p), 0);
const snapshotItem = (k, q) => ({ it: k, q: Number(q) });
const assinatura = (arr) => arr.map((p) => (ehItem(p) ? `i:${p.it}:${Number(p.q)}` : `p:${Number(p.k)}`)).sort().join("|");
function diferenca(a, b) { const m = Math.max(a, b); return m > 0 ? Math.abs(a - b) / m : 1; }

function erroRecebimento(minhas, recebidas) {
  const cont = {};
  inventario.forEach((k) => { const e = especieDe(k); cont[e] = (cont[e] || 0) + 1; });
  soPoke(minhas).forEach((p) => { const e = Number(p.sp); cont[e] = (cont[e] || 0) - 1; });
  for (const p of soPoke(recebidas)) {
    const e = Number(p.sp); cont[e] = (cont[e] || 0) + 1;
    if (cont[e] > MAX_COPIAS) return `Você já tem ${MAX_COPIAS} ${nomeEsp(e)}.`;
  }
  // itens: precisa ter o que está oferecendo, e as pokébolas não podem passar do limite
  const liq = {};
  for (const p of soItens(minhas)) {
    if (!itemValido(p)) return "Item inválido na oferta.";
    if (temItem(p.it) < Number(p.q)) return `Você não tem ${Number(p.q)}x ${nomeItem(p.it)}.`;
    liq[p.it] = (liq[p.it] || 0) - Number(p.q);
  }
  for (const p of soItens(recebidas)) {
    if (!itemValido(p)) return "O outro jogador ofereceu um item inválido.";
    liq[p.it] = (liq[p.it] || 0) + Number(p.q);
  }
  if (typeof LIMITE_POKEBOLA !== "undefined") {
    for (const k of Object.keys(LIMITE_POKEBOLA)) {
      if (liq[k] > 0 && temItem(k) + liq[k] > LIMITE_POKEBOLA[k]) return `Você passaria do limite de ${LIMITE_POKEBOLA[k]} ${nomeItem(k)}.`;
    }
  }
  return "";
}

function aplicarTroca(tradeId, minhas, recebidas) {
  const aplicadas = lerJSON("tradesAplicadas", []);
  if (aplicadas.includes(tradeId)) return "ja";
  let pend = lerJSON("tradePendente", null);
  if (!pend || pend.id !== tradeId) {
    const remover = soPoke(minhas).map((p) => Number(p.k));
    if (remover.includes(playerId) || !remover.every((k) => inventario.includes(k))) return "erro";
    // itens: calcula já a quantidade FINAL de cada um (assim, se a troca for retomada, aplicar de novo não duplica nada)
    if (!soItens(minhas).every(itemValido) || !soItens(recebidas).every(itemValido)) return "erro";
    const delta = {};
    soItens(minhas).forEach((p) => { delta[p.it] = (delta[p.it] || 0) - Number(p.q); });
    soItens(recebidas).forEach((p) => { delta[p.it] = (delta[p.it] || 0) + Number(p.q); });
    const itFinal = {};
    for (const k of Object.keys(delta)) {
      const fim = temItem(k) + delta[k];
      if (fim < 0) return "erro";
      itFinal[k] = fim;
    }
    const inv = inventario.filter((k) => !remover.includes(k));
    const novos = [];
    for (const p of soPoke(recebidas)) {
      const sp = Number(p.sp);
      const k = [sp, sp + COPIA_OFFSET].find((x) => !inv.includes(x));
      if (k === undefined) return "erro";
      inv.push(k); novos.push({ k, p });
    }
    pend = { id: tradeId, remover, novos, itFinal };
    localStorage.setItem("tradePendente", JSON.stringify(pend));
  }
  for (const k of pend.remover) {
    const i = inventario.indexOf(k); if (i >= 0) inventario.splice(i, 1);
    delete pokemonStats[k]; delete pokemonLevels[k]; delete pokemonPoints[k]; delete evasaoPokemon[k];
    if (typeof limparRGB === "function") limparRGB(k);
    delete habilidadesPokemon[k]; delete cooldownsAtaquePesado[k]; delete pokemonCooldowns[k]; if (typeof limparCooldownsHab === "function") limparCooldownsHab(k);
    try { favoritos.delete(k); } catch (_) {}
  }
  for (const { k, p } of pend.novos) {
    if (!inventario.includes(k)) inventario.push(k);
    if (typeof definirRGB === "function") { if (Number(p.rgb) === 1) definirRGB(k); else limparRGB(k); }
    pokemonStats[k] = { ...(p.st || {}) };
    pokemonLevels[k] = Number(p.lv) || 1;
    if (Number(p.pt) > 0) pokemonPoints[k] = Math.min(TETO_PONTOS, Number(p.pt));
    if (Number(p.ev) > 0) evasaoPokemon[k] = Number(p.ev);
    if (p.hb) habilidadesPokemon[k] = { desbloqueadas: p.hb.desbloqueadas || [], equipada: p.hb.equipada ?? null, equipadas: Array.isArray(p.hb.equipadas) ? p.hb.equipadas : undefined };
  }
  for (const [k, q] of Object.entries(pend.itFinal || {})) itens[k] = Math.max(0, Math.floor(Number(q) || 0));
  localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
  localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
  localStorage.setItem("evasaoPokemon", JSON.stringify(evasaoPokemon));
  localStorage.setItem("cooldownsAtaquePesado", JSON.stringify(cooldownsAtaquePesado));
  localStorage.setItem("pokemonCooldowns", JSON.stringify(pokemonCooldowns));
  try { salvarPontos(); } catch (_) {}
  try { salvarHabilidades(); } catch (_) {}
  try { salvarFavoritos(); } catch (_) {}
  salvarInventario();
  aplicadas.push(tradeId);
  localStorage.setItem("tradesAplicadas", JSON.stringify(aplicadas.slice(-50)));
  localStorage.removeItem("tradePendente");
  try { atualizarInventario(); } catch (_) {}
  return "ok";
}

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const spriteUrl = (sp, rgb) => spritePng(sp, undefined, !!rgb);   // "sp" é espécie, não chave do inventário: só é RGB se quem chama disser
const nivelDe = (k) => Number(pokemonStats[k]?.level || pokemonLevels[k] || 1);
const nomeJogador = () => (localStorage.getItem("pokemonPlayerName") || "Jogador").trim().slice(0, 18) || "Jogador";
function motivoBloqueio(k) {
  if (k === playerId) return "EQUIPADO";
  if (typeof ehFavorito === "function" && ehFavorito(k)) return "FAVORITO";
  return "";
}
function snapshot(k) {
  return JSON.parse(JSON.stringify({
    k, sp: especieDe(k) + (ehShiny(k) ? SHINY_OFFSET : 0), lv: nivelDe(k), st: pokemonStats[k] || {},
    pt: Number(pokemonPoints[k] || 0), ev: Number(evasaoPokemon[k] || 0), hb: habilidadesPokemon[k] || null, rgb: ehRGB(k) ? 1 : 0
  }));
}

let sala = "", codigo = "", pk = "", salaRef = null, meuRef = null, unsub = null, offset = 0, ultimo = null;
let entradaEm = 0, minhaSel = [], modo = "", tickId = null, ackFeito = "", aplicandoId = "", travando = false, ultimaTentativa = 0, msgVista = 0, envioTimer = null, recebidosFinal = null;
onValue(ref(db, ".info/serverTimeOffset"), (s) => { offset = Number(s.val()) || 0; });
const agora = () => Date.now() + offset;
let minhaSelItens = {};   // itens que eu ofereço: { chave: quantidade }
const totalSlots = () => minhaSel.length + Object.keys(minhaSelItens).length;
const entradasMinhas = () => [...minhaSel.map(snapshot), ...Object.entries(minhaSelItens).map(([k, q]) => snapshotItem(k, q))];
const salvarSessao = (o) => localStorage.setItem("tradeSessao", JSON.stringify(o));
const limparSessao = () => localStorage.removeItem("tradeSessao");

const css = document.createElement("style");
css.textContent = `
#tradeButton::before{content:"🔄"}
.trade-modal{--tr-line:#2c4560;--tr-gold:#facc15;--tr-ok:#4ade80;--tr-bad:#f87171;--tr-cy:#79d9ff;align-items:center!important;padding:6px 38px 6px 8px!important}
.trade-modal .trade-box{width:100%!important;max-width:780px!important;max-height:94dvh!important;padding:0!important;overflow:auto;text-align:left!important;box-sizing:border-box;border:2px solid var(--tr-cy)!important;border-radius:18px!important;background:linear-gradient(160deg,#10203a,#0a1220 55%,#102a40)!important;box-shadow:0 18px 50px #000c,0 0 0 1px #79d9ff22 inset!important}
.trade-modal .trade-box h2{margin:0!important;padding:14px 16px 2px;text-align:center;font-size:22px!important;letter-spacing:5px;color:var(--tr-gold);text-shadow:0 2px 0 #7a5f00,0 0 18px #facc1555}
.trade-modal #trContent{padding:0 14px}
.trade-modal #trContent>p{text-align:center}
.trade-room{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:6px;margin:6px 0 12px}
.trade-pill{display:inline-flex;align-items:center;gap:5px;padding:4px 11px;border-radius:999px;border:1px solid var(--tr-line);background:#0b1626;font-size:12px;color:#d6e6f5}
.trade-pill b{color:#fff;letter-spacing:1px}
.trade-pill.wait{border-color:#8a6d00;background:#2a2108;color:#fde68a}
.trade-pill.ok{border-color:#1f7a4a;background:#0e2e20;color:#bbf7d0}
.trade-sides{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.trade-side{margin:0;padding:10px;border:1px solid var(--tr-line);border-radius:14px;background:linear-gradient(180deg,#152a44,#0c192b)}
.trade-side.me{border-color:#2f7fa8;box-shadow:0 0 0 1px #79d9ff18 inset}
.trade-side.opp.vazio{opacity:.8}
.trade-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:12px;margin:0 0 8px;color:#bcd0e4}
.trade-head b{color:#fff;font-size:13px}
.trade-val{color:var(--tr-gold);font-weight:800;font-variant-numeric:tabular-nums}
.trade-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;min-height:0;align-items:stretch}
.trade-row.flex{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.trade-card{position:relative;width:auto;min-height:88px;padding:6px 3px;display:flex;flex-direction:column;align-items:center;justify-content:center;border:1px solid #3a5c84;border-radius:11px;background:linear-gradient(160deg,#16304f,#0b1727);text-align:center;font-size:11px;line-height:1.15;overflow:hidden}
.trade-row.flex .trade-card{width:84px}
.trade-card img{width:46px;height:46px;image-rendering:pixelated;display:block;margin:0 auto 2px;filter:drop-shadow(0 3px 3px #0009)}
.trade-card b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-transform:capitalize}
.trade-card small{display:block;opacity:.85;font-size:10px;color:#ffe082}
.trade-slot{min-height:88px;display:grid;place-items:center;border:1.5px dashed #34506f;border-radius:11px;color:#46627f;font-size:22px;font-weight:300}
.trade-shiny{border-color:#f5c518!important;background:linear-gradient(160deg,#3d3009,#171207)!important}
.trade-shiny-tag{display:inline-block;margin-bottom:2px;padding:1px 6px;border-radius:8px;background:#facc15;color:#241b00;font-size:9px;font-style:normal;font-weight:900}
.trade-balance{margin:12px 0 0;padding:9px 12px;border:1px solid var(--tr-line);border-radius:12px;background:#0a1424}
.trade-meter{height:8px;border-radius:6px;background:#1b2e47;overflow:hidden}
.trade-meter i{display:block;height:100%;width:0;border-radius:6px;background:var(--tr-ok);transition:width .3s,background .3s}
.trade-meter.bad i{background:var(--tr-bad)}
.trade-meter.none i{background:#4b6785}
.trade-diff{margin:7px 0 0;font-size:12px;font-weight:700;text-align:center;color:#bcd0e4}
.trade-diff.ok{color:var(--tr-ok)}.trade-diff.bad{color:var(--tr-bad)}
.trade-err{color:var(--tr-bad);font-size:12px;font-weight:700;text-align:center;margin:6px 0 0}
.trade-err:empty{display:none}
.trade-tabs{display:flex;gap:6px;margin:14px 0 6px}
.trade-tab{flex:1;min-height:38px;padding:8px;border:1px solid var(--tr-line);border-radius:10px;background:#0f1d31;color:#bcd0e4;font-weight:800;font-size:12px;cursor:pointer}
.trade-tab.on{background:var(--tr-cy);border-color:var(--tr-cy);color:#06243a}
.trade-hint{margin:2px 0 8px!important;font-size:11px!important;opacity:.7}
.trade-modal .trade-pick{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(84px,1fr))!important;gap:6px!important;max-height:34dvh;overflow:auto;margin:0!important;padding:3px}
.trade-modal .trade-pick .mp-choice{position:relative;min-height:0!important;padding:7px 3px!important;border-radius:11px!important;font-size:11px!important;display:flex;flex-direction:column;align-items:center;gap:1px;transform:none!important}
.trade-modal .trade-pick .mp-choice img{width:46px!important;height:46px!important}
.trade-modal .trade-pick .mp-choice>span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:800;text-transform:capitalize}
.trade-modal .trade-pick .mp-choice small{font-size:10px;color:#ffe082}
.trade-modal .trade-pick .mp-choice.selected{border-color:var(--tr-gold)!important;background:linear-gradient(160deg,#4d3c0a,#2a2208)!important;box-shadow:0 0 0 2px var(--tr-gold)!important}
.trade-modal .trade-pick .mp-choice.selected::after{content:"✓";position:absolute;top:3px;right:3px;width:18px;height:18px;display:grid;place-items:center;border-radius:50%;background:var(--tr-gold);color:#241b00;font-size:12px;font-weight:900}
.trade-modal .trade-pick .trade-shiny-tag{position:absolute;top:3px;left:3px;margin:0}
.trade-modal .trade-pick-item:disabled{opacity:.4}
.trade-lock{color:#fca5a5!important;font-weight:800;font-size:9px!important}
.trade-itens{max-height:34dvh;overflow:auto;display:flex;flex-direction:column;gap:6px;padding:3px}
.trade-item{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--tr-line);border-radius:11px;background:#0d1b2e}
.trade-item.sel{border-color:var(--tr-gold);background:#2a2208}
.trade-item .ti-ico{font-size:22px;width:30px;text-align:center}
.trade-item .ti-name{flex:1;min-width:0;font-size:12px;font-weight:800;line-height:1.2;text-align:left}
.trade-item .ti-name small{display:block;font-weight:400;opacity:.75;font-size:10px}
.trade-item .ti-ctl{display:flex;align-items:center;gap:4px}
.trade-item .ti-ctl button{width:32px;height:32px;padding:0;font-size:18px;font-weight:900;border-radius:9px}
.trade-item .ti-qty{width:54px;height:32px;text-align:center;font-weight:800;border-radius:9px;border:1px solid #ffffff44;background:#0006;color:#fff;padding:0!important;min-height:0!important;font-size:14px!important}
.trade-empty{opacity:.55;font-size:12px;align-self:center}
.trade-actions{position:sticky;bottom:0;z-index:1;display:flex;gap:8px;margin:12px -14px 0;padding:12px 14px 14px;background:linear-gradient(0deg,#0a1220 72%,#0a122000)}
.trade-actions .trade-btn.go{flex:1}
.trade-modal .trade-btn{min-height:46px;margin:0!important;padding:10px 18px!important;border:0;border-radius:12px;background:#2c4560;color:#fff;font-size:13px!important;font-weight:900;letter-spacing:.6px;cursor:pointer;box-shadow:0 4px 0 #0b1626}
.trade-modal .trade-btn:active:not(:disabled){transform:translateY(3px);box-shadow:none}
.trade-modal .trade-btn.go{background:linear-gradient(180deg,#4ade80,#16a34a);color:#04210f;box-shadow:0 4px 0 #0c5a2b}
.trade-modal .trade-btn.go:disabled{background:#26374c;color:#7f93aa;box-shadow:0 4px 0 #142031;cursor:not-allowed}
.trade-modal .trade-btn.bad{background:linear-gradient(180deg,#f87171,#dc2626);box-shadow:0 4px 0 #7f1d1d}
.trade-modal .trade-btn:disabled{opacity:.6}
.trade-entry{padding:6px 0 16px;text-align:center}
.trade-entry .trade-big{font-size:46px;line-height:1;margin:8px 0}
.trade-entry p{font-size:13px!important;opacity:.85}
.trade-modal input#trCode{max-width:260px;text-align:center;letter-spacing:6px;font-size:24px!important;font-weight:900;text-transform:lowercase;border:2px solid var(--tr-line);background:#0b1626;color:#fff;border-radius:12px;margin:8px auto}
.trade-modal input#trCode:focus{outline:0;border-color:var(--tr-cy);box-shadow:0 0 0 3px #79d9ff33}
.trade-entry .trade-actions{position:static;justify-content:center;margin:6px 0 0;padding:0;background:none}
.trade-entry .trade-actions .trade-btn{min-width:130px;flex:0 1 auto}
.trade-count{text-align:center;padding:6px 0 4px}
.trade-num{font-size:84px;font-weight:900;color:var(--tr-gold);line-height:1;text-shadow:0 0 28px #facc1566}
.trade-bar{height:10px;background:#0006;border-radius:8px;overflow:hidden;margin:12px 0}
.trade-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#facc15,#fb923c);transition:width .25s linear}
.trade-note{font-size:13px;margin:6px 0}
.trade-modal .trade-off{display:none!important}
@media (max-width:560px){.trade-sides{grid-template-columns:1fr}.trade-modal{padding-left:4px!important}}
`;
css.textContent += `
.esp-tab{position:fixed;right:0;top:50%;transform:translateY(-50%);z-index:2;writing-mode:vertical-rl;padding:14px 8px;border:2px solid #79d9ff;border-right:0;border-radius:12px 0 0 12px;background:#101b2d;color:#fff;font-weight:900;font-size:12px;letter-spacing:1px;cursor:pointer;display:none}
.trade-modal.open .esp-tab{display:block}
.esp-tab b{color:#facc15}
.esp-panel{position:fixed;right:0;top:0;bottom:0;width:min(78vw,260px);z-index:3;padding:14px 10px;background:linear-gradient(145deg,#101b2d,#263c55);border-left:2px solid #79d9ff;box-shadow:-8px 0 24px #000a;color:#fff;transform:translateX(105%);transition:transform .2s;overflow:auto;box-sizing:border-box}
.esp-panel.open{transform:none}
.esp-panel h3{margin:0 0 4px;font-size:16px}
.esp-panel p{font-size:11px;opacity:.75;margin:0 0 10px}
.esp-item{display:flex;align-items:center;gap:8px;padding:8px;margin:6px 0;border:1px solid #ffffff2a;border-radius:10px;background:#0004}
.esp-item span{flex:1;min-width:0;font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}
.esp-item button{padding:7px 10px;border:0;border-radius:8px;font-weight:800;font-size:11px;cursor:pointer}
.esp-vazio{opacity:.6;font-size:12px;text-align:center;margin:18px 0}
`;
document.head.appendChild(css);

const modal = document.createElement("section");
modal.className = "mp-modal trade-modal";
modal.innerHTML = `<div class="mp-box trade-box"><h2>TROCAR</h2><div id="trContent"></div></div>`;
document.body.appendChild(modal);
const content = modal.querySelector("#trContent");

const abaEsp = document.createElement("button");
abaEsp.type = "button"; abaEsp.className = "esp-tab"; abaEsp.innerHTML = `ESPERAS <b id="espN">0</b>`;
const painelEsp = document.createElement("aside");
painelEsp.className = "esp-panel";
painelEsp.innerHTML = `<h3>Esperas</h3><p>Jogadores esperando alguém para trocar. Toque em ENTRAR para ir até a sala deles.</p><div id="espLista"></div><div class="mp-actions"><button type="button" id="espFechar">FECHAR</button></div>`;
modal.append(abaEsp, painelEsp);
abaEsp.onclick = () => painelEsp.classList.toggle("open");
painelEsp.querySelector("#espFechar").onclick = () => painelEsp.classList.remove("open");

const botao = document.createElement("button");
botao.id = "tradeButton"; botao.type = "button";
botao.textContent = "TROCAR";
const menuMp = $("multiplayerButton");
if (menuMp) menuMp.after(botao); else $("exitMenu")?.appendChild(botao);

// ===== Esperas: quem está sozinho numa sala esperando alguém para trocar =====
const ESP_PATH = "trades/_espera", ESP_TTL = 150000, ESP_BATIDA = 45000;
let espUnsub = null, espBatida = null, naEspera = false, espDados = {};

function desenharEsperas() {
  const agoraMs = agora();
  const lista = Object.entries(espDados || {})
    .filter(([id, e]) => id !== pk && e && e.code && agoraMs - Number(e.t || 0) < ESP_TTL)
    .sort((a, b) => Number(a[1].t) - Number(b[1].t));
  const n = $("espN"); if (n) n.textContent = lista.length;
  const box = $("espLista"); if (!box) return;
  box.innerHTML = lista.length
    ? lista.map(([id, e]) => `<div class="esp-item"><span>${esc(e.name || "Jogador")}</span><button type="button" data-id="${esc(id)}">ENTRAR</button></div>`).join("")
    : `<div class="esp-vazio">Ninguém esperando agora.</div>`;
  box.querySelectorAll("button").forEach((b) => { b.onclick = () => entrarPelaEspera(b.dataset.id); });
}
async function entrarPelaEspera(id) {
  const e = espDados[id]; if (!e || !e.code) return;
  if (ultimo && (ultimo.phase === "countdown" || ultimo.phase === "locked" || ultimo.phase === "done")) { aviso("Termine a troca atual antes de trocar de sala."); return; }
  painelEsp.classList.remove("open");
  if (salaRef) await sairDaSala();
  entrar(limparCodigo(e.code));
}
function iniciarEsperas() {
  if (espUnsub) return;
  espUnsub = onValue(ref(db, ESP_PATH), (s) => { espDados = s.val() || {}; desenharEsperas(); }, () => {});
  espBatida = setInterval(() => { desenharEsperas(); if (naEspera) registrarEspera(); }, ESP_BATIDA);
}
function pararEsperas() {
  if (espUnsub) { espUnsub(); espUnsub = null; }
  clearInterval(espBatida); espBatida = null; espDados = {};
  painelEsp.classList.remove("open");
}
async function registrarEspera() {
  if (!pk || !codigo) return;
  const r = ref(db, `${ESP_PATH}/${pk}`);
  try {
    if (!naEspera) await onDisconnect(r).remove();
    naEspera = true;
    await set(r, { name: nomeJogador(), code: codigo, t: agora() });
  } catch (_) {}
}
async function removerEspera() {
  if (!naEspera || !pk) return;
  naEspera = false;
  const r = ref(db, `${ESP_PATH}/${pk}`);
  try { await onDisconnect(r).cancel(); await remove(r); } catch (_) {}
}

function fecharModal() { modal.classList.remove("open"); pararEsperas(); }
function voltarAoMenu() { fecharModal(); $("exitMenu")?.classList.add("open"); }

function mostrarEntrada(erro) {
  modo = "entrada";
  content.innerHTML = `<div class="trade-entry"><div class="trade-big">🔄</div>
    <p>Combine o mesmo código de sala com o outro jogador (de ${COD_MIN} a ${COD_MAX} letras ou números) ou escolha alguém na aba <b>Esperas</b>.</p>
    <input id="trCode" maxlength="${COD_MAX}" placeholder="código" autocapitalize="off" autocomplete="off" spellcheck="false">
    <p class="trade-err" id="trErr">${esc(erro || "")}</p>
    <div class="trade-actions"><button id="trEnter" class="trade-btn go" type="button">ENTRAR</button><button id="trClose" class="trade-btn" type="button">CANCELAR</button></div></div>`;
  const inp = $("trCode");
  inp.addEventListener("input", () => { const l = limparCodigo(inp.value); if (inp.value !== l) inp.value = l; });
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") $("trEnter").click(); });
  $("trClose").onclick = voltarAoMenu;
  $("trEnter").onclick = () => {
    const c = limparCodigo(inp.value);
    if (c.length < COD_MIN) { $("trErr").textContent = `Use no mínimo ${COD_MIN} caracteres (letras ou números).`; return; }
    entrar(c);
  };
}
function mostrarTexto(html) { modo = "texto"; content.innerHTML = html; }

botao.addEventListener("click", () => {
  if (window.mpActive?.() || (typeof teamMode !== "undefined" && teamMode)) return;
  if (!(localStorage.getItem("pokemonPlayerName") || "").trim()) {
    alert("Crie seu nome de jogador primeiro.");
    $("multiplayerButton")?.click();
    return;
  }
  if (inventario.filter((k) => !motivoBloqueio(k)).length < 1 && !Object.keys(ITENS_TROCA).some((k) => temItem(k) > 0)) { alert("Você não tem nenhum Pokémon nem item disponível para trocar (o equipado e os favoritos ficam de fora)."); return; }
  $("exitMenu")?.classList.remove("open");
  minhaSel = []; minhaSelItens = {}; recebidosFinal = null;
  mostrarEntrada();
  modal.classList.add("open");
  iniciarEsperas();
});

async function entrar(code) {
  codigo = code; sala = chaveSala(code);
  pk = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  salaRef = ref(db, `trades/${sala}`); meuRef = ref(db, `trades/${sala}/players/${pk}`);
  ackFeito = ""; aplicandoId = ""; msgVista = 0; ultimo = null; minhaSel = []; minhaSelItens = {}; entradaEm = Date.now();
  mostrarTexto(`<p>Conectando à sala <b>${esc(code.toUpperCase())}</b>...</p>`);
  try {
    const r = await runTransaction(salaRef, (cur) => {
      cur = cur || {};
      if (cur.phase === "done") cur = {};
      const players = cur.players || {};
      if (!players[pk] && Object.keys(players).length >= 2) return;
      players[pk] = { name: nomeJogador(), agree: false, ack: false, applied: false };
      cur.players = players;
      if (cur.phase !== "locked") { cur.phase = "open"; delete cur.startAt; Object.values(players).forEach((p) => { p.agree = false; }); }
      return cur;
    });
    if (!r.committed) { mostrarEntrada("Essa sala já está cheia (2 jogadores). Escolha outro código."); return; }
    onDisconnect(meuRef).remove();
    unsub = onValue(salaRef, (snap) => render(snap.val()));
    clearInterval(tickId); tickId = setInterval(tick, 250);
  } catch (e) {
    mostrarEntrada("Não foi possível conectar. Verifique a internet e tente de novo.");
  }
}

async function sairDaSala() {
  clearInterval(tickId); tickId = null; clearTimeout(envioTimer);
  if (unsub) { unsub(); unsub = null; }
  const d = ultimo;
  await removerEspera();
  try {
    if (salaRef) {
      if (d && d.phase === "done") await remove(salaRef);
      else if (d && d.phase === "locked") {  }
      else {
        await onDisconnect(meuRef).cancel();
        await runTransaction(salaRef, (cur) => {
          if (!cur) return cur;
          if (cur.players) delete cur.players[pk];
          if (!cur.players || !Object.keys(cur.players).length) return null;
          cur.phase = "open"; delete cur.startAt;
          Object.values(cur.players).forEach((p) => { p.agree = false; });
          return cur;
        });
      }
    }
  } catch (_) {}
  salaRef = null; meuRef = null; ultimo = null; sala = "";
}

async function enviarOferta() {
  if (!salaRef) return;
  const arr = [
    ...minhaSel.filter((k) => inventario.includes(k) && !motivoBloqueio(k)).map(snapshot),
    ...Object.entries(minhaSelItens).map(([k, q]) => [k, Math.min(Math.floor(Number(q) || 0), temItem(k))]).filter(([k, q]) => ITENS_TROCA[k] && q > 0).map(([k, q]) => snapshotItem(k, q))
  ];
  try {
    await runTransaction(salaRef, (cur) => {
      if (!cur) return cur;
      if (!cur.players || !cur.players[pk]) return;
      if (cur.phase !== "open" && cur.phase !== "countdown") return;
      cur.players[pk].offer = arr;
      Object.values(cur.players).forEach((p) => { p.agree = false; });
      cur.phase = "open"; delete cur.startAt;
      return cur;
    });
  } catch (_) {}
}

async function concordar() {
  const minhas = entradasMinhas();
  const outro = ultimo && Object.keys(ultimo.players || {}).find((i) => i !== pk);
  const deles = outro ? vals(ultimo.players[outro].offer) : [];
  const erro = erroRecebimento(minhas, deles);
  if (erro) { aviso(erro); return; }
  try {
    await runTransaction(salaRef, (cur) => {
      if (!cur) return cur;
      if (cur.phase !== "open") return;
      const ids = Object.keys(cur.players || {});
      if (ids.length !== 2 || !cur.players[pk]) return;
      const ofs = ids.map((i) => vals(cur.players[i].offer));
      if (ofs.some((o) => !o.length || o.length > MAX_OFERTA || o.some((p) => ehItem(p) && !itemValido(p)))) return;
      if (diferenca(valorOferta(ofs[0]), valorOferta(ofs[1])) > TOLERANCIA) return;
      cur.players[pk].agree = true;
      if (ids.every((i) => cur.players[i].agree)) { cur.phase = "countdown"; cur.startAt = agora(); }
      return cur;
    });
  } catch (_) {}
}

async function cancelarContagem() {
  try {
    await runTransaction(salaRef, (cur) => {
      if (!cur) return cur;
      if (cur.phase !== "countdown") return;
      cur.phase = "open"; delete cur.startAt;
      Object.values(cur.players || {}).forEach((p) => { p.agree = false; });
      cur.msg = { by: nomeJogador(), t: agora(), txt: "cancelou a troca." };
      return cur;
    });
  } catch (_) {}
}

async function tentarTravar() {
  try {
    await runTransaction(salaRef, (cur) => {
      if (!cur) return cur;
      if (cur.phase !== "countdown" || !cur.startAt) return;
      const ids = Object.keys(cur.players || {});
      if (ids.length !== 2 || !ids.every((i) => cur.players[i].agree)) return;
      if (agora() < cur.startAt + T_CANCELAR - 300) return;
      cur.phase = "locked";
      cur.tradeId = `${cur.startAt}_${Math.random().toString(36).slice(2, 8)}`;
      return cur;
    });
  } catch (_) {}
}

async function abortarTravado(txt) {
  try {
    await runTransaction(salaRef, (cur) => {
      if (!cur) return cur;
      if (cur.phase !== "locked") return;
      if (Object.values(cur.players || {}).some((p) => p.applied)) return;
      cur.phase = "open"; delete cur.startAt; delete cur.tradeId;
      Object.values(cur.players || {}).forEach((p) => { p.agree = false; p.ack = false; });
      cur.msg = { by: nomeJogador(), t: agora(), txt: txt || "A troca foi anulada. Nada foi trocado." };
      return cur;
    });
  } catch (_) {}
}

async function resetarSozinho() {
  try {
    await runTransaction(salaRef, (cur) => {
      if (!cur) return cur;
      if (cur.phase !== "countdown") return;
      cur.phase = "open"; delete cur.startAt;
      Object.values(cur.players || {}).forEach((p) => { p.agree = false; });
      return cur;
    });
  } catch (_) {}
}

async function fazerAck(d, me, oth) {
  const minhas = vals(me.offer), deles = vals(oth.offer);
  const ok = minhas.length && deles.length && soPoke(minhas).every((p) => inventario.includes(Number(p.k)) && Number(p.k) !== playerId) && !erroRecebimento(minhas, deles);
  if (!ok) { await abortarTravado("A troca foi anulada: um dos Pokémon ou itens não está mais disponível."); return; }
  salvarSessao({ room: sala, pk, tradeId: d.tradeId });
  try {
    await onDisconnect(meuRef).cancel();
    await set(ref(db, `trades/${sala}/players/${pk}/ack`), true);
  } catch (_) { ackFeito = ""; }
}

async function aplicarMinhaParte(d, me, oth) {
  const minhas = vals(me.offer), recebidas = vals(oth.offer);
  const r = aplicarTroca(d.tradeId, minhas, recebidas);
  if (r === "erro") { aplicandoId = ""; aviso("Não foi possível concluir a troca neste aparelho."); return; }
  recebidosFinal = recebidas;
  try { await set(ref(db, `trades/${sala}/players/${pk}/applied`), true); } catch (_) {}
  limparSessao();
}
async function marcarConcluida() {
  try {
    await runTransaction(salaRef, (cur) => {
      if (!cur) return cur;
      if (cur.phase !== "locked") return;
      if (!Object.values(cur.players || {}).every((p) => p.applied)) return;
      cur.phase = "done";
      return cur;
    });
  } catch (_) {}
}

let avisoT = null;
function aviso(t) {
  const el = $("trWarn");
  if (!el) { alert(t); return; }
  el.textContent = t; clearTimeout(avisoT);
  if (t) avisoT = setTimeout(() => { const e = $("trWarn"); if (e) e.textContent = ""; }, 4000);
}

function miniCard(sp, lv) {
  return `<div class="trade-card${ehShiny(sp) ? " trade-shiny" : ""}">${ehShiny(sp) ? '<em class="trade-shiny-tag">✨ SHINY</em>' : ""}<img src="${spriteUrl(sp)}" alt=""><b>${esc(nomeEsp(sp))}</b><small>Nv ${Number(lv)} · ${fmtNum(valorEsp(sp, lv))}</small></div>`;
}

function miniCardItem(it, q) {
  return `<div class="trade-card"><span class="trade-ico">${esc((ITENS_TROCA[it] || {}).i || "📦")}</span><b>${esc(nomeItem(it))}</b><small>×${fmtNum(Number(q))} · ${fmtNum(valorItem(it, q))}</small></div>`;
}
const slotsHtml = (arr) => arr.map((p) => miniEntrada(p)).join("") + Array.from({ length: Math.max(0, MAX_OFERTA - arr.length) }, () => `<div class="trade-slot">+</div>`).join("");
const miniEntrada = (p) => (ehItem(p) ? miniCardItem(p.it, p.q) : miniCard(p.sp, p.lv));

function montarOferta() {
  modo = "oferta";
  content.innerHTML = `
    <div class="trade-room" id="trTitle"></div>
    <div id="trMain">
      <div class="trade-sides">
        <div class="trade-side me"><div class="trade-head"><span>Você · <b id="trMyCount"></b></span><span class="trade-val" id="trMyVal"></span></div><div id="trMyOffer" class="trade-row"></div></div>
        <div class="trade-side opp" id="trOppBox"><div class="trade-head"><span><b id="trOppName"></b> · <b id="trOppCount"></b></span><span class="trade-val" id="trOppVal"></span></div><div id="trOppOffer" class="trade-row"></div></div>
      </div>
      <div class="trade-balance"><div class="trade-meter none" id="trMeter"><i id="trMeterFill"></i></div><p class="trade-diff" id="trDiff"></p></div>
      <p class="trade-err" id="trWarn"></p>
      <div class="trade-tabs"><button type="button" class="trade-tab on" id="trTabP">Pokémon</button><button type="button" class="trade-tab" id="trTabI">Itens</button></div>
      <p class="trade-hint">Toque para oferecer · até ${MAX_OFERTA} no total, entre Pokémon e itens</p>
      <div id="trPick" class="mp-choices trade-pick"></div>
      <div id="trPickItens" class="trade-itens trade-off"></div>
      <div class="trade-actions"><button id="trGo" class="trade-btn go" type="button" disabled>TROCAR</button><button id="trLeave" class="trade-btn bad" type="button">SAIR</button></div>
    </div>
    <div id="trCount" class="trade-count" hidden>
      <div class="trade-num" id="trNum">15</div>
      <div class="trade-bar"><i id="trBar"></i></div>
      <p class="trade-note" id="trTxt"></p>
      <div id="trFinal"></div>
      <div class="trade-actions" style="position:static;justify-content:center;background:none"><button id="trCancel" class="trade-btn bad" type="button">CANCELAR</button></div>
    </div>`;
  const abas = { p: [$("trTabP"), $("trPick")], i: [$("trTabI"), $("trPickItens")] };
  const mostrarAba = (x) => { for (const k of Object.keys(abas)) { abas[k][0].classList.toggle("on", k === x); abas[k][1].classList.toggle("trade-off", k !== x); } };
  $("trTabP").onclick = () => mostrarAba("p");
  $("trTabI").onclick = () => mostrarAba("i");
  const lista = typeof inventarioFavoritosPrimeiro === "function" ? inventarioFavoritosPrimeiro() : inventario.slice();
  $("trPick").innerHTML = lista.map((k) => {
    const bloq = motivoBloqueio(k);
    const sp = especieDe(k) + (ehShiny(k) ? SHINY_OFFSET : 0), sh = ehShiny(k);
    return `<button type="button" class="mp-choice trade-pick-item${sh ? " trade-shiny" : ""}" data-k="${k}" ${bloq ? "disabled" : ""}>${sh ? '<em class="trade-shiny-tag">✨ SHINY</em>' : ""}<img src="${spriteUrl(sp, ehRGB(k))}" alt=""><span>${esc(nomeEsp(sp))}</span><small>Nv ${nivelDe(k)} · ${fmtNum(valorEsp(sp, nivelDe(k)))}</small>${bloq ? `<small class="trade-lock">${bloq}</small>` : ""}</button>`;
  }).join("");
  $("trPick").querySelectorAll("button").forEach((b) => { b.onclick = () => alternar(Number(b.dataset.k), b); });
  montarListaItens();
  $("trGo").onclick = concordar;
  $("trLeave").onclick = async () => { await sairDaSala(); mostrarEntrada(); };
  $("trCancel").onclick = cancelarContagem;
}

function montarListaItens() {
  const box = $("trPickItens"); if (!box) return;
  const chaves = Object.keys(ITENS_TROCA).filter((k) => temItem(k) > 0);
  if (!chaves.length) { box.innerHTML = `<span class="trade-empty">Você não tem itens para trocar.</span>`; return; }
  box.innerHTML = chaves.map((k) => {
    const t = ITENS_TROCA[k], tenho = temItem(k);
    return `<div class="trade-item" data-it="${k}"><span class="ti-ico">${esc(t.i)}</span><span class="ti-name">${esc(t.n)}<small>Você tem ×${fmtNum(tenho)} · valor ${fmtNum(t.v)} cada</small></span><span class="ti-ctl"><button type="button" class="ti-menos" aria-label="menos">−</button><input class="ti-qty" type="number" inputmode="numeric" min="0" max="${tenho}" value="${minhaSelItens[k] || 0}"><button type="button" class="ti-mais" aria-label="mais">+</button></span></div>`;
  }).join("");
  box.querySelectorAll(".trade-item").forEach((linha) => {
    const k = linha.dataset.it, inp = linha.querySelector(".ti-qty");
    const atual = () => minhaSelItens[k] || 0;
    linha.querySelector(".ti-menos").onclick = () => definirQtdItem(k, atual() - 1, linha);
    linha.querySelector(".ti-mais").onclick = () => definirQtdItem(k, atual() + 1, linha);
    inp.addEventListener("change", () => definirQtdItem(k, inp.value, linha));
    linha.classList.toggle("sel", atual() > 0);
  });
}

function definirQtdItem(k, q, linha) {
  aviso("");
  q = Math.max(0, Math.min(temItem(k), Math.floor(Number(q) || 0)));
  if (q > 0 && !minhaSelItens[k] && totalSlots() >= MAX_OFERTA) { aviso(`Máximo de ${MAX_OFERTA} no total (Pokémon + itens).`); q = 0; }
  if (q > 0) minhaSelItens[k] = q; else delete minhaSelItens[k];
  if (linha) { linha.querySelector(".ti-qty").value = q; linha.classList.toggle("sel", q > 0); }
  if (ultimo) atualizarOferta(ultimo);
  clearTimeout(envioTimer); envioTimer = setTimeout(enviarOferta, 350);
}

function alternar(k, btn) {
  if (minhaSel.includes(k)) minhaSel = minhaSel.filter((x) => x !== k);
  else {
    if (totalSlots() >= MAX_OFERTA) { aviso(`Máximo de ${MAX_OFERTA} no total (Pokémon + itens).`); return; }
    minhaSel.push(k);
  }
  aviso("");
  btn.classList.toggle("selected", minhaSel.includes(k));
  if (ultimo) atualizarOferta(ultimo);
  clearTimeout(envioTimer); envioTimer = setTimeout(enviarOferta, 350);
}

function atualizarOferta(d) {
  const ids = Object.keys(d.players || {});
  const opp = ids.find((i) => i !== pk), me = d.players[pk], oth = opp ? d.players[opp] : null;
  if (!me) return;
  const sozinho = !oth;
  const minhas = entradasMinhas();
  const deles = sozinho ? [] : vals(oth.offer);
  const vMeu = valorOferta(minhas), vDeles = valorOferta(deles);
  $("trTitle").innerHTML = `<span class="trade-pill">Sala <b>${esc(codigo.toUpperCase())}</b></span>` + (sozinho
    ? `<span class="trade-pill wait">⏳ esperando outro jogador — monte sua oferta enquanto isso</span>`
    : `<span class="trade-pill ok">Trocando com <b>${esc(oth.name)}</b></span>`);
  $("trTabP").textContent = minhaSel.length ? `Pokémon · ${minhaSel.length}` : "Pokémon";
  $("trTabI").textContent = Object.keys(minhaSelItens).length ? `Itens · ${Object.keys(minhaSelItens).length}` : "Itens";
  $("trOppBox").classList.toggle("vazio", sozinho);
  $("trMyCount").textContent = `${minhas.length}/${MAX_OFERTA}`;
  $("trMyVal").textContent = `Valor: ${fmtNum(vMeu)}`;
  $("trOppName").textContent = sozinho ? "Outro jogador" : oth.name;
  $("trOppCount").textContent = `${deles.length}/${MAX_OFERTA}`;
  $("trOppVal").textContent = `Valor: ${fmtNum(vDeles)}`;
  $("trMyOffer").innerHTML = slotsHtml(minhas);
  $("trOppOffer").innerHTML = slotsHtml(deles);

  const diff = diferenca(vMeu, vDeles), pct = (diff * 100).toFixed(1).replace(".", ",");
  const vazio = !minhas.length || !deles.length;
  const dentro = !vazio && diff <= TOLERANCIA;
  const diffEl = $("trDiff");
  const medidor = (cls, pct) => { $("trMeter").className = "trade-meter " + cls; $("trMeterFill").style.width = pct + "%"; };
  if (sozinho) {
    medidor("none", 0);
    diffEl.className = "trade-diff";
    diffEl.textContent = "A troca só libera quando outro jogador entrar na sala.";
    const g = $("trGo"); g.textContent = "ESPERANDO JOGADOR…"; g.disabled = true;
    return;
  }
  medidor(vazio ? "none" : dentro ? "" : "bad", vazio ? 0 : Math.min(100, (diff / TOLERANCIA) * 100));
  diffEl.className = "trade-diff " + (vazio ? "" : dentro ? "ok" : "bad");
  diffEl.textContent = vazio ? "Os dois jogadores precisam oferecer pelo menos 1 Pokémon ou item."
    : dentro ? `✅ Diferença de ${pct}% — dentro do limite de ${Math.round(TOLERANCIA * 100)}%.` : `❌ Diferença de ${pct}% — o máximo é ${Math.round(TOLERANCIA * 100)}%. Ajustem as ofertas.`;

  const sincronizado = assinatura(minhas) === assinatura(vals(me.offer));
  const erro = deles.length ? erroRecebimento(minhas, deles) : "";
  if (erro && !$("trWarn").textContent) $("trWarn").textContent = erro;
  const go = $("trGo");
  if (me.agree) { go.textContent = `AGUARDANDO ${String(oth.name).toUpperCase()}…`; go.disabled = true; }
  else { go.textContent = oth.agree ? `${String(oth.name).toUpperCase()} JÁ ACEITOU — TROCAR` : "TROCAR"; go.disabled = !(dentro && sincronizado && !erro); }
  if (d.msg && d.msg.t !== msgVista && agora() - d.msg.t < 15000) { msgVista = d.msg.t; $("trWarn").textContent = `${d.msg.by} ${d.msg.txt || ""}`.trim(); }
}

function mostrarEspera() {
  modo = "espera";
  content.innerHTML = `<p>Sala <b>${esc(codigo.toUpperCase())}</b></p><p>Aguardando outro jogador entrar com o mesmo código…</p><div class="mp-actions"><button id="trLeave" type="button">SAIR</button></div>`;
  $("trLeave").onclick = async () => { await sairDaSala(); mostrarEntrada(); };
}

function render(d) {
  ultimo = d;
  if (modo === "final") return;
  if (!d || !d.players || !d.players[pk]) {
    if (modo === "final") return;
    if (Date.now() - entradaEm < 2500) return;
    sairDaSala().then(() => mostrarEntrada(d ? "Você saiu da sala." : "A sala foi encerrada."));
    return;
  }
  const ids = Object.keys(d.players), opp = ids.find((i) => i !== pk);
  const me = d.players[pk], oth = opp ? d.players[opp] : null;

  if (d.phase === "locked" || d.phase === "done") {
    if (modo !== "oferta") montarOferta();
    if (!oth) { if (!me.applied && d.phase === "locked") abortarTravado("O outro jogador saiu. Nada foi trocado."); return; }
    $("trMain").hidden = true; $("trCount").hidden = false;
    if (d.phase === "locked") {
      if (!me.ack && ackFeito !== d.tradeId) { ackFeito = d.tradeId; fazerAck(d, me, oth); }
      else if (me.ack && oth.ack && !me.applied && aplicandoId !== d.tradeId) { aplicandoId = d.tradeId; aplicarMinhaParte(d, me, oth); }
      if (me.applied && oth.applied) marcarConcluida();
    }
    tick();
    return;
  }
  if (!oth) {
    if (d.phase === "countdown") resetarSozinho();
    if (!naEspera) registrarEspera();
    if (modo !== "oferta") montarOferta();
    atualizarOferta(d);
    $("trMain").hidden = false; $("trCount").hidden = true;
    return;
  }
  if (naEspera) removerEspera();
  if (modo !== "oferta") montarOferta();
  atualizarOferta(d);
  const contando = d.phase === "countdown";
  $("trMain").hidden = contando; $("trCount").hidden = !contando;
  if (contando) tick();
}

function mostrarFinal(d) {
  modo = "final";
  const recebidos = recebidosFinal || vals(d.players[Object.keys(d.players).find((i) => i !== pk)]?.offer);
  content.innerHTML = `<div class="trade-count"><h3>✅ TROCA CONCLUÍDA!</h3><p class="trade-note">Você recebeu:</p><div class="trade-row flex">${recebidos.map(miniEntrada).join("")}</div><div class="trade-actions" style="position:static;justify-content:center;background:none"><button id="trOk" class="trade-btn go" type="button">FECHAR</button></div></div>`;
  $("trOk").onclick = async () => { await sairDaSala(); modo = ""; voltarAoMenu(); };
  try { $("statusText").textContent = "Troca concluída!"; } catch (_) {}
}

function tick() {
  const d = ultimo;
  if (!d || !d.startAt || !salaRef) return;
  if (d.phase !== "countdown" && d.phase !== "locked" && d.phase !== "done") return;
  const me = d.players && d.players[pk];
  if (!me) return;
  const el = agora() - d.startAt;
  if (me.applied && el >= T_TOTAL && modo !== "final") { mostrarFinal(d); return; }
  if (modo !== "oferta" || !$("trNum")) return;
  $("trNum").textContent = Math.max(0, Math.ceil((T_TOTAL - el) / 1000));
  $("trBar").style.width = `${Math.min(100, Math.max(0, (el / T_TOTAL) * 100))}%`;
  const podeCancelar = d.phase === "countdown" && el < T_CANCELAR - 200;
  $("trCancel").disabled = !podeCancelar;
  $("trTxt").textContent = el < T_CANCELAR && d.phase === "countdown"
    ? `Troca em ${Math.max(0, Math.ceil((T_TOTAL - el) / 1000))}s — toque em CANCELAR se desistiu (até ${Math.max(0, Math.ceil((T_CANCELAR - el) / 1000))}s).`
    : el >= T_TOTAL ? "Finalizando a troca… não feche o jogo." : "🔒 Troca travada! Garantindo a troca… não feche o jogo.";
  if (d.phase === "countdown" && el >= T_CANCELAR && !travando && Date.now() - ultimaTentativa > 900) {
    travando = true; ultimaTentativa = Date.now();
    tentarTravar().finally(() => { travando = false; });
  }
}

async function retomar() {
  try {
    const pend = lerJSON("tradePendente", null);
    if (pend && pend.id) {
      aplicarTroca(pend.id, pend.remover.map((k) => ({ k })), pend.novos.map((n) => n.p));
    }
    const s = lerJSON("tradeSessao", null);
    if (!s) return;
    const snap = await get(ref(db, `trades/${s.room}`));
    const d = snap.val();
    const me = d && d.players && d.players[s.pk];
    const opp = d && d.players && Object.keys(d.players).find((i) => i !== s.pk);
    const oth = opp ? d.players[opp] : null;
    if (!d || !me || !oth || (d.phase !== "locked" && d.phase !== "done") || d.tradeId !== s.tradeId) { limparSessao(); return; }
    if (me.ack && oth.ack) {
      const r = aplicarTroca(d.tradeId, vals(me.offer), vals(oth.offer));
      if (r === "ok" || r === "ja") {
        await set(ref(db, `trades/${s.room}/players/${s.pk}/applied`), true);
        limparSessao();
        if (r === "ok") { try { $("statusText").textContent = "Uma troca pendente foi concluída."; } catch (_) {} }
        const outro = (await get(ref(db, `trades/${s.room}`))).val();
        if (outro && Object.values(outro.players || {}).every((p) => p.applied)) await remove(ref(db, `trades/${s.room}`));
      }
    }
  } catch (_) {}
}
setTimeout(retomar, 1500);

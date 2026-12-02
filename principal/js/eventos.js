/* Aba EVENTOS do menu: nome do evento, o que cada caixa pode dar e os Pokémon RGB (com a chance de cada um).
 * Os dados vêm do painel ADM (admin-sync.js → window.eventosAdminDados). */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const lista = (o) => (Array.isArray(o) ? o : Object.values(o || {}));
const fmt = (n) => (typeof fmtNum === "function" ? fmtNum(n) : String(n));
const dataBR = (d) => (d ? String(d).split("-").reverse().join("/") : "");
const hojeISO = () => new Date().toISOString().slice(0, 10);   // mesma conta do admin-sync (eventoAberto)
const pct = (n) => (Math.round(n * 100) / 100).toString().replace(".", ",") + "%";

const painel = $("eventsPanel"), corpo = $("eventsBody");

function nomeEvento(id, e) {
  const info = window.infoEventoAdmin ? window.infoEventoAdmin(id) : null;
  return (info && info.nome) || e.nome || String(id).replace(/[-_]+/g, " ");
}
function nomeItem(chave) {
  if (chave === "pedraAleatoria") return "🔮 Pedra evolutiva (aleatória)";
  try { if (typeof NOMES_ITENS_CAIXA !== "undefined" && NOMES_ITENS_CAIXA[chave]) return NOMES_ITENS_CAIXA[chave]; } catch (_) {}
  try { if (typeof PEDRAS !== "undefined" && PEDRAS[chave]) return PEDRAS[chave].icone + " " + PEDRAS[chave].nome; } catch (_) {}
  return chave;
}
function infoPremio(ref) {
  const [tipo, valor] = String(ref || "").split(":");
  if (tipo === "item") return { nome: nomeItem(valor), cor: "#ffd54a" };
  let nome = valor, cor = "#ffd54a";
  try { if (typeof RARIDADES !== "undefined" && RARIDADES[valor]) { nome = RARIDADES[valor].nome; cor = RARIDADES[valor].cor; } } catch (_) {}
  return { nome: "🐾 Pokémon " + nome, cor };
}
// Mesma conta do abrirCaixa: sorteia 0-100; o que sobrar (ou faltar) vai para o último prêmio
function chancesDaCaixa(c) {
  const itens = lista(c.recompensas).map((r) => ({ ...infoPremio(r.ref), peso: Number(r.chance) || 0 })).filter((r) => r.peso > 0);
  let resto = 100;
  itens.forEach((r, i) => {
    const p = i === itens.length - 1 ? Math.max(0, resto) : Math.min(r.peso, Math.max(0, resto));
    r.p = p; resto -= p;
  });
  return itens.filter((r) => r.p > 0).sort((a, b) => b.p - a.p);
}
const caixasAbertas = new Set();   // caixas abertas continuam abertas quando a aba redesenha
function htmlCaixa(c) {
  const premios = chancesDaCaixa(c);
  if (!premios.length) return "";
  const diam = c.moeda === "diamantes";
  const preco = `${diam ? "💠" : "🪙"} ${fmt(Number(c.preco) || 0)}`;
  const qtd = Math.max(1, Math.floor(Number(c.quantidade)) || 1);
  const chave = `${c.evento || ""}|${c.nome || ""}|${c.preco || 0}`;
  const aberta = caixasAbertas.has(chave);
  return `<div class="ev-caixa${aberta ? " aberta" : ""}" data-chave="${esc(chave)}"><button type="button" class="ev-caixa-top" aria-expanded="${aberta}"><span class="ev-caixa-ico">${diam ? "🎁" : "📦"}</span><span class="ev-caixa-nome">${esc(c.nome || "Caixa")}<small>${qtd > 1 ? `sorteia ${qtd} prêmios por caixa` : "1 prêmio por caixa"}</small></span><span class="ev-preco">${preco}</span><span class="ev-caixa-seta" aria-hidden="true">›</span></button>
    <div class="ev-premios"${aberta ? "" : " hidden"}>${premios.map((r) => `<div class="ev-premio${r.p <= 5 ? " rara" : ""}" style="--cor:${esc(r.cor)}"><span>${esc(r.nome)}</span><b>${pct(r.p)}</b><i style="width:${Math.min(100, r.p)}%"></i></div>`).join("")}</div></div>`;
}
function rgbDoEvento(e) {
  const r = e && e.rgbSpawn;
  if (!r || !r.pokemons) return [];
  return lista(r.pokemons).map((x) => {
    const obj = typeof x === "object" && x !== null;
    return { sp: Number(obj ? x.id : x), chance: Number(obj ? x.chance : r.chance) || 0 };
  }).filter((x) => x.sp > 0 && x.chance > 0 && (typeof POKEMONS_POR_ID === "undefined" || POKEMONS_POR_ID[x.sp]))
    .map((x) => ({ ...x, chance: Math.min(100, x.chance) })).sort((a, b) => b.chance - a.chance);
}
function nomeEsp(sp) { try { return String(pegarPokemon(sp)).replace(/-/g, " "); } catch (_) { return "#" + sp; } }
function spriteRGB(sp) { try { return spritePng(chaveShiny(sp), undefined, true); } catch (_) { return ""; } }
const NOME_BONUS = { xp: "XP", moedas: "Moedas", moeda: "Moedas", drop: "Drops" };

const MIN = 60000, HORA = 3600000, DIA = 86400000;
function textoTempo(ms) {
  if (ms < MIN) return "menos de 1 min";
  const d = Math.floor(ms / DIA), h = Math.floor((ms % DIA) / HORA), m = Math.floor((ms % HORA) / MIN);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}min`;
  return `${m} min`;
}
function htmlEvento(id, e, breve) {
  const caixas = lista(window.eventosAdminDados?.().caixas).filter((c) => c && c.ativa && c.evento === id).map(htmlCaixa).filter(Boolean);
  const rgb = rgbDoEvento(e);
  const b = e.bonus && Number(e.bonus.mult) > 1 ? e.bonus : null;
  const agora = Date.now();
  const ini = e.inicio ? Date.parse(e.inicio + "T00:00:00Z") : NaN, fim = e.fim ? Date.parse(e.fim + "T23:59:59Z") : NaN;   // o jogo conta os dias em UTC (admin-sync)
  let tempo = "", prog = "";
  if (breve) tempo = `<div class="ev-tempo"><span>Começa em ${textoTempo(ini - agora)}</span><span>${esc(dataBR(e.inicio))}</span></div>`;
  else if (!isNaN(fim)) {
    tempo = `<div class="ev-tempo"><span>⏳ Termina em ${textoTempo(fim - agora)}</span><span>até ${esc(dataBR(e.fim))}</span></div>`;
    if (!isNaN(ini) && fim > ini) prog = `<div class="ev-prog"><i style="width:${Math.max(3, Math.min(100, ((agora - ini) / (fim - ini)) * 100))}%"></i></div>`;
  } else tempo = `<div class="ev-tempo"><span>Sem data para acabar</span></div>`;
  const resumo = [];
  if (b) resumo.push(`<span class="bonus">⚡ x${esc(Number(b.mult))} ${esc(NOME_BONUS[b.tipo] || b.tipo)}</span>`);
  if (caixas.length) resumo.push(`<span>📦 ${caixas.length} ${caixas.length === 1 ? "caixa" : "caixas"}</span>`);
  if (rgb.length) resumo.push(`<span>🌈 ${rgb.length} Pokémon RGB</span>`);
  const desc = e.descricao || e.desc || "";
  let corpoEv = "";
  if (desc) corpoEv += `<div class="ev-desc">${esc(desc)}</div>`;
  if (caixas.length) corpoEv += `<div class="ev-sec"><h4>📦 Caixas do evento</h4><div class="ev-caixas">${caixas.join("")}</div><div class="ev-nota">Toque numa caixa para ver o que ela pode dar (porcentagens).</div></div>`;
  if (rgb.length) corpoEv += `<div class="ev-sec"><h4>🌈 Pokémon RGB do evento</h4><div class="ev-rgb">${rgb.map((x) => `<div class="ev-rgb-card"><em>${pct(x.chance)}</em><img src="${esc(spriteRGB(x.sp))}" alt=""><b>${esc(nomeEsp(x.sp))}</b></div>`).join("")}</div>
    <div class="ev-nota">A porcentagem é a chance de o Pokémon vir RGB quando ele já ia aparecer. A chance normal de aparecer não muda.</div></div>`;
  if (!corpoEv) corpoEv = `<div class="ev-desc">Esse evento ainda não tem caixas nem Pokémon RGB.</div>`;
  return `<article class="ev-card${breve ? " breve" : ""}"><div class="ev-head"><div class="ev-titulo"><span class="ev-emoji">${breve ? "⏳" : "🎉"}</span><div><h3>${esc(nomeEvento(id, e))}</h3><span class="ev-status">${breve ? "Em breve" : "No ar agora"}</span></div></div>${tempo}${prog}</div>${resumo.length ? `<div class="ev-resumo">${resumo.join("")}</div>` : ""}<div class="ev-body">${corpoEv}</div></article>`;
}

function listaEventos() {
  const { eventos } = window.eventosAdminDados ? window.eventosAdminDados() : { eventos: {} };
  const hoje = hojeISO();
  const entradas = Object.entries(eventos || {}).filter(([, e]) => e && e.ativo);
  const abertos = entradas.filter(([id]) => window.eventoAbertoAdmin?.(id));
  const breve = entradas.filter(([id, e]) => !window.eventoAbertoAdmin?.(id) && e.inicio && hoje < e.inicio && (!e.fim || hoje <= e.fim));
  return { abertos, breve };
}
// bolinha no botão do menu com a quantidade de eventos no ar
function marcarBotao() {
  const btn = $("menuEvents"); if (!btn) return;
  const n = listaEventos().abertos.length;
  if (n > 0) btn.dataset.n = String(n); else delete btn.dataset.n;
}
function desenhar() {
  const { abertos, breve } = listaEventos();
  const sub = abertos.length ? `<div class="ev-sub">${abertos.length} ${abertos.length === 1 ? "evento acontecendo agora" : "eventos acontecendo agora"}</div>` : "";
  const html = abertos.map(([id, e]) => htmlEvento(id, e, false)).join("") + breve.map(([id, e]) => htmlEvento(id, e, true)).join("");
  corpo.innerHTML = html ? sub + html : `<div class="ev-vazio"><b>🎉</b>Nenhum evento acontecendo agora.<br>Volte aqui quando um evento começar!</div>`;
}

$("menuEvents")?.addEventListener("click", () => {
  $("mainMenu")?.classList.remove("open");
  desenhar();
  painel.classList.add("open");
});
// toque na caixa: mostra / esconde os prêmios (drops)
corpo.addEventListener("click", (ev) => {
  const topo = ev.target.closest?.(".ev-caixa-top"); if (!topo) return;
  const caixa = topo.closest(".ev-caixa"), lista = caixa.querySelector(".ev-premios");
  const abrir = lista.hasAttribute("hidden");
  lista.toggleAttribute("hidden", !abrir);
  caixa.classList.toggle("aberta", abrir);
  topo.setAttribute("aria-expanded", String(abrir));
  if (abrir) caixasAbertas.add(caixa.dataset.chave); else caixasAbertas.delete(caixa.dataset.chave);
});
$("closeEvents")?.addEventListener("click", () => { painel.classList.remove("open"); $("mainMenu")?.classList.add("open"); });
window.addEventListener("eventos-admin", () => { marcarBotao(); if (painel.classList.contains("open")) desenhar(); });
setInterval(() => { marcarBotao(); if (painel.classList.contains("open")) desenhar(); }, 60000);   // evento pode começar/acabar na virada do dia

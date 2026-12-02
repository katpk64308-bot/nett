const NOME_HONRA = "Honra";
const HONRA_INICIAL = 50;
let HONRA_LIMITE_BAIXA = 30;
const HONRA_FORCA_INIMIGO = 2.5;
const HONRA_DEFESA_INIMIGO = 0.4;
const HONRA_NIVEIS_EXTRA = 150;
const HONRA_RECUPERA_ATE = 50;
let HONRA_RECUPERA_MS = 15 * 60 * 1000;
let HONRA_AUMENTO_LOJA = 5;
let HONRA_DESCONTOS = [[95, 25], [90, 20], [80, 15], [70, 10], [60, 5]];

function pegarHonra() {
  const v = Number(localStorage.getItem("honraJogador"));
  return Number.isFinite(v) && localStorage.getItem("honraJogador") !== null ? Math.min(100, Math.max(0, v)) : HONRA_INICIAL;
}
function emMultiplayerAgora() { return !!document.querySelector(".game")?.classList.contains("multiplayer-active"); }
function honraBaixa() { return pegarHonra() < HONRA_LIMITE_BAIXA && !emMultiplayerAgora(); }
function honraFatorForcaInimigo() { return honraBaixa() ? HONRA_FORCA_INIMIGO : 1; }
function honraFatorDefesaInimigo() { return honraBaixa() ? HONRA_DEFESA_INIMIGO : 1; }

function nivelMaisForteDoJogador() {
  const niveis = (typeof inventario !== "undefined" ? inventario : []).map((id) =>
    Number((typeof pokemonStats !== "undefined" && pokemonStats[id]?.level) || (typeof pokemonLevels !== "undefined" && pokemonLevels[id]) || 1));
  niveis.push(Number(typeof playerLevel !== "undefined" ? playerLevel : 1));
  return Math.max(1, ...niveis);
}

function descontoLojaPercentual() {
  const h = pegarHonra();
  if (h < HONRA_LIMITE_BAIXA) return -HONRA_AUMENTO_LOJA;
  const faixa = HONRA_DESCONTOS.find(([min]) => h >= min);
  return faixa ? faixa[1] : 0;
}
function precoComHonra(preco) {
  return Math.max(1, Math.round(Number(preco) * (1 - descontoLojaPercentual() / 100)));
}

function mudarHonra(delta, motivo) {
  const antes = pegarHonra();
  const depois = Math.min(100, Math.max(0, antes + delta));
  localStorage.setItem("honraJogador", String(depois));
  if (depois < antes) localStorage.setItem("honraUltimaPerda", String(Date.now()));
  atualizarHonraUI();
  const real = depois - antes;
  if (real !== 0) mostrarAvisoHonra(`${real > 0 ? "+" : ""}${real} ${NOME_HONRA}${motivo ? " · " + motivo : ""}`, real > 0);
  if (antes >= HONRA_LIMITE_BAIXA && depois < HONRA_LIMITE_BAIXA) mostrarAvisoHonra(`${NOME_HONRA} baixa! Inimigos mais fortes e loja mais cara.`, false, 3500);
  return depois;
}

function textoHonra() {
  const d = descontoLojaPercentual();
  const loja = d < 0 ? `loja +${-d}%` : d > 0 ? `loja -${d}%` : "loja normal";
  return `${NOME_HONRA}: ${pegarHonra()}% · ${loja}`;
}
function atualizarHonraUI() {
  const h = pegarHonra();
  const fill = document.getElementById("honraBarraFill");
  if (fill) {
    fill.style.width = h + "%";
    fill.style.background = h < HONRA_LIMITE_BAIXA ? "#e74c3c" : h < 60 ? "#f1c40f" : "#2ecc71";
    document.getElementById("honraBarraTexto").textContent = h + "%";
    const d = descontoLojaPercentual();
    document.getElementById("honraEfeitos").innerHTML = h < HONRA_LIMITE_BAIXA
      ? `⚠️ Honra baixa: inimigos mais fortes e loja +${HONRA_AUMENTO_LOJA}% mais cara.`
      : d > 0 ? `✅ Loja com ${d}% de desconto.` : `Inimigos e loja normais. Desconto na loja a partir de ${HONRA_DESCONTOS.length ? HONRA_DESCONTOS[HONRA_DESCONTOS.length - 1][0] : 60}%.`;
  }
  renderHonraBolas();
  ["honraLoja"].forEach((id) => { const el = document.getElementById(id); if (el) el.textContent = textoHonra(); });
}
function mostrarAvisoHonra(texto, positivo, ms = 2200) {
  const el = document.createElement("div");
  el.textContent = texto;
  el.style.cssText = `position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:99999;padding:8px 14px;border-radius:10px;font:700 14px sans-serif;color:#fff;background:${positivo ? "#16a34a" : "#dc2626"};box-shadow:0 2px 10px #0006;pointer-events:none;`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms);
}
function verificarRecuperacaoHonra() {
  if (pegarHonra() >= HONRA_RECUPERA_ATE) return;
  const ultima = Number(localStorage.getItem("honraUltimaPerda"));
  if (!ultima) { localStorage.setItem("honraUltimaPerda", String(Date.now())); return; }
  if (Date.now() - ultima >= HONRA_RECUPERA_MS) {
    localStorage.setItem("honraJogador", String(HONRA_RECUPERA_ATE));
    atualizarHonraUI();
    mostrarAvisoHonra(`${NOME_HONRA} recuperada para ${HONRA_RECUPERA_ATE}%`, true, 3000);
  }
}
let _sigHonra = "";
setInterval(() => {        // só mexe na tela quando a honra/loja mudou (antes reescrevia o HTML todo segundo)
  verificarRecuperacaoHonra();
  const sig = textoHonra();
  if (sig !== _sigHonra) { _sigHonra = sig; atualizarHonraUI(); }
}, 1000);
document.addEventListener("DOMContentLoaded", atualizarHonraUI);

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("honraButton")?.addEventListener("click", () => { atualizarHonraUI(); document.getElementById("honraPanel").classList.add("open"); });
  document.getElementById("closeHonra")?.addEventListener("click", () => document.getElementById("honraPanel").classList.remove("open"));
  const t = document.getElementById("honraTitulo"); if (t) t.textContent = NOME_HONRA.toUpperCase();
});

// ----- POKÉBOLAS no painel Honra (o botão Capturar da batalha foi removido) -----
let _assinaturaBolas = "";
function renderHonraBolas() {
  const box = document.getElementById("honraBolas");
  const painel = document.getElementById("honraPanel");
  if (!box || !painel || !painel.classList.contains("open") || typeof window.pokebolasDoJogador !== "function") return;
  const bolas = window.pokebolasDoJogador();
  const btn = document.getElementById("captureButton");
  const bloqueado = !!(btn && btn.disabled);
  const sig = bolas.map((b) => b.chave + b.qtd).join("|") + (bloqueado ? "!" : "");
  if (sig === _assinaturaBolas) return;
  _assinaturaBolas = sig;
  box.innerHTML = bolas.map((b) => `<button type="button" class="honra-bola" data-ball="${b.chave}" ${b.qtd <= 0 || bloqueado ? "disabled" : ""}><span class="hb-ico">${b.icone}</span><span class="hb-nome">${b.nome}</span><b class="hb-qtd">x${b.qtd}</b><small>${b.regra}</small></button>`).join("")
    + `<p class="honra-bolas-dica">Toque numa Pokébola para capturar o Pokémon inimigo.</p>`;
}
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("honraButton")?.addEventListener("click", () => { _assinaturaBolas = ""; renderHonraBolas(); });
  document.getElementById("honraBolas")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ball]");
    if (!b || b.disabled) return;
    document.getElementById("honraPanel").classList.remove("open");
    if (typeof window.iniciarCapturaPokebola === "function") window.iniciarCapturaPokebola(b.dataset.ball);
  });
});

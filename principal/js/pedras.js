
let CHANCE_PEDRA_DROP = 0.005;
let CHANCE_AMULETO_DROP = 0.01;
let CHANCE_PEDRA_CAIXA = 0.03;
let CHANCE_ITEM_EVOLUCAO_LOJA = 0.005;
let PRECO_ITEM_EVOLUCAO_LOJA = 100;
let PRECO_CAIXA_L1 = 450;
let PRECO_CAIXA_L2 = 5000;
let PRECO_HABILIDADE_LOJA = 55;
let DIAMANTES_ARCEUS = 350;
let DIAMANTES_LENDARIO_MITICO = 20;
function diamantesPokemonLoja(id) {
  if (especieDe(id) === 493) return DIAMANTES_ARCEUS;
  const r = raridadePokemon(id);
  return (r === "lendario" || r === "mitico") ? DIAMANTES_LENDARIO_MITICO : 0;
}
function bonusEvento(tipo) { return typeof window.bonusAdmin === "function" ? (window.bonusAdmin(tipo) || 1) : 1; }
let DURACAO_LOJA_MS = (Number(localStorage.getItem("adminLojaMin")) || 30) * 60 * 1000;
function definirDuracaoLoja(min) { min = Math.max(1, Number(min) || 30); DURACAO_LOJA_MS = min * 60 * 1000; localStorage.setItem("adminLojaMin", String(min)); }

const PEDRAS = {
  pedraFogo: { nome: "Pedra do Fogo", icone: "🌋", cor: "#ff7043",
    evolucoes: { 37: 38, 58: 59, 133: 136, 513: 514, 951: 952 } },
  pedraAgua: { nome: "Pedra da Água", icone: "🌊", cor: "#4dabff",
    evolucoes: { 61: 62, 90: 91, 120: 121, 133: 134, 271: 272, 515: 516 } },
  pedraTrovao: { nome: "Pedra do Trovão", icone: "🌩️", cor: "#ffd54a",
    evolucoes: { 25: 26, 133: 135, 603: 604, 737: 738, 938: 939 } },
  pedraFolha: { nome: "Pedra da Folha", icone: "☘️", cor: "#62ed9a",
    evolucoes: { 44: 45, 70: 71, 102: 103, 133: 470, 274: 275, 511: 512 } },
  pedraLua: { nome: "Pedra da Lua", icone: "🌕", cor: "#b8b5ff",
    evolucoes: { 30: 31, 33: 34, 35: 36, 39: 40, 300: 301, 517: 518 } },
  pedraSol: { nome: "Pedra do Sol", icone: "🌞", cor: "#ffb300",
    evolucoes: { 44: 182, 191: 192, 546: 547, 548: 549, 694: 695 } },
  pedraGelo: { nome: "Pedra do Gelo", icone: "🧊", cor: "#8fe3ff",
    evolucoes: { 133: 471, 739: 740, 974: 975 } },
  pedraBrilho: { nome: "Pedra do Brilho", icone: "🔆", cor: "#fff176",
    evolucoes: { 176: 468, 315: 407, 572: 573, 670: 671 } },
  pedraCrepusculo: { nome: "Pedra do Crepúsculo", icone: "🌆", cor: "#9575cd",
    evolucoes: { 198: 430, 200: 429, 608: 609, 680: 681 } },
  pedraAmanhecer: { nome: "Pedra do Amanhecer", icone: "🌄", cor: "#ff8a80",
    evolucoes: { 281: 475, 361: 478 } }
};
const CHAVES_PEDRAS = Object.keys(PEDRAS);
const CHAVES_ITENS_EVOLUCAO = ["amuletoEvolucao", ...CHAVES_PEDRAS];

function nomeItemEvolucao(chave) { return chave === "amuletoEvolucao" ? "Amuleto de evolução" : (PEDRAS[chave]?.nome || chave); }

const GENERO_EXIGIDO_PEDRA = { 475: "♂", 478: "♀" }; // Kirlia→Gallade (só ♂), Snorunt→Froslass (só ♀)
function evolucaoPorPedra(id, pedra) {
  const dest = PEDRAS[pedra]?.evolucoes[especieDe(id)] || null;
  if (dest && GENERO_EXIGIDO_PEDRA[dest] && typeof generoDe === "function") {
    const g = generoDe(id);
    if (g && g !== GENERO_EXIGIDO_PEDRA[dest]) return null;
  }
  return dest;
}

function destinosDePedra(id) {
  const especie = especieDe(id);
  return CHAVES_PEDRAS.map((k) => PEDRAS[k].evolucoes[especie]).filter(Boolean);
}

function pedrasDaEspecie(id) {
  const especie = especieDe(id);
  return CHAVES_PEDRAS.filter((k) => PEDRAS[k].evolucoes[especie] && evolucaoPorPedra(id, k));
}

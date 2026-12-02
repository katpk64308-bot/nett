// ===== MT (Máquina Técnica) — discos de USO ÚNICO =====
// Cada MT ensina 1 golpe a 1 Pokémon e some depois de usada.
// Como obter: derrotando um Mega/Gmax ou completando uma Raid (não há mais na loja nem em batalha comum). Como usar: Itens > 💿 MT > escolhe o Pokémon > escolhe qual dos 4 golpes esquecer.
// Os golpes aprendidos ficam salvos por Pokémon (localStorage "golpesAprendidos", vai junto no save da nuvem).
// Quem não tem MT continua com os 4 golpes fixos da espécie (ver golpes.js).
const MT_PREFIXO = "mt_";
const MT_CHAVE_SAVE = "golpesAprendidos";
let CHANCE_MT_DROP = 0;   // MT NÃO caem mais em batalha (a função mtSortearDrop ficou inativa).   // chance de cair 1 MT ao vencer uma batalha
let MT_QTD_LOJA = 4;         // quantas MT aparecem na loja a cada atualização
const MT_CORES_FALLBACK = "#ffd54a";

function mtGolpeId(chave) { return String(chave).slice(MT_PREFIXO.length); }
function mtHab(chave) { return HABILIDADES[GOLPE_PREFIXO + mtGolpeId(chave)] || null; }
function mtNome(chave) { const h = mtHab(chave); return h ? h.nome : chave; }
// Faixas de força: 0 = status, 1 = fraco (<=55), 2 = médio (<=85), 3 = forte (<=110), 4 = supremo (>110)
const MT_PRECO_BASE = [60, 80, 200, 500, 1200];   // preço na economia inicial (cresce com o nível, ver precoEscalado)
const MT_NIVEL_MIN = [1, 1, 10, 30, 60];          // nível mínimo do Pokémon pra aprender
const MT_PESO = [25, 30, 25, 15, 5];              // raridade na loja e nos drops
const MT_NOME_FAIXA = ["Status", "Fraca", "Média", "Forte", "Suprema"];
function mtFaixa(chave) {
  const h = mtHab(chave); if (!h) return 1;
  if (!(h.pontos > 0)) return 0;
  const pw = h.pontos * ((h.fx && h.fx.hits) || 1);
  return pw <= 55 ? 1 : pw <= 85 ? 2 : pw <= 110 ? 3 : 4;
}
function mtPreco(chave) { return MT_PRECO_BASE[mtFaixa(chave)]; }
function mtSortearPonderado(pool) {
  const t = pool.reduce((s, k) => s + MT_PESO[mtFaixa(k)], 0); let r = Math.random() * t;
  for (const k of pool) { r -= MT_PESO[mtFaixa(k)]; if (r < 0) return k; }
  return pool[pool.length - 1];
}
// Economia: moedas por vitória sobem muito (piso de 15 mil no nível 100 e 25 mil no 200), então poções e MT acompanham.
function mtRendaPorVitoria(n) { const v = 1.6 * (240 + 25 * (n - 1)), piso = typeof pisoMoedasPorNivel === "function" ? pisoMoedasPorNivel(n) : 0; return Math.max(v / 4, piso); }
window.precoEscala = function () {
  let n = 1; try { n = Math.max(1, maiorLevelDoInventario()); } catch (_) {}
  return Math.min(40, Math.max(1, mtRendaPorVitoria(n) / 200));
};
window.precoEscalado = function (p) {
  if (!p || p.moeda || p.gratis || !/^(pocao|xpPocao|mt_)/.test(p.tipo)) return p;
  return { ...p, preco: Math.max(1, Math.round(p.preco * window.precoEscala())) };
};
// Disco desenhado em SVG (plano B quando o PNG do disco não carrega, ex.: internet lenta ou arquivo faltando)
function mtDiscoFallback(tipo) {
  const c = (typeof GOLPES_COR_TIPO !== "undefined" && GOLPES_COR_TIPO[tipo]) || "#A8A878";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72"><circle cx="36" cy="36" r="33" fill="${c}"/><circle cx="36" cy="36" r="33" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><circle cx="36" cy="36" r="20" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="3"/><ellipse cx="36" cy="36" rx="6" ry="8" fill="#222" fill-opacity=".85"/></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
function mtIcone(tipo, px) {
  const t = GOLPES_COR_TIPO[tipo] ? tipo : "normal";
  // se a imagem falhar: tenta de novo 1 vez; se falhar de novo, mostra o disco em SVG
  return `<img src="principal/img/mt/${t}.png" alt="MT" onerror="if(!this.dataset.r){this.dataset.r=1;this.src=this.src.split('?')[0]+'?r='+Date.now()}else{this.onerror=null;this.src=mtDiscoFallback('${t}')}" style="width:${px || 36}px;height:${px || 36}px;object-fit:contain;vertical-align:middle">`;
}
// todas as MT possíveis (uma por golpe do banco de golpes)
const MT_CHAVES = GOLPES_LINHAS.map((l) => MT_PREFIXO + l[0]).filter((k) => mtHab(k));

// ---- Golpes aprendidos por Pokémon ----
function mtLerSave() { try { return JSON.parse(localStorage.getItem(MT_CHAVE_SAVE) || "{}") || {}; } catch (_) { return {}; } }
function mtGravarSave(o) { try { localStorage.setItem(MT_CHAVE_SAVE, JSON.stringify(o)); } catch (_) {} }
// devolve os 4 golpes salvos do Pokémon (ou null se ele nunca usou MT)
window.mtGolpesSalvos = function (id) {
  const l = mtLerSave()[Number(id)];
  if (!Array.isArray(l)) return null;
  const ok = l.filter((k) => HABILIDADES[k]).slice(0, GOLPES_SLOTS);
  return ok.length ? ok : null;
};

// ---- Regras: quem pode aprender ----
function mtTiposDe(id) {
  const esp = especieDe(id);
  return (typeof TIPOS_POKEMON !== "undefined" && TIPOS_POKEMON[esp]) || (typeof tiposPokemon === "function" ? tiposPokemon(id) : []) || [];
}
// pode aprender se for do tipo do golpe OU se o golpe já faz parte dos golpes originais da espécie
function mtPodeAprender(id, chave) {
  const k = GOLPE_PREFIXO + mtGolpeId(chave), h = HABILIDADES[k];
  if (!h) return { ok: false, motivo: "Essa MT está quebrada." };
  const nome = pegarPokemon(id).replace(/-/g, " ");
  if (golpesDe(id).includes(k)) return { ok: false, motivo: `${nome} já conhece ${h.nome}. A MT não foi gasta.` };
  const natural = golpesBaseDe(id).includes(k);
  if (!natural && h.tipo && !mtTiposDe(id).includes(h.tipo)) {
    const tipoNome = typeof NOMES_TIPOS_PT !== "undefined" ? NOMES_TIPOS_PT[h.tipo] : h.tipo;
    return { ok: false, motivo: `${nome} não consegue aprender ${h.nome} (golpe do tipo ${tipoNome}). A MT não foi gasta.` };
  }
  const faixa = mtFaixa(chave), nivel = typeof nivelDoPokemon === "function" ? nivelDoPokemon(id) : 1;
  if (nivel < MT_NIVEL_MIN[faixa]) return { ok: false, motivo: `${nome} precisa estar no nível ${MT_NIVEL_MIN[faixa]} pra aprender ${h.nome} (golpe ${MT_NOME_FAIXA[faixa].toLowerCase()}). A MT não foi gasta.` };
  return { ok: true };
}

// ---- Ensinar (tela de escolha do golpe a esquecer) ----
function mtFecharModal() { const m = document.getElementById("mtModal"); if (m) m.style.display = "none"; }
function mtStatus(t) { const s = document.getElementById("statusText"); if (s) s.textContent = t; }
function mtCancelar() {
  mtFecharModal();
  if (typeof itemSelecionado !== "undefined") itemSelecionado = null;
  try { atualizarInventario(); } catch (_) {}
}
window.mtUsar = function (id) {
  const chave = itemSelecionado;
  if (!chave || !/^mt_/.test(chave) || !(itens[chave] > 0)) return;
  const r = mtPodeAprender(id, chave);
  if (!r.ok) {
    itemSelecionado = null;
    document.querySelector(".inventory")?.classList.remove("open");
    mtStatus(r.motivo);
    try { atualizarInventario(); } catch (_) {}
    return;
  }
  const kNovo = GOLPE_PREFIXO + mtGolpeId(chave), hNovo = HABILIDADES[kNovo];
  const nome = pegarPokemon(id).replace(/-/g, " ");
  let modal = document.getElementById("mtModal");
  if (!modal) { modal = document.createElement("section"); modal.id = "mtModal"; document.body.appendChild(modal); }
  modal.style.cssText = "position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;padding:10px;background:rgba(4,8,18,.88);box-sizing:border-box";
  const atuais = golpesDe(id);
  document.querySelector(".inventory")?.classList.remove("open"); // tira a lista de Pokémon da frente

  const telaEscolha = () => {
    modal.innerHTML = `<div style="width:100%;max-width:520px;max-height:90vh;overflow-y:auto;box-sizing:border-box;padding:16px 12px;border:2px solid #79d9ff;border-radius:14px;background:linear-gradient(145deg,#101b2d,#263c55);color:#fff;text-align:center"><h2 class="gp-titulo">${mtIcone(hNovo.tipo, 30)} MT — ${hNovo.nome}</h2>`
      + `<p class="gp-sub">Novo golpe:</p>${golpeCartaHtml(kNovo)}`
      + `<p class="gp-sub"><b>${nome}</b> já sabe 4 golpes. Toque no que ele vai <b>esquecer</b>:</p>`
      + atuais.map((k, i) => `<div class="mt-esquecer" data-i="${i}" style="cursor:pointer">${golpeCartaHtml(k)}</div>`).join("")
      + `<button type="button" id="mtCancelar" style="display:block;width:100%;box-sizing:border-box;margin:8px 0 0;padding:12px;border:0;border-radius:10px;font-size:15px;font-weight:800;color:#fff;cursor:pointer;background:#e94f4f">Cancelar</button></div>`;
    modal.style.display = "flex";
    modal.querySelectorAll(".mt-esquecer").forEach((el) => { el.onclick = () => telaConfirma(Number(el.dataset.i)); });
    document.getElementById("mtCancelar").onclick = mtCancelar;
  };
  const telaConfirma = (i) => {
    const kVelho = atuais[i], hVelho = HABILIDADES[kVelho];
    modal.innerHTML = `<div style="width:100%;max-width:520px;max-height:90vh;overflow-y:auto;box-sizing:border-box;padding:16px 12px;border:2px solid #79d9ff;border-radius:14px;background:linear-gradient(145deg,#101b2d,#263c55);color:#fff;text-align:center"><h2 class="gp-titulo">${mtIcone(hNovo.tipo, 30)} Confirmar</h2>`
      + `<p class="gp-sub"><b>${nome}</b> vai esquecer <b>${hVelho.nome}</b> e aprender <b>${hNovo.nome}</b>.<br>A MT some depois de usada.</p>`
      + `<button type="button" id="mtOk" style="display:block;width:100%;box-sizing:border-box;margin:8px 0 0;padding:12px;border:0;border-radius:10px;font-size:15px;font-weight:800;color:#fff;cursor:pointer;background:#2fb36b">Esquecer e aprender</button><button type="button" id="mtVoltar" style="display:block;width:100%;box-sizing:border-box;margin:8px 0 0;padding:12px;border:0;border-radius:10px;font-size:15px;font-weight:800;color:#fff;cursor:pointer;background:#5b6b82">Voltar</button></div>`;
    document.getElementById("mtVoltar").onclick = telaEscolha;
    document.getElementById("mtOk").onclick = () => {
      if (!(itens[chave] > 0)) { mtCancelar(); return; }
      const novos = atuais.slice(); novos[i] = kNovo;
      const sv = mtLerSave(); sv[Number(id)] = novos; mtGravarSave(sv);
      itens[chave]--;
      itemSelecionado = null;
      salvarInventario();
      mtFecharModal();
      document.querySelector(".inventory")?.classList.remove("open");
      try { atualizarInventario(); } catch (_) {}
      try { atualizarBotaoSlot2(); } catch (_) {}
      mtStatus(`${nome} esqueceu ${hVelho.nome} e aprendeu ${hNovo.nome}! 💿`);
    };
  };
  telaEscolha();
};

// ---- Drop de batalha ----
// 70% das vezes é um golpe do tipo do inimigo derrotado, senão qualquer um
window.mtSortearDrop = function (dm) {
  if (Math.random() >= CHANCE_MT_DROP * (dm || 1)) return null;
  let pool = MT_CHAVES;
  try {
    const dif = typeof enemyLevel !== "undefined" && typeof playerLevel !== "undefined" ? enemyLevel - playerLevel : 0;
    pool = MT_CHAVES.filter((k) => { const f = mtFaixa(k); return f < 3 || (f === 3 && dif >= 5) || (f === 4 && dif >= 15); });
  } catch (_) {}
  const base = pool;
  try {
    if (typeof enemyId !== "undefined" && Math.random() < 0.7) {
      const tipos = mtTiposDe(enemyId), p = base.filter((k) => tipos.includes(mtHab(k).tipo));
      if (p.length) pool = p;
    }
  } catch (_) {}
  const k = mtSortearPonderado(pool);
  itens[k] = (itens[k] || 0) + 1;
  return k;
};
// ---- Recompensa garantida: Mega/Gmax derrotado e Raid completa ----
// Sorteia `qtd` MT (de qualquer faixa, respeitando a raridade de MT_PESO), soma no inventário e devolve as chaves.
window.mtDarRecompensa = function (qtd) {
  const dadas = [];
  for (let i = 0; i < Math.max(0, qtd | 0); i++) {
    const k = mtSortearPonderado(MT_CHAVES);
    itens[k] = (itens[k] || 0) + 1;
    dadas.push(k);
  }
  return dadas;
};
// texto agrupado: "2x MT Lançar Pedras · MT Toxic"
window.mtResumo = function (chaves) {
  const c = {};
  chaves.forEach((k) => { c[k] = (c[k] || 0) + 1; });
  return Object.entries(c).map(([k, q]) => `${q > 1 ? q + "x " : ""}MT ${mtNome(k)}`).join(", ");
};
window.mtNome = mtNome;
window.mtIcone = mtIcone;

// ---- Loja ----
window.mtProdutosLoja = function () {
  const pool = MT_CHAVES.slice(), r = []; let fortes = 0;
  while (r.length < MT_QTD_LOJA && pool.length) {
    const k = mtSortearPonderado(pool); pool.splice(pool.indexOf(k), 1);
    if (mtFaixa(k) >= 3 && fortes >= 1) continue;   // no máximo 1 golpe forte/supremo por atualização
    if (mtFaixa(k) >= 3) fortes++;
    r.push({ tipo: k, nome: `MT ${mtHab(k).nome}`, preco: mtPreco(k) });
  }
  return r;
};
function mtDescricao(k) {
  const h = mtHab(k); if (!h) return "";
  const tipoNome = h.tipo && typeof NOMES_TIPOS_PT !== "undefined" ? NOMES_TIPOS_PT[h.tipo] : "";
  return `${tipoNome ? tipoNome + " · " : ""}${h.pontos > 0 ? "Poder " + h.pontos : "Status"} · nível ${MT_NIVEL_MIN[mtFaixa(k)]}+ · uso único`;
}
window.mtInfoLoja = function () {
  const o = {};
  MT_CHAVES.forEach((k) => { const h = mtHab(k); o[k] = { i: mtIcone(h.tipo, 44), c: GOLPES_COR_TIPO[h.tipo] || MT_CORES_FALLBACK, d: mtDescricao(k), tag: ["MT", "MT", "MT", "FORTE", "SUPREMA"][mtFaixa(k)] }; });
  return o;
};
// ---- Inventário ----
window.mtInfoItens = function () {
  const o = {};
  MT_CHAVES.forEach((k) => { const h = mtHab(k); o[k] = { icone: mtIcone(h.tipo, 34), nome: `MT ${h.nome}`, desc: mtDescricao(k), cat: "mt" }; });
  return o;
};

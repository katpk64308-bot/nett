const MEGA_INIMIGO = {
  chance: 0.01, // Mega/G-Max selvagem aleatório (qualquer espécie)
  bonusSemForma: 0.0035, // +0.35% de chance do Mega/G-Max do Pokémon EM CAMPO, se ele ainda não liberou a forma (total 1.35%)
  intervaloMin: 30,
  derrotasParaFugir: 5,
  niveisAcima: 450,
  diamantes: 40, // antes 300 (fácil demais); menor que a raid solo mais fraca (50)
  moedasBonus: 1000000,
  evolucaoQtd: 3,
  chanceBalaRara: 0.35,
  chanceSegundoShiny: 0.4,
  vida: 3.6, // 3 +20%
  dano: 1.5,
  defesa: 0.60, // antes 0.35; +25 pontos de defesa em todo Mega inimigo
  nivelShinyPct: 0.5
};
window.megaInimigoAtivo = false;
window.megaInimigoTipo = "mega";
let _megaSorteado = false;
let _megaBonusPick = null;
let _megaCooldown = 0;
window.megaDano = {};
let _megaUltVida = null;
// Soma o dano que cada Pokémon causou no Mega selvagem
setInterval(() => {
  if (!window.megaInimigoAtivo) { _megaUltVida = null; return; }
  if (_megaUltVida !== null && enemyHealth < _megaUltVida) window.megaDano[playerId] = (window.megaDano[playerId] || 0) + (_megaUltVida - enemyHealth);
  _megaUltVida = enemyHealth;
}, 100);
window.megaInimigoDerrotas = 0;

// Mega/G-Max ainda não liberados do Pokémon que está em campo
function megaCandidatoBonus() {
  const esp = especieDe(playerId);
  if (!POKEMONS_POR_ID[esp]) return null;
  const tipos = [];
  if (MEGA_FORMAS[esp] && !megaLiberada(playerId)) tipos.push("mega");
  if (GMAX_FORMAS[esp] && !gmaxLiberada(playerId)) tipos.push("gmax");
  return tipos.length ? { esp, tipos } : null;
}

function megaInimigoPodeAparecer() {
  try {
    if (typeof teamMode !== "undefined" && teamMode) return false;
    if (typeof RAID !== "undefined" && RAID.ativo) return false;
    if (typeof megaEmMp === "function" && megaEmMp()) return false;
    if (document.querySelector(".game")?.classList.contains("multiplayer-active")) return false;
    return Object.keys(MEGA_FORMAS).length > 0;
  } catch (e) { return false; }
}

const _novoInimigoNormalMega = novoInimigoNormal;
novoInimigoNormal = function () {
  window.megaInimigoAtivo = false;
  window.megaInimigoTipo = "mega";
  window.megaInimigoDerrotas = 0;
  // Conta/sorteia depois de uma VITÓRIA ou ao clicar em DESISTIR (capturar e mudar de região não rolam a chance)
  const vitoria = (typeof enemyDerrotado !== "undefined" && enemyDerrotado === true) || window.megaRolarPulo === true;
  window.megaRolarPulo = false;
  if (vitoria && _megaCooldown > 0) _megaCooldown--;
  _megaSorteado = false;
  _megaBonusPick = null;
  if (vitoria && _megaCooldown <= 0 && megaInimigoPodeAparecer()) {
    const c = megaCandidatoBonus();
    const bonus = c ? MEGA_INIMIGO.bonusSemForma : 0;
    const total = MEGA_INIMIGO.chance + bonus;
    if (Math.random() < total) {
      _megaSorteado = true;
      if (c && Math.random() < bonus / total) _megaBonusPick = { esp: c.esp, tipo: c.tipos[Math.floor(Math.random() * c.tipos.length)] };
    }
  }
  _novoInimigoNormalMega.apply(this, arguments);
  _megaSorteado = false;
  if (window.megaInimigoAtivo) {
    _megaCooldown = MEGA_INIMIGO.intervaloMin;
    const status = document.getElementById("statusText");
    if (status) status.textContent = `${window.megaInimigoTipo === "gmax" ? "🦖" : "⚡"} Um ${ehShiny(enemyId) ? "✨ shiny " : ""}${pegarPokemon(enemyId).replace(/-/g, " ")} ${window.megaInimigoTipo === "gmax" ? "GIGANTAMAX" : "MEGA"} selvagem apareceu! (nível ${enemyLevel} · não pode ser capturado · vai embora se derrotar ${MEGA_INIMIGO.derrotasParaFugir} dos seus Pokémon)`;
    const cap = document.getElementById("captureButton"); if (cap) cap.disabled = true;
  }
};

const _prepararVidaMega = prepararVida;
prepararVida = function () {
  _prepararVidaMega.apply(this, arguments);
  if (!_megaSorteado) return;
  _megaSorteado = false;
  const meuEsp = especieDe(playerId);
  const pick = _megaBonusPick; _megaBonusPick = null;
  const tipo = pick ? pick.tipo : (Math.random() < 0.5 ? "mega" : "gmax");
  const tabela = tipo === "gmax" ? GMAX_FORMAS : MEGA_FORMAS;
  const lista = Object.keys(tabela).map(Number).filter((n) => POKEMONS_POR_ID[n] && n !== meuEsp);
  if (!lista.length) return;
  window.megaInimigoTipo = tipo;
  enemyId = pick ? pick.esp : lista[Math.floor(Math.random() * lista.length)];
  // Mega/G-Max selvagem também pode ser shiny (mesma chance dos outros); se for shiny e a espécie está num evento RGB,
  // uma parte dos shinies dela (a % do evento) vem RGB (mesma regra do selvagem normal)
  let virouRGB = false;
  if (Math.random() < 1 / SHINY_DIVISOR) {
    enemyId = chaveShiny(enemyId);
    try {
      const mapaRGB = window.rgbEventoConfig?.(), cRGB = mapaRGB ? mapaRGB[especieDe(enemyId)] : 0;
      if (cRGB > 0 && Math.random() * 100 < cRGB) virouRGB = true;
    } catch (_) {}
  }
  enemyLevel = maiorLevelDoInventario() + MEGA_INIMIGO.niveisAcima;
  enemyMaxHealth = Math.round(calcularVidaInimigo(enemyId, enemyLevel) * MEGA_INIMIGO.vida);
  enemyHealth = enemyMaxHealth;
  enemyMaxEnergy = sortearEnergia(enemyLevel);
  enemyEnergy = enemyMaxEnergy;
  window.megaInimigoAtivo = true;
  // shiny: sorteia a matiz de cor já aqui; RGB: marca o inimigo para o sprite piscar as cores
  if (ehShiny(enemyId)) { window.matizInimigo = sortearMatiz(); window.__matizInimigoId = enemyId; }
  else { window.matizInimigo = 0; window.__matizInimigoId = null; }
  window.rgbInimigo = virouRGB && ehShiny(enemyId); window.rgbInimigoId = window.rgbInimigo ? enemyId : null;
  window.megaDano = {}; _megaUltVida = null;
};

const MEGA_CHANCE_MT = 0; // (sem uso) MT não caem mais de Mega/G-Max;   // chance (5%) de um Mega/G-Max derrotado dropar 1 MT (mude aqui)
window.megaInimigoRecompensa = function (status) {
  if (!window.megaInimigoAtivo) return;
  const partes = [];
  try {
    const gx = window.megaInimigoTipo === "gmax";
    const minimo = enemyMaxHealth * (gx ? GMAX_CONFIG.danoMinPct : MEGA_DANO_MIN);
    Object.keys(window.megaDano).forEach((k) => {
      k = Number(k);
      if (especieDe(k) !== especieDe(enemyId) || !inventario.includes(k) || (gx ? gmaxLiberada(k) : megaLiberada(k))) return;
      if (window.megaDano[k] >= minimo) { (gx ? gmaxLiberar : megaLiberar)(k); partes.push(`${gx ? "🦖" : "⚡"} ${pegarPokemon(k).replace(/-/g, " ")} liberou ${gx ? "o GIGANTAMAX" : "a MEGA EVOLUÇÃO"}!`); }
    });
  } catch (e) {}
  itens.diamante = (itens.diamante || 0) + MEGA_INIMIGO.diamantes;
  partes.push(`💠 ${MEGA_INIMIGO.diamantes} diamantes`);
  { // 🥏 Mega/G-Max derrotado dropa de 15 a 50 Pontos (+1 ponto de UP cada)
    const qtdPontos = 15 + Math.floor(Math.random() * 36);
    itens.pontoUp = (itens.pontoUp || 0) + qtdPontos;
    partes.push(`🥏 ${qtdPontos}x Ponto (+1 ponto de UP cada)`);
  }
  // 💿 MT não caem mais de Mega/G-Max: só se compram dos treinadores ou vêm do prêmio semanal do Hunter (1º lugar)
  moedas += MEGA_INIMIGO.moedasBonus;
  partes.push(`🪙 +${fmtNum(MEGA_INIMIGO.moedasBonus)} moedas`);
  for (let q = 0; q < MEGA_INIMIGO.evolucaoQtd; q++) {
    const chave = Math.random() < 0.5 ? "amuletoEvolucao" : CHAVES_PEDRAS[Math.floor(Math.random() * CHAVES_PEDRAS.length)];
    itens[chave] = (itens[chave] || 0) + 1;
    partes.push(`✨ ${nomeItemEvolucao(chave)}`);
  }
  itens.pocaoCura5 = (itens.pocaoCura5 || 0) + 2; itens.xpPocao3 = (itens.xpPocao3 || 0) + 2; itens.pocaoDinheiro3 = (itens.pocaoDinheiro3 || 0) + 1;
  partes.push("🧪 2 Poções de cura 5 · 2 Poções de XP 3 · 1 Poção de dinheiro 3");
  if (Math.random() < MEGA_INIMIGO.chanceBalaRara) { itens.balaRara = (itens.balaRara || 0) + 1; partes.push("🍬 Bala Rara Suprema"); }
  const todos = [];
  for (let n = 1; n <= 1025; n++) if (n !== 493 && POKEMONS_POR_ID[n]) todos.push(n);
  const darShiny = () => {
    const novos = todos.filter((n) => copiasDe(chaveShiny(n)) === 0);
    const aptos = (novos.length ? novos : todos).filter((n) => copiasDe(chaveShiny(n)) < MAX_COPIAS);
    if (aptos.length) {
      const esp = aptos[Math.floor(Math.random() * aptos.length)];
      const id = chaveLivreParaCopia(chaveShiny(esp));
      if (id !== null && id !== undefined) {
        const nivel = Math.max(1, Math.floor(maiorLevelDoInventario() * MEGA_INIMIGO.nivelShinyPct));
        const vida = calcularVidaMaxima(id, nivel), energia = energiaDoNivel(nivel);
        inventario.push(id);
        pokemonLevels[id] = nivel;
        pokemonStats[id] = { health: vida, maxHealth: vida, energy: energia, maxEnergy: energia, level: nivel, xp: 0 };
        if (typeof habilidadeInicial === "function") habilidadeInicial(id);
        if (typeof registrarCaptura === "function") registrarCaptura(id);
        partes.push(`✨ Pokémon shiny: ${pegarPokemon(esp).replace(/-/g, " ")} (LV ${nivel})`);
      }
    }
  };
  darShiny();
  if (Math.random() < MEGA_INIMIGO.chanceSegundoShiny) darShiny();
  salvarInventario();
  localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
  localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
  try { atualizarInventario(); } catch (e) {}
  status.textContent += ` ${window.megaInimigoTipo === "gmax" ? "🦖 GIGANTAMAX DERROTADO" : "⚡ MEGA DERROTADO"}! Prêmios: ${partes.join(" · ")}`;
};

window.megaInimigoJogadorCaiu = function (status) {
  if (!window.megaInimigoAtivo || (typeof teamMode !== "undefined" && teamMode)) return false;
  window.megaInimigoDerrotas = (window.megaInimigoDerrotas || 0) + 1;
  if (window.megaInimigoDerrotas < MEGA_INIMIGO.derrotasParaFugir) {
    status.textContent += ` ⚡ O Mega já derrotou ${window.megaInimigoDerrotas}/${MEGA_INIMIGO.derrotasParaFugir} dos seus Pokémon!`;
    return false;
  }
  window.megaInimigoAtivo = false;
  const token = ++window.batalhaEpoca;
  status.textContent = `⚡ O Pokémon Mega derrotou ${MEGA_INIMIGO.derrotasParaFugir} dos seus Pokémon e foi embora...`;
  window.desaparecerPokemon?.("enemy");
  setTimeout(() => { if (token === window.batalhaEpoca) window.forcarInimigoNormal?.(); }, 2500);
  return true;
};

const _danoDoInimigoMega = danoDoInimigo;
danoDoInimigo = function (level) {
  const d = _danoDoInimigoMega(level);
  return window.megaInimigoAtivo ? Math.floor(d * MEGA_INIMIGO.dano) : d;
};
const _aplicarDefesaEspecialMega = aplicarDefesaEspecial;
aplicarDefesaEspecial = function (id, dano, mult) {
  let r = _aplicarDefesaEspecialMega(id, dano, mult);
  if (window.megaInimigoAtivo && id === enemyId && id !== playerId && r > 0) r = Math.max(1, Math.floor(r * (1 - MEGA_INIMIGO.defesa)));
  return r;
};
const _avisoDefesaEspecialMega = avisoDefesaEspecial;
avisoDefesaEspecial = function (id, mult) {
  const t = _avisoDefesaEspecialMega(id, mult);
  return (window.megaInimigoAtivo && id === enemyId && id !== playerId && mult > 0) ? t + ` ⚡ Mega (-${Math.round(MEGA_INIMIGO.defesa * 100)}%)!` : t;
};

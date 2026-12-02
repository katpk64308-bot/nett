/* ===== DESPERTAR =====
   Quando um Pokémon está com TODOS os status no máximo (Vida, Dano, Energia, Q.I/Esquiva e Sorte),
   cada Mega ou G-Max selvagem derrotado com ele em campo conta 1 ponto de progresso.
   Ao chegar em 30, ele DESPERTA: +500 de vida e +500 de força (permanente).
   Só conta se o Pokémon deu dano do início ao fim da luta (sem trocar de Pokémon).
   Só acontece 1 vez por Pokémon. Só conta derrota feita DEPOIS de estar com tudo no máximo. */
const DESPERTAR_META = 30, DESPERTAR_VIDA = 500, DESPERTAR_FORCA = 500;
const DESPERTAR_LIMITES = { vida: 10000, forca: 10000, energia: 500, esquiva: 400, sorte: 400 };

function despertarStatusNoMax(id) {
  try {
    const s = pokemonStats[id] || {};
    const usado = (k) => k === "sorte" ? Math.round(Number(s.sorte || 0) * 10) : manualUsado(id, k);
    return Object.keys(DESPERTAR_LIMITES).every((k) => usado(k) >= DESPERTAR_LIMITES[k]);
  } catch (e) { return false; }
}
function despertarDados(id) { const s = pokemonStats[id]; return s && s.despertar ? s.despertar : { kills: 0, feito: false }; }
function despertarFeito(id) { return !!despertarDados(id).feito; }

function despertarAplicar(id) {
  const s = pokemonStats[id] = pokemonStats[id] || {};
  s.despertar = { kills: DESPERTAR_META, feito: true, bonus: DESPERTAR_VIDA };
  s.healthBonus = Number(s.healthBonus || 0) + DESPERTAR_VIDA;
  s.forcaBonus = Number(s.forcaBonus || 0) + DESPERTAR_FORCA;
  if (id === playerId) {
    playerHealthBonus = s.healthBonus;
    playerMaxHealth += DESPERTAR_VIDA; playerHealth += DESPERTAR_VIDA;
    playerStrength += DESPERTAR_FORCA;
    try { atualizarVida(); } catch (e) {}
  } else {
    if (Number.isFinite(Number(s.maxHealth))) { s.maxHealth = Number(s.maxHealth) + DESPERTAR_VIDA; s.health = Number(s.health || 0) + DESPERTAR_VIDA; }
  }
  try { localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats)); } catch (e) {}
}

// Chamada a cada Mega/G-Max derrotado. Devolve o texto do aviso (ou "").
// Só conta se o Pokémon deu dano do INÍCIO ao FIM da luta: foi o único que causou dano no Mega/G-Max (ninguém entrou ou saiu no meio).
function despertarLutouSozinho(id, dano) {
  const donos = Object.keys(dano || {}).filter((k) => Number(dano[k]) > 0);
  return donos.length === 1 && Number(donos[0]) === Number(id);
}
function despertarRegistrarDerrota(dano) {
  try {
    const id = playerId;
    if (id === undefined || id === null || despertarFeito(id) || !despertarStatusNoMax(id)) return "";
    if (!despertarLutouSozinho(id, dano)) return " 🌟 Despertar: não contou (o Pokémon precisa dar dano do início ao fim da luta, sem trocar).";
    const s = pokemonStats[id] = pokemonStats[id] || {};
    const d = s.despertar = s.despertar || { kills: 0, feito: false };
    d.kills = Math.min(DESPERTAR_META, Number(d.kills || 0) + 1);
    const nome = String(pegarPokemon(id)).replace(/-/g, " ");
    if (d.kills >= DESPERTAR_META) {
      despertarAplicar(id);
      return ` 🌟 DESPERTAR! ${nome} despertou: +${DESPERTAR_VIDA} de vida e +${DESPERTAR_FORCA} de força para sempre!`;
    }
    try { localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats)); } catch (e) {}
    return ` 🌟 Despertar de ${nome}: ${d.kills}/${DESPERTAR_META} Mega/G-Max derrotados.`;
  } catch (e) { return ""; }
}

// engancha na recompensa de Mega/G-Max derrotado
(function () {
  const orig = window.megaInimigoRecompensa;
  if (typeof orig !== "function") return;
  window.megaInimigoRecompensa = function (status) {
    const era = window.megaInimigoAtivo;
    const dano = Object.assign({}, window.megaDano);
    const r = orig.apply(this, arguments);
    if (era) { const t = despertarRegistrarDerrota(dano); if (t && status) status.textContent += t; }
    return r;
  };
})();

// mostra o progresso no painel de detalhes
(function () {
  const orig = window.abrirDetalhes;
  if (typeof orig !== "function") return;
  window.abrirDetalhes = function (id) {
    const r = orig.apply(this, arguments);
    try {
      const el = document.getElementById("detailsStats");
      if (el) {
        const d = despertarDados(id);
        const txt = d.feito ? `🌟 Despertado (+${DESPERTAR_VIDA} vida · +${DESPERTAR_FORCA} força)`
          : despertarStatusNoMax(id) ? `🌟 Despertar: ${Number(d.kills || 0)}/${DESPERTAR_META} Mega/G-Max derrotados`
          : "🌟 Despertar: deixe todos os status no máximo e derrote 30 Mega/G-Max (dando dano do início ao fim)";
        el.innerHTML += `<br>${txt}`;
      }
    } catch (e) {}
    return r;
  };
})();

/* Poções de XP e de dinheiro por TEMPO (15 min) + Cristal de Reset de status.
   - Poção de XP:       multiplica o XP ganho nas vitórias (nível 1/2/3 = 2x/3x/4x) por 15 minutos.
   - Poção de dinheiro: multiplica as moedas ganhas nas vitórias (nível 1/2/3 = 2x/4x/6x) por 15 minutos.
   - Cristal de Reset:  devolve TODOS os pontos gastos de 1 Pokémon (até 3 vezes a cada 7 dias por Pokémon).
                        Só cai em raid (ou é dado pelo ADM). */
(function () {
  const DURACAO_MS = 15 * 60 * 1000;
  const MULT_XP = [2, 3, 4];
  const MULT_DINHEIRO = [2, 4, 6];
  const RESET_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // janela de tempo
  const RESET_USOS_MAX = 3;                          // resets permitidos por Pokémon dentro da janela
  const K_BUFFS = "buffsTempoV1", K_RESET = "resetStatusCd";

  const ler = (k, pad) => { try { return JSON.parse(localStorage.getItem(k) || "null") || pad; } catch (_) { return pad; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const fmtTempo = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
  const msg = (t) => { const el = document.getElementById("statusText"); if (el) el.textContent = t; };

  function buffAtivo(tipo) {
    const b = ler(K_BUFFS, {})[tipo];
    return b && Number(b.ate) > Date.now() ? b : null;
  }
  // multiplicador atual (1 = sem poção ativa)
  window.buffMult = (tipo) => { const b = buffAtivo(tipo); return b ? Number(b.mult) || 1 : 1; };
  window.descBuffTempo = (chave) => {
    const tipo = /^xpPocao/.test(chave) ? "xp" : /^pocaoDinheiro/.test(chave) ? "dinheiro" : null;
    const b = tipo && buffAtivo(tipo);
    return b ? ` · ⏳ ATIVA ${b.mult}x (${fmtTempo(b.ate - Date.now())})` : "";
  };

  // ativa a poção (sem escolher Pokémon). Retorna true se consumiu a poção.
  window.ativarPocaoTempo = function (chave) {
    const xp = /^xpPocao(\d)$/.exec(chave), din = /^pocaoDinheiro(\d)$/.exec(chave);
    const m = xp || din; if (!m) return false;
    const tipo = xp ? "xp" : "dinheiro", nivel = Number(m[1]);
    const mult = (xp ? MULT_XP : MULT_DINHEIRO)[nivel - 1] || 2;
    const nome = xp ? "XP" : "dinheiro";
    document.querySelector(".inventory")?.classList.remove("open");
    window.itemSelecionado = null; try { itemSelecionado = null; } catch (_) {}
    if (!(Number(itens[chave]) > 0)) return false;
    const atual = buffAtivo(tipo);
    if (atual) { msg(`Já existe uma poção de ${nome} ativa (${atual.mult}x, restam ${fmtTempo(atual.ate - Date.now())}). Espere acabar para usar outra. A poção não foi gasta.`); return false; }
    itens[chave]--;
    const b = ler(K_BUFFS, {}); b[tipo] = { mult, ate: Date.now() + DURACAO_MS, nivel }; gravar(K_BUFFS, b);
    salvarInventario(); atualizarInventario(); hud();
    msg(`${xp ? "⭐" : "💰"} Poção de ${nome} nível ${nivel} ativa! ${mult}x de ${xp ? "XP" : "moedas"} por 15 minutos.`);
    return true;
  };

  // ---- indicador pequeno na tela ----
  let hudEl = null;
  function hud() {
    if (!hudEl) {
      hudEl = document.createElement("div");
      hudEl.id = "buffsTempoHud";
      hudEl.style.cssText = "position:fixed;top:4px;left:4px;z-index:60;font:700 12px system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.55);padding:3px 7px;border-radius:8px;pointer-events:none;display:none;white-space:pre";
      document.body.appendChild(hudEl);
    }
    const p = [], x = buffAtivo("xp"), d = buffAtivo("dinheiro");
    if (x) p.push(`⭐ ${x.mult}x XP ${fmtTempo(x.ate - Date.now())}`);
    if (d) p.push(`💰 ${d.mult}x moedas ${fmtTempo(d.ate - Date.now())}`);
    const tx = p.join("\n"); if (hudEl.textContent !== tx) hudEl.textContent = tx; hudEl.style.display = p.length ? "block" : "none";
  }
  setInterval(hud, 1000);
  window.addEventListener("load", hud);

  // ---- Cristal de Reset ----
  const cds = () => ler(K_RESET, {});
  // usos de reset deste Pokémon dentro da janela (aceita o formato antigo: 1 número = 1 uso)
  function usosRecentes(id) {
    const v = cds()[id], agora = Date.now();
    const lista = Array.isArray(v) ? v : (Number(v) > 0 ? [v] : []);
    return lista.map(Number).filter((t) => t > 0 && agora - t < RESET_COOLDOWN_MS).sort((a, b) => a - b);
  }
  function fmtEspera(ms) { const h = Math.ceil(ms / 3600000); return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h`; }

  // retorna { ok, msg }; só consome o item se ok
  window.resetarStatusPokemon = async function (id) {
    try {
      const nome = pegarPokemon(id);
      const usos = usosRecentes(id);
      if (usos.length >= RESET_USOS_MAX) return { ok: false, msg: `${nome} já foi resetado ${RESET_USOS_MAX} vezes nos últimos 7 dias. Dá pra resetar de novo em ${fmtEspera(usos[0] + RESET_COOLDOWN_MS - Date.now())}. O Cristal não foi gasto.` };
      const s = pokemonStats[id] = pokemonStats[id] || {};
      const tinha = !!s.manual;
      const u = { vida: manualUsado(id, "vida"), forca: manualUsado(id, "forca"), energia: manualUsado(id, "energia"), esquiva: manualUsado(id, "esquiva"), sorte: Math.round(Number(s.sorte || 0) * 10) };
      const total = u.vida + u.forca + u.energia + u.esquiva + u.sorte;
      if (total <= 0) return { ok: false, msg: `${nome} não tem nenhum ponto gasto para devolver.` };
      if (pontosDe(id) + total > TETO_PONTOS) return { ok: false, msg: `Devolver ${fmtNum(total)} pontos passaria do limite de ${fmtNum(TETO_PONTOS)} pontos livres (${nome} tem ${fmtNum(pontosDe(id))} livres). O Cristal não foi gasto.` };
      const ok = await (typeof window.jogoConfirmar === "function" ? window.jogoConfirmar(`Resetar ${nome}? Todos os ${fmtNum(total)} pontos gastos voltam como pontos livres. Este será o reset ${usos.length + 1} de ${RESET_USOS_MAX} permitidos para ele a cada 7 dias.`) : Promise.resolve(false));
      if (!ok) return { ok: false, msg: "Reset cancelado." };
      if (pontosDe(id) + total > TETO_PONTOS) return { ok: false, msg: "Os pontos mudaram durante a confirmação. Tente de novo." };

      const decVida = Math.min(Math.max(0, Number(s.healthBonus || 0) - (s.despertar && s.despertar.feito ? (Number(s.despertar.bonus) || 200) : 0)), tinha ? Math.round(10.2 * u.vida) : 10 * u.vida);
      const decForca = Math.min(Math.max(0, Number(s.forcaBonus || 0) - (s.despertar && s.despertar.feito ? (Number(s.despertar.bonus) || 200) : 0)), 5 * u.forca);
      const decEnergia = Math.min(Number(s.energiaBonus || 0), 25 * u.energia);
      s.healthBonus = Math.max(0, Number(s.healthBonus || 0) - decVida);
      s.forcaBonus = Math.max(0, Number(s.forcaBonus || 0) - decForca);
      s.energiaBonus = Math.max(0, Number(s.energiaBonus || 0) - decEnergia);
      s.sorte = 0;
      s.manual = { vida: 0, forca: 0, energia: 0, esquiva: 0, sorte: 0 };
      delete evasaoPokemon[id];
      if (id !== playerId) {
        if (Number.isFinite(Number(s.maxHealth))) { s.maxHealth = Math.max(1, Number(s.maxHealth) - decVida); s.health = Math.max(Math.min(Number(s.health), s.maxHealth), Number(s.health) > 0 ? 1 : 0); }
        if (Number.isFinite(Number(s.maxEnergy))) { s.maxEnergy = Math.max(1, Number(s.maxEnergy) - decEnergia); s.energy = Math.min(Number(s.energy), s.maxEnergy); }
      }
      pokemonPoints[id] = Math.min(TETO_PONTOS, pontosDe(id) + total);
      if (id === playerId) {
        playerHealthBonus = s.healthBonus;
        playerMaxHealth = Math.max(1, playerMaxHealth - decVida); playerHealth = Math.max(1, Math.min(playerHealth, playerMaxHealth));
        playerMaxEnergy = Math.max(1, playerMaxEnergy - decEnergia); playerEnergy = Math.min(playerEnergy, playerMaxEnergy);
        playerStrength = calcularForcaNivel(id, playerLevel);
        playerEvasion = 0;
        s.health = playerHealth; s.maxHealth = playerMaxHealth; s.energy = playerEnergy; s.maxEnergy = playerMaxEnergy;
      }
      const c = cds(); c[id] = [...usos, Date.now()]; gravar(K_RESET, c);
      localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
      localStorage.setItem("evasaoPokemon", JSON.stringify(evasaoPokemon));
      salvarPontos();
      if (id === playerId) atualizarVida();
      return { ok: true, msg: `🔄 ${nome} foi resetado! ${fmtNum(total)} pontos de UP devolvidos (agora ${fmtNum(pontosDe(id))} livres). Reset ${usos.length + 1}/${RESET_USOS_MAX} desta semana.` };
    } catch (e) { console.warn("reset de status:", e); return { ok: false, msg: "Não foi possível resetar agora." }; }
  };
})();

const baseUrl =
      "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/";

    let enemyId = sortearRaro();
    let playerId;
    let enemyLevel;
    let playerLevel = 1;
    let enemyHealth;
    let playerHealth;
    let enemyMaxHealth;
    let playerMaxHealth;
    let playerHealthBonus = 0;
    let playerEnergy;
    let enemyEnergy;
    let playerMaxEnergy;
    let enemyMaxEnergy;
    let playerXp = Number(localStorage.getItem("playerXp") || 0);
    const playerMaxXp = 100;
    let enemyDerrotado = false;
    let playerStrength = pegarForcaBase(playerId);
    const pokemonPoints = JSON.parse(localStorage.getItem("pokemonPoints") || "{}");
    const pontosLegado = Number(localStorage.getItem("playerUpgradePoints") || 0);
    const LIMITE_PONTOS = 8000; // limite para GANHAR pontos livres
    const TETO_PONTOS = 30000;  // teto de armazenamento (cabe tudo o que o Cristal de Reset devolve)
    function pontosDe(id) { return Math.min(TETO_PONTOS, Math.max(0, Number(pokemonPoints[id] || 0))); }
    function salvarPontos() { localStorage.setItem("pokemonPoints", JSON.stringify(pokemonPoints)); }
    const PONTOS_POR_MARCO = 3;   // pontos de status ganhos a cada 20 níveis (qualquer Pokémon do jogador)
    function darPontosNivel(id, nivelNovo) { const st = pokemonStats[id]; if (st && typeof st === "object") st.pts3 = 1; /* já usa a regra nova: o acerto retroativo não mexe nele */ if (Number(nivelNovo) > 0 && Number(nivelNovo) % 20 === 0) { darPontos(id, PONTOS_POR_MARCO); if (typeof window.converterPontosMaxados === "function") window.converterPontosMaxados(id); } }
    function darPontos(id, n) { const atual = pontosDe(id); pokemonPoints[id] = Math.max(atual, Math.min(LIMITE_PONTOS, atual + n)); salvarPontos(); }
    Object.defineProperty(window, "playerUpgradePoints", {
      get() { return pontosDe(playerId); },
      set(v) { pokemonPoints[playerId] = Math.min(TETO_PONTOS, Math.max(0, Number(v) || 0)); salvarPontos(); }
    });
    const evasaoPokemon = JSON.parse(localStorage.getItem("evasaoPokemon") || "{}");
    const ESQUIVA_MAX = 40;
    { let corrigiu = false; Object.keys(evasaoPokemon).forEach((k) => { if (Number(evasaoPokemon[k]) > ESQUIVA_MAX) { evasaoPokemon[k] = ESQUIVA_MAX; corrigiu = true; } }); if (corrigiu) localStorage.setItem("evasaoPokemon", JSON.stringify(evasaoPokemon)); }
    let playerEvasion = 0;
    const cooldownsAtaquePesado = JSON.parse(localStorage.getItem("cooldownsAtaquePesado") || "{}");

    function cooldownAtaquePesado(id = playerId) {
      return Number(cooldownsAtaquePesado[id] || 0);
    }
    const inventarioSalvo = JSON.parse(localStorage.getItem("inventarioPokemon") || "[]");
    const inventario = [...new Set(inventarioSalvo)];
    // Pokémon que entra ou sai do inventário começa do zero: sem Mega/G-Max liberada e sem carga herdada
    ["push", "splice"].forEach((fn) => {
      const orig = inventario[fn];
      Object.defineProperty(inventario, fn, { configurable: true, writable: true, enumerable: false, value: function (...args) {
        const afetados = fn === "push" ? args.slice() : this.slice(args[0] < 0 ? Math.max(0, this.length + args[0]) : args[0], args.length > 1 ? (args[0] < 0 ? Math.max(0, this.length + args[0]) : args[0]) + args[1] : undefined);
        const r = orig.apply(this, args);
        try { if (typeof window.megaLimparChave === "function") afetados.forEach((k) => window.megaLimparChave(k)); } catch (_) {}
        return r;
      } });
    });
    if (typeof garantirMatizes === "function") garantirMatizes(inventario);
    const MAX_COPIAS = 2;
    function copiasDe(chave) { return inventario.filter((x) => especieDe(x) === especieDe(chave) && ehShiny(x) === ehShiny(chave)).length; }
    function chaveLivreParaCopia(especie) {
      const base = especieDe(especie) + (ehShiny(especie) ? SHINY_OFFSET : 0);
      return [base, base + COPIA_OFFSET].find((k) => !inventario.includes(k)) ?? null;
    }
    const itens = JSON.parse(localStorage.getItem("itensJogador") || "{\"pocaoCura1\":0,\"pocaoCura2\":0,\"pocaoCura3\":0,\"pocaoCura4\":0,\"pocaoCura5\":0,\"forca3Turnos\":0,\"defesa3Turnos\":0,\"amuletoEvolucao\":0}");
    for (let nivel = 1; nivel <= 5; nivel++) itens[`pocaoCura${nivel}`] = Number(itens[`pocaoCura${nivel}`] || 0);
    ["pocaoDinheiro1", "pocaoDinheiro2", "pocaoDinheiro3", "pocaoEspinho"].forEach((nome) => {
      itens[nome] = Number(itens[nome] || 0);
    });
    itens.balaRara = Number(itens.balaRara || 0);
    itens.pontoUp = Number(itens.pontoUp || 0);
    CHAVES_PEDRAS.forEach((k) => { itens[k] = Number(itens[k] || 0); });
    itens.espinhosTurnos = Number(itens.espinhosTurnos || 0);
    itens.diamante = Number(itens.diamante || 0);
    ["pokebola1", "pokebola2", "pokebola3"].forEach((nome) => { itens[nome] = Number(itens[nome] || 0); });
    if (!localStorage.getItem("pokebolasIniciais")) {
      itens.pokebola1 += 10;
      localStorage.setItem("pokebolasIniciais", "1");
      localStorage.setItem("itensJogador", JSON.stringify(itens));
    }
    let moedas = Number(localStorage.getItem("moedas") || 0);
    let itemSelecionado = null;
    let attacking = false;

    function sortearPokemonInicial(excluir = []) {
      const pool = [];
      for (let n = 1; n <= 1025; n++) {
        if (!POKEMONS_POR_ID[n] || excluir.includes(n)) continue;
        if (typeof CHANCE_FIXA !== "undefined" && CHANCE_FIXA[n] !== undefined) continue;
        let r = "comum";
        try { r = raridadePokemon(n); } catch (_) {}
        if (r === "comum") pool.push(n);
      }
      if (!pool.length) return excluir.includes(2) ? 3 : 2;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    function carregarPokemonInicial() {
      const salvo = Number(localStorage.getItem("pokemonInicial"));
      if (POKEMONS_POR_ID[salvo] && inventario.includes(salvo)) return salvo;
      return inventario.find((id) => POKEMONS_POR_ID[id]) || null;
    }

    function pegarVidaBase(numero) {
      return 100 + (pegarForcaBase(numero) * 2);
    }

    const VIDA_INIMIGO_MULT = 1.6;
    function calcularVidaInimigo(numero, level) { return Math.round(calcularVidaMaxima(numero, level) * VIDA_INIMIGO_MULT); }

    function calcularVidaMaxima(numero, level) {
      return pegarVidaBase(numero) + ((level - 1) * 25);
    }

    let MOEDAS_NIVEL_100 = 15000, MOEDAS_NIVEL_200 = 25000;
    function pisoMoedasPorNivel(nivel) {
      nivel = Number(nivel) || 0;
      return nivel >= 200 ? MOEDAS_NIVEL_200 : nivel >= 100 ? MOEDAS_NIVEL_100 : 0;
    }

    function calcularForcaNivel(numero, level) {
      return (pegarForcaBase(numero) + ((level - 1) * 15) + Number(pokemonStats[numero]?.forcaBonus || 0)) * (ehShiny(numero) ? SHINY_FORCA : 1);
    }

    function danoDoInimigo(level) {
      const maximo = (25 + (level - 1) * 15 + (window.inimigoBonusForca ? window.inimigoBonusForca() : 0)) * (ehShiny(enemyId) ? SHINY_FORCA : 1);
      return 1 + Math.floor(Math.random() * maximo);
    }

    function sortearEnergia(level) {
      const minimo = 50 + (level - 1) * 50;
      const maximo = 100 + (level - 1) * 50;
      return minimo + Math.floor(Math.random() * (maximo - minimo + 1));
    }

    function prepararVida() {
      playerEvasion = Math.min(ESQUIVA_MAX, Number(evasaoPokemon[playerId] || 0));
      const xpSalvo = pokemonStats[playerId]?.xp;
      playerXp = Number(xpSalvo ?? 0);
      const emEquipe = typeof teamMode !== "undefined" && teamMode;
      const margemNivel = emEquipe ? 40 : Math.min(20, 4 + Math.floor(playerLevel / 2)); // começo suave: nível 1 enfrenta até +4, chega em +20 no nível 32
      const limitar = (n) => emEquipe ? n : Math.min(NIVEL_MAXIMO, n);
      const nivelMinimo = limitar(playerLevel + 1);
      let nivelMaximo = limitar(playerLevel + margemNivel);
      if (typeof honraBaixa === "function" && honraBaixa()) nivelMaximo = limitar(Math.max(nivelMaximo, playerLevel + HONRA_NIVEIS_EXTRA));
      enemyLevel = nivelMinimo + Math.floor(Math.random() * (nivelMaximo - nivelMinimo + 1));
      enemyMaxHealth = calcularVidaInimigo(enemyId, enemyLevel);
      enemyHealth = enemyMaxHealth;
      const salvo = pokemonStats[playerId];
      playerHealthBonus = salvo ? Number(salvo.healthBonus || 0) : 0;
      playerMaxHealth = calcularVidaMaxima(playerId, playerLevel) + playerHealthBonus;
      playerHealth = salvo && Number.isFinite(Number(salvo.health))
        ? Math.min(Number(salvo.health), playerMaxHealth)
        : playerMaxHealth;
      playerMaxEnergy = salvo && Number.isFinite(Number(salvo.maxEnergy))
        ? Number(salvo.maxEnergy)
        : energiaDoNivel(playerLevel);
      playerEnergy = salvo && Number.isFinite(Number(salvo.energy))
        ? Math.min(Number(salvo.energy), playerMaxEnergy)
        : playerMaxEnergy;
      enemyMaxEnergy = sortearEnergia(enemyLevel);
      enemyEnergy = enemyMaxEnergy;
    }

    function atualizarVida() {
      document.getElementById("enemyInfo").innerHTML = `Pokémon de ${typeof regiaoDoInimigo === "function" ? regiaoDoInimigo(enemyId) : "?"} - Nível ${enemyLevel}` + ((document.querySelector(".game")?.classList.contains("multiplayer-active") || (typeof teamMode !== "undefined" && teamMode)) ? "" : ` · ${htmlRaridade(enemyId)}`) + (typeof iconesEfeitos === "function" ? iconesEfeitos("enemy") : "");
      document.getElementById("playerInfo").textContent = `Seu Pokémon - Nível ${playerLevel}` + (typeof iconesEfeitos === "function" ? iconesEfeitos("player") : "");
      document.querySelectorAll("#enemyHealthText").forEach((elemento) => elemento.textContent = `Vida: ${enemyHealth}/${enemyMaxHealth}`);
      document.querySelectorAll("#playerHealthText").forEach((elemento) => elemento.textContent = `Vida: ${playerHealth}/${playerMaxHealth}`);
      { const pn = document.getElementById("panelPlayerName"), pid = (document.querySelector(".game")?.classList.contains("multiplayer-active") && window.mpMonAtual?.()?.k) || playerId;
        pn.innerHTML = pegarPokemon(pid).replace(/-/g, " ") + htmlGenero(pid);
        if (generoDe(pid) === null) carregarGenero(pid).then(() => { if (playerId === pid && !(typeof duo !== "undefined" && duo)) pn.innerHTML = pegarPokemon(pid).replace(/-/g, " ") + htmlGenero(pid); }); }
      document.getElementById("panelPlayerHealthSummary").textContent = `Vida: ${playerHealth}/${playerMaxHealth}`;
      document.querySelector(".player-summary").style.setProperty("--vida-percent", `${playerHealth / playerMaxHealth * 100}%`);
      document.getElementById("panelPlayerHealth").textContent = `Vida: ${playerHealth}/${playerMaxHealth}`;
      document.getElementById("panelPlayerHealthBar").style.width = `${playerHealth / playerMaxHealth * 100}%`;
      document.getElementById("panelPlayerLevel").textContent = `LEVEL ${playerLevel}`;
      document.getElementById("panelPlayerEnergy").textContent = `ENERGIA: ${playerEnergy}/${playerMaxEnergy}`;
      document.getElementById("panelPlayerEnergyBar").style.width = `${playerMaxEnergy > 0 ? (playerEnergy / playerMaxEnergy) * 100 : 0}%`;
      const atualizarTiposPainel = () => {
        document.getElementById("panelPlayerTypes").innerHTML = htmlTiposPokemon(playerId);
      };
      atualizarTiposPainel();
      carregarTiposPokemon(playerId).then(atualizarTiposPainel);
      document.querySelectorAll("#enemyHealthBar").forEach((barra) => barra.style.width = `${enemyHealth / enemyMaxHealth * 100}%`);
      document.querySelectorAll("#playerHealthBar").forEach((barra) => barra.style.width = `${playerHealth / playerMaxHealth * 100}%`);
      { const pct = enemyMaxHealth ? enemyHealth / enemyMaxHealth : 0; const b = document.getElementById("enemyHealthBar"); if (b) b.style.background = pct > 0.5 ? "#2ecc71" : pct > 0.2 ? "#f1c40f" : "#e74c3c"; }
      document.getElementById("enemyEnergyBar").style.width = `${enemyEnergy / enemyMaxEnergy * 100}%`;
      document.getElementById("playerEnergyBar").style.width = `${playerEnergy / playerMaxEnergy * 100}%`;
      document.getElementById("enemyEnergyText").textContent = `Energia: ${enemyEnergy}/${enemyMaxEnergy}`;
      document.getElementById("playerEnergyText").textContent = `Energia: ${playerEnergy}/${playerMaxEnergy}`;
      const emMultiplayer = document.querySelector(".game")?.classList.contains("multiplayer-active");
      const xpAtual = Number(pokemonStats[playerId]?.xp ?? playerXp ?? 0);
      if (!emMultiplayer) pokemonStats[playerId] = { manual: pokemonStats[playerId]?.manual, sorte: pokemonStats[playerId]?.sorte, health: playerHealth, maxHealth: playerMaxHealth, healthBonus: playerHealthBonus, forcaBonus: Number(pokemonStats[playerId]?.forcaBonus || 0), energiaBonus: Number(pokemonStats[playerId]?.energiaBonus || 0), energy: playerEnergy, maxEnergy: playerMaxEnergy, level: playerLevel, xp: xpAtual };
      if (!emMultiplayer) localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
      const ataquePesado = document.getElementById("attackButton2");
      if (ataquePesado && !emMultiplayer) {
        const disponivel = playerEnergy >= custoEnergiaSlot2() && cooldownSlot(playerId, 0) <= 0 && playerHealth > 0 && enemyHealth > 0;
        ataquePesado.classList.toggle("heavy-ready", disponivel);
        ataquePesado.classList.toggle("heavy-unready", !disponivel);
      }
      if (typeof atualizarBotaoSlot2 === "function") atualizarBotaoSlot2();
      if (typeof atualizarHudEquipe === "function") atualizarHudEquipe();
    }

    function atualizarXp() {
      document.getElementById("playerXpBar").style.width = `${playerXp / playerMaxXp * 100}%`;
      document.getElementById("playerXpText").textContent = `XP: ${playerXp}/${playerMaxXp}`;
      document.getElementById("panelPlayerXp").textContent = `XP: ${playerXp}/${playerMaxXp}`;
      document.getElementById("panelPlayerXpBar").style.width = `${playerXp / playerMaxXp * 100}%`;
      document.getElementById("panelPlayerEnergy").textContent = `ENERGIA: ${playerEnergy}/${playerMaxEnergy}`;
      document.getElementById("panelPlayerEnergyBar").style.width = `${playerEnergy / playerMaxEnergy * 100}%`;
      if (typeof atualizarHudEquipe === "function") atualizarHudEquipe();
    }

    function ganharXp() {
      const xpGanho = Math.max(35, Math.round(5 * (enemyLevel - playerLevel + 1) * bonusEvento("xp"))) * (window.buffMult ? window.buffMult("xp") : 1); // poção de XP ativa (15 min)
      playerXp += xpGanho;
      while (playerXp >= 100 && playerLevel < NIVEL_MAXIMO) {
        playerXp -= 100;
        playerLevel = Math.min(NIVEL_MAXIMO, playerLevel + 1);
        playerStrength += 15;
        darPontosNivel(playerId, playerLevel);
        playerMaxHealth = calcularVidaMaxima(playerId, playerLevel) + playerHealthBonus;
        playerHealth = playerMaxHealth;
        playerMaxEnergy += energiaGanhaAoSubir(playerMaxEnergy, pokemonStats[playerId]?.energiaBonus, 1);
        playerEnergy = playerMaxEnergy;
      }
      playerXp = Math.min(playerXp, playerMaxXp);
      pokemonStats[playerId] = pokemonStats[playerId] || {};
      pokemonStats[playerId].xp = playerXp;
      pokemonStats[playerId].level = playerLevel;
      localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
      atualizarXp();
      return xpGanho;
    }


const CHAVE_ENERGIA_BAIXA_DESDE = "pokemonEnergiaBaixaDesde";
setInterval(() => {
  if (!Number.isFinite(playerEnergy) || !Number.isFinite(playerMaxEnergy)) return;
  if (document.querySelector(".game")?.classList.contains("multiplayer-active")) return;
  if (playerEnergy < playerMaxEnergy) {
    playerEnergy = Math.min(playerMaxEnergy, playerEnergy + 1);
    atualizarVida();
  }
}, 2000);

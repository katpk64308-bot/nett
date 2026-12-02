    playerId = carregarPokemonInicial();
    if (!playerId) {
      playerId = sortearPokemonInicial();
      inventario.push(playerId);
      if (typeof habilidadeInicial === "function") habilidadeInicial(playerId);
    }
    while (inventario.length < 3) {
      const idInicial = sortearPokemonInicial(inventario);
      if (inventario.includes(idInicial)) break;
      inventario.push(idInicial);
      if (typeof habilidadeInicial === "function") habilidadeInicial(idInicial);
      pokemonStats[idInicial] = pokemonStats[idInicial] || {
        health: calcularVidaMaxima(idInicial, 1),
        maxHealth: calcularVidaMaxima(idInicial, 1),
        energy: ENERGIA_INICIAL,
        maxEnergy: ENERGIA_INICIAL,
        level: 1
      };
    }
    if (typeof garantirAdaptarArceus === "function") garantirAdaptarArceus();
    playerLevel = Number(pokemonStats[playerId]?.level || pokemonLevels[playerId] || 1);
    playerStrength = calcularForcaNivel(playerId, playerLevel);
    if (pokemonStats[playerId]?.xp == null) {
      const xpLegado = localStorage.getItem("playerXp");
      pokemonStats[playerId] = pokemonStats[playerId] || {};
      pokemonStats[playerId].xp = xpLegado === null ? 0 : Number(xpLegado);
    }
    localStorage.removeItem("playerXp");
    if (localStorage.getItem("pokemonPoints") === null) {
      if (pontosLegado > 0) pokemonPoints[playerId] = pontosLegado;
      salvarPontos();
    }
    localStorage.removeItem("playerUpgradePoints");
    localStorage.setItem("pokemonInicial", playerId);
    localStorage.setItem("inventarioPokemon", JSON.stringify(inventario));
    prepararVida();
    atualizarInventario();
    atualizarVida();
    atualizarXp();
    mostrarPokemon(playerId, "player");
    mostrarPokemon(enemyId, "enemy");

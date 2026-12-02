document.getElementById("closeDetails").addEventListener("click", () => document.getElementById("pokemonDetails").classList.remove("open"));

    document.getElementById("equipButton").addEventListener("click", () => {
      if (!pokemonSelecionado) return;
      if (attacking) { document.getElementById("statusText").textContent = "Você só pode trocar de Pokémon na sua vez!"; return; }
      const dadosSelecionados = pokemonStats[pokemonSelecionado];
      if ((pokemonSelecionado === playerId && playerHealth <= 0) || (dadosSelecionados && dadosSelecionados.health <= 0)) {
        document.getElementById("statusText").textContent = "Esse Pokémon está derrotado e não pode ser usado.";
        return;
      }
      if (tempoRecuperacao(pokemonSelecionado) > 0) {
        document.getElementById("statusText").textContent = "Esse Pokémon ainda está se recuperando.";
        return;
      }
      playerId = pokemonSelecionado;
      localStorage.setItem("pokemonInicial", playerId);
      playerLevel = Number(pokemonStats[playerId]?.level || pokemonLevels[playerId] || 1);
      playerXp = Number(pokemonStats[playerId]?.xp || 0);
      playerStrength = calcularForcaNivel(playerId, playerLevel);
      const estadoInimigo = { enemyLevel, enemyHealth, enemyMaxHealth, enemyEnergy, enemyMaxEnergy };
      prepararVida();
      ({ enemyLevel, enemyHealth, enemyMaxHealth, enemyEnergy, enemyMaxEnergy } = estadoInimigo);
      atualizarVida();
      mostrarPokemon(playerId, "player");
      document.getElementById("pokemonDetails").classList.remove("open");
      document.getElementById("statusText").textContent = `${pegarPokemon(playerId)} foi equipado!`;
    });

    let pokemonVendaPendente = null;

    function calcularValorVenda(id) {
      const level = Number(pokemonStats[id]?.level || pokemonLevels[id] || 1);
      const precoCompra = Math.max(50, Math.max(5, Math.ceil(especieDe(id) / 10)) * 10 * level);
      return Math.max(15, precoCompra - 35);
    }

    function fecharConfirmacaoVenda() {
      const modal = document.getElementById("sellConfirm");
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      pokemonVendaPendente = null;
    }

    function abrirConfirmacaoVenda() {
      if (inventario.length <= 2) {
        document.getElementById("statusText").textContent = "Você precisa ter mais de 2 Pokémon para vender um.";
        return;
      }
      if (!pokemonSelecionado || pokemonSelecionado === playerId) {
        document.getElementById("statusText").textContent = "Você não pode vender o Pokémon equipado.";
        return;
      }

      if (typeof ehFavorito === "function" && ehFavorito(pokemonSelecionado)) {
        document.getElementById("statusText").textContent = "Esse Pokémon é um favorito. Tire dos favoritos antes de vender.";
        return;
      }
      pokemonVendaPendente = pokemonSelecionado;
      const valorVenda = calcularValorVenda(pokemonVendaPendente);
      const nome = pegarPokemon(pokemonVendaPendente).replace(/-/g, " ");
      document.getElementById("sellConfirmText").textContent =
        `Tem certeza que deseja vender ${nome}? Você vai ganhar ${fmtNum(valorVenda)} moedas.`;
      const modal = document.getElementById("sellConfirm");
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
    }

    function concluirVendaPokemon() {
      const id = pokemonVendaPendente;
      if (inventario.length <= 2) {
        fecharConfirmacaoVenda();
        document.getElementById("statusText").textContent = "Você precisa ter mais de 2 Pokémon para vender um.";
        return;
      }
      if (!id || id === playerId || !inventario.includes(id)) {
        fecharConfirmacaoVenda();
        document.getElementById("statusText").textContent = "Essa venda não pode ser concluída.";
        return;
      }

      const valorVenda = calcularValorVenda(id);
      const indice = inventario.indexOf(id);
      if (indice < 0) { fecharConfirmacaoVenda(); return; }
      inventario.splice(indice, 1);
      if (typeof registrarVenda === "function") registrarVenda(id);
      delete pokemonStats[id];
      delete pokemonLevels[id];
      if (typeof limparRGB === "function") limparRGB(id);
      moedas += valorVenda;
      salvarInventario();
      localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
      localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
      atualizarInventario();
      document.getElementById("pokemonDetails").classList.remove("open");
      fecharConfirmacaoVenda();
      document.getElementById("statusText").textContent = `Pokémon vendido por ${fmtNum(valorVenda)} moedas!`;
    }

    document.getElementById("confirmSellButton").addEventListener("click", concluirVendaPokemon);
    document.getElementById("favoriteButton").addEventListener("click", () => {
      if (!pokemonSelecionado) return;
      alternarFavorito(pokemonSelecionado);
      atualizarBotaoFavorito(pokemonSelecionado);
    });
    document.getElementById("cancelSellButton").addEventListener("click", fecharConfirmacaoVenda);

    document.getElementById("sellButton").addEventListener("click", () => {
      abrirConfirmacaoVenda();
      return;
      if (!pokemonSelecionado || pokemonSelecionado === playerId) {
        document.getElementById("statusText").textContent = "Você não pode vender o Pokémon equipado.";
        return;
      }
      const level = Number(pokemonStats[pokemonSelecionado]?.level || pokemonLevels[pokemonSelecionado] || 1);
      const precoCompra = Math.max(50, Math.max(5, Math.ceil(pokemonSelecionado / 10)) * 10 * level);
      const valorVenda = Math.max(15, precoCompra - 35);
      const indice = inventario.indexOf(pokemonSelecionado);
      if (indice >= 0) inventario.splice(indice, 1);
      delete pokemonStats[pokemonSelecionado];
      delete pokemonLevels[pokemonSelecionado];
      if (typeof limparRGB === "function") limparRGB(pokemonSelecionado);
      moedas += valorVenda;
      salvarInventario();
      localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
      localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
      atualizarInventario();
      document.getElementById("pokemonDetails").classList.remove("open");
      document.getElementById("statusText").textContent = `Pokémon vendido por ${fmtNum(valorVenda)} moedas!`;
    });

    document.getElementById("inventoryButton").addEventListener("click", () => {
      if (teamMode) return;
      document.querySelector(".inventory").classList.toggle("open");
    });

    document.getElementById("attackButton3").addEventListener("click", () => {
      if (teamMode || document.querySelector(".game").classList.contains("multiplayer-active")) return;
      document.querySelector(".inventory").classList.toggle("open");
    });

    document.getElementById("menuButton").addEventListener("click", () => document.getElementById("mainMenu").classList.add("open"));
    const LIMITE_POKEBOLA = { pokebola1: 100, pokebola2: 80, pokebola3: 50 };
    const PRECO_BASE_POKEBOLA = { pokebola1: 50, pokebola2: 250, pokebola3: 20000 };
    const NOME_POKEBOLA = { pokebola1: "Pokébola simples", pokebola2: "Pokébola", pokebola3: "Super Pokébola" };
    const POKEBOLA_DEGRAU_NIVEL = 50;
    const POKEBOLA_AUMENTO_POR_DEGRAU = 1;
    const PRECO_MAX_SUPER_POKEBOLA = 600000;
    const POKEBOLA_MULT_MAX = PRECO_MAX_SUPER_POKEBOLA / PRECO_BASE_POKEBOLA.pokebola3;

    function nivelTop10Jogador() {
      const niveis = inventario.map((id) => Number(nivelDoPokemon(id)) || 1).sort((a, b) => b - a).slice(0, 10);
      return niveis.length < 10 ? 0 : niveis[9];
    }
    function multiplicadorPrecoPokebola() {
      return Math.min(POKEBOLA_MULT_MAX, 1 + Math.floor(nivelTop10Jogador() / POKEBOLA_DEGRAU_NIVEL) * POKEBOLA_AUMENTO_POR_DEGRAU);
    }
    function precoPokebola(tipo) { return PRECO_BASE_POKEBOLA[tipo] * multiplicadorPrecoPokebola(); }
    function espacoPokebola(tipo) { return Math.max(0, LIMITE_POKEBOLA[tipo] - Number(itens[tipo] || 0)); }
    function limitarPokebolas() {
      let mudou = false;
      Object.keys(LIMITE_POKEBOLA).forEach((k) => {
        const n = Math.max(0, Math.floor(Number(itens[k]) || 0));
        const v = Math.min(n, LIMITE_POKEBOLA[k]);
        if (itens[k] !== v) { itens[k] = v; mudou = true; }
      });
      return mudou;
    }
    if (limitarPokebolas()) localStorage.setItem("itensJogador", JSON.stringify(itens));
    function avisoLimitePokebola(tipo, quantidade) {
      if (!LIMITE_POKEBOLA[tipo] || espacoPokebola(tipo) >= quantidade) return null;
      const atual = Number(itens[tipo] || 0);
      return atual >= LIMITE_POKEBOLA[tipo]
        ? `Limite de ${NOME_POKEBOLA[tipo]} atingido (${atual}/${LIMITE_POKEBOLA[tipo]}).`
        : `Limite de ${NOME_POKEBOLA[tipo]}: você tem ${atual}/${LIMITE_POKEBOLA[tipo]} e o pacote traz ${quantidade}. Use algumas antes de comprar mais.`;
    }

    function gerarLoja() {
      const numeroAtualizacao = Number(localStorage.getItem("lojaAtualizacoes") || 0) + 1;
      localStorage.setItem("lojaAtualizacoes", String(numeroAtualizacao));

      const LOJA_QTD_POKEMON = 10, LOJA_QTD_ITENS = 5, LOJA_QTD_HABILIDADES = 0;
      const pokemonsLoja = [];
      const idsUsados = new Set();
      while (idsUsados.size < LOJA_QTD_POKEMON) idsUsados.add(sortearPorRaridade(PESO_RARIDADE_LOJA));
      const melhores = inventario.map((id) => Number(nivelDoPokemon(id)) || 1).sort((x, y) => y - x).slice(0, 10);
      const mediaTop10 = melhores.length ? melhores.reduce((t, n) => t + n, 0) / melhores.length : 1;
      const nivelMinLoja = Math.min(NIVEL_MAXIMO, Math.max(1, Math.floor(mediaTop10 * 0.8)));
      const nivelMaxLoja = Math.min(NIVEL_MAXIMO, Math.max(10, Math.ceil(mediaTop10 * 1.2)));
      idsUsados.forEach((id) => {
        const level = nivelMinLoja + Math.floor(Math.random() * (nivelMaxLoja - nivelMinLoja + 1));
        const forcaBase = Math.max(5, Math.ceil(id / 10));
        pokemonsLoja.push({ tipo: "pokemon", id, level, preco: Math.round(forcaBase * 10 * level * RARIDADES[raridadePokemon(id)].preco), ...(diamantesPokemonLoja(id) ? { diamantes: diamantesPokemonLoja(id) } : {}) });
      });
      const candidatosItens = [
        { tipo: "pocaoCura1", nome: "Poção de cura nível 1", preco: 25, peso: 0.6 },
        { tipo: "pocaoEnergia", nome: "Poção de energia (15%)", preco: 40, peso: 0.8 },
        { tipo: "xpPocao1", nome: "Poção de XP nível 1", preco: 50, peso: 0.6 },
        { tipo: "xpPocao2", nome: "Poção de XP nível 2", preco: 100, peso: 1.5 },
        { tipo: "pocaoDinheiro1", nome: "Poção de dinheiro nível 1 (2x moedas, 15 min)", preco: 75, peso: 1 },
        { tipo: "pocaoDinheiro2", nome: "Poção de dinheiro nível 2 (4x moedas, 15 min)", preco: 150, peso: 1.5 },
        { tipo: "pocaoDinheiro3", nome: "Poção de dinheiro nível 3 (6x moedas, 15 min)", preco: 225, peso: 2 },
        { tipo: "pocaoEspinho", nome: "Poção de espinhos (3 turnos)", preco: 120, peso: 0.8 }
      ];
      const sorteados = [];
      while (sorteados.length < LOJA_QTD_ITENS && candidatosItens.length) {
        let r = Math.random() * candidatosItens.reduce((t, c) => t + c.peso, 0);
        let i = candidatosItens.findIndex((c) => (r -= c.peso) < 0);
        if (i < 0) i = candidatosItens.length - 1;
        sorteados.push(candidatosItens.splice(i, 1)[0]);
      }
      const fixos = [
        { tipo: "pokebola1", nome: "🔴 Pokébola simples", preco: PRECO_BASE_POKEBOLA.pokebola1 },
        { tipo: "pokebola2", nome: "🟠 Pokébola", preco: PRECO_BASE_POKEBOLA.pokebola2 },
        { tipo: "pokebola3", nome: "🔵 Super Pokébola", preco: PRECO_BASE_POKEBOLA.pokebola3 },
        { tipo: "caixaL1", nome: "📦 Caixa pokL1 (raro ou menor)", preco: PRECO_CAIXA_L1 },
        { tipo: "caixaL2", nome: "📦 Caixa pokL2 (lendário e mítico)", preco: PRECO_CAIXA_L2 }
      ];
      const habsLoja = [];
      let anteriores = [];
      try { anteriores = JSON.parse(localStorage.getItem("lojaHabsAnteriores") || "[]"); } catch (_) {}
      const listaHabs = HABILIDADES_LOJA.filter((k) => !anteriores.includes(k));
      while (habsLoja.length < LOJA_QTD_HABILIDADES) {
        const k = sortearHabilidade(listaHabs);
        if (!habsLoja.some((x) => x.habilidade === k)) habsLoja.push({ tipo: "habilidade", habilidade: k, nome: HABILIDADES[k].nome, preco: precoHabilidade(k), moeda: "diamante" });
      }
      const raros = [];
      if (Math.random() < CHANCE_BALA_RARA) raros.push({ tipo: "balaRara", nome: "Bala Rara Suprema (+10 níveis)", preco: 250000, peso: 0 });
      if (Math.random() < CHANCE_PONTO) raros.push({ tipo: "pontoUp", nome: "🥏 Ponto (+1 ponto de UP)", preco: 400000, peso: 0 });
      CHAVES_ITENS_EVOLUCAO.filter(() => Math.random() < CHANCE_ITEM_EVOLUCAO_LOJA)
        .forEach((k) => raros.push({ tipo: k, nome: nomeItemEvolucao(k), preco: PRECO_ITEM_EVOLUCAO_LOJA, moeda: "diamante" }));
      const vagas = sorteados.map((_, i) => i).sort(() => Math.random() - 0.5);
      raros.slice(0, LOJA_QTD_ITENS).forEach((r, n) => { sorteados[vagas[n]] = r; });
      // MT não são mais vendidas: só caem ao derrotar Mega/Gmax ou ao completar uma Raid (ver mt.js)
      const produtos = [...pokemonsLoja, ...sorteados, ...habsLoja, ...fixos];
      localStorage.setItem("lojaHabsAnteriores", JSON.stringify(habsLoja.map((x) => x.habilidade)));
      localStorage.setItem("produtosLoja", JSON.stringify(produtos));
      localStorage.setItem("lojaAtualizada", Date.now());
      localStorage.setItem("lojaVersao", "18");
      return produtos;
    }

    function carregarLoja() {
      const salva = JSON.parse(localStorage.getItem("produtosLoja") || "null");
      const horario = Number(localStorage.getItem("lojaAtualizada") || 0);
      if (!Array.isArray(salva) || salva.length < 15 || localStorage.getItem("lojaVersao") !== "18" || horario > Date.now() + 60000 || Date.now() - horario >= DURACAO_LOJA_MS) return gerarLoja();
      return salva;
    }

    let intervaloAtualizacaoLoja = null;

    function atualizarRelogioLoja() {
      const elemento = document.getElementById("shopRefreshTimer");
      if (!elemento) return;
      const duracao = DURACAO_LOJA_MS;
      const horario = Number(localStorage.getItem("lojaAtualizada") || 0);
      const restante = Math.max(0, duracao - (Date.now() - horario));
      const minutos = Math.floor(restante / 60000);
      const segundos = Math.floor((restante % 60000) / 1000).toString().padStart(2, "0");
      elemento.textContent = restante > 0 ? `Atualiza em ${minutos}:${segundos}` : "Atualizando loja...";
      if (restante <= 0 && document.getElementById("shop").classList.contains("open")) mostrarLoja();
    }

    let compraPendente = null;
    let confirmandoCompra = false;
    const shopConfirm = document.createElement("section");
    shopConfirm.className = "shop-confirm";
    shopConfirm.innerHTML = `<div class="shop-confirm-box"><h2>CONFIRMAR COMPRA</h2><p id="shopConfirmText"></p><div><button id="shopConfirmYes" type="button">COMPRAR</button><button id="shopConfirmNo" type="button">CANCELAR</button></div></div>`;
    document.body.appendChild(shopConfirm);
    document.getElementById("shopConfirmNo").onclick = () => { compraPendente = null; shopConfirm.classList.remove("open"); };
    document.getElementById("shopConfirmYes").onclick = () => {
      if (!compraPendente) return;
      const botao = compraPendente;
      compraPendente = null;
      shopConfirm.classList.remove("open");
      confirmandoCompra = true;
      botao.click();
      confirmandoCompra = false;
    };

    const TABELA_CAIXAS = {
      caixaL1: [[30, { raridade: "comum" }], [21, { raridade: "incomum" }], [6, { raridade: "raro" }],
        [10, { item: "pocaoCura1" }], [10, { item: "xpPocao1" }], [6, { item: "xpPocao2" }], [6, { item: "pocaoDinheiro1" }],
        [5, { item: "pocaoEspinho" }], [4, { item: "pocaoDinheiro2" }], [2, { item: "pocaoDinheiro3" }]],
      caixaL2: [[65, { raridade: "lendario" }], [10, { raridade: "mitico" }], [5, { item: "amuletoEvolucao" }],
        [12, { item: "pocaoDinheiro3" }], [8, { item: "pocaoCura5" }]]
    };
    const NOMES_ITENS_CAIXA = { pocaoEnergia: "Poção de energia", resetStatus: "🔄 Cristal de Reset", pocaoCura1: "Poção de cura nível 1", pocaoCura5: "Poção de cura nível 5", xpPocao1: "Poção de XP nível 1", xpPocao2: "Poção de XP nível 2",
      pocaoDinheiro1: "Poção de dinheiro nível 1", pocaoDinheiro2: "Poção de dinheiro nível 2", pocaoDinheiro3: "Poção de dinheiro nível 3",
      pocaoEspinho: "Poção de espinho", amuletoEvolucao: "Amuleto de evolução", balaRara: "Bala Rara Suprema", pontoUp: "🥏 Ponto", pocaoCura2: "Poção de cura nível 2", pocaoCura3: "Poção de cura nível 3", pocaoCura4: "Poção de cura nível 4", xpPocao3: "Poção de XP nível 3", forca3Turnos: "Poção de força", defesa3Turnos: "Poção de defesa", diamante: "💠 Diamante", pokebola1: "Pokébola simples", pokebola2: "Pokébola", pokebola3: "Super Pokébola" };
    const caixaResultado = document.createElement("section");
    caixaResultado.className = "shop-confirm";
    caixaResultado.innerHTML = `<div class="shop-confirm-box"><h2 id="caixaResultadoTitulo">📦 CAIXA ABERTA</h2><p id="caixaResultadoTexto"></p><div><button id="caixaResultadoOk" type="button">OK</button></div></div>`;
    document.body.appendChild(caixaResultado);
    document.getElementById("caixaResultadoOk").onclick = () => caixaResultado.classList.remove("open");

    const ORDEM_RARIDADE_CAIXA = ["mitico", "lendario", "raro", "incomum", "comum"];
    function nivelBaseCaixa(raridade) {
      for (let i = ORDEM_RARIDADE_CAIXA.indexOf(raridade); i >= 0 && i < ORDEM_RARIDADE_CAIXA.length; i++) {
        const niveis = inventario.filter((id) => raridadePokemon(id) === ORDEM_RARIDADE_CAIXA[i])
          .map((id) => Number(nivelDoPokemon(id)) || 1).sort((a, b) => b - a).slice(0, 15);
        if (niveis.length) return niveis.reduce((t, n) => t + n, 0) / niveis.length;
      }
      return 1;
    }
    function sortearNivelCaixa(raridade) {
      const base = nivelBaseCaixa(raridade);
      const minimo = Math.min(NIVEL_MAXIMO, Math.max(1, Math.floor(base * 0.8)));
      const maximo = Math.min(NIVEL_MAXIMO, Math.max(minimo, Math.ceil(base * 1.2)));
      return minimo + Math.floor(Math.random() * (maximo - minimo + 1));
    }
    function entregarPokemonCaixa(raridade, evitarRepetido) {
      let id = sortearPorRaridade({ [raridade]: 1 });
      if (evitarRepetido) for (let t = 0; t < 200 && copiasDe(id) >= MAX_COPIAS; t++) id = sortearPorRaridade({ [raridade]: 1 });
      if (copiasDe(id) >= MAX_COPIAS) return `Veio ${pegarPokemon(id)} (${RARIDADES[raridade].nome}), mas você já tem ${MAX_COPIAS} desse Pokémon. Você não ganhou nada!`;
      const chave = chaveLivreParaCopia(id);
      const level = sortearNivelCaixa(raridade);
      const vida = calcularVidaMaxima(chave, level);
      const energia = energiaDoNivel(level);
      inventario.push(chave);
      if (typeof habilidadeInicial === "function") habilidadeInicial(chave);
      pokemonLevels[chave] = level;
      pokemonStats[chave] = { health: vida, maxHealth: vida, energy: energia, maxEnergy: energia, level, xp: 0 };
      localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
      localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
      return `${pegarPokemon(id).replace(/-/g, " ")} (${RARIDADES[raridade].nome}) - Nível ${level}!` + (copiasDe(id) > 1 ? " (2ª cópia)" : "");
    }

    function mostrarResultadoCaixa(titulo, texto) {
      document.getElementById("caixaResultadoTitulo").textContent = titulo;
      document.getElementById("caixaResultadoTexto").textContent = texto;
      caixaResultado.classList.add("open");
    }

    function abrirCaixa(tipo) {
      const tabela = TABELA_CAIXAS[tipo] || (typeof tabelaCaixaAdmin === "function" ? tabelaCaixaAdmin(tipo) : null);
      if (!tabela || !tabela.length) { mostrarResultadoCaixa("📦 CAIXA", "Esta caixa não está mais disponível."); return "Esta caixa não está mais disponível."; }
      const qtd = String(tipo).startsWith("caixaAdmin_") && typeof quantidadeCaixaAdmin === "function" ? quantidadeCaixaAdmin(tipo) : 1;
      const linhas = [];
      for (let i = 0; i < qtd; i++) {
        let r = Math.random() * 100;
        const premio = (tabela.find(([peso]) => (r -= peso) < 0) || tabela[tabela.length - 1])[1];
        const vezes = Math.max(1, Math.floor(Number(premio.qtd)) || 1);
        if (premio.raridade) {
          for (let v = 0; v < vezes; v++) {
            const res = entregarPokemonCaixa(premio.raridade, false);
            linhas.push(res.startsWith("Veio ") ? res : `Você ganhou ${res}`);
          }
        } else {
          let chaveBase = premio.item;
          for (let v = 0; v < vezes; v++) {
            let chave = chaveBase;
            if (chave === "pedraAleatoria") chave = CHAVES_PEDRAS[Math.floor(Math.random() * CHAVES_PEDRAS.length)];
            const nomeItem = NOMES_ITENS_CAIXA[chave] || (PEDRAS[chave] ? PEDRAS[chave].icone + " " + PEDRAS[chave].nome : chave);
            if (LIMITE_POKEBOLA[chave] && espacoPokebola(chave) < 1) {
              linhas.push(`Veio ${nomeItem}, mas você já está no limite (${LIMITE_POKEBOLA[chave]}). Não ganhou nada!`);
            } else {
              itens[chave] = (itens[chave] || 0) + 1;
              linhas.push(`Você ganhou: ${nomeItem}!`);
            }
          }
        }
      }
      // junta linhas iguais: "Você ganhou: Ponto! (x8)"
      const contagem = new Map();
      linhas.forEach((l) => contagem.set(l, (contagem.get(l) || 0) + 1));
      const linhasFinal = [...contagem].map(([l, n]) => (n > 1 ? `${l} (x${n})` : l));
      let texto = linhasFinal.join("\n");
      if (tipo === "caixaL2" && Math.random() < CHANCE_PEDRA_CAIXA) {
        const k = CHAVES_PEDRAS[Math.floor(Math.random() * CHAVES_PEDRAS.length)];
        itens[k] = (itens[k] || 0) + 1;
        texto += `\nBônus: ${PEDRAS[k].icone} ${PEDRAS[k].nome}!`;
      }
      mostrarResultadoCaixa("📦 CAIXA ABERTA", texto);
      if (typeof window.registrarCaixaAberta === "function") window.registrarCaixaAberta();
      return texto;
    }

    const POCOES_CAIXA_DIAMANTE = ["pocaoCura1", "pocaoCura5", "xpPocao1", "xpPocao2", "pocaoDinheiro1", "pocaoDinheiro2", "pocaoDinheiro3", "pocaoEspinho"];
    function abrirCaixaDiamante() {
      const linhas = ["⭐ Lendários / Míticos:"];
      for (let i = 0; i < 3; i++) {
        const raridade = Math.random() < 0.85 ? "lendario" : "mitico";
        linhas.push("• " + entregarPokemonCaixa(raridade, true));
      }
      linhas.push("", "🔵 Comuns a raros:");
      for (let i = 0; i < 4; i++) {
        const x = Math.random() * 80;
        const raridade = x < 30 ? "comum" : x < 58 ? "incomum" : "raro";
        linhas.push("• " + entregarPokemonCaixa(raridade, true));
      }
      linhas.push("", "🧪 Poções:");
      for (let i = 0; i < 5; i++) {
        const item = POCOES_CAIXA_DIAMANTE[Math.floor(Math.random() * POCOES_CAIXA_DIAMANTE.length)];
        itens[item] = (itens[item] || 0) + 1;
        linhas.push("• " + NOMES_ITENS_CAIXA[item]);
      }
      const texto = linhas.join("\n");
      mostrarResultadoCaixa("📦 CAIXA DIAMANTE", texto);
      if (typeof window.registrarCaixaAberta === "function") window.registrarCaixaAberta();
      return texto;
    }

    function qtdPacotePokebola(tipo) { return tipo === "pokebola3" ? 5 : /^pokebola/.test(tipo) ? 10 : 1; }
    function nomeProdutoLoja(produto) {
      const q = qtdPacotePokebola(produto.tipo);
      return q > 1 ? `${produto.nome} (x${q})` : produto.nome;
    }

    const INFO_ITENS_LOJA = {
      pocaoCura1: { i: "🧪", c: "#ff6b8b", d: "Recupera 20% da vida" },
      pocaoEnergia: { i: "⚡", c: "#facc15", d: "Recupera 15% da energia" },
      xpPocao1: { i: "⭐", c: "#7dff9a", d: "2x XP por 15 min" },
      xpPocao2: { i: "⭐", c: "#5eead4", d: "3x XP por 15 min" },
      pocaoDinheiro1: { i: "💰", c: "#ffd54a", d: "2x moedas por 15 min" },
      pocaoDinheiro2: { i: "💰", c: "#ffbf3a", d: "4x moedas por 15 min" },
      pocaoDinheiro3: { i: "💰", c: "#ff9f1a", d: "6x moedas por 15 min" },
      pocaoEspinho: { i: "🌵", c: "#62ed9a", d: "Devolve dano por 3 turnos" },
      amuletoEvolucao: { i: "🔮", c: "#c084fc", d: "Evolui um Pokémon · só no modo solo", tag: "RARO" },
      balaRara: { i: "🍬", c: "#ff5fd2", d: "+10 níveis, sem pontos de UP · só no modo solo", tag: "ULTRA RARO" },
      pontoUp: { i: "🥏", c: "#35d0ff", d: "+1 ponto de UP, não sobe o nível · só no modo solo", tag: "ULTRA RARO" },
      pokebola1: { i: "🔴", c: "#ff5a5a", d: "Captura se vida < 15% ou energia < 25%" },
      pokebola2: { i: "🟠", c: "#ff9f43", d: "Captura se vida < 20% ou energia < 35%" },
      pokebola3: { i: "⚫", c: "#000000", d: "Captura se vida < 40% ou energia < 40%" },
      caixaL1: { i: "📦", c: "#a1887f", d: "Pokémon até raro + itens" },
      caixaL2: { i: "🎁", c: "#ffca28", d: "Pokémon lendário ou mítico" }
    };

    if (window.mtInfoLoja) Object.assign(INFO_ITENS_LOJA, window.mtInfoLoja());
    CHAVES_PEDRAS.forEach((k) => { INFO_ITENS_LOJA[k] = { i: PEDRAS[k].icone, c: PEDRAS[k].cor, d: "Evolui Pokémon compatíveis · só no modo solo", tag: "PEDRA" }; });

    function mostrarLoja() {
      const precoAtual = (p) => p.tipo === "caixaL1" ? { ...p, preco: PRECO_CAIXA_L1 } : p.tipo === "caixaL2" ? { ...p, preco: PRECO_CAIXA_L2 } : p.tipo === "habilidade" ? { ...p, preco: precoHabilidade(p.habilidade) } : (CHAVES_ITENS_EVOLUCAO.includes(p.tipo) && p.moeda === "diamante") ? { ...p, preco: PRECO_ITEM_EVOLUCAO_LOJA } : (p.tipo === "pokemon" && !p.gratis) ? { ...p, diamantes: diamantesPokemonLoja(p.id) } : (window.precoEscalado ? window.precoEscalado(p) : p);
      const produtos = carregarLoja().map(precoAtual).map((p) => p.gratis || p.moeda === "diamante" ? p : { ...p, preco: precoComHonra(LIMITE_POKEBOLA[p.tipo] ? precoPokebola(p.tipo) : p.preco) });
      (window.ADMIN_CAIXAS || []).forEach((c) => produtos.push({ tipo: "caixaAdmin_" + c.id, nome: "📦 " + c.nome, preco: Number(c.preco) || 0, moeda: c.moeda === "diamantes" ? "diamante" : undefined, admin: true, evento: c.evento || "", ...(c.moeda === "diamantes" ? {} : { preco: precoComHonra(Number(c.preco) || 0) }) }));
      document.getElementById("shopCoins").textContent = `Moedas: ${fmtNum(moedas)}`;
      document.getElementById("shopDiamonds").textContent = `💠 Diamantes: ${fmtNum(itens.diamante || 0)}`;
      atualizarRelogioLoja();
      if (!intervaloAtualizacaoLoja) intervaloAtualizacaoLoja = setInterval(atualizarRelogioLoja, 1000);
      const cardLoja = (produto, indice) => {
        const semSaldo = !produto.gratis && (produto.moeda === "diamante" ? (itens.diamante || 0) < produto.preco : (moedas < produto.preco || (produto.diamantes && (itens.diamante || 0) < produto.diamantes)));
        const cls = semSaldo ? " no-funds" : "";
        const nome = produto.tipo === "pokemon" ? `${pegarPokemon(produto.id)} - Nível ${produto.level}` : nomeProdutoLoja(produto);
        if (produto.tipo === "pokemon") {
          return `<button class="shop-product pokemon-shop-product${cls}" data-index="${indice}" style="--rar:${corRaridade(produto.id)}">
            <img src="${spriteGif(produto.id)}" alt="${pegarPokemon(produto.id)}">
            <span>${nome}</span><span>${htmlRaridade(produto.id)}</span>
            <strong>${produto.gratis ? "GRÁTIS" : `${fmtNum(produto.preco)} moedas${produto.diamantes ? `<span class="preco-diam">+ ${fmtNum(produto.diamantes)} 💠</span>` : ""}`}</strong>
          </button>`;
        }
        if (produto.tipo === "habilidade") {
          const hb = HABILIDADES[produto.habilidade];
          return `<button class="shop-product item-shop-product skill-shop-product${cls}" data-index="${indice}" style="--r:#b388ff"><i class="shop-icon">✨</i><span class="shop-name">${hb.nome}</span><small>${htmlPerigo(produto.habilidade, HABILIDADES_LOJA)}</small><small>${hb.desc}</small><strong class="gem-price">${fmtNum(produto.preco)} 💠 diamantes</strong></button>`;
        }
        const meta = INFO_ITENS_LOJA[produto.tipo] || { i: "🎁", c: "#79d9ff", d: "" };
        const nomeLimpo = nome.replace(/^[^\p{L}\p{N}]+/u, "");
        return `<button class="shop-product item-shop-product${meta.tag ? " special-item" : ""}${["balaRara", "pontoUp"].includes(produto.tipo) ? " ultra-item" : ""}${produto.evento ? " event-item" : ""}${cls}" data-index="${indice}" style="--r:${meta.c}">${meta.tag ? `<em class="shop-ribbon">${meta.tag}</em>` : ""}<i class="shop-icon">${meta.i}</i><span class="shop-name">${nomeLimpo}</span>${meta.d ? `<small>${meta.d}</small>` : ""}${LIMITE_POKEBOLA[produto.tipo] ? `<small>Você tem ${fmtNum(itens[produto.tipo] || 0)}/${LIMITE_POKEBOLA[produto.tipo]}${multiplicadorPrecoPokebola() > 1 ? ` · preço +${(multiplicadorPrecoPokebola() - 1) * 100}%` : ""}</small>` : ""}<strong${produto.moeda === "diamante" ? ' class="gem-price"' : ""}>${produto.moeda === "diamante" ? `${fmtNum(produto.preco)} 💠 diamantes` : `${fmtNum(produto.preco)} moedas`}</strong></button>`;
      };
      const idsEvento = [...new Set(produtos.filter((p) => p.evento).map((p) => p.evento))];
      const gruposEvento = idsEvento.map((id) => {
        const info = typeof window.infoEventoAdmin === "function" ? window.infoEventoAdmin(id) : { nome: id, fim: "" };
        const fim = info.fim ? info.fim.split("-").reverse().join("/") : "";
        return [`🎁 ${info.nome}${fim ? ` <small>até ${fim}</small>` : ""}`, (p) => p.evento === id, "shop-event"];
      });
      const grupos = [
        ...gruposEvento,
        ["🐾 Pokémon", (p) => !p.evento && p.tipo === "pokemon"],
        ["🔮 Evolução", (p) => CHAVES_ITENS_EVOLUCAO.includes(p.tipo)],
        ["🎒 Itens", (p) => !p.evento && p.tipo !== "pokemon" && p.tipo !== "habilidade" && !CHAVES_ITENS_EVOLUCAO.includes(p.tipo) && !/^(pokebola|caixa)/.test(p.tipo)],
        ["✨ Habilidades", (p) => p.tipo === "habilidade"],
        ["📦 Pokébolas e caixas", (p) => !p.evento && /^(pokebola|caixa)/.test(p.tipo)]
      ];
      document.getElementById("shopList").innerHTML = grupos.map(([titulo, filtro, extra]) => {
        const cards = produtos.map((p, i) => filtro(p) ? cardLoja(p, i) : "").join("");
        return cards ? `<h3 class="shop-section${extra ? " " + extra : ""}">${titulo}</h3>${cards}` : "";
      }).join("");
      document.querySelectorAll(".shop-product").forEach((botao) => botao.addEventListener("click", () => {
        const produto = produtos[Number(botao.dataset.index)];
        const avisoLimite = avisoLimitePokebola(produto.tipo, qtdPacotePokebola(produto.tipo));
        if (avisoLimite) {
          document.getElementById("statusText").textContent = avisoLimite;
          mostrarResultadoCaixa("🎯 LIMITE DE POKÉBOLAS", avisoLimite);
          return;
        }
        if (!confirmandoCompra) {
          const nomeCompra = produto.tipo === "pokemon" ? pegarPokemon(produto.id) : produto.tipo === "habilidade" ? `a habilidade ${produto.nome}` : nomeProdutoLoja(produto);
          document.getElementById("shopConfirmText").textContent = produto.moeda === "diamante" ? `Deseja comprar ${nomeCompra} por ${fmtNum(produto.preco)} 💠 diamantes?` : produto.gratis
            ? `Deseja resgatar ${nomeCompra} de graça?`
            : `Deseja comprar ${nomeCompra} por ${fmtNum(produto.preco)} moedas${produto.diamantes ? ` + ${fmtNum(produto.diamantes)} 💠 diamantes` : ""}?`;
          compraPendente = botao;
          shopConfirm.classList.add("open");
          return;
        }
        if (produto.tipo === "habilidade") {
          if ((itens.diamante || 0) < produto.preco) {
            document.getElementById("statusText").textContent = `Diamantes insuficientes: precisa de ${fmtNum(produto.preco)} 💠 (você tem ${fmtNum(itens.diamante || 0)}).`;
            return;
          }
          itens.diamante -= produto.preco;
          guardarHabilidade(produto.habilidade);
          salvarInventario();
          window.missaoRegistrar?.("compra");
          atualizarInventario();
          document.getElementById("statusText").textContent = `Habilidade ${produto.nome} comprada! Abra HABILIDADES de um Pokémon para ensiná-la.`;
          mostrarLoja();
          return;
        }
        if (produto.moeda === "diamante") {
          if (produto.admin) {
            if ((itens.diamante || 0) < produto.preco) { document.getElementById("statusText").textContent = `Diamantes insuficientes: precisa de ${fmtNum(produto.preco)} 💠 (você tem ${fmtNum(itens.diamante || 0)}).`; return; }
            itens.diamante -= produto.preco;
            const textoAdmin = abrirCaixa(produto.tipo);
            window.missaoRegistrar?.("compra");
            salvarInventario(); localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels)); localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats)); atualizarInventario();
            document.getElementById("statusText").textContent = textoAdmin; mostrarLoja(); return;
          }
          if ((itens.diamante || 0) < produto.preco) {
            document.getElementById("statusText").textContent = `Diamantes insuficientes: precisa de ${fmtNum(produto.preco)} 💠 (você tem ${fmtNum(itens.diamante || 0)}).`;
            return;
          }
          itens.diamante -= produto.preco;
          itens[produto.tipo] = (itens[produto.tipo] || 0) + 1;
          salvarInventario();
          window.missaoRegistrar?.("compra");
          atualizarInventario();
          document.getElementById("statusText").textContent = `${produto.nome} foi adicionado aos itens!`;
          mostrarLoja();
          return;
        }
        if (moedas < produto.preco) {
          document.getElementById("statusText").textContent = "Moedas insuficientes para essa compra.";
          return;
        }
        if (produto.tipo === "pokemon" && inventario.includes(produto.id)) {
          document.getElementById("statusText").textContent = "Você já possui esse Pokémon.";
          return;
        }
        if (produto.diamantes && (itens.diamante || 0) < produto.diamantes) {
          document.getElementById("statusText").textContent = `Diamantes insuficientes: o ${pegarPokemon(produto.id)} também custa ${fmtNum(produto.diamantes)} 💠 (você tem ${fmtNum(itens.diamante || 0)}).`;
          return;
        }
        if (produto.diamantes) itens.diamante -= produto.diamantes;
        moedas -= produto.preco;
        let textoCaixa = null;
        if (produto.tipo === "pokemon" && !inventario.includes(produto.id)) {
          inventario.push(produto.id);
          if (typeof habilidadeInicial === "function") habilidadeInicial(produto.id);
          pokemonLevels[produto.id] = produto.level;
          {
          const vidaCompra = calcularVidaMaxima(produto.id, produto.level);
          const energiaCompra = energiaDoNivel(produto.level);
          pokemonStats[produto.id] = { health: vidaCompra, maxHealth: vidaCompra, energy: energiaCompra, maxEnergy: energiaCompra, level: produto.level, xp: 0 };
        }
        } else if (produto.tipo.startsWith("caixa")) textoCaixa = abrirCaixa(produto.tipo);
        else if (produto.tipo.startsWith("pocao")) itens[produto.tipo] = (itens[produto.tipo] || 0) + 1;
        else itens[produto.tipo] = (itens[produto.tipo] || 0) + qtdPacotePokebola(produto.tipo);
        salvarInventario();
        window.missaoRegistrar?.("compra");
        localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
        localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
        atualizarInventario();
        document.getElementById("statusText").textContent = textoCaixa ? textoCaixa : produto.tipo === "pokemon"
          ? `${pegarPokemon(produto.id)} foi adicionado ao inventário!`
          : `${nomeProdutoLoja(produto)} foi adicionado aos itens!`;
        mostrarLoja();
      }));
    }

    const CUSTO_ATUALIZAR_LOJA = 15, CUSTO_CAIXA_DIAMANTE = 35;
    function ligarBotaoDiamante(idBotao, textoConfirmar, custo, acao) {
      document.getElementById(idBotao).addEventListener("click", function () {
        if (!confirmandoCompra) {
          document.getElementById("shopConfirmText").textContent = textoConfirmar;
          compraPendente = this;
          shopConfirm.classList.add("open");
          return;
        }
        if ((itens.diamante || 0) < custo) {
          mostrarResultadoCaixa("💠 DIAMANTES INSUFICIENTES", `Você precisa de ${fmtNum(custo)} diamantes (tem ${fmtNum(itens.diamante || 0)}).\nInimigos 15 níveis acima de você dropam diamantes.`);
          return;
        }
        itens.diamante -= custo;
        acao();
        salvarInventario();
        atualizarInventario();
        mostrarLoja();
      });
    }
    ligarBotaoDiamante("shopRefreshButton", `Usar ${fmtNum(CUSTO_ATUALIZAR_LOJA)} 💠 para atualizar a loja agora (o tempo também reinicia)?`, CUSTO_ATUALIZAR_LOJA, () => { gerarLoja(); });
    ligarBotaoDiamante("shopDiamondBox", `Comprar a Caixa Diamante por ${fmtNum(CUSTO_CAIXA_DIAMANTE)} 💠? (3 lendários/míticos + 4 comuns a raros + 5 poções)`, CUSTO_CAIXA_DIAMANTE, () => { abrirCaixaDiamante(); });

    document.getElementById("menuShop").addEventListener("click", () => { document.getElementById("mainMenu").classList.remove("open"); mostrarLoja(); document.getElementById("shop").classList.add("open"); });
    document.getElementById("closeShop").addEventListener("click", () => { document.getElementById("shop").classList.remove("open"); document.getElementById("mainMenu").classList.add("open"); });
    document.getElementById("menuItems").addEventListener("click", () => {
      if (document.querySelector(".game").classList.contains("multiplayer-active")) return;
      document.getElementById("mainMenu").classList.remove("open");
      const INFO_ITENS = {
        pocaoCura1: { icone: "🧪", nome: "Poção de cura nível 1", desc: "Recupera 20% da vida", cat: "cura" },
        pocaoEnergia: { icone: "⚡", nome: "Poção de energia", desc: "Recupera 15% da energia", cat: "cura" },
        pocaoCura2: { icone: "🧪", nome: "Poção de cura nível 2", desc: "Recupera 40% da vida", cat: "cura" },
        pocaoCura3: { icone: "🧪", nome: "Poção de cura nível 3", desc: "Recupera 60% da vida", cat: "cura" },
        pocaoCura4: { icone: "🧪", nome: "Poção de cura nível 4", desc: "Recupera 80% da vida", cat: "cura" },
        pocaoCura5: { icone: "🧪", nome: "Poção de cura nível 5", desc: "Recupera 100% da vida", cat: "cura" },
        forca3Turnos: { icone: "💪", nome: "Poção de força", desc: "+50% de dano por 3 ataques", cat: "batalha" },
        defesa3Turnos: { icone: "🛡️", nome: "Poção de defesa", desc: "-50% de dano por 3 golpes", cat: "batalha" },
        pocaoEspinho: { icone: "🌵", nome: "Poção de espinho", desc: "Devolve dano por 3 turnos", cat: "batalha" },
        xpPocao1: { icone: "⭐", nome: "Poção de XP nível 1", desc: "2x XP por 15 min", cat: "xp" },
        xpPocao2: { icone: "⭐", nome: "Poção de XP nível 2", desc: "3x XP por 15 min", cat: "xp" },
        xpPocao3: { icone: "⭐", nome: "Poção de XP nível 3", desc: "4x XP por 15 min", cat: "xp" },
        pocaoDinheiro1: { icone: "💰", nome: "Poção de dinheiro nível 1", desc: "2x moedas por 15 min", cat: "moedas" },
        pocaoDinheiro2: { icone: "💰", nome: "Poção de dinheiro nível 2", desc: "4x moedas por 15 min", cat: "moedas" },
        pocaoDinheiro3: { icone: "💰", nome: "Poção de dinheiro nível 3", desc: "6x moedas por 15 min", cat: "moedas" },
        amuletoEvolucao: { icone: "🔮", nome: "Amuleto de evolução", desc: "Evolui Pokémon que não usam pedra", cat: "evolucao" },
        balaRara: { icone: "🍬", nome: "Bala Rara Suprema", desc: "+10 níveis, sem pontos de UP", cat: "especial" },
        pontoUp: { icone: "🥏", nome: "Ponto", desc: "+1 ponto de UP, sem subir o nível", cat: "especial" },
        resetStatus: { icone: "🔄", nome: "Cristal de Reset", desc: "Devolve todos os pontos gastos de 1 Pokémon · até 3x por semana por Pokémon", cat: "especial" },
        diamante: { icone: "💠", nome: "Diamante", desc: "Gasto na loja", cat: "especial" },
        pokebola1: { icone: "🔴", nome: "Pokébola simples", desc: "Captura inimigo com vida < 15% ou energia < 25%", cat: "pokebola" },
        pokebola2: { icone: "🟠", nome: "Pokébola", desc: "Captura inimigo com vida < 20% ou energia < 35%", cat: "pokebola" },
        pokebola3: { icone: "⚫", nome: "Super Pokébola", desc: "Captura se vida < 40% ou energia < 40%", cat: "pokebola" }
      };
      if (window.mtInfoItens) Object.assign(INFO_ITENS, window.mtInfoItens());
      CHAVES_PEDRAS.forEach((k) => { INFO_ITENS[k] = { icone: PEDRAS[k].icone, nome: PEDRAS[k].nome, desc: "Pedra evolutiva", cat: "evolucao" }; });
      const CATEGORIAS_ITENS = [
        ["cura", "🧪 Cura"], ["batalha", "⚔️ Batalha"], ["xp", "⭐ Experiência"], ["moedas", "💰 Moedas"],
        ["evolucao", "🔮 Evolução"], ["mt", "💿 MT"], ["especial", "✨ Especiais"], ["pokebola", "🎯 Pokébolas"], ["outros", "📦 Outros"]
      ];
      const ordemItens = Object.keys(INFO_ITENS);
      const listaItens = Object.entries(itens).filter(([nome, quantidade]) => nome !== "espinhosTurnos" && (Number(quantidade) > 0 || nome.startsWith("pokebola")));
      const porCategoria = {};
      listaItens.forEach(([nome, quantidade]) => {
        const info = INFO_ITENS[nome] || { icone: "📦", nome: nome, desc: "", cat: "outros" };
        (porCategoria[info.cat] = porCategoria[info.cat] || []).push({ nome, quantidade: Number(quantidade) || 0, info });
      });
      const cartaoItem = ({ nome, quantidade, info }) => `
        <button type="button" class="item-entry" data-item="${nome}" ${quantidade <= 0 ? "disabled" : ""}>
          <span class="item-ico">${info.icone}</span>
          <span class="item-info">
            <b class="item-name">${info.nome}${ITENS_SOLO_APENAS.includes(nome) ? ' <i class="item-tag">SOLO</i>' : ""}</b>
            ${info.desc ? `<small class="item-desc">${info.desc}${window.descBuffTempo ? window.descBuffTempo(nome) : ""}</small>` : ""}
          </span>
          <span class="item-qty">×${quantidade}${LIMITE_POKEBOLA[nome] ? `/${LIMITE_POKEBOLA[nome]}` : ""}</span>
        </button>`;
      document.getElementById("itemList").innerHTML = (listaItens.length
        ? CATEGORIAS_ITENS.filter(([cat]) => porCategoria[cat]).map(([cat, titulo]) => `
          <section class="item-group" data-cat="${cat}">
            <h3>${titulo}</h3>
            <div class="item-grid">${porCategoria[cat].sort((x, y) => ordemItens.indexOf(x.nome) - ordemItens.indexOf(y.nome)).map(cartaoItem).join("")}</div>
          </section>`).join("")
        : '<p class="empty-items">Você ainda não tem itens. Derrote Pokémon ou visite a loja!</p>');
      const diamantesEl = document.getElementById("itemDiamondCount");
      if (diamantesEl) diamantesEl.textContent = `Diamantes: ${fmtNum(itens.diamante || 0)}`;
      document.getElementById("coinCount").textContent = `Moedas: ${fmtNum(moedas)}`;
      document.getElementById("itemInventory").classList.add("open");
      document.querySelectorAll(".item-entry").forEach((botao) => botao.addEventListener("click", () => {
        if (botao.dataset.item === "diamante") {
          document.getElementById("statusText").textContent = "Diamantes são gastos na loja (atualizar a loja ou comprar a Caixa Diamante).";
          return;
        }
        if (botao.dataset.item.startsWith("pokebola")) {
          document.getElementById("statusText").textContent = "As Pokébolas são usadas ao tocar em Capturar.";
          return;
        }
        if (ITENS_SOLO_APENAS.includes(botao.dataset.item) && (teamMode || emMultiplayer())) {
          document.getElementById("statusText").textContent = "Esse item não pode ser usado no modo equipe nem no multiplayer.";
          return;
        }
        if (/^(xpPocao|pocaoDinheiro)/.test(botao.dataset.item)) {
          document.getElementById("itemInventory").classList.remove("open");
          window.ativarPocaoTempo(botao.dataset.item);
          return;
        }
        itemSelecionado = botao.dataset.item;
        atualizarInventario();
        document.getElementById("itemInventory").classList.remove("open");
        document.querySelector(".inventory").classList.add("open");
        document.getElementById("statusText").textContent = "Escolha um Pokémon para usar o item.";
      }));
    });
    document.getElementById("closeItemInventory").addEventListener("click", () => document.getElementById("itemInventory").classList.remove("open"));
    document.getElementById("closeMenu")?.addEventListener("click", () => document.getElementById("mainMenu").classList.remove("open"));
    document.getElementById("menuInventory").addEventListener("click", () => {
      if (teamMode) return;
      document.getElementById("mainMenu").classList.remove("open");
      document.querySelector(".inventory").classList.add("open");
    });
    document.getElementById("menuExit").addEventListener("click", () => { document.getElementById("mainMenu").classList.remove("open"); document.getElementById("exitMenu").classList.add("open"); });
    document.getElementById("exitMenu").querySelectorAll("button")[1].addEventListener("click", () => document.getElementById("exitMenu").classList.remove("open"));
    document.getElementById("exitMenu").classList.add("open");

    document.getElementById("closeInventoryButton").addEventListener("click", () => {
      document.querySelector(".inventory").classList.remove("open");
      cancelarItemSelecionado();
    });

    const POKEBOLAS = {
      pokebola1: { nome: "Pokébola simples", icone: "🔴", vida: 0.15, energia: 0.25, regra: "vida < 15% OU energia < 25%", ok: (v, e) => v < 0.15 || e < 0.25 },
      pokebola2: { nome: "Pokébola", icone: "🟠", vida: 0.20, energia: 0.35, regra: "vida < 20% OU energia < 35%", ok: (v, e) => v < 0.20 || e < 0.35 },
      pokebola3: { nome: "Super Pokébola", icone: "⚫", vida: 0.40, energia: 0.40, regra: "captura garantida até o limite de nível; acima dele, vida OU energia <= 40%", ok: (v, e) => v <= 1 || e <= 1 }
    };
    const ballModal = document.createElement("section");
    ballModal.className = "mp-modal";
    ballModal.innerHTML = `<div class="mp-box"><h2>CAPTURAR</h2><div id="ballContent"></div></div>`;
    document.body.appendChild(ballModal);
    // Captura agora é feita pelo painel Honra (honra.js): expõe as bolas, a contagem e o início da captura
    window.pokebolasDoJogador = () => Object.keys(POKEBOLAS).map((k) => ({ chave: k, nome: POKEBOLAS[k].nome, icone: POKEBOLAS[k].icone, regra: POKEBOLAS[k].regra, qtd: Number(itens[k] || 0) }));
    window.iniciarCapturaPokebola = (k) => iniciarCaptura(k);

    document.getElementById("captureButton").addEventListener("click", () => {
      if (attacking || enemyHealth <= 0) return;
      if (window.treinadorNormal?.semCaptura()) { document.getElementById("statusText").textContent = "Não dá para capturar o Pokémon de um treinador!"; return; }
      const status = document.getElementById("statusText");
      const box = ballModal.querySelector("#ballContent");
      const chaves = Object.keys(POKEBOLAS).filter((k) => Number(itens[k] || 0) > 0);
      if (!chaves.length) {
        status.textContent = "Você não tem Pokébolas! Compre na loja para capturar.";
        return;
      }
      box.innerHTML = `<p>Escolha a Pokébola:</p><div class="mp-choices">${chaves.map((k) => `<button type="button" class="mp-choice" data-ball="${k}"><span style="font-size:34px">${POKEBOLAS[k].icone}</span><span>${POKEBOLAS[k].nome}</span><small>${POKEBOLAS[k].regra}</small><small>x${itens[k]}</small></button>`).join("")}</div><button id="ballClose" type="button">CANCELAR</button>`;
      box.querySelectorAll("[data-ball]").forEach((b) => b.onclick = () => { ballModal.classList.remove("open"); iniciarCaptura(b.dataset.ball); });
      box.querySelector("#ballClose").onclick = () => ballModal.classList.remove("open");
      ballModal.classList.add("open");
    });

    const COR_POKEBOLA = { pokebola1: "#e53935", pokebola2: "#fb8c00", pokebola3: "#000000" };
    function removerBolaCaptura() {
      document.querySelectorAll(".capture-ball, .capture-flash").forEach((el) => el.remove());
      document.getElementById("enemySprite")?.classList.remove("captured", "capturing");
    }
    window.removerBolaCaptura = removerBolaCaptura;
    const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

    async function animarCapturaPokebola(chave) {
      const arena = document.querySelector(".arena");
      const enemy = document.getElementById("enemySprite"), player = document.getElementById("playerSprite");
      removerBolaCaptura();
      const A = arena.getBoundingClientRect(), E = enemy.getBoundingClientRect(), P = player.getBoundingClientRect();
      const size = Math.round(Math.max(24, Math.min(46, E.width * 0.3)));
      const ex = E.left - A.left + E.width / 2, ey = E.top - A.top + E.height / 2;
      const px = P.left - A.left + P.width * 0.7, py = P.top - A.top + P.height * 0.3;
      const gy = Math.max(ey, E.top - A.top + E.height - size / 2);
      const reduzir = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

      const ball = document.createElement("div");
      ball.className = "capture-ball flying";
      ball.style.cssText = `--ball:${COR_POKEBOLA[chave] || "#e53935"};width:${size}px;height:${size}px;left:${px - size / 2}px;top:${py - size / 2}px`;
      ball.innerHTML = '<div class="capture-ball-body"></div>';
      arena.appendChild(ball);
      const mover = (x, y) => { ball.style.left = `${x - size / 2}px`; ball.style.top = `${y - size / 2}px`; };

      const dx = ex - px, dy = ey - py, arco = Math.max(50, A.height * 0.22);
      const voo = ball.animate([
        { transform: "translate(0,0)", easing: "ease-out" },
        { transform: `translate(${dx / 2}px,${dy / 2 - arco}px)`, offset: 0.5, easing: "ease-in" },
        { transform: `translate(${dx}px,${dy}px)` }
      ], { duration: reduzir ? 200 : 700, fill: "forwards" });
      await voo.finished;
      mover(ex, ey); voo.cancel();
      ball.classList.remove("flying");

      const flash = document.createElement("div");
      flash.className = "capture-flash";
      flash.style.cssText = `left:${ex}px;top:${ey}px;width:${E.width}px;height:${E.height}px`;
      arena.appendChild(flash);
      enemy.classList.add("capturing");
      ball.classList.add("sucking");
      await esperar(reduzir ? 100 : 520);
      enemy.classList.remove("capturing");
      enemy.classList.add("captured");
      flash.remove();
      ball.classList.remove("sucking");

      const queda = gy - ey;
      const cair = ball.animate([
        { transform: "translateY(0)", easing: "ease-in" },
        { transform: `translateY(${queda}px)`, offset: 0.4, easing: "ease-out" },
        { transform: `translateY(${queda - 18}px)`, offset: 0.58, easing: "ease-in" },
        { transform: `translateY(${queda}px)`, offset: 0.74, easing: "ease-out" },
        { transform: `translateY(${queda - 6}px)`, offset: 0.86, easing: "ease-in" },
        { transform: `translateY(${queda}px)` }
      ], { duration: reduzir ? 100 : 850, fill: "forwards" });
      await cair.finished;
      mover(ex, gy); cair.cancel();

      ball.classList.add("landed");
    }

    let capturaToken = 0;
    async function iniciarCaptura(chave) {
      if (window.treinadorNormal?.semCaptura()) { document.getElementById("statusText").textContent = "Não dá para capturar o Pokémon de um treinador!"; return; }
      if (attacking || enemyHealth <= 0 || !(Number(itens[chave]) > 0)) return;
      if (window.megaInimigoAtivo) { document.getElementById("statusText").textContent = "⚡ Um Pokémon Mega selvagem NÃO pode ser capturado! A Pokébola não foi gasta."; return; }
      const superPokebola = chave === "pokebola3";
      const maiorNivelJogador = inventario.reduce((maior, id) => {
        const nivel = Number(nivelDoPokemon(id)) || 1;
        return Math.max(maior, nivel);
      }, 1);
      const limiteSuperPokebola = maiorNivelJogador + 40;
      const acimaDoLimite = Number(enemyLevel) > limiteSuperPokebola;
      const superPodeCapturarAcima = superPokebola &&
        (enemyHealth / enemyMaxHealth < 0.40 || enemyEnergy / enemyMaxEnergy < 0.40);
      if (acimaDoLimite && !superPodeCapturarAcima) {
        document.getElementById("statusText").textContent =
          `Este Pokémon está mais de 40 níveis acima do seu Pokémon de maior nível (LV ${maiorNivelJogador}). A Super Pokébola só captura se a vida OU a energia estiverem abaixo de 40%.`;
        return;
      }
      if (inventario.length < 3) {
        document.getElementById("statusText").textContent =
          `Você precisa ter pelo menos 3 Pokémon no inventário para capturar outro.`;
        return;
      }
      const bola = POKEBOLAS[chave];
      const percentualVida = Math.floor((enemyHealth / enemyMaxHealth) * 100);
      const percentualEnergia = Math.floor((enemyEnergy / enemyMaxEnergy) * 100);
      const superPodeCapturar = superPokebola && (!acimaDoLimite || superPodeCapturarAcima);
      if (!superPodeCapturar && !bola.ok(enemyHealth / enemyMaxHealth, enemyEnergy / enemyMaxEnergy)) {
        document.getElementById("statusText").textContent =
          `${bola.nome}: precisa de ${bola.regra}. Vida: ${percentualVida}%; energia: ${percentualEnergia}%. A Pokébola não foi gasta.`;
        return;
      }
      if (copiasDe(enemyId) >= MAX_COPIAS) {
        document.getElementById("statusText").textContent = `Você já possui ${MAX_COPIAS} desse Pokémon no inventário! A Pokébola não foi gasta.`;
        return;
      }
      attacking = true;
      const captureButton = document.getElementById("captureButton");
      captureButton.disabled = true;
      document.getElementById("statusText").textContent = "Você jogou a Pokébola...";
      try {
        await animarCapturaPokebola(chave);
      } catch (e) { console.error(e); }
      const chaveNova = chaveLivreParaCopia(enemyId);
      itens[chave]--;
      inventario.push(chaveNova);
      if (ehShiny(chaveNova)) definirMatiz(chaveNova, window.matizInimigo || sortearMatiz());   // o shiny capturado fica com a matiz que tinha
      if (ehShiny(chaveNova) && window.rgbInimigo && window.rgbInimigoId === enemyId && typeof definirRGB === "function") definirRGB(chaveNova);   // capturou um RGB do evento: ele continua RGB
      window.rgbInimigo = false; window.rgbInimigoId = null;
      window.__matizInimigoId = null;
      if (typeof habilidadeInicial === "function") habilidadeInicial(chaveNova, typeof habilidadeInimigo !== "undefined" ? habilidadeInimigo : null);
      if (typeof registrarCaptura === "function") registrarCaptura(enemyId);
      pokemonStats[chaveNova] = { health: enemyHealth, maxHealth: enemyMaxHealth, energy: Math.min(enemyEnergy, ENERGIA_MAX_NIVEL), maxEnergy: Math.min(enemyMaxEnergy, ENERGIA_MAX_NIVEL), level: enemyLevel };
      if (typeof inimigoAplicarCaptura === "function") inimigoAplicarCaptura(chaveNova);
      salvarInventario();
      localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
      atualizarInventario();
      enemyHealth = 0;
      atualizarVida();
      document.getElementById("statusText").textContent = (copiasDe(enemyId) > 1
        ? `${pegarPokemon(enemyId)} foi capturado! Você agora tem ${copiasDe(enemyId)} deles, cada um com seu nível e vida.`
        : `${pegarPokemon(enemyId)} foi capturado!`) + (typeof habilidadeEquipada === "function" && habilidadeEquipada(chaveNova) ? ` Habilidade: ${HABILIDADES[habilidadeEquipada(chaveNova)].nome}.` : "");
      captureButton.disabled = false;
      attacking = false;
      const meuToken = ++capturaToken;
      setTimeout(() => { if (meuToken === capturaToken && document.querySelector(".capture-ball")) document.getElementById("changeButton").click(); }, 5000);
    }


    const CHAVE_RECUPERACAO = "pokemonEmRecuperacao";
    function idsEmRecuperacao() { return JSON.parse(localStorage.getItem(CHAVE_RECUPERACAO) || "[]").map(Number); }
    function salvarIdsRecuperacao(ids) { localStorage.setItem(CHAVE_RECUPERACAO, JSON.stringify([...new Set(ids.map(Number))])); }
    function renderizarRecuperacao() {
      const ativos = idsEmRecuperacao();
      const fmt = id => {
        const st = pokemonStats[id] || {};
        const maxH = Number(st.maxHealth || calcularVidaMaxima(id, Number(st.level || 1)));
        const maxE = Number(st.maxEnergy || ENERGIA_INICIAL);
        const h = Number(st.health ?? maxH), e = Number(st.energy ?? maxE);
        return {maxH,maxE,h,e};
      };
      const disponiveis = inventario.filter(id => {
        if (ativos.includes(Number(id))) return false;
        const v = fmt(id);
        const emCampo = Number(id) === playerId;
        const vidaAtual = emCampo && Number.isFinite(playerHealth) ? playerHealth : v.h;
        const energiaAtual = emCampo && Number.isFinite(playerEnergy) ? playerEnergy : v.e;
        return vidaAtual < v.maxH || energiaAtual < v.maxE;
      });
      document.getElementById("recoverAvailable").innerHTML = disponiveis.map(id => {
        const v=fmt(id); const emCampo = Number(id) === playerId;
        return `<div class="recover-card"><img src="${spritePng(id)}"><span>${pegarPokemon(id)}<small>Vida ${v.h}/${v.maxH} · Energia ${v.e}/${v.maxE}</small></span><button data-recover-add="${id}" ${emCampo ? "disabled" : ""}>${emCampo ? "Em batalha" : "Recuperar"}</button></div>`;
      }).join("") || '<p>Todos os Pokémon estão com vida e energia cheias.</p>';
      document.getElementById("recoverActive").innerHTML = ativos.filter(id=>inventario.includes(id)).map(id => {
        const v=fmt(id); return `<div class="recover-card"><img src="${spritePng(id)}"><span>${pegarPokemon(id)}<small>Vida ${v.h}/${v.maxH} · Energia ${v.e}/${v.maxE}</small></span><button data-recover-remove="${id}">Retirar</button></div>`;
      }).join("") || '<p>Nenhum Pokémon em recuperação.</p>';
      document.querySelectorAll("[data-recover-add]").forEach(b=>b.onclick=()=>{const id=Number(b.dataset.recoverAdd); salvarIdsRecuperacao([...idsEmRecuperacao(),id]); renderizarRecuperacao(); atualizarInventario();});
      document.querySelectorAll("[data-recover-remove]").forEach(b=>b.onclick=()=>{salvarIdsRecuperacao(idsEmRecuperacao().filter(id=>id!==Number(b.dataset.recoverRemove))); renderizarRecuperacao(); atualizarInventario();});
    }
    document.getElementById("menuRecover").addEventListener("click",()=>{
      const jogo = document.querySelector(".game");
      const emMultiplayer = jogo?.classList.contains("multiplayer-active") || jogo?.classList.contains("multiplayer-waiting");
      if (teamMode || emMultiplayer) {
        document.getElementById("mainMenu").classList.remove("open");
        document.getElementById("statusText").textContent = "A aba Recuperar não pode ser usada no modo equipe ou no multiplayer.";
        return;
      }
      document.getElementById("mainMenu").classList.remove("open");document.getElementById("recoverMenu").classList.add("open");atualizarVida();renderizarRecuperacao();});
    document.getElementById("closeRecover").addEventListener("click",()=>document.getElementById("recoverMenu").classList.remove("open"));
    setInterval(()=>{
      const ativos=idsEmRecuperacao(); if(!ativos.length) return;
      let alterou=false;
      ativos.forEach(id=>{if(!inventario.includes(id))return;const st=pokemonStats[id]||(pokemonStats[id]={});const nivel=Number(st.level||pokemonLevels[id]||1);const maxH=Number(st.maxHealth||calcularVidaMaxima(id,nivel));const maxE=Number(st.maxEnergy||ENERGIA_INICIAL);st.maxHealth=maxH;st.maxEnergy=maxE;st.health=Math.min(maxH,Number(st.health??maxH)+Math.max(1,Math.ceil(maxH*0.05)));st.energy=Math.min(maxE,Number(st.energy??maxE)+Math.max(1,Math.ceil(maxE*0.05)));alterou=true;});
      if(alterou){localStorage.setItem("pokemonStats",JSON.stringify(pokemonStats));const completos=ativos.filter(id=>{const st=pokemonStats[id]||{};return Number(st.health)>=Number(st.maxHealth)&&Number(st.energy)>=Number(st.maxEnergy);});if(completos.length){salvarIdsRecuperacao(ativos.filter(id=>!completos.includes(id)));atualizarInventario();}if(document.getElementById("recoverMenu").classList.contains("open"))renderizarRecuperacao();}
    },5000);

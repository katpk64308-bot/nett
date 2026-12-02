    const buffsPokemon = {};
    function fatorForca() {
      const b = buffsPokemon[playerId];
      if (b && b.forca > 0) { b.forca--; return 1.5; }
      return 1;
    }
    function fatorDefesa() {
      const b = buffsPokemon[playerId];
      if (b && b.defesa > 0) { b.defesa--; return 0.5; }
      return 1;
    }

    function emEquipeSolo() {
      try { return teamMode && !document.querySelector(".game").classList.contains("multiplayer-active"); } catch (e) { return false; }
    }

    function emMultiplayer() {
      try { const c = document.querySelector(".game").classList; return c.contains("multiplayer-active") || c.contains("multiplayer-waiting"); } catch (e) { return false; }
    }
    const ITENS_SOLO_APENAS = [...CHAVES_ITENS_EVOLUCAO, "balaRara", "pontoUp", "resetStatus"];
    const BALA_RARA_NIVEIS = 10;
    const PONTO_UP_QTD = 1;

    function darXpPersistente(id, xpGanho) {
      const s = pokemonStats[id] = pokemonStats[id] || {};
      const antes = Number(s.level || pokemonLevels[id] || 1);
      let nivel = antes, xp = Number(s.xp || 0) + xpGanho;
      while (xp >= 100 && nivel < NIVEL_MAXIMO) { xp -= 100; nivel++; darPontosNivel(id, nivel); }
      xp = Math.min(xp, 100);
      if (nivel > antes) {
        const energiaAtual = Number(s.maxEnergy) > 0 ? Number(s.maxEnergy) : energiaDoNivel(antes);
        s.maxEnergy = energiaAtual + energiaGanhaAoSubir(energiaAtual, s.energiaBonus, nivel - antes);
        s.maxHealth = calcularVidaMaxima(id, nivel) + Number(s.healthBonus || 0);
      }
      s.level = nivel; s.xp = xp;
      pokemonLevels[id] = nivel;
      localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
      localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
      return nivel;
    }

    function darUmNivel(id) {
      const s = pokemonStats[id] = pokemonStats[id] || {};
      let level = Number(s.level || pokemonLevels[id] || 1);
      if (level >= NIVEL_MAXIMO) return level;
      const bonus = Number(s.healthBonus || 0);
      let maxEnergy = Number(s.maxEnergy) > 0 ? Number(s.maxEnergy) : energiaDoNivel(level);
      level++;
      darPontosNivel(id, level);
      maxEnergy += energiaGanhaAoSubir(maxEnergy, s.energiaBonus, 1);
      const maxHealth = calcularVidaMaxima(id, level) + bonus;
      Object.assign(s, { level, maxHealth, maxEnergy, healthBonus: bonus, health: maxHealth, energy: maxEnergy, xp: Number(s.xp || 0) });
      pokemonLevels[id] = level;
      return level;
    }

    const favoritos = new Set(JSON.parse(localStorage.getItem("pokemonFavoritos") || "[]").map(Number));
    function salvarFavoritos() { localStorage.setItem("pokemonFavoritos", JSON.stringify([...favoritos])); }
    function ehFavorito(id) { return favoritos.has(Number(id)); }
    function alternarFavorito(id) {
      id = Number(id);
      if (favoritos.has(id)) favoritos.delete(id); else favoritos.add(id);
      salvarFavoritos();
      atualizarInventario();
    }
    function atualizarBotaoFavorito(id) {
      const botao = document.getElementById("favoriteButton");
      if (!botao) return;
      const fav = ehFavorito(id);
      botao.textContent = fav ? "★ FAVORITO" : "☆ FAVORITAR";
      botao.classList.toggle("active", fav);
    }
    let pokemonVistos = (() => { try { const s = localStorage.getItem("pokemonVistos"); return s === null ? null : new Set(JSON.parse(s).map(Number)); } catch (_) { return null; } })();
    function salvarVistos() { try { localStorage.setItem("pokemonVistos", JSON.stringify([...pokemonVistos])); } catch (_) {} }
    function sincronizarVistos() {
      if (pokemonVistos === null) {
        if (!inventario.length) return;
        pokemonVistos = new Set(inventario.map(Number)); salvarVistos(); return;
      }
      let mudou = false;
      const _noInv = new Set(inventario.map(Number));
      [...pokemonVistos].forEach((k) => { if (!_noInv.has(k)) { pokemonVistos.delete(k); mudou = true; } });
      if (mudou) salvarVistos();
    }
    function ehNovo(id) { return pokemonVistos !== null && !pokemonVistos.has(Number(id)); }
    function marcarVisto(id) {
      id = Number(id);
      if (pokemonVistos === null || pokemonVistos.has(id)) return;
      pokemonVistos.add(id); salvarVistos();
    }
    function marcarTodosVistos() {
      if (pokemonVistos === null) return;
      let mudou = false;
      inventario.forEach((id) => { id = Number(id); if (!pokemonVistos.has(id)) { pokemonVistos.add(id); mudou = true; } });
      if (mudou) salvarVistos();
    }
    (function observarFechamentoInventario() {
      const painel = document.querySelector(".inventory");
      if (!painel) return;
      let estavaAberto = painel.classList.contains("open");
      new MutationObserver(() => {
        const aberto = painel.classList.contains("open");
        if (estavaAberto && !aberto) { marcarTodosVistos(); window.__invLimite = 0; }
        if (!estavaAberto && aberto && window.__inventarioSujo) { try { atualizarInventario(); } catch (_) {} }
        estavaAberto = aberto;
      }).observe(painel, { attributes: true, attributeFilter: ["class"] });
    })();
    function inventarioFavoritosPrimeiro() {
      return [...inventario.filter((id) => ehFavorito(id)), ...inventario.filter((id) => !ehFavorito(id))];
    }
    function ordenarInventario(lista) {
      // chaves calculadas 1x por Pokémon (antes eram recalculadas a cada comparação)
      const ordemRaridade = Object.keys(RARIDADES), k = new Map();
      lista.forEach((id) => { if (!k.has(id)) k.set(id, [ehFavorito(id) ? 1 : 0, ehNovo(id) ? 1 : 0, ordemRaridade.indexOf(raridadePokemon(id)), especieDe(id)]); });
      return [...lista].sort((a, b) => {
        const x = k.get(a), y = k.get(b);
        return (y[0] - x[0]) || (y[1] - x[1]) || (y[2] - x[2]) || (x[3] - y[3]) || (a - b);
      });
    }

    function nivelDoPokemon(id) {
      if (Number(id) === playerId && Number.isFinite(playerLevel)) return playerLevel;
      return Number(pokemonStats[id]?.level || pokemonLevels[id] || 1);
    }

    let tokenEvoluiveis = 0;
    async function destinoDoItemEvolucao(id, item) {
      return item === "amuletoEvolucao" ? await proximaEvolucao(id) : evolucaoPorPedra(id, item);
    }
    async function filtrarEvoluiveis(ids) {
      const meu = ++tokenEvoluiveis;
      const item = itemSelecionado;
      const lista = document.getElementById("inventoryList");
      lista.classList.add("evo-filtrando");
      lista.insertAdjacentHTML("afterbegin", '<p class="evo-aviso" id="evoAviso">🔮 Procurando Pokémon que podem evoluir…</p>');
      const resultados = await Promise.all(ids.map(async (id) => {
        try { let destino = await destinoDoItemEvolucao(id, item); if (destino && ehShiny(id)) destino = chaveShiny(destino); return Boolean(destino && POKEMONS_POR_ID[destino] && copiasDe(destino) < MAX_COPIAS); }
        catch (e) { return false; }
      }));
      if (meu !== tokenEvoluiveis || itemSelecionado !== item) return;
      let total = 0;
      ids.forEach((id, i) => {
        if (!resultados[i]) return;
        total++;
        lista.querySelector(`.inventory-pokemon[data-id="${id}"]`)?.classList.add("evo-ok");
      });
      const aviso = document.getElementById("evoAviso");
      const usando = item === "amuletoEvolucao" ? "" : ` com a ${nomeItemEvolucao(item)}`;
      if (aviso) aviso.textContent = total ? `🔮 Escolha o Pokémon que vai evoluir${usando} (${total} disponíve${total === 1 ? "l" : "is"})` : `🔮 Nenhum Pokémon pode evoluir${usando} agora.`;
    }
    function cancelarItemSelecionado() {
      if (!itemSelecionado) return;
      itemSelecionado = null;
      tokenEvoluiveis++;
      atualizarInventario();
    }

    const INV_PAGINA = 150;   // cards desenhados na hora / por lote em segundo plano
    window.__desenhoInventario = 0; window.__invTotalEsperado = 0;
    function atualizarInventario() {
      // Painel fechado: não monta 2000 cards à toa. Marca como "sujo" e redesenha quando abrir (ver observarFechamentoInventario).
      const _painelInv = document.querySelector(".inventory");
      if (_painelInv && !_painelInv.classList.contains("open") && !itemSelecionado) {
        window.__inventarioSujo = true;
        if (emEquipeSolo() && typeof atualizarHudEquipe === "function") atualizarHudEquipe();
        return "pulado";
      }
      window.__inventarioSujo = false;
      sincronizarVistos();
      const emRecuperacao = new Set(JSON.parse(localStorage.getItem("pokemonEmRecuperacao") || "[]").map(Number));
      let inventarioVisivel = ordenarInventario(inventario.filter((id) => !emRecuperacao.has(Number(id)) && (!emEquipeSolo() || teamMembers.includes(id))));
      document.getElementById("inventoryList").classList.remove("evo-filtrando");
      // cópias de cada espécie contadas 1x (copiasDe() varria o inventário inteiro para CADA card: lento com muitos Pokémon)
      const contagemCopias = new Map();
      inventario.forEach((x) => { const c = especieDe(x) + (ehShiny(x) ? "s" : "n"); contagemCopias.set(c, (contagemCopias.get(c) || 0) + 1); });
      const copiasRapido = (id) => contagemCopias.get(especieDe(id) + (ehShiny(id) ? "s" : "n")) || 0;
      const htmlCard = (id) => `
        <div class="inventory-pokemon${ehNovo(id) ? " novo-poke" : ""}${ehShiny(id) ? " shiny-card" : ""}" data-id="${id}" style="--rar:${corRaridade(id)}">
          ${ehNovo(id) ? '<i class="novo-dot" title="Novo"></i>' : ""}<img src="${spritePng(id)}" alt="${pegarPokemon(id)}" loading="lazy" decoding="async">
          <span>${ehFavorito(id) ? '<i class="fav-star">★</i>' : ""}#${String(especieDe(id)).padStart(3, "0")} ${ehRGB(id) ? "🌈 " : ""}${ehShiny(id) ? "✨ " : ""}${pegarPokemon(id).replace(/-/g, " ")}${copiasRapido(id) > 1 ? `<b class="inventory-copies">${ehCopia(id) ? "2/2" : "1/2"}</b>` : ""}<b class="inventory-level">LV ${nivelDoPokemon(id)}</b><small class="inventory-types" data-tid="${id}">${htmlTiposPokemon(id)}</small></span>
        </div>
      `;
      // Com milhares de Pokémon, desenhar tudo de uma vez trava a abertura do painel.
      // Os primeiros cards aparecem na hora e o resto entra em lotes, em segundo plano (cada nova atualização cancela o desenho antigo).
      // Para itens de evolução desenha tudo de uma vez, porque a checagem de quem pode evoluir marca os cards no DOM.
      // Filtro/ordem agora valem sobre os DADOS (filtro.js) e só a 1ª página vira DOM: com milhares de cards, qualquer toque/filtro travava o celular.
      const _lista = document.getElementById("inventoryList");
      ++window.__desenhoInventario; window.__invTotalEsperado = 0;
      const _evo = CHAVES_ITENS_EVOLUCAO.includes(itemSelecionado);   // item de evolução marca cards no DOM: precisa de todos
      const _totalGeral = inventarioVisivel.length;
      let _filtrados = inventarioVisivel;
      if (typeof window.__invFiltrar === "function") { try { _filtrados = window.__invFiltrar(inventarioVisivel); } catch (_) {} }
      inventarioVisivel = _filtrados;
      // MT em uso: só aparecem os Pokémon que realmente podem aprender o golpe (tipo, nível e que ainda não o conheçam)
      const _mt = typeof itemSelecionado === "string" && /^mt_/.test(itemSelecionado) && typeof mtPodeAprender === "function";
      if (_mt) { const _it = itemSelecionado; inventarioVisivel = inventarioVisivel.filter((id) => { try { return mtPodeAprender(id, _it).ok; } catch (_) { return true; } }); }
      const _limite = _evo ? Infinity : Math.max(INV_PAGINA, window.__invLimite || 0);
      const _mostrar = inventarioVisivel.slice(0, _limite);
      _lista.innerHTML = _mostrar.map(htmlCard).join("");
      if (_mt) _lista.insertAdjacentHTML("afterbegin", `<p class="evo-aviso">💿 ${inventarioVisivel.length ? `Escolha o Pokémon que vai aprender o golpe (${inventarioVisivel.length} disponíve${inventarioVisivel.length === 1 ? "l" : "is"})` : "Nenhum Pokémon pode aprender esta MT agora."}</p>`);
      window.__invInfo = { total: _totalGeral, filtrados: _filtrados.length, mostrados: _mostrar.length };
      let _resto = inventarioVisivel.slice(_mostrar.length);
      let _maisBtn = document.getElementById("invMaisBtn");
      if (!_maisBtn) {
        _maisBtn = document.createElement("button");
        _maisBtn.id = "invMaisBtn"; _maisBtn.type = "button"; _maisBtn.className = "filter-clear";
        _maisBtn.style.cssText = "display:block;margin:10px auto 16px;width:min(320px,90%)";
        _lista.insertAdjacentElement("afterend", _maisBtn);
      }
      const _rotuloMais = () => { _maisBtn.hidden = !_resto.length; _maisBtn.textContent = `MOSTRAR MAIS (${_resto.length} restantes)`; };
      _maisBtn.onclick = () => {
        const prox = _resto.slice(0, INV_PAGINA); _resto = _resto.slice(INV_PAGINA);
        window.__invLimite = _lista.children.length + prox.length;
        _lista.insertAdjacentHTML("beforeend", prox.map(htmlCard).join(""));
        _rotuloMais();
      };
      _rotuloMais();
      // só espécies sem tipo em cache vão buscar (normalmente nenhuma); ao chegar, atualiza os cards dessa espécie
      const _faltam = new Set();
      inventarioVisivel.forEach((id) => { if (!TIPOS_POKEMON[especieDe(id)]) _faltam.add(especieDe(id)); });
      if (_faltam.size) {
        // 1 varredura só no fim (antes: 1 varredura de TODOS os cards por espécie = espécies × cards), em fatias para não travar
        Promise.all([..._faltam].map((esp) => carregarTiposPokemon(esp))).then(() => {
          const els = [...document.querySelectorAll("#inventoryList .inventory-types[data-tid]")].filter((el) => _faltam.has(especieDe(el.dataset.tid)));
          let i = 0;
          const fatia = () => {
            for (const fim = Math.min(i + 150, els.length); i < fim; i++) els[i].innerHTML = htmlTiposPokemon(Number(els[i].dataset.tid));
            if (i < els.length) setTimeout(fatia, 30);
          };
          fatia();
        });
      }
      
      if (CHAVES_ITENS_EVOLUCAO.includes(itemSelecionado)) filtrarEvoluiveis(inventarioVisivel);
      if (emEquipeSolo() && typeof atualizarHudEquipe === "function") atualizarHudEquipe();
      const listaEl = document.getElementById("inventoryList");
      if (!listaEl._cliqueCards) {                    // 1 ouvinte só (antes: 1 por card, refeito a cada atualização)
        listaEl._cliqueCards = true;
        listaEl.addEventListener("click", (ev) => {
          const card = ev.target.closest && ev.target.closest(".inventory-pokemon");
          if (!card || !listaEl.contains(card)) return;
          if (itemSelecionado) {
            aplicarItem(Number(card.dataset.id));
            return;
          }
          pokemonSelecionado = Number(card.dataset.id);
          marcarVisto(pokemonSelecionado);
          card.classList.remove("novo-poke"); card.querySelector(".novo-dot")?.remove();
          abrirDetalhes(pokemonSelecionado);
          document.getElementById("detailsSprite").src = spriteGif(pokemonSelecionado);
          document.getElementById("detailsSprite").alt = pegarPokemon(pokemonSelecionado);
          atualizarNomeDetalhes();
          document.getElementById("pokemonDetails").classList.add("open");
        });
      }
    }

    const pokemonLevels = JSON.parse(localStorage.getItem("pokemonLevels") || "{}");
    const pokemonStats = JSON.parse(localStorage.getItem("pokemonStats") || "{}");
    if (!localStorage.getItem("energiaBase150")) {
      try {
        for (const k in pokemonStats) { const s = pokemonStats[k]; if (s && Number(s.maxEnergy) > 0) { s.maxEnergy = Number(s.maxEnergy) + 50; if (Number.isFinite(Number(s.energy))) s.energy = Number(s.energy) + 50; } }
        localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
      } catch (e) {}
      localStorage.setItem("energiaBase150", "1");
    }
    const pokemonCooldowns = JSON.parse(localStorage.getItem("pokemonCooldowns") || "{}");
    try {
      const copiasAntigas = JSON.parse(localStorage.getItem("copiasPokemon") || "null");
      if (copiasAntigas) {
        Object.keys(copiasAntigas).forEach((k) => {
          const base = Number(k), clone = base + COPIA_OFFSET;
          if (Number(copiasAntigas[k]) >= 2 && inventario.includes(base) && !inventario.includes(clone)) {
            inventario.push(clone);
            if (pokemonStats[base]) pokemonStats[clone] = { ...pokemonStats[base] };
            if (pokemonLevels[base] !== undefined) pokemonLevels[clone] = pokemonLevels[base];
          }
        });
        localStorage.removeItem("copiasPokemon");
        localStorage.setItem("inventarioPokemon", JSON.stringify(inventario));
        localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
        localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
      }
    } catch (_) {}
    const ultimaRecuperacao = Number(localStorage.getItem("ultimaRecuperacao") || Date.now());
    let pokemonSelecionado = null;

    function tempoRecuperacao(id) {
      if (pokemonCooldowns[id] !== undefined) {
        delete pokemonCooldowns[id];
        localStorage.setItem("pokemonCooldowns", JSON.stringify(pokemonCooldowns));
      }
      return 0;
    }

    function textoRecuperacao(id) {
      const dados = pokemonStats[id];
      const vida = id === playerId ? playerHealth : dados?.health;
      if (Number(vida) <= 0) return "Derrotado - use a aba Recuperar";
      return "Pronto para usar";
    }

    function iniciarRecuperacao(id) {
    }

    function curarInventario() {
      [playerId].forEach((id) => {
        if (pokemonStats[id]) {
          pokemonStats[id].health = pokemonStats[id].maxHealth;
          pokemonStats[id].energy = pokemonStats[id].maxEnergy;
          delete pokemonCooldowns[id];
        }
      });
      localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
      localStorage.setItem("pokemonCooldowns", JSON.stringify(pokemonCooldowns));
      localStorage.setItem("ultimaRecuperacao", Date.now());
      if (typeof playerMaxHealth === "number" && Number.isFinite(playerMaxHealth)) {
        playerHealth = playerMaxHealth;
        playerEnergy = playerMaxEnergy;
      }
    }

    function salvarInventario() {
      if (typeof garantirMatizes === "function") garantirMatizes(inventario);
      if (typeof limitarPokebolas === "function") limitarPokebolas();
      localStorage.setItem("inventarioPokemon", JSON.stringify([...new Set(inventario)]));
      localStorage.setItem("itensJogador", JSON.stringify(itens));
      localStorage.setItem("moedas", moedas);
    }

    const EVOLUCOES_AMULETO_PARTE_1 = {
      1: 2, 2: 3, 4: 5, 5: 6, 7: 8, 8: 9,
      10: 11, 11: 12, 13: 14, 14: 15, 16: 17,
      17: 18, 19: 20
    };

    const EVOLUCOES_AMULETO_PARTE_2 = {
      21: 22, 23: 24, 25: 26, 27: 28,
      29: 30, 30: 31, 32: 33, 33: 34,
      35: 36, 37: 38, 39: 40
    };

    const EVOLUCOES_AMULETO_PARTE_3 = {
      41: 42, 43: 44, 44: 45, 46: 47,
      48: 49, 50: 51, 52: 53, 54: 55,
      56: 57, 58: 59, 60: 61
    };

    function proximaEvolucaoLocal(id) {
      id = especieDe(id);
      return EVOLUCOES_AMULETO_PARTE_1[id] || EVOLUCOES_AMULETO_PARTE_2[id]
        || EVOLUCOES_AMULETO_PARTE_3[id] || null;
    }

    const evolucoesApiCache = {};

    const _evoPendentes = {};
    // Com milhares de Pokémon, o mesmo "espécie+gênero" era consultado centenas de vezes ao mesmo tempo na PokeAPI: agora divide a mesma consulta.
    async function proximaEvolucao(id) {
      try { await carregarGenero(id); } catch (_) {}
      const chave = especieDe(id) + ":" + ((typeof generoDe === "function" ? generoDe(id) : "") || "");
      if (_evoPendentes[chave]) return _evoPendentes[chave];
      return (_evoPendentes[chave] = _proximaEvolucaoReal(id).finally(() => { delete _evoPendentes[chave]; }));
    }
    async function _proximaEvolucaoReal(id) {
      const inst = id;
      id = especieDe(id);
      try { await carregarGenero(inst); } catch (_) {}
      const gen = (typeof generoDe === "function" ? generoDe(inst) : "") || "";
      const chaveCache = id + ":" + gen;
      if (evolucoesApiCache[chaveCache] !== undefined) return evolucoesApiCache[chaveCache];
      try {
        const especie = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}/`).then((resposta) => {
          if (!resposta.ok) throw new Error("espécie não encontrada");
          return resposta.json();
        });
        const cadeia = await fetch(especie.evolution_chain.url).then((resposta) => resposta.json());
        const idDe = (no) => Number(no.species.url.match(/\/pokemon-species\/(\d+)\//)?.[1]);
        const generoOk = (no) => !gen || !(no.evolution_details || []).length || no.evolution_details.some((d) => !d.gender || (d.gender === 1 ? "♀" : "♂") === gen);
        const localizar = (no) => {
          if (idDe(no) === id) return (no.evolves_to || []).filter(generoOk).map(idDe).filter(Boolean);
          for (const filho of no.evolves_to || []) { const r = localizar(filho); if (r) return r; }
          return null;
        };
        const doAmuleto = destinosDePedra(id);
        const destino = (localizar(cadeia.chain) || []).find((d) => !doAmuleto.includes(d)) || null;
        evolucoesApiCache[chaveCache] = destino;
        return destino;
      } catch (erro) {
        const local = proximaEvolucaoLocal(id);
        const destino = local && !destinosDePedra(id).includes(local) ? local : null;
        evolucoesApiCache[chaveCache] = destino;
        return destino;
      }
    }

    let evoluindoAgora = false;
    async function evoluirPokemon(id, item = "amuletoEvolucao") {
      if (evoluindoAgora) return false;
      evoluindoAgora = true;
      try { const r = await evoluirPokemonInterno(id, item); if (r && typeof registrarEvento === "function") registrarEvento("evolucoes"); return r; } finally { evoluindoAgora = false; if (!itemSelecionado) atualizarInventario(); }
    }

    async function evoluirPokemonInterno(id, item) {
      let destinoEsp = await destinoDoItemEvolucao(id, item);
      if (destinoEsp && ehShiny(id)) destinoEsp = chaveShiny(destinoEsp);
      if (!inventario.includes(id) || !(itens[item] > 0)) { itemSelecionado = null; return false; }
      if (destinoEsp && copiasDe(destinoEsp) >= MAX_COPIAS) {
        itemSelecionado = null;
        document.querySelector(".inventory").classList.remove("open");
        document.getElementById("statusText").textContent = `Você já possui ${MAX_COPIAS} ${pegarPokemon(destinoEsp)}. O item não foi gasto.`;
        return false;
      }
      if (!destinoEsp || !POKEMONS_POR_ID[destinoEsp]) {
        itemSelecionado = null;
        document.querySelector(`.inventory-pokemon[data-id="${id}"]`)?.classList.add("evolution-unavailable");
        const pedras = pedrasDaEspecie(id);
        document.getElementById("statusText").textContent = item !== "amuletoEvolucao"
          ? `${pegarPokemon(id)} não evolui com a ${nomeItemEvolucao(item)}.`
          : pedras.length
            ? `${pegarPokemon(id)} só evolui com pedra: ${pedras.map(nomeItemEvolucao).join(" ou ")}.`
            : `${pegarPokemon(id)} não possui próxima evolução.`;
        return false;
      }

      const destino = chaveLivreParaCopia(destinoEsp);
      if (typeof herdarGenero === "function") herdarGenero(id, destino);
      if (typeof herdarMatiz === "function") herdarMatiz(id, destino);
      if (typeof herdarRGB === "function") herdarRGB(id, destino);   // o RGB acompanha a evolução
      const dadosOrigem = pokemonStats[id] || {};
      const dadosDestino = { ...dadosOrigem };
      const nivelOrigem = Number(dadosOrigem.level || pokemonLevels[id] || 1);
      inventario[inventario.indexOf(id)] = destino;
      if (typeof teamMembers !== "undefined" && teamMembers.includes(id)) teamMembers[teamMembers.indexOf(id)] = destino;
      if (pokemonCooldowns[id] !== undefined) { pokemonCooldowns[destino] = pokemonCooldowns[id]; delete pokemonCooldowns[id]; localStorage.setItem("pokemonCooldowns", JSON.stringify(pokemonCooldowns)); }
      if (cooldownsAtaquePesado[id] !== undefined) { cooldownsAtaquePesado[destino] = cooldownsAtaquePesado[id]; delete cooldownsAtaquePesado[id]; localStorage.setItem("cooldownsAtaquePesado", JSON.stringify(cooldownsAtaquePesado)); }
      if (typeof migrarHabilidades === "function") migrarHabilidades(id, destino);
      if (pokemonPoints[id] !== undefined) { pokemonPoints[destino] = pokemonPoints[id]; delete pokemonPoints[id]; salvarPontos(); }
      if (evasaoPokemon[id] !== undefined) { evasaoPokemon[destino] = evasaoPokemon[id]; delete evasaoPokemon[id]; localStorage.setItem("evasaoPokemon", JSON.stringify(evasaoPokemon)); }
      if (favoritos.delete(id)) { favoritos.add(destino); salvarFavoritos(); }
      delete pokemonStats[id];
      delete pokemonLevels[id];
      pokemonStats[destino] = dadosDestino;
      pokemonLevels[destino] = nivelOrigem;

      if (playerId === id) {
        playerId = destino;
        playerLevel = Number(pokemonStats[destino].level || 1);
        playerStrength = calcularForcaNivel(destino, playerLevel);
        const estadoInimigo = { enemyLevel, enemyHealth, enemyMaxHealth, enemyEnergy, enemyMaxEnergy };
        prepararVida();
        ({ enemyLevel, enemyHealth, enemyMaxHealth, enemyEnergy, enemyMaxEnergy } = estadoInimigo);
        atualizarVida();
        mostrarPokemon(destino, "player");
        localStorage.setItem("pokemonInicial", destino);
      }

      itens[item]--;
      itemSelecionado = null;
      salvarInventario();
      localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
      localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
      atualizarInventario();
      document.querySelector(".inventory").classList.remove("open");
      try { await animarEvolucao(id, destino); } catch (e) { console.error(e); }
      document.getElementById("statusText").textContent = `${pegarPokemon(id)} evoluiu para ${pegarPokemon(destino)}!`;
      return destino;
    }

    function aplicarItem(id) {
      if (!itemSelecionado || !itens[itemSelecionado] || !pokemonStats[id]) return;
      if (ITENS_SOLO_APENAS.includes(itemSelecionado) && (teamMode || emMultiplayer())) {
        itemSelecionado = null;
        document.querySelector(".inventory").classList.remove("open");
        document.getElementById("statusText").textContent = "Esse item não pode ser usado no modo equipe nem no multiplayer.";
        return;
      }
      if (/^mt_/.test(itemSelecionado)) { window.mtUsar(id); return; }
      if (CHAVES_ITENS_EVOLUCAO.includes(itemSelecionado)) {
        evoluirPokemon(id, itemSelecionado);
        return;
      }
      if (itemSelecionado.startsWith("pocaoDinheiro") || itemSelecionado.startsWith("xpPocao")) {
        window.ativarPocaoTempo(itemSelecionado); // poções de XP/dinheiro duram 15 minutos
        return;
      }
      if (itemSelecionado === "resetStatus") {
        itemSelecionado = null;
        document.querySelector(".inventory").classList.remove("open");
        window.resetarStatusPokemon(id).then((r) => {
          if (r.ok) { itens.resetStatus--; salvarInventario(); }
          atualizarInventario();
          document.getElementById("statusText").textContent = r.msg;
          if (!r.ok && r.msg !== "Reset cancelado." && typeof window.jogoAviso === "function") window.jogoAviso(r.msg);
        });
        return;
      }
      if (itemSelecionado === "pontoUp") {
        const espaco = LIMITE_PONTOS - pontosDe(id);
        if (espaco < PONTO_UP_QTD) {
          itemSelecionado = null;
          document.querySelector(".inventory").classList.remove("open");
          document.getElementById("statusText").textContent = `${pegarPokemon(id)} já está com o máximo de ${fmtNum(LIMITE_PONTOS)} pontos de UP. O Ponto não foi gasto.`;
          return;
        }
        const maxUsar = Math.max(1, Math.min(Number(itens.pontoUp) || 1, Math.floor(espaco / PONTO_UP_QTD)));
        const aplicarPonto = (qtd) => {
          qtd = Math.max(1, Math.min(maxUsar, Math.floor(qtd) || 1));
          const ganho = PONTO_UP_QTD * qtd;
          darPontos(id, ganho);
          itens.pontoUp -= qtd;
          itemSelecionado = null;
          salvarInventario();
          atualizarInventario();
          document.querySelector(".inventory").classList.remove("open");
          document.getElementById("statusText").textContent = `${pegarPokemon(id)} recebeu ${ganho} ponto${ganho > 1 ? "s" : ""} de UP com ${qtd} 🥏 Ponto${qtd > 1 ? "s" : ""}! (agora ${pontosDe(id)})`;
        };
        if (maxUsar <= 1) { aplicarPonto(1); return; }
        perguntarQuantidadeBala(maxUsar, pontosDe(id), aplicarPonto, () => { document.getElementById("statusText").textContent = "Escolha outro Pokémon para usar o item."; }, {
          icone: "🥏", cor: "#35d0ff", titulo: "Quantos Pontos usar?", chave: "pontoUp",
          sub: `cada um dá +${PONTO_UP_QTD} ponto de UP`,
          resumo: (q) => `Pontos de UP ${pontosDe(id)} → ${pontosDe(id) + PONTO_UP_QTD * q} (usa ${q})`
        });
        return;
      }
      const dados = pokemonStats[id];
      const vidaAtual = id === playerId ? playerHealth : Number(dados.health);
      if (vidaAtual <= 0) {
        itemSelecionado = null;
        document.querySelector(".inventory").classList.remove("open");
        document.getElementById("statusText").textContent = `${pegarPokemon(id)} já foi derrotado. Não dá para usar poção nele.`;
        return;
      }
      if (itemSelecionado === "balaRara") {
        const nivelAntes = id === playerId ? playerLevel : Number(dados.level || pokemonLevels[id] || 1);
        if (nivelAntes >= NIVEL_MAXIMO) {
          itemSelecionado = null;
          document.querySelector(".inventory").classList.remove("open");
          document.getElementById("statusText").textContent = `${pegarPokemon(id)} já está no nível máximo. A Bala Rara não foi gasta.`;
          return;
        }
        const maxUsar = Math.max(1, Math.min(Number(itens.balaRara) || 0, Math.ceil((NIVEL_MAXIMO - nivelAntes) / BALA_RARA_NIVEIS)));
        const aplicarBala = (qtd) => {
          qtd = Math.max(1, Math.min(maxUsar, Math.floor(qtd) || 1));
          const nivel = Math.min(NIVEL_MAXIMO, nivelAntes + BALA_RARA_NIVEIS * qtd);
          const subiu = nivel - nivelAntes;
          const bonusVida = Number(dados.healthBonus || 0);
          const energiaBase = (id === playerId ? playerMaxEnergy : (Number(dados.maxEnergy) > 0 ? Number(dados.maxEnergy) : energiaDoNivel(nivelAntes)));
          const energiaMax = energiaBase + energiaGanhaAoSubir(energiaBase, dados.energiaBonus, subiu);
          const vidaMax = calcularVidaMaxima(id, nivel) + bonusVida;
          if (id === playerId) {
            playerStrength += 15 * subiu;
            playerLevel = nivel;
            playerMaxHealth = vidaMax; playerHealth = vidaMax;
            playerMaxEnergy = energiaMax; playerEnergy = energiaMax;
            pokemonStats[id] = pokemonStats[id] || {};
            pokemonStats[id].level = nivel; pokemonStats[id].xp = playerXp;
            atualizarVida(); atualizarXp();
          } else {
            Object.assign(dados, { level: nivel, maxHealth: vidaMax, maxEnergy: energiaMax, health: vidaMax, energy: energiaMax });
          }
          pokemonLevels[id] = nivel;
          itens.balaRara -= qtd;
          itemSelecionado = null;
          localStorage.setItem("pokemonLevels", JSON.stringify(pokemonLevels));
          localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
          salvarInventario();
          atualizarInventario();
          document.querySelector(".inventory").classList.remove("open");
          document.getElementById("statusText").textContent = `${pegarPokemon(id)} comeu ${qtd} Bala${qtd > 1 ? "s" : ""} Rara${qtd > 1 ? "s" : ""} Suprema${qtd > 1 ? "s" : ""} e subiu ${subiu} níveis (agora nível ${nivel})! Sem pontos de UP.`;
        };
        if (maxUsar <= 1) { aplicarBala(1); return; }
        perguntarQuantidadeBala(maxUsar, nivelAntes, aplicarBala, () => { document.getElementById("statusText").textContent = "Escolha outro Pokémon para usar o item."; });
        return;
      }
      if (itemSelecionado.startsWith("pocaoCura") && vidaAtual >= Number(dados.maxHealth)) {
        itemSelecionado = null;
        document.querySelector(".inventory").classList.remove("open");
        document.getElementById("statusText").textContent = `${pegarPokemon(id)} já está com a vida cheia.`;
        return;
      }
      if (itemSelecionado === "pocaoEnergia") {
        const maxE = id === playerId ? playerMaxEnergy : Number(dados.maxEnergy);
        const atE = id === playerId ? playerEnergy : Number(dados.energy);
        if (atE >= maxE) {
          itemSelecionado = null;
          document.querySelector(".inventory").classList.remove("open");
          document.getElementById("statusText").textContent = `${pegarPokemon(id)} já está com a energia cheia.`;
          return;
        }
        const novaE = Math.min(maxE, atE + Math.ceil(maxE * 0.15));
        dados.energy = novaE;
        if (id === playerId) { playerEnergy = novaE; atualizarVida(); }
        itens.pocaoEnergia--;
        const ganhoE = Math.round(novaE - atE);
        itemSelecionado = null;
        localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
        salvarInventario();
        atualizarInventario();
        document.querySelector(".inventory").classList.remove("open");
        document.getElementById("statusText").textContent = `⚡ ${pegarPokemon(id)} recuperou ${ganhoE} de energia!`;
        return;
      }
      if (itemSelecionado === "forca3Turnos" || itemSelecionado === "defesa3Turnos") {
        const tipoBuff = itemSelecionado === "forca3Turnos" ? "forca" : "defesa";
        buffsPokemon[id] = { ...(buffsPokemon[id] || {}), [tipoBuff]: 3 };
        itens[itemSelecionado]--;
        itemSelecionado = null;
        salvarInventario();
        atualizarInventario();
        document.querySelector(".inventory").classList.remove("open");
        document.getElementById("statusText").textContent = tipoBuff === "forca"
          ? `${pegarPokemon(id)} ficou mais forte: +50% de dano nos próximos 3 ataques!`
          : `${pegarPokemon(id)} ficou mais resistente: -50% de dano nos próximos 3 golpes!`;
        return;
      }
      if (itemSelecionado.startsWith("pocaoCura")) {
        const porcentagem = Number(itemSelecionado.replace("pocaoCura", "")) * 20;
        dados.health = Math.min(dados.maxHealth, dados.health + Math.ceil(dados.maxHealth * porcentagem / 100));
      } else if (itemSelecionado === "pocaoEspinho") {
        itens.espinhosTurnos = 3;
      } else {
        dados[itemSelecionado] = 3;
      }
      itens[itemSelecionado]--;
      if (id === playerId) {
        playerHealth = dados.health;
        playerEnergy = dados.energy;
        atualizarVida();
      }
      itemSelecionado = null;
      salvarInventario();
      atualizarInventario();
      document.querySelector(".inventory").classList.remove("open");
      document.getElementById("statusText").textContent = "Item usado com sucesso!";
    }

    let diamanteDroppado = false;
    let pedrasDroppadas = [];
    let mtDroppadas = [];
    let DIAMANTES_NORMAL = 1;
    function sortearDrops() {
      diamanteDroppado = false;
      pedrasDroppadas = [];
      mtDroppadas = [];
      const dm = bonusEvento("drop");
      const moedasBase = Math.max(Math.floor(enemyMaxHealth / 4), pisoMoedasPorNivel(enemyLevel));
      const multiplicadorMoedas = window.buffMult ? window.buffMult("dinheiro") : 1; // poção de dinheiro ativa (15 min)
      const moedasGanhas = Math.round(moedasBase * multiplicadorMoedas * bonusEvento("moedas"));
      moedas += moedasGanhas;
      const chancesPocoes = [0.25, 0.20, 0.15, 0.10, 0.05];
      chancesPocoes.forEach((chance, indice) => {
        if (Math.random() < chance * dm) itens[`pocaoCura${indice + 1}`]++;
      });
      if (Math.random() < 0.12 * dm) itens.pocaoEnergia = (itens.pocaoEnergia || 0) + 1;
      if (Math.random() < 0.2 * dm) itens.forca3Turnos++;
      if (Math.random() < 0.2 * dm) itens.defesa3Turnos++;
      if (Math.random() < 0.15 * dm) itens.xpPocao1 = (itens.xpPocao1 || 0) + 1;
      if (Math.random() < 0.10 * dm) itens.xpPocao2 = (itens.xpPocao2 || 0) + 1;
      if (Math.random() < 0.05 * dm) itens.xpPocao3 = (itens.xpPocao3 || 0) + 1;
      if (enemyLevel >= playerLevel + 5 && Math.random() < CHANCE_AMULETO_DROP * dm) itens.amuletoEvolucao++;
      if (enemyLevel >= playerLevel + 5) CHAVES_PEDRAS.forEach((k) => {
        if (Math.random() < CHANCE_PEDRA_DROP * dm) { itens[k] = (itens[k] || 0) + 1; pedrasDroppadas.push(k); }
      });
      // MT não caem em batalha: só comprando dos treinadores (treinador-normal.js) ou no prêmio semanal do Hunter
      if (Math.random() < CHANCE_BALA_RARA * dm) itens.balaRara = (itens.balaRara || 0) + 1;
      if (Math.random() < CHANCE_PONTO * dm) itens.pontoUp = (itens.pontoUp || 0) + 1;
      if (enemyLevel >= playerLevel + 15 && DIAMANTES_NORMAL > 0) { itens.diamante = (itens.diamante || 0) + DIAMANTES_NORMAL; diamanteDroppado = true; }
      salvarInventario();
      return moedasGanhas;
    }

    function trocarAutomaticamente() {
      const disponiveis = inventario.filter((id) => id !== playerId && tempoRecuperacao(id) <= 0 && (!pokemonStats[id] || pokemonStats[id].health > 0));
      if (!disponiveis.length) return false;
      playerId = disponiveis[Math.floor(Math.random() * disponiveis.length)];
      localStorage.setItem("pokemonInicial", playerId);
      playerLevel = Number(pokemonStats[playerId]?.level || pokemonLevels[playerId] || 1);
      playerXp = Number(pokemonStats[playerId]?.xp ?? 0);
      playerStrength = calcularForcaNivel(playerId, playerLevel);
      const estadoInimigo = { enemyLevel, enemyHealth, enemyMaxHealth, enemyEnergy, enemyMaxEnergy };
      prepararVida();
      ({ enemyLevel, enemyHealth, enemyMaxHealth, enemyEnergy, enemyMaxEnergy } = estadoInimigo);
      atualizarVida();
      mostrarPokemon(playerId, "player");
      atualizarInventario();
      document.getElementById("attackButton").disabled = false;
      document.getElementById("attackButton2").disabled = false;
      return true;
    }

function perguntarQuantidadeBala(max, nivelAntes, aoConfirmar, aoCancelar, cfg = {}) {
  const C = Object.assign({ icone: "🍬", cor: "#ff5fd2", titulo: "Quantas Balas Raras usar?", chave: "balaRara", sub: `cada uma dá +${BALA_RARA_NIVEIS} níveis`, resumo: (q) => `Nível ${nivelAntes} → ${Math.min(NIVEL_MAXIMO, nivelAntes + BALA_RARA_NIVEIS * q)} (usa ${q})` }, cfg);
  document.getElementById("balaQtdModal")?.remove();
  const el = document.createElement("div");
  el.id = "balaQtdModal";
  el.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;font-family:inherit";
  el.innerHTML = `<div style="background:#1f2430;color:#fff;border:2px solid ${C.cor};border-radius:14px;padding:16px;width:min(300px,88vw);text-align:center">
    <div style="font-size:30px">${C.icone}</div>
    <strong>${C.titulo}</strong>
    <div style="font-size:12px;opacity:.8;margin:4px 0 10px">Você tem ${fmtNum(C.tem !== undefined ? C.tem : (itens[C.chave] || 0))} · ${C.sub}</div>
    <div style="display:flex;gap:6px;justify-content:center;align-items:center">
      <button type="button" id="balaMenos" style="width:36px;height:36px;font-size:20px">−</button>
      <input id="balaQtd" type="number" min="1" max="${max}" value="1" inputmode="numeric" style="width:90px;height:36px;text-align:center;font-size:18px">
      <button type="button" id="balaMais" style="width:36px;height:36px;font-size:20px">+</button>
      <button type="button" id="balaMax" style="height:36px">MÁX</button>
    </div>
    <div id="balaInfo" style="font-size:13px;margin:10px 0"></div>
    <div style="display:flex;gap:8px;justify-content:center">
      <button type="button" id="balaOk" style="padding:8px 16px;font-weight:bold">Usar</button>
      <button type="button" id="balaCancela" style="padding:8px 16px">Cancelar</button>
    </div></div>`;
  document.body.appendChild(el);
  const inp = el.querySelector("#balaQtd"), info = el.querySelector("#balaInfo");
  const ler = () => Math.max(1, Math.min(max, Math.floor(Number(inp.value)) || 1));
  const atualizar = () => { const q = ler(); info.textContent = C.resumo(q); };
  inp.addEventListener("input", atualizar);
  el.querySelector("#balaMenos").onclick = () => { inp.value = Math.max(1, ler() - 1); atualizar(); };
  el.querySelector("#balaMais").onclick = () => { inp.value = Math.min(max, ler() + 1); atualizar(); };
  el.querySelector("#balaMax").onclick = () => { inp.value = max; atualizar(); };
  el.querySelector("#balaCancela").onclick = () => { el.remove(); aoCancelar && aoCancelar(); };
  el.querySelector("#balaOk").onclick = () => { const q = ler(); el.remove(); aoConfirmar(q); };
  atualizar();
}

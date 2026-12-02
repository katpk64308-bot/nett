const eficaciaInimigo = document.createElement("div");
const eficaciaJogador = document.createElement("div");
const TEMPO_CONTRA_ATAQUE = 3200;
const TEMPO_FIM_TURNO = 3600;
function nomeGolpePorTipo(tipo) {
  const golpes = { normal: "Ataque normal!", fire: "Golpe de fogo!", water: "Golpe de água!", electric: "Golpe elétrico!", grass: "Golpe de planta!", ice: "Golpe de gelo!", fighting: "Golpe de luta!", poison: "Golpe de veneno!", ground: "Golpe de terra!", flying: "Golpe de voo!", psychic: "Golpe psíquico!", bug: "Golpe de inseto!", rock: "Golpe de pedra!", ghost: "Golpe fantasma!", dragon: "Golpe de dragão!", dark: "Golpe sombrio!", steel: "Golpe de aço!", fairy: "Golpe de fada!" };
  return golpes[tipo] || golpes.normal;
}
eficaciaInimigo.id = "eficaciaInimigo";
eficaciaJogador.id = "eficaciaJogador";
eficaciaInimigo.className = eficaciaJogador.className = "effectiveness-popup";
document.querySelector(".arena").append(eficaciaInimigo, eficaciaJogador);
function mostrarEficacia(lado, multiplicador) {
  const elemento = lado === "enemy" ? eficaciaInimigo : eficaciaJogador;
  const esquivou = multiplicador === "esquivou";
  const tipoAviso = esquivou
    ? "ESQUIVOU!"
    : multiplicador === 0
    ? "SEM EFEITO!"
    : multiplicador > 1
      ? "SUPER EFICAZ!"
      : multiplicador < 1
        ? "N\u00C3O MUITO EFICAZ"
        : "EFIC\u00C1CIA NORMAL";
  const classeAviso = esquivou
    ? "esquivou"
    : multiplicador > 1
    ? "super"
    : multiplicador < 1 || multiplicador === 0
      ? "weak"
      : "normal";

  elemento.textContent = tipoAviso;
  elemento.className = `effectiveness-popup ${classeAviso}`;
  elemento.style.display = "block";
  elemento.style.opacity = "1";
  elemento.setAttribute("role", "status");
  elemento.setAttribute("aria-label", tipoAviso);
  void elemento.offsetWidth;
  elemento.classList.add("show");

  clearTimeout(elemento.tempoAviso);
  elemento.tempoAviso = setTimeout(() => {
    elemento.classList.remove("show");
    elemento.style.display = "none";
  }, 3000);
}

const TEMPO_DESAPARECER = 1500;
const TEMPO_PROXIMO_INIMIGO = 2000; // ms entre derrotar o inimigo e aparecer o próximo (modo normal); era 5000
function spriteDoLado(lado) {
  return document.getElementById(lado === "enemy" ? "enemySprite" : "playerSprite");
}
function desaparecerPokemon(lado) {
  if (lado === "enemy") window.__matizInimigoId = null;   // o próximo inimigo sorteia matiz nova
  const img = spriteDoLado(lado);
  if (!img || img.dataset.desaparecendo === "1") return;
  img.dataset.desaparecendo = "1";
  img._faintFim = Date.now() + TEMPO_DESAPARECER;
  img.classList.remove("attacking", "hit", "entering");
  img.classList.add("fainting");
}
window.desaparecerPokemon = desaparecerPokemon;

function mostrarPokemon(id, lado) {
  const img = spriteDoLado(lado);
  if (!img || img.dataset.desaparecendo !== "1") return mostrarPokemonAgora(id, lado);
  clearTimeout(img._tokenTroca);
  const resta = Math.max(0, (img._faintFim || 0) - Date.now());
  img._tokenTroca = setTimeout(() => {
    mostrarPokemonAgora(id, lado);
    let feito = false;
    const entrar = () => {
      if (feito) return;
      feito = true;
      img.classList.remove("fainting");
      delete img.dataset.desaparecendo;
      img.classList.remove("entering");
      void img.offsetWidth;
      img.classList.add("entering");
      setTimeout(() => img.classList.remove("entering"), 800);
    };
    img.addEventListener("load", entrar, { once: true });
    setTimeout(entrar, 900);
  }, resta);
}

function mostrarPokemonAgora(id, lado) {
      if (lado === "enemy") window.removerBolaCaptura?.();
      if (typeof dittoFormaId === "function") id = dittoFormaId(id);
      const nome = pegarPokemon(id);
      if (lado === "enemy") {   // inimigo shiny nasce com uma matiz aleatória (a mesma, enquanto ele estiver em campo)
        if (!ehShiny(id)) { window.matizInimigo = 0; window.__matizInimigoId = null; }
        else if (window.__matizInimigoId !== id) { window.matizInimigo = sortearMatiz(); window.__matizInimigoId = id; }
      }
      const imagem = document.getElementById(lado === "enemy" ? "enemySprite" : "playerSprite");
      const titulo = document.getElementById(lado === "enemy" ? "enemyName" : "playerName");

      titulo.dataset.pid = id;
      titulo.innerHTML = nomeBatalhaHtml(id, () => { if (titulo.dataset.pid == id && !(typeof duo !== "undefined" && duo && lado !== "enemy")) titulo.innerHTML = nomeBatalhaHtml(id); });
      imagem.alt = "Sprite de " + nome;

      imagem.onerror = null;
      delete imagem.dataset.spriteFallback;

      // Só reatribui o src se a URL mudou: reatribuir a mesma URL reinicia o GIF (animação do meu Pokémon "resetava")
      const trocarSrc = (url) => {
        if (lado !== "enemy" && imagem.dataset.srcPedido === url && imagem.getAttribute("src") && imagem.dataset.desaparecendo !== "1") return;
        imagem.dataset.srcPedido = url;
        imagem.src = url;
      };
      trocarSrc(spriteGif(id, lado !== "enemy", lado === "enemy" ? (window.matizInimigo || 0) : undefined));
      // RGB 🌈: o meu Pokémon usa a marca do inventário (vem no sufixo do sprite). O inimigo só é RGB no multiplayer, quando o adversário manda "rgb".
      { const rgbInim = lado === "enemy" && !!window.rgbInimigo && window.rgbInimigoId === id && ehShiny(id); if (rgbInim) imagem.dataset.rgb = "1"; else imagem.removeAttribute("data-rgb"); }
      imagem.classList.toggle("shiny-sprite", ehShiny(id));
      if (typeof exclusivaSprite === "function") { const sp = exclusivaSprite(lado), costas = lado === "enemy" ? "" : "back/"; if (sp) { const brilho = ehShiny(id) ? "shiny/" : "", mz = sufixoMatiz(id, lado === "enemy" ? (window.matizInimigo || 0) : undefined); imagem.onerror = () => { imagem.onerror = () => { imagem.onerror = null; imagem.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${costas}${brilho}${sp}.png` + mz; }; imagem.src = `${baseUrl}${costas}${brilho}${sp}.gif` + mz; }; trocarSrc(spriteForma(sp, !!brilho, !!costas) + mz); } }
      carregarTiposPokemon(id).then(() => {
        const elementoTipo = document.getElementById(lado === "enemy" ? "enemyType" : "playerType");
        if (elementoTipo) elementoTipo.innerHTML = `Tipo: ${htmlTiposPokemon(id)}`;
      });
}

function aplicarDanoDosEspinhos(danoRecebido) {
  if (itens.espinhosTurnos <= 0) return 0;
  const danoRefletido = Math.min(Math.max(1, Math.floor(danoRecebido / 3)), Math.max(0, enemyHealth - 1));
  itens.espinhosTurnos--;
  salvarInventario();
  enemyHealth = Math.max(0, enemyHealth - danoRefletido);
  return danoRefletido;
}

    window.batalhaEpoca = window.batalhaEpoca || 0;

    // ===== Pré-carregamento do próximo inimigo (modo normal) =====
    // Sorteia o próximo inimigo com antecedência e baixa o sprite em segundo plano (sem mostrar),
    // para que ele apareça na hora quando o atual for derrotado.
    const PRE_INIMIGOS = 5;   // quantos inimigos ficam sorteados e com o sprite baixado com antecedência
    let filaInimigos = [];
    // Sorteio do inimigo selvagem. A chance de APARECER e a de vir shiny são as de sempre (sortearRaro não muda).
    // Só depois de saber quem apareceu: se ele veio SHINY e a espécie está na lista RGB de um evento aberto, uma parte
    // dos shinies dela (a % definida pelo ADM) vem como shiny RGB. Os outros shinies dela continuam shinies comuns.
    function sortearInimigoNormal() {
      const id = sortearRaro();
      try {
        const mapa = window.rgbEventoConfig?.(), c = mapa && id ? mapa[especieDe(id)] : 0;
        if (c > 0 && ehShiny(id) && !ehCopia(id) && Math.random() * 100 < c) return { id, rgb: true };
      } catch (_) {}
      return { id, rgb: false };
    }
    function prepararProximoInimigo() {
      try {
        if (document.querySelector(".game")?.classList.contains("multiplayer-active")) return;
        const regiao = window.regiaoAtual?.();
        filaInimigos = filaInimigos.filter((p) => p.regiao === regiao);   // descarta os sorteados em outra região
        for (let tent = 0; filaInimigos.length < PRE_INIMIGOS && tent < PRE_INIMIGOS * 2; tent++) {
          const sorteio = sortearInimigoNormal(), id = sorteio.id;
          if (!id) continue;
          const pre = { id, rgb: sorteio.rgb, regiao, imgs: [] };
          filaInimigos.push(pre);
          carregarTiposPokemon(id).catch(() => {});
          Promise.resolve(carregarGenero(id)).catch(() => {}).then(() => {
            if (!filaInimigos.includes(pre)) return;
            const gif = new Image();
            gif.onerror = () => { const png = new Image(); png.src = spritePng(id); pre.imgs.push(png); };
            gif.src = spriteGif(id, false);
            pre.imgs.push(gif);
          });
        }
      } catch (_) {}
    }
    window.prepararProximoInimigo = prepararProximoInimigo;
    window.addEventListener("load", () => setTimeout(prepararProximoInimigo, 1500));

    function novoInimigoNormal() {
      if (window.treinadorNormal?.interceptar()) return;   // chance de aparecer um treinador (treinador-normal.js)
      // pega o primeiro da fila que serve (mesma região e espécie diferente da do jogador)
      let pre = null;
      while (filaInimigos.length) {
        const p = filaInimigos.shift();
        if (p.regiao === window.regiaoAtual?.() && especieDe(p.id) !== especieDe(playerId)) { pre = p; break; }
      }
      window.rgbInimigo = false; window.rgbInimigoId = null;
      if (pre) {
        enemyId = pre.id;
        if (pre.rgb) { window.rgbInimigo = true; window.rgbInimigoId = enemyId; }
      } else {
        let s = sortearInimigoNormal();
        while (especieDe(s.id) === especieDe(playerId) && Object.keys(POKEMONS).length > 1) s = sortearInimigoNormal();
        enemyId = s.id;
        if (s.rgb) { window.rgbInimigo = true; window.rgbInimigoId = enemyId; }
      }

      if (window.treinadorNormal?.estado.spawn) { enemyId = window.treinadorNormal.sortearId(especieDe(playerId)); window.rgbInimigo = false; window.rgbInimigoId = null; }   // Pokémon de treinador: totalmente aleatório
      prepararVida();
      resetarEfeitosInimigo();
      atualizarVida();
      enemyDerrotado = false;
      document.getElementById("attackButton").disabled = false;
      document.getElementById("captureButton").disabled = false;

      mostrarPokemon(enemyId, "enemy");
      mostrarPokemon(playerId, "player");
      document.getElementById("statusText").textContent =
        pegarPokemon(playerId) + " está pronto para a batalha!";
      prepararProximoInimigo();
    }

    document.getElementById("changeButton").addEventListener("click", () => {
      if (attacking || document.querySelector(".game").classList.contains("multiplayer-active")) return;
      novoInimigoNormal();
    });

    window.forcarInimigoNormal = function () {
      window.batalhaEpoca++;
      attacking = false;
      document.getElementById("playerSprite")?.classList.remove("attacking");
      document.getElementById("enemySprite")?.classList.remove("hit");
      novoInimigoNormal();
    };

    document.getElementById("giveUpButton").addEventListener("click", () => {
      if (document.querySelector(".game").classList.contains("multiplayer-active")) {
        window.multiplayerSurrender?.();
        return;
      }
      if (attacking) return;
      if (typeof RAID !== "undefined" && RAID.ativo) { window.raidDesistir?.(); return; }
      if (teamMode) { desistirEquipe(); return; }
      window.chanceTrocarCenario?.();
      window.megaRolarPulo = true; // desistir também conta como rolagem de Mega/G-Max
      document.getElementById("changeButton").click();
    });

// Envolve a vitória: se o Wobbuffet inimigo caiu com o Elo do Destino armado, o Pokémon do jogador cai junto
function tratarVitoria(status) {
  const r = tratarVitoriaBase(status);
  if (window.__eloInimigoPendente) {
    window.__eloInimigoPendente = false;
    atualizarVida();
    verificarJogadorDerrotado(status);
  }
  return r;
}
function tratarVitoriaBase(status) {
  if (enemyHealth > 0) return false;
  if (window.exclusivasRenascerInimigo?.(status)) { atualizarVida(); return false; }
  if (window.exclusivasEloInimigo?.(status)) window.__eloInimigoPendente = true;
  window.exclusivasVitoria?.();
  desaparecerPokemon("enemy");
  if (teamMode) {
    if (teamEnemyIndex < teamEnemies.length - 1) {
      teamEnemyIndex++;
      enemyId = teamEnemies[teamEnemyIndex];
      prepararVida();
      resetarEfeitosInimigo();
      teamEnemyLevels.push(enemyLevel);
      atualizarVida();
      mostrarPokemon(enemyId, "enemy");
      status.textContent = `Próximo Pokémon do treinador: ${pegarPokemon(enemyId)}!`;
      return true;
    }
    concederRecompensasEquipe(status);
    return true;
  }
  if (!enemyDerrotado) {
    enemyDerrotado = true;
    mudarHonra(5, "vitória");
    if (typeof registrarEvento === "function") registrarEvento("vitorias");
    const xpGanho = ganharXp();
    atualizarInventario();
    status.textContent = `${pegarPokemon(enemyId)} foi derrotado! +${xpGanho} XP`;
    const moedasGanhas = sortearDrops();
    status.textContent += ` +${fmtNum(moedasGanhas)} moedas`;
    if (typeof diamanteDroppado !== "undefined" && diamanteDroppado) status.textContent += " +1 💠 diamante";
    if (typeof pedrasDroppadas !== "undefined") pedrasDroppadas.forEach((k) => { status.textContent += ` +${PEDRAS[k].icone} ${PEDRAS[k].nome}`; });
    if (typeof mtDroppadas !== "undefined") mtDroppadas.forEach((k) => { status.textContent += ` +💿 MT ${window.mtNome(k)}`; });
    window.megaInimigoRecompensa?.(status);
    if (window.treinadorNormal?.aoVencer(status)) { /* treinador vencido: painel LOJA | DESISTIR, sem próximo inimigo automático */ }
    else setTimeout(() => {
      window.chanceTrocarCenario?.();
      document.getElementById("changeButton").click();
    }, TEMPO_PROXIMO_INIMIGO);
  }
  curarInventario();
  atualizarVida();
  return true;
}

function tentarHabilidadeInimigo(status) {
  if (window.golpesEscolherInimigo && cdInimigo <= 0 && (window.turnosInimigoLuta || 0) >= 3) golpesEscolherInimigo();
  const h = window.habilidadeInimigoAtual ? habilidadeInimigoAtual() : (habilidadeInimigo && HABILIDADES[habilidadeInimigo]);
  if (!h || cdInimigo > 0 || enemyEnergy < Math.max(5, h.energia)) return false;
  if ((window.turnosInimigoLuta || 0) < 3) return false; // não gasta habilidade logo no início da luta
  if (window.intencaoDecide ? !intencaoDecide() : Math.random() >= CHANCE_HABILIDADE_INIMIGO) return false;

  const nomeInimigo = pegarPokemon(enemyId), nomeJogador = pegarPokemon(playerId);
  enemyEnergy -= h.energia;
  cdInimigo = Math.max(3, h.cooldown); // no mínimo 3 turnos entre habilidades
  const tipos = tiposPokemon(enemyId);
  const tipoGolpe = (h.golpe && h.tipo) || tipos[Math.floor(Math.random() * tipos.length)] || "normal";
  const mult = (window.exclusivaMultInimigo || ((m) => m))(multiplicadorTipo(tipoGolpe, tiposPokemon(playerId)), tipoGolpe);
  let texto = `${nomeInimigo} usou ${h.nome}!`;
  const sprite = document.getElementById("enemySprite");
  sprite.classList.remove("attacking"); void sprite.offsetWidth; sprite.classList.add("attacking");
  setTimeout(() => sprite.classList.remove("attacking"), 600);

  let modDano = null;
  const danoBase = () => { if (modDano === null) modDano = honraFatorForcaInimigo() * fatorDefesa(); return danoDoInimigo(enemyLevel) * modDano; };
  const acertaJogador = (dano) => {
    return Math.max(mult === 0 ? 0 : 1, aplicarDefesaEspecial(playerId, Math.floor(dano * mult), mult));
  };
  const danoJogadorHit = (dano) => {
    if (dano > 0 && espelhoAtivo[playerId]) {
      delete espelhoAtivo[playerId];
      enemyHealth = Math.max(0, enemyHealth - dano);
      texto += ` 🪞 ${nomeJogador} devolveu o golpe! ${dano} de dano voltou para ${nomeInimigo}!`;
      return 0;
    }
    return dano;
  };

  if (h.dot) {
    if (Math.random() * 100 < Math.max(0, playerEvasion - (window.inimigoPrecisao ? window.inimigoPrecisao() : 0))) texto += ` ${nomeJogador} esquivou!`, mostrarEficacia("player", "esquivou");
    else {
      const bruto = acertaJogador(danoBase());
      const fxI = fxInimigoAtaca(bruto, mult);
      const dano = danoJogadorHit(fxI.dmg);
      playerHealth = Math.max(0, playerHealth - dano);
      mostrarEficacia("player", multPorDano(mult, dano, playerMaxHealth));
      texto += ` Causou ${dano} de dano e ${nomeJogador} vai sofrer ${h.dot.dano} por ${h.dot.turnos} turnos!${fxI.texto}`;
      if (dano > 0 || fxI.dmg === 0) dotJogador = { dano: h.dot.dano, turnos: h.dot.turnos };
    }
  } else if (h.refletir) {
    espelhoInimigo = true;
    texto += " O próximo ataque seu será devolvido!";
  } else if (h.atordoar) {
    texto += ` ${nomeJogador} está desconcertado!`;
  } else if (h.fx) {
    const r = fxUsarHabilidade(h, fxProxyInimigo(), fxProxyJogador(), {
      roll: danoBase, forca: danoDoInimigo(enemyLevel), mult, defId: playerId,
      esquivou: Math.random() * 100 < Math.max(0, playerEvasion - (window.inimigoPrecisao ? window.inimigoPrecisao() : 0))
    });
    if (r.dano === 0 && r.esquivou) mostrarEficacia("player", "esquivou");
    if (r.dano > 0) {
      mostrarEficacia("player", multPorDano(mult, r.dano, playerMaxHealth));
      if (espelhoAtivo[playerId]) {
        delete espelhoAtivo[playerId];
        playerHealth = Math.min(playerMaxHealth, playerHealth + r.dano);
        enemyHealth = Math.max(0, enemyHealth - r.dano);
        texto += ` 🪞 ${nomeJogador} devolveu o golpe! ${r.dano} de dano voltou para ${nomeInimigo}!`;
      }
      const sp = document.getElementById("playerSprite");
      sp.classList.remove("hit"); void sp.offsetWidth; sp.classList.add("hit");
      setTimeout(() => sp.classList.remove("hit"), 450);
    }
    if (r.dot) dotJogador = { dano: r.dot.d, turnos: r.dot.t };
    texto += " " + r.texto.replace(/Inimigo/g, nomeJogador);
    if ((h.fx.especial || h.fx.transforma) && window.exclusivaEfeitoInimigo) texto += " " + exclusivaEfeitoInimigo(h);
  }
  status.textContent = texto;
  avisoEfeito = texto;
  return true;
}

function resolverTurnoInimigo(status) {
  if (document.querySelector(".game").classList.contains("multiplayer-active")) return;
  avisoEfeito = "";
  if (teamMode && teamSwapCd > 0) teamSwapCd--;
  const nomeInimigo = pegarPokemon(enemyId);
  const nomeJogador = pegarPokemon(playerId);
  const tinhaAdaptar = !!(fxDoJogador().adaptar);
  const curaRegen = fxTickRegen(fxProxyJogador());
  if (tinhaAdaptar) fxAtualizarTipoJogador();
  if (curaRegen > 0) { avisoEfeito = `🌿 ${nomeJogador} regenerou ${curaRegen} de vida!`; atualizarVida(); }

  const danoDot = aplicarDotInimigo();
  if (danoDot > 0) {
    avisoEfeito = `${nomeInimigo} sofreu ${danoDot} de dano contínuo!`;
    status.textContent = avisoEfeito;
  }
  if (tratarVitoria(status)) return;

  if (dotJogador.turnos > 0 && playerHealth > 0) {
    const dj = Math.min(dotJogador.dano, playerHealth);
    dotJogador.turnos--;
    playerHealth -= dj;
    avisoEfeito = `${nomeJogador} sofreu ${dj} de dano contínuo!`;
    status.textContent = avisoEfeito;
    atualizarVida();
    if (playerHealth <= 0) { verificarJogadorDerrotado(status); return; }
  }

  if (efeitosInimigo.atordoado > 0) {
    efeitosInimigo.atordoado--;
    avisoEfeito = `${nomeInimigo} está paralisado e perdeu o turno!` + (danoDot > 0 ? ` (${danoDot} de dano contínuo)` : "");
    status.textContent = avisoEfeito;
    atualizarVida();
    return;
  }
  if (enemyEnergy < 5) {
    status.textContent = `${nomeInimigo} está sem energia para atacar!`;
    atualizarVida();
    return;
  }
  if (cdInimigo > 0) cdInimigo--;
  window.turnosInimigoLuta = (window.turnosInimigoLuta || 0) + 1;
  if (tentarHabilidadeInimigo(status)) {
    fxTickRegen(fxProxyInimigo());
    atualizarVida();
    if (enemyHealth <= 0) { tratarVitoria(status); return; }
    verificarJogadorDerrotado(status);
    return;
  }
  enemyEnergy -= 5;
  const tipoInimigo = tiposPokemon(enemyId)[0];
  const multiplicadorInimigo = (window.exclusivaMultInimigo || ((m) => m))(multiplicadorTipo(tipoInimigo, tiposPokemon(playerId)), tipoInimigo);
  const danoInimigo = Math.floor(danoDoInimigo(enemyLevel) * multiplicadorInimigo * honraFatorForcaInimigo());

  if (espelhoAtivo[playerId]) {
    delete espelhoAtivo[playerId];
    enemyHealth = Math.max(0, enemyHealth - danoInimigo);
    avisoEfeito = `${nomeJogador} devolveu o ataque! ${danoInimigo} de dano voltou para ${nomeInimigo}!`;
    status.textContent = avisoEfeito;
    atualizarVida();
    tratarVitoria(status);
    return;
  }

  if (Math.random() * 100 < Math.max(0, playerEvasion - (window.inimigoPrecisao ? window.inimigoPrecisao() : 0))) {
    avisoEfeito = `💨 ${nomeJogador} esquivou do ataque de ${nomeInimigo}!`;
    mostrarEficacia("player", "esquivou");
    status.textContent = avisoEfeito;
  } else {
    const danoRecebidoBase = Math.max(multiplicadorInimigo === 0 ? 0 : 1, aplicarDefesaEspecial(playerId, Math.floor(danoInimigo * fatorDefesa()), multiplicadorInimigo));
    const fxI = fxInimigoAtaca(danoRecebidoBase, multiplicadorInimigo);
    const danoRecebido = fxI.dmg;
    mostrarEficacia("player", fxI.esquivou ? "esquivou" : fxI.mult);
    playerHealth = Math.max(0, playerHealth - danoRecebido);
    const spriteJogador = document.getElementById("playerSprite");
    spriteJogador.classList.remove("hit"); void spriteJogador.offsetWidth; spriteJogador.classList.add("hit");
    setTimeout(() => spriteJogador.classList.remove("hit"), 450);
    status.textContent = `${nomeInimigo} atacou e causou ${danoRecebido} de dano!${danoRecebido > 0 ? avisoDefesaEspecial(playerId, multiplicadorInimigo) : ""}${fxI.texto}`;
    const danoEspinhos = aplicarDanoDosEspinhos(danoRecebido);
    if (danoEspinhos > 0) status.textContent += ` Espinhos devolveram ${danoEspinhos} de dano!`;
  }
  atualizarVida();

  fxTickRegen(fxProxyInimigo());
  atualizarVida();
  verificarJogadorDerrotado(status);
}

function verificarJogadorDerrotado(status) {
  if (playerHealth <= 0 && window.exclusivasRenascer?.(status)) { atualizarVida(); return; }
  let msgElo = "";
  if (playerHealth <= 0 && window.exclusivasElo?.(status)) { msgElo = status.textContent; atualizarVida(); tratarVitoria(status); } // Elo do Destino: o inimigo cai junto
  if (playerHealth <= 0) {
    dotJogador = { dano: 0, turnos: 0 };
    desaparecerPokemon("player");
    iniciarRecuperacao(playerId);
    if (!teamMode) mudarHonra(-3, "Pokémon derrotado");
    if (teamMode) {
      const proximoDaEquipe = teamMembers.find((id) => id !== playerId && (!pokemonStats[id] || Number(pokemonStats[id].health || 0) > 0));
      if (proximoDaEquipe) {
        if (window.raidTreinadorTrocaForcada?.(status)) {
          // Raid em equipe: o treinador aparece no lugar do Pokémon e o jogador escolhe um Pokémon vivo
        } else {
          trocarPokemonEquipe(proximoDaEquipe, true);
          status.textContent = `${pegarPokemon(playerId)} entrou na batalha automaticamente!`;
        }
      } else {
        mudarHonra(-1, "equipe derrotada");
        encerrarModoEquipe();
      }
    } else if (trocarAutomaticamente()) {
      status.textContent = `${pegarPokemon(playerId)} entrou na batalha automaticamente!`;
    } else {
      status.textContent = `${pegarPokemon(playerId)} foi derrotado! Não há outro Pokémon disponível.`;
    }
    if (msgElo) status.textContent = msgElo + " " + status.textContent;
    window.megaInimigoJogadorCaiu?.(status);
    window.treinadorNormal?.jogadorCaiu?.(status);
  }
}

document.getElementById("attackButton").addEventListener("click", async () => {
  if (document.querySelector(".game").classList.contains("multiplayer-active")) { window.mpAttack?.("normal"); return; }
  if (attacking || tempoRecuperacao(playerId) > 0 || playerHealth <= 0 || enemyHealth <= 0 || playerEnergy < ENERGIA_ATAQUE_COMUM) {
    if (playerEnergy < ENERGIA_ATAQUE_COMUM) document.getElementById("statusText").textContent = "Energia insuficiente!";
    else if (playerHealth <= 0 || tempoRecuperacao(playerId) > 0) document.getElementById("statusText").textContent = "Este Pokémon não pode lutar agora.";
    return;
  }
  await Promise.race([
    Promise.all([carregarTiposPokemon(playerId), carregarTiposPokemon(enemyId)]),
    new Promise((resolver) => setTimeout(resolver, 600))
  ]);
  attacking = true;
  const epoca = window.batalhaEpoca;
  playerEnergy -= ENERGIA_ATAQUE_COMUM;
  passarCooldownsHab(playerId);
  atualizarVida();

  const player = document.getElementById("playerSprite");
  const enemy = document.getElementById("enemySprite");
  const attackButton = document.getElementById("attackButton");
  const status = document.getElementById("statusText");

  const tipoGolpe = tiposPokemon(playerId)[Math.floor(Math.random() * tiposPokemon(playerId).length)] || "normal";
  const golpe = nomeGolpePorTipo(tipoGolpe);

  attackButton.disabled = true;
  status.textContent = pegarPokemon(playerId) + " usou " + golpe;

  player.classList.remove("attacking");
  enemy.classList.remove("hit");
  void player.offsetWidth;
  player.classList.add("attacking");

  setTimeout(() => {
    if (epoca !== window.batalhaEpoca) return;
    enemy.classList.add("hit");
    const multiplicador = adaptarMult(multiplicadorTipo(tipoGolpe, tiposPokemon(enemyId)), tipoGolpe);
    const danoJogadorBase = aplicarDefesaEspecial(enemyId, Math.floor((1 + Math.floor(Math.random() * playerStrength)) * multiplicador * fatorForca() * honraFatorDefesaInimigo()), multiplicador);
    const fxJ = fxJogadorAtaca(danoJogadorBase, multiplicador);
    const danoJogador = fxJ.dmg;
    mostrarEficacia("enemy", fxJ.esquivou ? "esquivou" : fxJ.mult);
    const reflNormal = refletirEspelhoInimigo(danoJogador);
    if (!reflNormal) enemyHealth = Math.max(0, enemyHealth - danoJogador);
    atualizarVida();
    const avisoTipo = multiplicador === 0 ? " Não causou efeito!" : fxJ.mult > 1 ? " Foi super eficaz!" : multiplicador < 1 ? " Não foi muito eficaz..." : "";
    status.textContent = `${pegarPokemon(playerId)} causou ${danoJogador} de dano!${avisoTipo}${danoJogador > 0 ? avisoDefesaEspecial(enemyId, multiplicador) : ""}${fxJ.texto}`;
    if (reflNormal) status.textContent = `🪞 ${pegarPokemon(enemyId)} devolveu o ataque! ${reflNormal} de dano voltou para ${pegarPokemon(playerId)}!`;
    status.textContent += " Aguarde a resposta do inimigo...";
  }, 230);

  setTimeout(() => { if (epoca === window.batalhaEpoca) resolverTurnoInimigo(status); }, TEMPO_CONTRA_ATAQUE);

  setTimeout(() => {
    if (epoca !== window.batalhaEpoca) return;
    player.classList.remove("attacking");
    enemy.classList.remove("hit");
    attackButton.disabled = playerHealth <= 0 || enemyHealth <= 0;
    attacking = false;
    if (enemyHealth > 0) status.textContent = "Ataque concluído! Você pode atacar novamente." + (avisoEfeito ? " " + avisoEfeito : "");
  }, TEMPO_FIM_TURNO);
});

document.getElementById("attackButton2").addEventListener("click", async () => {
  if (document.querySelector(".game").classList.contains("multiplayer-active")) {
    const mmDuelo = window.mpMonAtual?.();
    const skDuelo = mmDuelo && typeof mpSkillsDe === "function" ? mpSkillsDe(mmDuelo)[0] : habilidadeEquipada();
    if (skDuelo) window.mpAttack?.("skill", skDuelo, 0); else window.mpAttack?.("heavy");
    return;
  }
  const equipada = habilidadeEquipada();
  if (window.exclusivasEscolha?.(equipada)) return;
  if (equipada) { usarHabilidadeSolo(equipada); return; }

  const status = document.getElementById("statusText");
  if (attacking || playerHealth <= 0 || enemyHealth <= 0) return;
  if (cooldownAtaquePesado() > 0) {
    status.textContent = `Ataque pesado disponível em ${cooldownAtaquePesado()} turno${cooldownAtaquePesado() > 1 ? "s" : ""}.`;
    return;
  }
  if (playerEnergy < ENERGIA_ATAQUE_PESADO) {
    status.textContent = "Energia insuficiente para o ataque pesado!";
    return;
  }

  await Promise.race([
    Promise.all([carregarTiposPokemon(playerId), carregarTiposPokemon(enemyId)]),
    new Promise((resolver) => setTimeout(resolver, 600))
  ]);
  attacking = true;
  const epoca = window.batalhaEpoca;
  playerEnergy -= ENERGIA_ATAQUE_PESADO;
  passarCooldownsHab(playerId, "pesado");
  cooldownsAtaquePesado[playerId] = 5;
  localStorage.setItem("cooldownsAtaquePesado", JSON.stringify(cooldownsAtaquePesado));
  const danoMaximoPesado = 50 + (playerLevel - 1) * 30;
  const multiplicadorPesado = adaptarMult(multiplicadorTipo("normal", tiposPokemon(enemyId)), "normal");
  const danoPesadoBase = aplicarDefesaEspecial(enemyId, Math.floor((10 + Math.floor(Math.random() * (danoMaximoPesado - 9))) * multiplicadorPesado * fatorForca() * honraFatorDefesaInimigo()), multiplicadorPesado);
  const fxP = fxJogadorAtaca(danoPesadoBase, multiplicadorPesado);
  const dano = fxP.dmg;
  mostrarEficacia("enemy", fxP.esquivou ? "esquivou" : fxP.mult);
  const reflPesado = refletirEspelhoInimigo(dano);
  if (!reflPesado) enemyHealth = Math.max(0, enemyHealth - dano);
  atualizarVida();
  const avisoPesado = multiplicadorPesado === 0 ? " Não causou efeito!" : fxP.mult > 1 ? " Foi super eficaz!" : multiplicadorPesado < 1 ? " Não foi muito eficaz..." : "";
  status.textContent = `Ataque pesado causou ${dano} de dano!${avisoPesado}${dano > 0 ? avisoDefesaEspecial(enemyId, multiplicadorPesado) : ""}${fxP.texto}`;
  if (reflPesado) status.textContent = `🪞 ${pegarPokemon(enemyId)} devolveu o ataque! ${reflPesado} de dano voltou para ${pegarPokemon(playerId)}!`;
  status.textContent += " Aguarde a resposta do inimigo...";

  if (enemyHealth <= 0) {
    tratarVitoria(status);
    atualizarXp();
    window.megaPassarTurno?.();
    attacking = false;
    return;
  }

  setTimeout(() => {
    if (epoca !== window.batalhaEpoca) return;
    resolverTurnoInimigo(status);
    attacking = false;
  }, TEMPO_FIM_TURNO);
});

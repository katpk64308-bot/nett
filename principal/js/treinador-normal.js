// ===== Treinador no modo normal + Loja do Triturador =====
// Fluxo: (depois de 1 vitória sua começa a chance de) aparecer um treinador no lugar do Pokémon selvagem -> painel: CONTINUAR | DESISTIR
//  - CONTINUAR: o treinador manda 1 Pokémon aleatório, com nível igual ou MAIOR que o normal (status sorteados pelo nível)
//  - Vencer:    painel vira LOJA | DESISTIR  (a loja do Triturador vende MT e poções)
//  - DESISTIR:  volta para os Pokémon selvagens e o painel volta ao normal
(function () {
  const VITORIAS_PARA_TREINADOR = 1;   // só depois de você derrotar 1 Pokémon a chance de aparecer um treinador começa (mude aqui)
  const CHANCE_TREINADOR = 0.011;      // chance (1,1%) a cada novo inimigo, depois de liberada pelas vitórias (mude aqui)
  const NIVEL_EXTRA_MAX = 5;       // o Pokémon do treinador ganha de 0 a +5 níveis em cima do nível normal
  const DERROTAS_PARA_FUGIR = 5;   // se o treinador derrotar 5 Pokémon seus, ele vai embora (igual ao Mega)
  const QTD_MT = 9;                // MT à venda (a maior parte da loja)
  const DIAM_MT = [100, 200, 400, 800, 1500];   // preço em 💠 por faixa da MT: status, fraca, média, forte, suprema
  const POCOES = [                 // [tipo, nome, preço em 💠] — só 3 sorteadas por visita
    ["pocaoCura1", "🧪 Poção de cura 1 (20%)", 10],
    ["pocaoCura3", "🧪 Poção de cura 3 (60%)", 25],
    ["pocaoCura5", "🧪 Poção de cura 5 (100%)", 45],
    ["pocaoEnergia", "⚡ Poção de energia (15%)", 20],
    ["xpPocao1", "📗 Poção de XP 1", 30],
    ["xpPocao2", "📘 Poção de XP 2", 60],
    ["pocaoDinheiro1", "💰 Poção de dinheiro 1 (2x, 15 min)", 40],
    ["pocaoEspinho", "🌵 Poção de espinhos (3 turnos)", 35],
  ];
  const QTD_POCOES = 3;

  const T = { fase: null, spawn: false, pular: false, nome: "", avatar: "", estoque: null, extra: 0, derrotas: 0, vitorias: 0 };
  const jogo = () => document.querySelector(".game");
  const statusEl = () => document.getElementById("statusText");
  const spriteInimigo = () => document.getElementById("enemySprite");
  const fmt = (n) => (typeof fmtNum === "function" ? fmtNum(n) : String(n));

  // ---------- CSS ----------
  const css = document.createElement("style");
  css.textContent = `
  .game.tn-painel .action-row > *:not(.tn-btn){display:none !important}
  .game.tn-painel .action-row{grid-template-columns:repeat(2,minmax(0,1fr)) !important}
  .game.tn-painel .nameplate.enemy{display:none !important}
  .game.tn-painel .trainer-hud.me img{transform:scaleX(-1)}
  .tn-btn{display:none;min-height:40px !important;font-weight:800 !important;font-size:14px !important}
  .game.tn-painel .tn-btn{display:block}
  #tnCampo{position:absolute;z-index:4;display:none;flex-direction:column;align-items:center;justify-content:flex-end;pointer-events:none}
  #tnCampo.on{display:flex}
  #tnCampo.tn-lado{z-index:1}
  #tnCampo.tn-lado small{display:none}
  .game.tn-luta #enemySprite{z-index:6 !important}
  .game.tn-luta #captureButton{display:none !important}
  #tnCampo img{flex:1 1 0;min-height:0;height:100%;width:auto;max-width:100%;object-fit:contain;object-position:50% 100%;image-rendering:pixelated;filter:drop-shadow(0 4px 4px #000a)}
  #tnCampo small{background:#000a;color:#fff;border-radius:6px;padding:1px 6px;font-size:11px}
  #tnLoja{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;padding:10px;background:rgba(6,5,10,.82);backdrop-filter:blur(3px);box-sizing:border-box}
  #tnLoja .tn-caixa{width:100%;max-width:780px;max-height:94vh;display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;border:1px solid #7a5428;border-radius:18px;background:#1b130c;color:#f6ead8;box-shadow:0 24px 70px #000c,inset 0 1px 0 #ffffff14}
  #tnLoja .tn-topo{display:flex;align-items:center;gap:10px;padding:10px 12px 10px 16px;background:linear-gradient(180deg,#432c16,#2b1c0f);border-bottom:1px solid #7a5428}
  #tnLoja .tn-topo h2{flex:1;min-width:0;margin:0;font-size:19px;line-height:1.2}
  #tnLoja .tn-saldo{display:flex;align-items:baseline;gap:6px;padding:6px 14px;border-radius:999px;background:#0009;border:1px solid #4fb8e866;color:#c4ecff;font-size:17px;font-weight:800;white-space:nowrap}
  #tnLoja .tn-saldo small{font-size:11px;font-weight:600;color:#8fbfd6}
  #tnLoja .tn-x{flex:none;width:38px;height:38px;border-radius:50%;border:1px solid #7a5428;background:#0006;color:#f6ead8;font-size:18px;line-height:1;cursor:pointer}
  #tnLoja .tn-corpo{overflow-y:auto;padding:2px 14px 16px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
  #tnLoja h3{display:flex;align-items:baseline;gap:8px;margin:16px 0 8px;font-size:16px;color:#ffcf7a}
  #tnLoja h3 small{font-size:12px;font-weight:400;color:#b79d7a}
  #tnLoja .tn-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px}
  #tnLoja .tn-item{display:flex;align-items:center;gap:12px;padding:10px 10px 10px 12px;border-radius:12px;background:#2a1d12;border:1px solid #3f2c19;border-left:4px solid var(--c,#ffb84a)}
  #tnLoja .tn-item.novo{animation:tnFlash .9s ease-out}
  @keyframes tnFlash{0%{background:#4a6b2f;box-shadow:0 0 0 2px #8be36a}100%{background:#2a1d12;box-shadow:0 0 0 0 transparent}}
  #tnLoja .tn-ico{flex:none;width:54px;height:54px;display:grid;place-items:center;border-radius:12px;border:2px solid var(--c,#ffb84a);background:#0006;font-size:28px;line-height:1}
  #tnLoja .tn-ico img{width:38px !important;height:38px !important}
  #tnLoja .tn-info{flex:1;min-width:0}
  #tnLoja .tn-nome{font-size:14px;font-weight:700;line-height:1.25;overflow-wrap:anywhere}
  #tnLoja .tn-meta{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-top:5px;font-size:12px;color:#b79d7a}
  #tnLoja .tn-chip{padding:1px 8px;border-radius:999px;background:var(--f);color:#1b130c;font-size:11px;font-weight:800}
  #tnLoja .tn-tem b{color:#f6ead8}
  #tnLoja .tn-comprar{flex:none;min-width:86px;padding:7px 10px;border:0;border-bottom:3px solid #1d8a52;border-radius:10px;background:#2fbf71;color:#fff;font-weight:800;font-size:15px;line-height:1.15;cursor:pointer;white-space:nowrap}
  #tnLoja .tn-comprar:active:not(:disabled){transform:translateY(2px);border-bottom-width:1px}
  #tnLoja .tn-comprar small{display:block;margin-top:1px;font-size:10px;font-weight:600;opacity:.85}
  #tnLoja .tn-comprar:disabled{background:#3b3027;border-bottom-color:#241c15;color:#8d7d6a;cursor:not-allowed}
  #tnLoja button:focus-visible{outline:3px solid #ffd98a;outline-offset:2px}
  @media (prefers-reduced-motion:reduce){#tnLoja .tn-item.novo{animation:none}}
  @media (max-width:420px){#tnLoja .tn-grade{grid-template-columns:1fr}}`;
  document.head.appendChild(css);

  // ---------- Botões do painel ----------
  const linha = document.querySelector(".action-row");
  const bA = document.createElement("button"); bA.type = "button"; bA.className = "tn-btn"; bA.id = "tnBtnA";
  const bB = document.createElement("button"); bB.type = "button"; bB.className = "tn-btn"; bB.id = "tnBtnB";
  linha.append(bA, bB);

  function painel(a, b) {
    bA.textContent = a; bB.textContent = b;
    jogo().classList.add("tn-painel");
    window.desistirCooldown?.();                    // DESISTIR do painel só libera após 0,3 s
  }
  function painelNormal() { jogo().classList.remove("tn-painel"); }

  // ---------- Treinador em campo (no lugar do Pokémon inimigo) ----------
  const campo = document.createElement("div");
  campo.id = "tnCampo";
  (spriteInimigo()?.parentElement || document.querySelector(".arena")).appendChild(campo);
  const avatarPronto = import("./avatar.js?v=av10").catch(() => null);
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  const limpo = (n) => n.replace(/\(.*?\)/g, "").replace(/(B2W2|HGSS|Platinum|Front|BW)$/i, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/\s+/g, " ").trim();

  async function mostrarTreinador(lado) {
    const mod = await avatarPronto;
    if (!T.avatar && mod && mod.TREINADORES) {
      const arq = mod.TREINADORES[Math.floor(Math.random() * mod.TREINADORES.length)];
      T.avatar = slug(arq); T.nome = limpo(arq) || arq;
    }
    if (!T.nome) T.nome = "Treinador";
    const img = mod && T.avatar && mod.AVATAR_OK(T.avatar) ? mod.imgAvatar(T.avatar, "tn-img") : '<span style="font-size:80px">🧑</span>';
    campo.innerHTML = img;
    const sp = spriteInimigo();
    campo.classList.toggle("tn-lado", !!lado);
    jogo().classList.toggle("tn-luta", !!lado);
    if (sp) {
      if (lado) {   // na luta: treinador ao lado e um pouco acima do Pokémon dele, por trás (z-index menor)
        const w = sp.offsetWidth * 1.0, h = sp.offsetHeight * 1.0, pai = sp.parentElement;
        const esq = Math.min(sp.offsetLeft + sp.offsetWidth * 1.0, (pai?.clientWidth || 9999) - w * 0.8);   // do outro lado (direita), sem sair da tela
        campo.style.width = w + "px"; campo.style.height = h + "px";
        campo.style.left = esq + "px"; campo.style.top = Math.max(4, sp.offsetTop - h * 0.45) + "px";
        sp.style.visibility = "";
      } else {
        campo.style.left = sp.offsetLeft + "px"; campo.style.top = sp.offsetTop + "px";
        campo.style.width = sp.offsetWidth + "px"; campo.style.height = sp.offsetHeight + "px";
        sp.style.visibility = "hidden";
      }
    }
    campo.classList.add("on");
  }
  function esconderTreinador() {
    campo.classList.remove("on", "tn-lado");
    jogo().classList.remove("tn-luta");
    const sp = spriteInimigo(); if (sp) sp.style.visibility = "";
  }

  // ---------- Fluxo ----------
  function modoNormal() {
    if (document.querySelector(".game")?.classList.contains("multiplayer-active")) return false;
    if (typeof teamMode !== "undefined" && teamMode) return false;
    if (typeof RAID !== "undefined" && RAID && RAID.ativo) return false;
    return true;
  }
  function limpar() {
    T.fase = null; T.spawn = false; T.estoque = null; T.avatar = ""; T.nome = ""; T.mega = null;
    painelNormal(); esconderTreinador(); fecharLoja();
  }
  function novoNormal(pularTreinador) {
    T.pular = !!pularTreinador;
    try { novoInimigoNormal(); } finally { T.pular = false; }
  }

  // Chamado no começo de novoInimigoNormal(). Retorna true se o treinador assumiu a tela.
  function interceptar() {
    if (T.spawn) return false;                       // é o Pokémon do treinador: segue o fluxo normal
    if (T.fase) limpar();                            // qualquer outro inimigo novo cancela o treinador
    if (T.pular || !modoNormal() || T.vitorias < VITORIAS_PARA_TREINADOR || Math.random() >= CHANCE_TREINADOR) return false;
    // as vitórias NÃO zeram aqui: se o jogador desistir (ou o treinador fugir), a chance continua liberada; só zera ao derrotar o treinador
    T.fase = "oferta";
    mostrarTreinador();
    statusEl().textContent = "Um treinador quer te desafiar! Continuar ou desistir?";
    painel("CONTINUAR", "DESISTIR");
    bA.onclick = continuar;
    bB.onclick = desistir;
    return true;
  }

  function continuar() {
    if (T.fase !== "oferta") return;
    T.fase = "luta"; T.derrotas = 0;
    painelNormal(); esconderTreinador();
    T.spawn = true;
    T.extra = Math.floor(Math.random() * (NIVEL_EXTRA_MAX + 1));
    try { novoInimigoNormal(); } finally { T.spawn = false; }
    mostrarTreinador(true);
    statusEl().textContent = `O treinador enviou ${pegarPokemon(enemyId)}! (Nível ${enemyLevel})`;
  }
  function desistir() {
    limpar();
    novoNormal(true);   // volta para os Pokémon selvagens, painel normal
  }

  // Chamado quando um Pokémon SEU cai. Retorna true se o treinador foi embora.
  function jogadorCaiu(status) {
    if (T.fase !== "luta") return false;
    T.derrotas++;
    if (T.derrotas < DERROTAS_PARA_FUGIR) {
      status.textContent += ` 🧑 O treinador já derrotou ${T.derrotas}/${DERROTAS_PARA_FUGIR} dos seus Pokémon!`;
      return false;
    }
    const nome = T.nome || "treinador";
    const token = ++window.batalhaEpoca;
    status.textContent = `🧑 ${nome} derrotou ${DERROTAS_PARA_FUGIR} dos seus Pokémon e foi embora...`;
    T.fase = null;                                   // sem recompensa/loja: ele fugiu
    esconderTreinador();
    window.desaparecerPokemon?.("enemy");
    setTimeout(() => {
      if (token !== window.batalhaEpoca) return;
      limpar();
      T.pular = true;                                // volta para um selvagem (não sorteia outro treinador já em seguida)
      try { window.forcarInimigoNormal?.(); } finally { T.pular = false; }
    }, 2500);
    return true;
  }

  // Chamado quando o inimigo cai. Retorna true se era o Pokémon do treinador.
  function aoVencer(status) {
    if (T.fase !== "luta") { if (modoNormal()) T.vitorias++; return false; }   // vitória comum: conta para o próximo treinador
    T.fase = "vitoria";
    T.vitorias = 0;                                  // treinador derrotado: só agora precisa de mais 1 vitória para liberar o próximo
    mostrarTreinador();
    status.textContent += " Você venceu o treinador!";
    painel("LOJA", "DESISTIR");
    bA.onclick = abrirLoja;
    bB.onclick = desistir;
    return true;
  }

  // O Pokémon do treinador: mesmo nível do normal ou mais (status sorteados pelo nível em inimigo-status.js)
  const prepOriginal = window.prepararVida;
  window.prepararVida = function (...a) {
    const r = prepOriginal.apply(this, a);
    if (T.spawn) T.mega = null;                      // Pokémon novo do treinador: ainda sem Mega/G-Max
    if (T.spawn && T.extra > 0) {
      enemyLevel = Math.min(NIVEL_MAXIMO, enemyLevel + T.extra);
      enemyMaxHealth = calcularVidaInimigo(enemyId, enemyLevel);
      enemyHealth = enemyMaxHealth;
      enemyMaxEnergy = sortearEnergia(enemyLevel);
      enemyEnergy = enemyMaxEnergy;
    }
    return r;
  };

  // ---------- Mega / G-Max do Pokémon do treinador ----------
  // Se o Pokémon que o treinador está usando tem Mega ou G-Max e a vida dele está em 60% ou menos,
  // a cada turno dele há 10% de chance de se transformar (uma vez por Pokémon). Dura até o Pokémon cair.
  // Mesmo efeito da Mega do jogador: +dano e -dano recebido (MEGA_CONFIG.danoExtra / defesaExtra).
  const MEGA_TREINADOR = { vidaMax: 0.60, chance: 0.10 };
  function formasDoTreinador() {
    const esp = especieDe(enemyId), lista = [];
    const m = typeof MEGA_FORMAS !== "undefined" ? MEGA_FORMAS[esp] : null, g = typeof GMAX_FORMAS !== "undefined" ? GMAX_FORMAS[esp] : null;
    (m || []).forEach((f) => lista.push({ id: f.id, tipo: "mega" }));
    (g || []).forEach((f) => lista.push({ id: f.id, tipo: "gmax" }));
    return lista;
  }
  function tentarMegaTreinador() {
    if (T.fase !== "luta" || T.mega || !(enemyHealth > 0) || !(playerHealth > 0)) return false;
    if (enemyHealth / Math.max(1, enemyMaxHealth) > MEGA_TREINADOR.vidaMax) return false;
    const formas = formasDoTreinador();
    if (!formas.length || Math.random() >= MEGA_TREINADOR.chance) return false;
    T.mega = formas[Math.floor(Math.random() * formas.length)];
    try { mostrarPokemonAgora(enemyId, "enemy"); } catch (_) {}
    return true;
  }
  const _megaSpriteTn = window.megaSprite;
  window.megaSprite = function (lado = "player") {
    if (lado === "enemy" && T.mega && T.fase === "luta") return T.mega.id;
    return _megaSpriteTn.apply(this, arguments);
  };
  const _turnoTn = window.resolverTurnoInimigo;
  if (typeof _turnoTn === "function") {
    window.resolverTurnoInimigo = function (status) {
      const virou = tentarMegaTreinador();
      const aviso = virou ? `${T.mega.tipo === "gmax" ? "🦖" : "⚡"} ${T.nome || "O treinador"} fez ${pegarPokemon(enemyId).replace(/-/g, " ")} ${T.mega.tipo === "gmax" ? "GIGANTAMAX" : "MEGA EVOLUIR"}! ` : "";
      const r = _turnoTn.apply(this, arguments);
      if (virou && status) status.textContent = aviso + status.textContent;
      return r;
    };
  }
  const _danoTn = window.danoDoInimigo;
  window.danoDoInimigo = function (level) {
    const d = _danoTn.apply(this, arguments);
    return T.mega && T.fase === "luta" ? Math.floor(d * (1 + MEGA_CONFIG.danoExtra / 100)) : d;
  };
  const _defTn = window.aplicarDefesaEspecial;
  window.aplicarDefesaEspecial = function (id, dano, mult) {
    let r = _defTn.apply(this, arguments);
    if (T.mega && T.fase === "luta" && id === enemyId && id !== playerId && r > 0) r = Math.max(1, Math.floor(r * (1 - MEGA_CONFIG.defesaExtra / 100)));
    return r;
  };

  // ---------- Loja do Triturador ----------
  function gerarEstoque() {
    const mts = [];
    try {
      const pool = MT_CHAVES.slice();
      while (mts.length < QTD_MT && pool.length) {
        const k = mtSortearPonderado(pool);
        pool.splice(pool.indexOf(k), 1);
        const tp = (mtHab(k) || {}).tipo;
        mts.push({ tipo: k, nome: `MT ${mtNome(k)} (${MT_NOME_FAIXA[mtFaixa(k)]})`, rotulo: mtNome(k), faixa: mtFaixa(k), cor: (typeof GOLPES_COR_TIPO !== "undefined" && GOLPES_COR_TIPO[tp]) || "#ffd54a", icone: mtIcone(tp, 38), preco: DIAM_MT[mtFaixa(k)] });
      }
    } catch (_) {}
    const pocoes = POCOES.slice().sort(() => Math.random() - 0.5).slice(0, QTD_POCOES).map(([tipo, nome, preco]) => ({ tipo, nome, preco }));
    return { mts, pocoes };
  }
  const precoFinal = (p) => p.preco;
  const diamantes = () => Number(itens.diamante || 0);
  function fecharLoja() { const m = document.getElementById("tnLoja"); if (m) m.style.display = "none"; }
  const COR_FAIXA = ["#9db4d4", "#76d68f", "#f2c14e", "#ff8a47", "#e070ff"];   // status, fraca, média, forte, suprema
  const COR_POCAO = { pocaoCura: "#5fdc90", pocaoEnergia: "#ffd54a", xpPocao: "#62adff", pocaoDinheiro: "#f2c14e", pocaoEspinho: "#9be36a" };
  const corPocao = (tipo) => { const k = Object.keys(COR_POCAO).find((x) => tipo.startsWith(x)); return k ? COR_POCAO[k] : "#ffb84a"; };
  function abrirLoja(comprado) {
    if (!T.estoque) T.estoque = gerarEstoque();
    let m = document.getElementById("tnLoja");
    if (!m) { m = document.createElement("section"); m.id = "tnLoja"; document.body.appendChild(m); }
    const rolagem = m.querySelector(".tn-corpo") ? m.querySelector(".tn-corpo").scrollTop : 0;
    const linhaItem = (p) => {
      const pr = precoFinal(p), falta = pr - diamantes();
      let icone, nome, meta = "", cor;
      if (p.faixa !== undefined) {            // MT
        icone = p.icone; nome = `MT ${p.rotulo}`; cor = p.cor;
        meta = `<span class=\"tn-chip\" style=\"--f:${COR_FAIXA[p.faixa]}\">${MT_NOME_FAIXA[p.faixa]}</span>`;
      } else {                                // poção
        const mm = p.nome.match(/^(\S+)\s+(.*?)(?:\s*\((.*)\))?$/u) || [null, "", p.nome, ""];
        icone = mm[1]; nome = mm[2]; cor = corPocao(p.tipo);
        if (mm[3]) meta = `<span>${mm[3]}</span>`;
      }
      return `<div class=\"tn-item${comprado === p.tipo ? " novo" : ""}\" style=\"--c:${cor || "#ffb84a"}\">`
        + `<div class=\"tn-ico\">${icone || ""}</div>`
        + `<div class=\"tn-info\"><div class=\"tn-nome\">${nome}</div><div class=\"tn-meta\">${meta}<span class=\"tn-tem\">Você tem <b>${itens[p.tipo] || 0}</b></span></div></div>`
        + `<button type=\"button\" class=\"tn-comprar\" data-t=\"${p.tipo}\" ${falta > 0 ? "disabled" : ""}>${fmt(pr)} 💠${falta > 0 ? `<small>faltam ${fmt(falta)}</small>` : ""}</button></div>`;
    };
    m.innerHTML = `<div class=\"tn-caixa\" role=\"dialog\" aria-label=\"Loja do Triturador\">`
      + `<div class=\"tn-topo\"><h2>🪓 Loja do Triturador</h2><div class=\"tn-saldo\">💠 ${fmt(diamantes())} <small>diamantes</small></div><button type=\"button\" class=\"tn-x\" aria-label=\"Fechar loja\">✕</button></div>`
      + `<div class=\"tn-corpo\"><h3>MT <small>uso único</small></h3><div class=\"tn-grade\">${T.estoque.mts.map(linhaItem).join("") || "<p>Sem MT hoje.</p>"}</div>`
      + `<h3>Poções</h3><div class=\"tn-grade\">${T.estoque.pocoes.map(linhaItem).join("")}</div></div></div>`;
    m.style.display = "flex";
    m.querySelector(".tn-corpo").scrollTop = rolagem;
    m.querySelector(".tn-x").onclick = fecharLoja;
    m.onclick = (e) => { if (e.target === m) fecharLoja(); };
    m.querySelectorAll(".tn-comprar").forEach((b) => {
      b.onclick = () => {
        const p = [...T.estoque.mts, ...T.estoque.pocoes].find((x) => x.tipo === b.dataset.t);
        if (!p) return;
        const pr = precoFinal(p);
        if (diamantes() < pr) return;
        itens.diamante = diamantes() - pr;
        itens[p.tipo] = (itens[p.tipo] || 0) + 1;
        salvarInventario();
        try { atualizarInventario(); } catch (_) {}
        statusEl().textContent = `Comprou ${p.nome.replace(/^\S+\s/, "")} por ${fmt(pr)} 💠.`;
        abrirLoja(p.tipo);
      };
    });
  }

  // Pokémon do treinador: sorteio uniforme entre TODOS os Pokémon (sem peso de raridade, sem shiny)
  function sortearId(evitarEspecie) {
    const ids = [];
    for (let n = 1; n <= 1025; n++) if (POKEMONS_POR_ID[n] && n !== evitarEspecie) ids.push(n);
    return ids[Math.floor(Math.random() * ids.length)];
  }
  const semCaptura = () => T.fase === "luta" || T.fase === "vitoria";

  window.treinadorNormal = { sortearId, semCaptura, interceptar, aoVencer, jogadorCaiu, limpar, estado: T };
})();

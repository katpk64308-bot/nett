// ===== TUTORIAL (Extras > TUTORIAL) =====
// Tela com o painel do jogador no centro (toque nas partes para ver o que cada uma faz)
// + guia das MT (faixas de força e tipos).
(function () {
  const $ = (id) => document.getElementById(id);

  // ---------- Conteúdo ----------
  const PARTES = {
    status: { t: "📊 Vida, XP e Energia", d: "<b>Vida</b>: chegando a 0, o Pokémon cai. <b>XP</b>: enche quando você vence e faz o Pokémon subir de nível. <b>Energia</b>: é gasta ao atacar e usar golpes — sem energia você não ataca, então use DEFENDER para recuperar." },
    atacar: { t: "⚔️ Atacar! (ataque principal)", d: "É o ataque básico do seu Pokémon. Gasta <b>30 de energia</b> e causa dano normal. Quanto maior o nível e os pontos de Dano, mais forte ele bate. Use quando quiser economizar os golpes." },
    golpes: { t: "💥 Habilidades (golpes)", d: "Cada Pokémon tem <b>4 golpes</b>. Os 3 primeiros são fixos da espécie e o 4º varia. Cada golpe tem <b>tipo</b> (a cor), <b>poder</b>, <b>custo de energia</b> e <b>recarga</b> (turnos para usar de novo). Alguns causam dano, outros dão efeitos: curar, aumentar o ataque, queimar, reduzir o dano do inimigo... Golpe do tipo forte contra o inimigo causa <b>SUPER EFICAZ</b>. Com uma <b>MT</b> você troca um desses golpes por outro." },
    defender: { t: "🛡️ DEFENDER", d: "Gasta o seu turno, mas <b>recupera 25% da energia máxima</b> (no mínimo 10) e <b>reduz em 60% o dano</b> do próximo golpe do inimigo. Também faz as recargas dos golpes andarem. Ótimo quando a energia acaba ou quando o inimigo vai bater forte." },
    mega: { t: "⚡ MEGA", d: "O contador (ex.: 9/10) conta seus <b>ataques</b>: a cada 10 o botão vira <b>MEGA!</b> (amarelo). Se o seu Pokémon tem Mega Evolução ou G-Max, tocar nele transforma o Pokémon por <b>25 turnos</b>, com mais dano, mais defesa e energia extra." },
    trocar: { t: "🔁 TROCAR", d: "Troca o Pokémon em campo por outro do seu inventário. Útil quando o seu está com pouca vida ou em desvantagem de tipo." },
    desistir: { t: "🏳️ DESISTIR", d: "Foge da batalha atual e chama outro inimigo (você não ganha XP nem moedas dele). Quando aparecer um treinador, é o botão para recusar o desafio." },
    menu: { t: "☰ MENU", d: "Abre o menu do jogo: inventário, loja, configurações, Extras (Pokédex, missões, Hunter...) e mais." },
    capturar: { t: "🎯 Onde e como capturar", d: "Toque no botão <b>🌐 (Honra)</b>, no canto da tela. Lá aparecem suas <b>Pokébolas</b> — toque numa delas para tentar capturar o Pokémon inimigo. Dica: <b>diminua a vida e a energia do inimigo</b> antes, porque quanto mais fraco ele estiver, mais fácil a captura. Compre Pokébolas na loja. <b>Pokémon de treinador não pode ser capturado.</b>" },
  };

  const FAIXAS = [
    ["Status", 1, "Golpes <b>sem dano</b>: curam, dão bônus para você ou enfraquecem o inimigo. Servem para montar estratégia.", "normal"],
    ["Fraca", 1, "Golpes de dano baixo (poder até 55). Gastam pouca energia e recarregam rápido.", "bug"],
    ["Média", 10, "Dano médio (poder até 85). Equilíbrio entre custo e força.", "water"],
    ["Forte", 30, "Dano alto (poder até 110). Custam mais energia, mas resolvem a luta mais rápido.", "fire"],
    ["Suprema", 60, "Os golpes mais poderosos do jogo (poder acima de 110). Exigem nível alto.", "dragon"],
  ];

  // ---------- CSS ----------
  const css = document.createElement("style");
  css.textContent = `
  #tutorialPanel{position:fixed;inset:0;z-index:160;display:none;overflow-y:auto;background:radial-gradient(circle at 30% 0%,#24457a 0,#0d1426 55%,#070a14 100%);color:#fff;padding:18px 12px 40px;box-sizing:border-box;text-align:center}
  #tutorialPanel.open{display:block}
  #tutorialPanel h1{margin:6px 0 2px;font-size:30px;letter-spacing:6px;color:#ffd84a}
  #tutorialPanel h2{margin:26px 0 8px;font-size:18px;letter-spacing:2px;color:#ffd84a}
  #tutorialPanel .tt-sub{margin:0 auto 12px;max-width:520px;font-size:13px;opacity:.85}
  #tutorialClose{position:absolute;top:10px;right:10px;width:42px;height:42px;border-radius:50%;border:1px solid #fff4;background:#1c2438;color:#fff;font-size:22px;cursor:pointer}
  .tt-wrap{max-width:520px;margin:0 auto}
  .tt-painel{position:relative;padding:10px;border:2px solid #3b4a63;border-radius:14px;background:#10192b;box-shadow:0 6px 24px #000a}
  .tt-honra{position:absolute;top:-16px;right:-6px}
  .tt-p{cursor:pointer;border:2px solid transparent;transition:.15s}
  .tt-p.sel{border-color:#ffd84a !important;box-shadow:0 0 0 3px #ffd84a55}
  .tt-nome{display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-radius:10px;background:linear-gradient(90deg,#1f9a55,#2ab26a);font-weight:800;font-size:14px}
  .tt-nome span{background:#ffcf40;color:#3a2a00;border-radius:12px;padding:1px 8px;font-size:12px}
  .tt-barras{display:flex;gap:6px;margin:6px 0}
  .tt-barras div{flex:1;padding:3px;border-radius:10px;font-size:11px;font-weight:800}
  .tt-xp{background:#cdaa16;color:#222}.tt-en{background:#2a78d6}
  .tt-grid{display:grid;gap:6px;margin-top:6px}
  .tt-g3{grid-template-columns:repeat(3,1fr)}.tt-g4{grid-template-columns:repeat(4,1fr)}
  .tt-b{padding:10px 4px;border-radius:10px;font-weight:800;font-size:12px;color:#fff;text-align:center}
  .tt-azul{background:#2a64c8}.tt-marinho{background:#26365a}.tt-verm{background:#d93a3a}.tt-lar{background:#e98a2e}
  .tt-mega{background:#e9c92e;color:#3a2a00}.tt-vermesc{background:#d94a4a}
  .tt-info{margin:12px auto 0;max-width:520px;padding:12px 14px;border:2px solid #ffd84a;border-radius:12px;background:#1b2640;text-align:left;font-size:14px;line-height:1.45}
  .tt-info h3{margin:0 0 6px;font-size:16px;color:#ffd84a}
  .tt-card{margin:10px auto;max-width:520px;padding:12px;border-radius:12px;background:#17213a;border:1px solid #fff2;text-align:left;font-size:13px;line-height:1.45}
  .tt-faixa{display:flex;gap:10px;align-items:center;margin:8px auto;max-width:520px;padding:10px;border-radius:12px;background:#17213a;border:1px solid #fff2;text-align:left;font-size:13px;line-height:1.4}
  .tt-faixa b{display:block;font-size:15px;color:#ffd84a}
  .tt-faixa small{opacity:.8}
  .tt-tipos{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-width:520px;margin:8px auto}
  .tt-tipo{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 2px;border-radius:10px;background:#17213a;border:2px solid;font-size:12px;font-weight:800}
  `;
  document.head.appendChild(css);

  // ---------- HTML ----------
  const tipos = () => Object.keys(typeof NOMES_TIPOS_PT !== "undefined" ? NOMES_TIPOS_PT : {});
  const disco = (t, px) => (typeof mtIcone === "function" ? mtIcone(t, px) : "💿");
  const corTipo = (t) => (typeof GOLPES_COR_TIPO !== "undefined" && GOLPES_COR_TIPO[t]) || "#888";

  function montar() {
    let p = $("tutorialPanel");
    if (p) return p;
    p = document.createElement("section");
    p.id = "tutorialPanel";
    p.innerHTML = `
      <button id="tutorialClose" type="button" aria-label="Fechar">×</button>
      <h1>TUTORIAL</h1>
      <p class="tt-sub">Toque em cada parte do painel abaixo para ver o que ela faz.</p>
      <div class="tt-wrap">
        <div class="tt-painel">
          <div class="tt-p tt-honra tt-b tt-marinho" data-k="capturar" style="width:44px;height:44px;border-radius:50%;padding:0;line-height:40px;font-size:20px">🌐</div>
          <div class="tt-p tt-nome" data-k="status"><div>Pokémon ♀</div><span>LEVEL 100</span></div>
          <div class="tt-barras tt-p" data-k="status"><div class="tt-xp">XP: 50/100</div><div class="tt-en">ENERGIA: 300/300</div></div>
          <div class="tt-grid tt-g3">
            <div class="tt-p tt-b tt-marinho" data-k="menu">MENU</div>
            <div class="tt-p tt-b tt-azul" data-k="atacar">Atacar!</div>
            <div class="tt-p tt-b tt-marinho" data-k="defender">🛡️ DEFENDER</div>
          </div>
          <div class="tt-grid tt-g4">
            <div class="tt-p tt-b tt-verm" data-k="golpes">● PANCADA</div>
            <div class="tt-p tt-b tt-lar" data-k="golpes">● ARRANHÃO</div>
            <div class="tt-p tt-b tt-lar" data-k="golpes">● GOLPE 3</div>
            <div class="tt-p tt-b tt-lar" data-k="golpes">● GOLPE 4</div>
          </div>
          <div class="tt-grid tt-g3">
            <div class="tt-p tt-b tt-mega" data-k="mega">⚡ MEGA!</div>
            <div class="tt-p tt-b tt-marinho" data-k="trocar">TROCAR</div>
            <div class="tt-p tt-b tt-vermesc" data-k="desistir">DESISTIR</div>
          </div>
        </div>
        <div class="tt-info" id="ttInfo"></div>
        <div class="tt-card" id="ttCaptura"></div>
      </div>

      <h2>💿 MT — MÁQUINAS TÉCNICAS</h2>
      <p class="tt-sub">Cada MT é de <b>uso único</b> e ensina 1 golpe a 1 Pokémon (ele esquece um dos 4 que já sabe). Para usar: <b>ITENS › MT › escolha o Pokémon › escolha o golpe a esquecer</b>. Você consegue MT derrotando Mega/G-Max, completando Raids e comprando na <b>loja do Triturador</b> (aparece depois de vencer um treinador) com 💠.</p>
      <p class="tt-sub"><b>Força da MT:</b> quanto mais forte, mais cara e maior o nível mínimo do Pokémon.</p>
      <div id="ttFaixas"></div>

      <h2>🎨 TIPOS DAS MT</h2>
      <p class="tt-sub">A cor do disco mostra o tipo do golpe. O Pokémon só aprende a MT se for <b>do mesmo tipo do golpe</b> ou se esse golpe já fizer parte dos golpes naturais da espécie. Golpes de tipo forte contra o tipo do inimigo causam mais dano (veja a 📛 Tabela de tipos na batalha).</p>
      <div class="tt-tipos" id="ttTipos"></div>
    `;
    document.body.appendChild(p);

    $("ttFaixas").innerHTML = FAIXAS.map(([nome, nivel, desc, tipo]) =>
      `<div class="tt-faixa">${disco(tipo, 44)}<div><b>${nome}</b>${desc}<br><small>Nível mínimo do Pokémon: ${nivel}</small></div></div>`).join("");
    $("ttTipos").innerHTML = tipos().map((t) =>
      `<div class="tt-tipo" style="border-color:${corTipo(t)}">${disco(t, 40)}<span>${NOMES_TIPOS_PT[t]}</span></div>`).join("");
    $("ttCaptura").innerHTML = `<b style="color:#ffd84a">${PARTES.capturar.t}</b><br>${PARTES.capturar.d}`;

    const info = $("ttInfo");
    const mostrar = (k) => {
      const x = PARTES[k]; if (!x) return;
      info.innerHTML = `<h3>${x.t}</h3>${x.d}`;
      p.querySelectorAll(".tt-p").forEach((el) => el.classList.toggle("sel", el.dataset.k === k));
    };
    p.querySelectorAll(".tt-p").forEach((el) => { el.onclick = () => mostrar(el.dataset.k); });
    mostrar("atacar");

    $("tutorialClose").onclick = () => { p.classList.remove("open"); $("extrasMenu")?.classList.add("open"); };
    return p;
  }

  function abrir() {
    const p = montar();
    $("extrasMenu")?.classList.remove("open");
    p.classList.add("open");
    p.scrollTop = 0;
  }

  const bt = $("tutorialButton");
  if (bt) bt.addEventListener("click", abrir);
})();

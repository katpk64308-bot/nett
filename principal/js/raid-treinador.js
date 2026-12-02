// Modo Equipe e Raid solo: o TREINADOR aparece no lugar do Pokémon, na posição dele em campo.
//  1) No início da partida, até o jogador escolher o Pokémon que vai começar.
//  2) Quando o Pokémon em campo é derrotado, até o jogador escolher um Pokémon VIVO.
// (Raid em dupla usa outra lógica, no Firebase, e não é alterada aqui.)
(function () {
  const RT = { escolhendo: false, aoEscolher: null };

  const jogo = () => document.querySelector(".game");
  const statusEl = () => document.getElementById("statusText");
  const spriteJogador = () => document.getElementById("playerSprite");
  // Vale para a Raid solo e para o modo Equipe comum (a Raid em dupla usa o multiplayer e fica de fora).
  const equipeAtiva = () => typeof teamMode !== "undefined" && teamMode && !document.querySelector(".game")?.classList.contains("multiplayer-active");

  // Treinador em campo: mesmo "pai" do sprite do Pokémon, para usar as mesmas coordenadas.
  const campo = document.createElement("div");
  campo.id = "trainerField";
  campo.className = "trainer-field";
  (spriteJogador()?.parentElement || document.querySelector(".arena")).appendChild(campo);

  // O módulo de avatar é ES module: carrega por import() dinâmico (mesma versão dos outros, mesma instância).
  const avatarPronto = import("./avatar.js?v=av10").catch(() => null);

  function posicionar() {
    const sp = spriteJogador();
    if (!sp) return;
    // Exatamente onde fica o Pokémon do jogador. offset* não sofre com transform
    // (o sprite derrotado fica menor/deslocado pela animação).
    campo.style.left = sp.offsetLeft + "px";
    campo.style.top = sp.offsetTop + "px";
    campo.style.width = sp.offsetWidth + "px";
    campo.style.height = sp.offsetHeight + "px";
  }

  async function mostrarTreinador(msg) {
    const av = localStorage.getItem("pokemonAvatar") || "";
    const nome = (localStorage.getItem("pokemonPlayerName") || "").replace(/[&<>"']/g, "");
    const mod = await avatarPronto;
    const img = mod && mod.AVATAR_OK(av) ? mod.imgAvatar(av, "trainer-field-img") : '<span class="trainer-field-emoji">🧑</span>';
    campo.classList.toggle("sem-nome", !nome);
    campo.innerHTML = `${img}${nome ? `<small>${nome}</small>` : ""}`;
    posicionar();
    campo.classList.remove("saindo");
    campo.classList.remove("on"); void campo.offsetWidth; campo.classList.add("on");
    jogo().classList.add("treinador-campo");
  }

  function esconderTreinador() {
    jogo()?.classList.remove("treinador-campo");
    if (!campo.classList.contains("on")) return;
    campo.classList.add("saindo");
    setTimeout(() => { if (!RT.escolhendo) campo.classList.remove("on", "saindo"); }, 260);
  }

  function ligarCliques() {
    document.querySelectorAll(".team-roster-pokemon").forEach((b) => {
      b.onclick = () => escolher(Number(b.dataset.id));
    });
  }

  function abrirEscolha() {
    RT.escolhendo = true;
    teamSwapCd = 0;
    atualizarHudEquipe();   // redesenha o painel (e liga os cliques desta escolha)
    document.querySelector(".team-roster")?.classList.add("selecting");
    jogo().classList.add("team-selecting", "treinador-escolhendo");
  }

  function fecharEscolha() {
    RT.escolhendo = false;
    document.querySelector(".team-roster")?.classList.remove("selecting");
    jogo()?.classList.remove("team-selecting", "treinador-escolhendo");
  }

  function escolher(id) {
    if (!RT.escolhendo) return;
    if (!equipeAtiva()) { limpar(); return; }
    if (!teamMembers.includes(id)) return;
    const vivo = id === playerId ? playerHealth > 0 : Number(pokemonStats[id]?.health ?? 1) > 0;
    if (!vivo) { statusEl().textContent = "Esse Pokémon está derrotado. Escolha um Pokémon vivo!"; return; }

    const depois = RT.aoEscolher; RT.aoEscolher = null;
    fecharEscolha();
    esconderTreinador();
    if (id !== playerId) trocarPokemonEquipe(id, true);   // troca forçada: sem espera de turnos
    // Pokémon entra no lugar do treinador (se estava derrotado, mostrarPokemon já faz a entrada sozinho)
    const sp = spriteJogador();
    if (sp && sp.dataset.desaparecendo !== "1") {
      sp.classList.remove("fainting", "entering"); void sp.offsetWidth; sp.classList.add("entering");
      setTimeout(() => sp.classList.remove("entering"), 800);
    }
    statusEl().textContent = `${pegarPokemon(playerId)} entrou na batalha!`;
    depois?.();
  }

  async function comecarEscolha(msg) {
    RT.escolhendo = true;   // já bloqueia o resto enquanto o treinador aparece
    await mostrarTreinador(msg);
    if (!equipeAtiva()) { limpar(); return; }
    abrirEscolha();
    statusEl().textContent = msg;
  }

  function limpar() {
    RT.escolhendo = false; RT.aoEscolher = null;
    fecharEscolha();
    jogo()?.classList.remove("treinador-campo");
    campo.classList.remove("on", "saindo");
  }

  // Redesenhos do painel durante a escolha continuam usando a escolha do treinador.
  const hudOriginal = atualizarHudEquipe;
  atualizarHudEquipe = function () {
    const r = hudOriginal.apply(this, arguments);
    if (RT.escolhendo) ligarCliques();
    return r;
  };

  // 1) Raid solo: primeiro a contagem do sorteio (quem começa); DEPOIS dela o treinador aparece e o jogador escolhe o Pokémon.
  //    Chamado pelo raid.js (raidSorteio) quando a contagem termina; `continuar` inicia o 1º turno depois da escolha.
  window.raidTreinadorEscolha = function (continuar) {
    if (!equipeAtiva()) return false;
    RT.aoEscolher = continuar;
    comecarEscolha("Escolha seu Pokémon inicial!");
    return true;
  };

  // 1b) Modo Equipe comum: o listener de team-mode.js roda primeiro e liga o teamMode; depois o treinador entra.
  document.getElementById("startTeamButton")?.addEventListener("click", () => {
    if (!equipeAtiva() || (typeof RAID !== "undefined" && RAID.ativo)) return;
    RT.aoEscolher = null;
    comecarEscolha("Escolha seu Pokémon inicial!");
  });

  // 2) Pokémon derrotado: chamado pelo battle.js no lugar da troca automática.
  window.raidTreinadorTrocaForcada = function (status) {
    if (!equipeAtiva()) return false;
    teamSwapCd = 0;
    RT.aoEscolher = null;
    status.textContent = `${pegarPokemon(playerId)} foi derrotado! Escolha outro Pokémon.`;
    setTimeout(() => {   // espera a animação do Pokémon desaparecer
      if (equipeAtiva() && playerHealth <= 0 && !RT.escolhendo) comecarEscolha("Escolha um Pokémon vivo!");
    }, 1300);
    return true;
  };

  // Raid acabou/desistiu no meio da escolha: some com o treinador e fecha o painel.
  setInterval(() => {
    if ((RT.escolhendo || campo.classList.contains("on")) && !equipeAtiva()) limpar();
  }, 400);
  window.addEventListener("resize", () => { if (campo.classList.contains("on")) posicionar(); });
})();

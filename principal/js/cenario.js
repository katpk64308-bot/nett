(() => {
  const CENARIOS = [
    { arquivo: "normal1", nome: "Campo 1",     tipos: ["grass", "bug", "fairy"] },
    { arquivo: "normal2", nome: "Campo 2",     tipos: ["normal", "fighting", "fire"] },
    { arquivo: "normal3", nome: "Campo 3",     tipos: ["dark", "ghost", "psychic"] },
    { arquivo: "gelo1",   nome: "Gelo 1",      tipos: ["ice", "water", "flying"] },
    { arquivo: "gelo2",   nome: "Gelo 2",      tipos: ["steel", "ground", "electric"] },
    { arquivo: "gelo3",   nome: "Gelo 3",      tipos: ["dragon", "dark", "ghost"] },
    { arquivo: "trop1",   nome: "Tropical 1",  tipos: ["water", "flying", "grass"] },
    { arquivo: "trop2",   nome: "Tropical 2",  tipos: ["water", "fire", "fighting"] },
    { arquivo: "trop3",   nome: "Tropical 3",  tipos: ["dark", "ghost", "poison"] }
  ];
  const TOTAL = CENARIOS.length;
  const CHANCE_TROCAR = 0.4;
  const arena = document.querySelector(".arena");
  if (!arena) return;
  let atual = 1;

  const EXTENSOES = ["webp", "png"];
  const imagemDe = (n, i = 0) => `principal/img/${CENARIOS[n - 1].arquivo}.${EXTENSOES[i]}`;
  const urlCarregada = {};
  const guardadas = {};
  arena.style.backgroundColor = "#0b1a2e";

  function carregarImagem(n, tentativa = 0) {
    return new Promise((resolve) => {
      if (urlCarregada[n]) return resolve(urlCarregada[n]);
      if (tentativa >= EXTENSOES.length) return resolve(null);
      const im = new Image();
      im.onload = () => { urlCarregada[n] = imagemDe(n, tentativa); guardadas[n] = im; resolve(urlCarregada[n]); };
      im.onerror = () => resolve(carregarImagem(n, tentativa + 1));
      im.src = imagemDe(n, tentativa);
    });
  }
  // Só troca o fundo quando a nova imagem já está carregada E decodificada; até lá o fundo antigo continua
  // na tela (antes, trocar para uma imagem ainda não pronta deixava a arena preta por um instante).
  function aplicarFundo(n) {
    const url = urlCarregada[n] || imagemDe(n);
    const trocar = () => { if (atual === n) arena.style.backgroundImage = `url("${url}")`; };
    const im = guardadas[n];
    if (im) { if (im.decode) im.decode().then(trocar, trocar); else trocar(); return; }
    if (!arena.style.backgroundImage || arena.style.backgroundImage === "none") trocar();
  }

  const poolPorTipo = {};
  function carregarTipo(tipo) {
    if (poolPorTipo[tipo]) return;
    try {
      const salvo = JSON.parse(localStorage.getItem(`poolTipo_${tipo}`) || "null");
      if (Array.isArray(salvo) && salvo.length) { poolPorTipo[tipo] = salvo; return; }
    } catch (_) {}
    poolPorTipo[tipo] = [];
    fetch(`https://pokeapi.co/api/v2/type/${tipo}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        const ids = d.pokemon.map((p) => Number(String(p.pokemon.url).split("/").filter(Boolean).pop())).filter((n) => n >= 1 && n <= 1025);
        poolPorTipo[tipo] = ids;
        try { localStorage.setItem(`poolTipo_${tipo}`, JSON.stringify(ids)); } catch (_) {}
      })
      .catch(() => { delete poolPorTipo[tipo]; });
  }

  function definirCenario(n) {
    n = Number(n);
    if (!Number.isInteger(n) || n < 1 || n > TOTAL) return atual;
    atual = n;
    aplicarFundo(n);
    carregarImagem(n).then((url) => {
      if (atual !== n) return;
      if (url) aplicarFundo(n);
      else setTimeout(() => { if (atual === n) { delete urlCarregada[n]; carregarImagem(n).then(() => atual === n && aplicarFundo(n)); } }, 3000);
    });
    CENARIOS[n - 1].tipos.forEach(carregarTipo);
    return atual;
  }

  function sortearNumero(evitarAtual = true) {
    let n = 1 + Math.floor(Math.random() * TOTAL);
    while (evitarAtual && n === atual && TOTAL > 1) n = 1 + Math.floor(Math.random() * TOTAL);
    return n;
  }

  window.TOTAL_CENARIOS = TOTAL;
  window.CENARIOS = CENARIOS;
  window.BONUS_TIPO_CENARIO = 0.03;
  window.cenarioAtual = () => atual;
  window.tiposDoCenario = () => CENARIOS[atual - 1].tipos.slice();
  window.idsDoCenario = () => {
    const s = new Set();
    CENARIOS[atual - 1].tipos.forEach((t) => (poolPorTipo[t] || []).forEach((id) => s.add(id)));
    return [...s];
  };
  window.definirCenario = definirCenario;
  window.sortearNumeroCenario = sortearNumero;
  window.sortearCenario = () => definirCenario(sortearNumero());
  window.chanceTrocarCenario = () => {
    if (Math.random() < CHANCE_TROCAR) definirCenario(sortearNumero());
  };

  for (let i = 1; i <= TOTAL; i++) carregarImagem(i);
  definirCenario(atual);

  const conferirFundo = () => { if (!arena.style.backgroundImage || arena.style.backgroundImage === "none") aplicarFundo(atual); };
  document.addEventListener("visibilitychange", () => { if (!document.hidden) aplicarFundo(atual); });
  setInterval(conferirFundo, 5000);
})();

/* Reorganiza os status de TODOS os Pokémon salvos para os novos limites (roda ao abrir o jogo; é idempotente).
   Máximos de pontos: Vida 10.000 · Dano 10.000 · Energia 500 · Q.I 400 · Sorte 400.
   O que passar do limite é removido do status e devolvido como pontos de UP livres. */
(function migrarStatus() {
  try {
    const CAP = { vida: 10000, forca: 10000, energia: 500, esquiva: 400, sorte: 400 };
    let mudou = false, mudouEv = false, mudouPts = false;
    Object.keys(pokemonStats).forEach((id) => {
      const s = pokemonStats[id]; if (!s || typeof s !== "object") return;
      const tinha = !!s.manual;
      const usado = { vida: manualUsado(id, "vida"), forca: manualUsado(id, "forca"), energia: manualUsado(id, "energia"), esquiva: manualUsado(id, "esquiva"), sorte: Math.round(Number(s.sorte || 0) * 10) };
      let devolver = 0;
      // fixa os contadores (antes estimados) para o pentágono ficar consistente
      const m = s.manual = s.manual || {};
      ["vida", "forca", "energia", "esquiva"].forEach((k) => { if (!Number.isFinite(Number(m[k]))) { m[k] = usado[k]; mudou = true; } });
      if (usado.forca > CAP.forca) { const ex = usado.forca - CAP.forca; s.forcaBonus = Math.max(0, Number(s.forcaBonus || 0) - 5 * ex); m.forca = CAP.forca; devolver += ex; mudou = true; }
      if (usado.vida > CAP.vida) {
        const ex = usado.vida - CAP.vida;
        const dec = Math.min(Number(s.healthBonus || 0), tinha ? Math.round(10.2 * usado.vida) - Math.round(10.2 * CAP.vida) : 10 * ex);
        s.healthBonus = Math.max(0, Number(s.healthBonus || 0) - dec);
        if (Number.isFinite(Number(s.maxHealth))) { s.maxHealth = Math.max(1, Number(s.maxHealth) - dec); s.health = Math.min(Number(s.health), s.maxHealth); }
        m.vida = CAP.vida; devolver += ex; mudou = true;
      }
      if (usado.energia > CAP.energia) {
        const ex = usado.energia - CAP.energia, dec = Math.min(Number(s.energiaBonus || 0), 25 * ex);
        s.energiaBonus = Math.max(0, Number(s.energiaBonus || 0) - dec);
        if (Number.isFinite(Number(s.maxEnergy))) { s.maxEnergy = Math.max(1, Number(s.maxEnergy) - dec); s.energy = Math.min(Number(s.energy), s.maxEnergy); }
        m.energia = CAP.energia; devolver += ex; mudou = true;
      }
      if (usado.esquiva > CAP.esquiva) { const ex = usado.esquiva - CAP.esquiva; evasaoPokemon[id] = 40; m.esquiva = CAP.esquiva; devolver += ex; mudou = true; mudouEv = true; }
      if (usado.sorte > CAP.sorte) { const ex = usado.sorte - CAP.sorte; s.sorte = 40; m.sorte = CAP.sorte; devolver += ex; mudou = true; }
      if (devolver > 0) { pokemonPoints[id] = Math.min(TETO_PONTOS, pontosDe(id) + devolver); mudouPts = true; }
    });
    if (mudou) localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
    if (mudouEv) localStorage.setItem("evasaoPokemon", JSON.stringify(evasaoPokemon));
    if (mudouPts) salvarPontos();
  } catch (e) { console.warn("migração de status:", e); }
})();

/* Distribuição ALEATÓRIA (uma única vez) dos pontos de UP livres de TODOS os Pokémon do jogador.
   Assim, como os inimigos selvagens, nenhum Pokémon fica com level alto e 0 pontos colocados.
   Cada ponto cai ao acaso em Vida · Dano · Energia · Q.I · Sorte (respeitando os limites de cada status). */
(function distribuirPontosAleatorios() {
  try {
    if (localStorage.getItem("pontosAleatoriosV1")) return;
    const CHAVES = ["vida", "forca", "energia", "esquiva", "sorte"];
    const LIM = { vida: 10000, forca: 10000, energia: 500, esquiva: 400, sorte: 400 };
    const ids = new Set([...Object.keys(pokemonStats), ...Object.keys(pokemonPoints)]);
    let mudouStats = false, mudouEv = false;
    ids.forEach((id) => {
      let livres = pontosDe(id);
      if (livres <= 0) return;
      const nivel = Number(pokemonStats[id]?.level || pokemonLevels[id] || 1);
      const s = pokemonStats[id] = pokemonStats[id] || {};
      if (!Number.isFinite(Number(s.maxHealth))) s.maxHealth = calcularVidaMaxima(id, nivel) + Number(s.healthBonus || 0);
      if (!Number.isFinite(Number(s.health))) s.health = s.maxHealth;
      if (!Number.isFinite(Number(s.maxEnergy)) || Number(s.maxEnergy) <= 0) s.maxEnergy = energiaDoNivel(nivel);
      if (!Number.isFinite(Number(s.energy))) s.energy = s.maxEnergy;
      s.level = Number(s.level || nivel);
      const m = s.manual = s.manual || {};
      CHAVES.forEach((k) => { if (!Number.isFinite(Number(m[k]))) m[k] = manualUsado(id, k); });
      // sorteia quantos pontos vão para cada status
      const q = { vida: 0, forca: 0, energia: 0, esquiva: 0, sorte: 0 };
      let abertos = CHAVES.filter((k) => m[k] < LIM[k]);
      while (livres > 0 && abertos.length) {
        const k = abertos[Math.floor(Math.random() * abertos.length)];
        q[k]++; m[k]++; livres--;
        if (m[k] >= LIM[k]) abertos = abertos.filter((x) => x !== k);
      }
      // aplica no Pokémon
      if (q.forca) s.forcaBonus = Number(s.forcaBonus || 0) + 5 * q.forca;
      if (q.vida) {
        const g = Math.round(10.2 * m.vida) - Math.round(10.2 * (m.vida - q.vida));
        s.healthBonus = Number(s.healthBonus || 0) + g; s.maxHealth = Number(s.maxHealth) + g; s.health = Number(s.health) + g;
      }
      if (q.energia) {
        const g = 25 * q.energia;
        s.energiaBonus = Number(s.energiaBonus || 0) + g; s.maxEnergy = Number(s.maxEnergy) + g; s.energy = Number(s.energy) + g;
      }
      if (q.esquiva) { evasaoPokemon[id] = Math.min(40, Math.round((Number(evasaoPokemon[id] || 0) + 0.1 * q.esquiva) * 10) / 10); mudouEv = true; }
      if (q.sorte) s.sorte = Math.min(40, Math.round((Number(s.sorte || 0) + 0.1 * q.sorte) * 10) / 10);
      pokemonPoints[id] = livres; // sobra só se todos os status já estavam no limite
      mudouStats = true;
    });
    if (mudouStats) { localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats)); salvarPontos(); }
    if (mudouEv) localStorage.setItem("evasaoPokemon", JSON.stringify(evasaoPokemon));
    localStorage.setItem("pontosAleatoriosV1", "1");
  } catch (e) { console.warn("distribuição aleatória de pontos:", e); }
})();

/* Acerto retroativo (uma única vez por Pokémon): a cada 20 níveis o Pokémon agora ganha 3 pontos (antes era 1).
   Quem já passou de marcos de 20 níveis na versão antiga recebe os 2 pontos que faltaram por marco: +2 × (nível ÷ 20).
   O marcador fica no próprio Pokémon (pts3), então não repete nem em outro aparelho nem se o jogo abrir de novo. */
(function pontosMarcoRetroativo() {
  try {
    if (localStorage.getItem("pontosMarco3V1")) return;   // só roda uma vez neste aparelho (Pokémon novos já nascem na regra nova)
    const feitos = JSON.parse(localStorage.getItem("pontosMarco3") || "{}") || {};   // Pokémon que ainda não têm status salvo
    let mudouStats = false, mudouFeitos = false, mudouPts = false, total = 0;
    const ids = new Set([...Object.keys(pokemonStats), ...Object.keys(pokemonLevels)]);
    ids.forEach((id) => {
      const s = pokemonStats[id] && typeof pokemonStats[id] === "object" ? pokemonStats[id] : null;
      if (s ? s.pts3 : feitos[id]) return;
      const nivel = Math.floor(Number((s && s.level) || pokemonLevels[id] || 0));
      const extra = 2 * Math.floor(nivel / 20);
      if (s) { s.pts3 = 1; mudouStats = true; } else { feitos[id] = 1; mudouFeitos = true; }
      if (extra <= 0) return;
      pokemonPoints[id] = Math.min(TETO_PONTOS, pontosDe(id) + extra);
      mudouPts = true; total += extra;
    });
    if (mudouStats) localStorage.setItem("pokemonStats", JSON.stringify(pokemonStats));
    if (mudouFeitos) localStorage.setItem("pontosMarco3", JSON.stringify(feitos));
    if (mudouPts) salvarPontos();
    localStorage.setItem("pontosMarco3V1", "1");
    if (total > 0) console.info(`Acerto de pontos por nível: +${total} pontos livres distribuídos.`);
  } catch (e) { console.warn("acerto retroativo de pontos:", e); }
})();

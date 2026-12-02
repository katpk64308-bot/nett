(() => {
  const tela = document.getElementById("pokenet");
  if (!tela) return;
  const el = (id) => document.getElementById(id);
  const API = "https://pokeapi.co/api/v2";
  const SPRITES = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon";
  const TOTAL = 1025;

  const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const bonito = (nome) => String(nome).replace(/-/g, " ");
  const num3 = (n) => String(n).padStart(3, "0");
  const IDS = Array.from({ length: TOTAL }, (_, i) => i + 1).filter((n) => POKEMONS_POR_ID[n]);
  const INDICE = IDS.map((id) => ({ id, nome: POKEMONS_POR_ID[id].nome, n: norm(POKEMONS_POR_ID[id].nome) }));
  const nomeDe = (id) => POKEMONS_POR_ID[id]?.nome || `#${id}`;

  let atual = null;
  let ticket = 0;
  let verShiny = null;

  function temShiny(esp) {
    try { if (inventario.some((k) => especieDe(k) === esp && ehShiny(k))) return true; } catch (_) {  }
    try { return JSON.parse(localStorage.getItem("pokedexShiny") || "[]").map(Number).includes(esp); } catch (_) { return false; }
  }
  const usaShiny = (esp) => (verShiny === null ? temShiny(esp) : verShiny);
  const spriteLista = (esp) => `${SPRITES}/${usaShiny(esp) ? "shiny/" : ""}${esp}.png`;

  function buscar(texto) {
    const t = String(texto || "").trim();
    if (!t) return { lista: [] };
    if (/^#?\d+$/.test(t)) {
      const id = Number(t.replace("#", ""));
      return IDS.includes(id) ? { lista: [INDICE[IDS.indexOf(id)]] } : { lista: [], erro: `O ID vai de 1 a ${TOTAL}.` };
    }
    const n = norm(t);
    const exato = INDICE.filter((p) => p.n === n);
    const comeca = INDICE.filter((p) => p.n.startsWith(n) && p.n !== n);
    const contem = INDICE.filter((p) => !p.n.startsWith(n) && p.n.includes(n));
    return { lista: [...exato, ...comeca, ...contem] };
  }

  function sugerir() {
    const caixa = el("pnSuggest");
    const t = el("pnSearch").value;
    if (!t.trim()) { caixa.innerHTML = ""; caixa.classList.remove("open"); return; }
    const { lista, erro } = buscar(t);
    caixa.innerHTML = lista.length
      ? lista.slice(0, 6).map((p) => `<li><button type="button" data-id="${p.id}"><img src="${SPRITES}/${p.id}.png" alt=""><span>${bonito(p.nome)}</span><small>#${num3(p.id)}</small></button></li>`).join("")
      : `<li class="vazio">${erro || "Nenhum Pokémon encontrado."}</li>`;
    caixa.classList.add("open");
    caixa.querySelectorAll("button[data-id]").forEach((b) => b.addEventListener("click", () => irPara(Number(b.dataset.id))));
  }

  function enviarBusca() {
    const { lista, erro } = buscar(el("pnSearch").value);
    if (lista.length) irPara(lista[0].id);
    else sugerir();
    if (!lista.length && erro) el("pnSuggest").innerHTML = `<li class="vazio">${erro}</li>`;
  }

  const cacheTipos = {};
  async function tiposDa(id) {
    if (TIPOS_POKEMON[id]) return TIPOS_POKEMON[id];
    if (cacheTipos[id]) return cacheTipos[id];
    const r = await fetch(`${API}/pokemon/${id}`);
    if (!r.ok) throw new Error("tipos");
    return (cacheTipos[id] = (await r.json()).types.map(({ type }) => type.name));
  }
  const chip = (tipo, extra = "") => `<span class="tipo-badge tipo-${tipo}" title="${NOMES_TIPOS_PT[tipo] || tipo}">${iconeTipo(tipo)} <b>${NOMES_TIPOS_PT[tipo] || tipo}</b>${extra ? ` <i class="pn-mult">${extra}</i>` : ""}</span>`;
  const textoMult = (m) => m === 0 ? "imune" : m >= 4 ? "×4" : m >= 2 ? "×2" : m <= 0.25 ? "×¼" : "×½";

  function renderTipos(tipos) {
    const ORDEM = Object.keys(NOMES_TIPOS_PT);
    el("pnTypes").innerHTML = tipos.map((t) => chip(t)).join("");
    const vantagem = ORDEM.filter((x) => tipos.some((t) => VANTAGENS_TIPO[t]?.includes(x)));
    const mult = Object.fromEntries(ORDEM.map((a) => [a, multiplicadorTipo(a, tipos)]));
    const resiste = ORDEM.filter((a) => mult[a] < 1).sort((a, b) => mult[a] - mult[b]);
    const fraco = ORDEM.filter((a) => mult[a] > 1).sort((a, b) => mult[b] - mult[a]);
    const lista = (idEl, itens) => { el(idEl).innerHTML = itens.length ? itens.join("") : '<em class="tc-vazio">Nenhum</em>'; };
    lista("pnAdv", vantagem.map((t) => chip(t)));
    lista("pnRes", resiste.map((t) => chip(t, textoMult(mult[t]))));
    lista("pnDis", fraco.map((t) => chip(t, textoMult(mult[t]))));
  }

  const cacheCadeia = {}, cacheEspecie = {};
  const idDaUrl = (u) => Number((u.match(/pokemon-species\/(\d+)/) || [])[1]);
  function parseCadeia(no, pai = null, prof = 0) {
    const n = { id: idDaUrl(no.species.url), nome: no.species.name, det: no.evolution_details || [], pai, prof, filhos: [] };
    n.filhos = (no.evolves_to || []).map((f) => parseCadeia(f, n, prof + 1));
    return n;
  }
  async function cadeiaDe(id) {
    if (cacheEspecie[id]) return cacheEspecie[id];
    const sp = await fetch(`${API}/pokemon-species/${id}`).then((r) => { if (!r.ok) throw new Error("species"); return r.json(); });
    const url = sp.evolution_chain.url;
    if (!cacheCadeia[url]) cacheCadeia[url] = fetch(url).then((r) => { if (!r.ok) throw new Error("chain"); return r.json(); }).then((j) => parseCadeia(j.chain));
    const raiz = await cacheCadeia[url];
    return (cacheEspecie[id] = raiz);
  }
  const achatar = (no, saida = []) => { saida.push(no); no.filhos.forEach((f) => achatar(f, saida)); return saida; };
  function condicao(det) {
    const d = det && det[0];
    if (!d) return "";
    if (d.item) return bonito(d.item.name);
    if (d.trigger?.name === "trade") return d.held_item ? `Troca + ${bonito(d.held_item.name)}` : "Troca";
    if (d.min_level) return `Nv. ${d.min_level}`;
    if (d.min_happiness) return "Amizade";
    if (d.known_move) return bonito(d.known_move.name);
    if (d.location) return "Local especial";
    return "Especial";
  }
  function cartaoEvo(no, id) {
    const cond = no.pai ? condicao(no.det) : "";
    return `<button type="button" class="pn-evo${no.id === id ? " atual" : ""}" data-id="${no.id}"><img src="${spriteLista(no.id)}" alt="" loading="lazy"><span>${bonito(nomeDe(no.id))}</span><small>#${num3(no.id)}${cond ? ` · ${cond}` : ""}</small></button>`;
  }
  function renderEvolucao(raiz, id) {
    const todos = achatar(raiz);
    const eu = todos.find((n) => n.id === id);
    const profMax = Math.max(...todos.map((n) => n.prof));
    const colunas = Array.from({ length: profMax + 1 }, (_, p) => todos.filter((n) => n.prof === p));
    el("pnEvoChain").innerHTML = colunas.map((col, i) => `${i ? '<span class="pn-arrow">➜</span>' : ""}<div class="pn-evo-col">${col.map((n) => cartaoEvo(n, id)).join("")}</div>`).join("");
    el("pnEvoChain").querySelectorAll(".pn-evo").forEach((b) => b.addEventListener("click", () => irPara(Number(b.dataset.id))));
    let status;
    if (!eu) status = "—";
    else if (todos.length === 1) status = "🚫 Não possui evoluções (espécie única).";
    else if (eu.filhos.length) status = `⬆️ Ainda pode evoluir para: <b>${eu.filhos.map((f) => bonito(nomeDe(f.id))).join(", ")}</b>.`;
    else status = "✅ Já está na forma final. Não evolui mais.";
    const estagio = eu && todos.length > 1 ? `Estágio ${eu.prof + 1} de ${profMax + 1}` : "";
    const de = eu?.pai ? `Evolui de <b>${bonito(nomeDe(eu.pai.id))}</b> (${condicao(eu.det) || "—"}).` : (todos.length > 1 ? "É a forma inicial da linha." : "");
    el("pnEvoStatus").innerHTML = `${estagio ? `<span class="pn-stage">${estagio}</span>` : ""}<p>${status}</p>${de ? `<p>${de}</p>` : ""}`;
  }

  function renderRaridade(id) {
    const r = RARIDADES[raridadePokemon(id)];
    let chance = "", defesa = "";
    try { chance = ` · aparece ${formatarChanceIndividual(chanceAparecer(id), id)}`; } catch (_) {  }
    try { if (defesaEspecial(id) > 0) defesa = ` · 🛡️ defesa especial ${formatarDefesa(defesaEspecial(id))}`; } catch (_) {  }
    el("pnRarity").innerHTML = `<span style="color:${r.cor}">${r.icone} <b>${r.nome}</b></span><small>${chance.replace(/^ · /, "")}${defesa}</small><small>📍 Região: <b>${typeof textoRegiao === "function" ? textoRegiao(id) : "—"}</b></small>`;
    tela.style.setProperty("--pn-r", r.cor);
  }

  const megaOk = () => typeof MEGA_FORMAS !== "undefined" && typeof MEGA_EFEITOS !== "undefined" && typeof megaEfeitosTexto === "function";
  const spriteMega = (esp, formaId) => (typeof ehIdGmax === "function" && ehIdGmax(formaId)) ? spriteForma(formaId, usaShiny(esp)) : `${SPRITES}/${usaShiny(esp) ? "shiny/" : ""}${formaId}.png`;
  const nomeMega = (esp, f) => `${f.gmax ? "Gigantamax" : "Mega"} ${bonito(nomeDe(esp))}${f.rotulo ? " " + f.rotulo : ""}`;
  const gmaxOk = () => typeof GMAX_FORMAS !== "undefined" && typeof GMAX_CONFIG !== "undefined";
  const gmaxDe = (esp) => (gmaxOk() ? GMAX_FORMAS[esp] || [] : []).map((f) => ({ ...f, gmax: true }));
  function megaRegrasHtml() {
    const c = MEGA_CONFIG;
    return `<ul class="pn-mega-regras">
      <li>🔋 <b>Carga:</b> dê <b>${c.ataquesNecessarios / c.pontosSuper} ataques SUPER EFICAZES</b> ou <b>${c.ataquesNecessarios} ataques normais</b> (normal, pouco eficaz ou sem efeito) no inimigo para liberar o botão <b>MEGA</b>. Normal, pesado ou habilidade com dano; dá para misturar (super eficaz vale ${c.pontosSuper}, os outros valem ${c.pontosNormal}).</li>
      <li>⚡ <b>Duração:</b> <b>${c.turnos} turnos</b>, com o sprite da Mega. Apertar o botão <b>não gasta turno</b>, mas custa <b>${c.energia} de energia</b>.</li>
      <li>✨ <b>SUPER MG:</b> durante a Mega, todo ataque super eficaz que acerta tem <b>${c.chanceSuperMG}% de chance</b> de virar um <b>SUPER MG</b> e dar <b>+${c.turnosSuperMG} turnos</b> à Mega (pode acontecer várias vezes).</li>
      <li>⚔️ <b>Bônus base:</b> <b>+${c.danoExtra}%</b> de dano causado e <b>-${c.defesaExtra}%</b> de dano recebido.</li>
      <li>✨ <b>Efeitos únicos:</b> cada Mega tem de <b>5 a 8 efeitos próprios</b>, diferentes entre as formas.</li>
      <li>♾️ A Mega <b>continua no próximo inimigo</b>. Só termina antes se o seu Pokémon for derrotado.</li>
      <li>💾 A carga só zera se o Pokémon for <b>derrotado</b>. Trocar, desistir ou recarregar a página não zera. Depois que acaba, são mais ${c.ataquesNecessarios} ataques para evoluir de novo.</li>
      <li>🎮 Funciona no modo solo, equipe e Raid solo. <b>No multiplayer não existe.</b> Shiny vira Mega shiny.</li>
    </ul>`;
  }
  function gmaxRegrasHtml() {
    const c = MEGA_CONFIG, g = GMAX_CONFIG;
    return `<ul class="pn-mega-regras">
      <li>🔋 <b>Carga:</b> a mesma da Mega — <b>${c.ataquesNecessarios / c.pontosSuper} ataques super eficazes</b> ou <b>${c.ataquesNecessarios} normais</b> liberam o botão <b>G-MAX</b> (o botão é o mesmo da Mega; se o Pokémon tiver as duas, você escolhe).</li>
      <li>🦖 <b>Duração:</b> <b>${g.turnos} turnos</b>, com o sprite Gigantamax. Não gasta turno e custa <b>${c.energia} de energia</b>.</li>
      <li>🔒 <b>Como liberar:</b> derrote o <b>Gigantamax selvagem</b> da espécie causando pelo menos <b>${Math.round(g.danoMinPct * 100)}% da vida dele</b> com o Pokémon que vai receber a forma. Vale só para aquele Pokémon.</li>
      <li>⚔️ <b>Bônus base:</b> <b>+${c.danoExtra}%</b> de dano causado e <b>-${c.defesaExtra}%</b> de dano recebido.</li>
      <li>✨ <b>Efeitos:</b> o <b>G-Max Move oficial</b> de cada Pokémon mais efeitos extras de bônus.</li>
    </ul>`;
  }
  function megaFormaHtml(esp, f) {
    const ef = megaEfeitosTexto(f.id);
    return `<div class="pn-mega-forma"><div class="pn-mega-head"><img src="${spriteMega(esp, f.id)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${SPRITES}/${usaShiny(esp) ? 'shiny/' : ''}${f.id}.png'"><div><strong>${nomeMega(esp, f)}</strong><small>⚔️ +${MEGA_CONFIG.danoExtra}% dano · 🛡️ -${MEGA_CONFIG.defesaExtra}% dano recebido · ${ef.length} efeitos</small></div></div><ul>${ef.map((t) => `<li>${t}</li>`).join("")}</ul></div>`;
  }
  function renderMega(id) {
    const caixa = el("pnMega");
    if (!caixa) return;
    if (!megaOk()) { caixa.innerHTML = '<em class="tc-vazio">Indisponível.</em>'; return; }
    const megas = MEGA_FORMAS[id], gmax = gmaxDe(id);
    if (!megas && !gmax.length) { caixa.innerHTML = '<p class="pn-mega-sem">🚫 Este Pokémon <b>não tem</b> Mega Evolução nem Gigantamax. Veja quais têm na aba <b>⚡ Megas e G-Max</b>.</p>'; return; }
    let html = "";
    if (megas) html += `<p class="pn-mega-resumo">Tem ${megas.length > 1 ? `<b>${megas.length} Megas</b> (você escolhe ao evoluir)` : "<b>1 Mega</b>"}. Dura ${MEGA_CONFIG.turnos} turnos e carrega com ${MEGA_CONFIG.ataquesNecessarios / MEGA_CONFIG.pontosSuper} ataques super eficazes ou ${MEGA_CONFIG.ataquesNecessarios} normais.</p>${megas.map((f) => megaFormaHtml(id, f)).join("")}`;
    if (gmax.length) html += `<p class="pn-mega-resumo">🦖 Tem <b>Gigantamax</b>. Dura ${GMAX_CONFIG.turnos} turnos e precisa ser liberada derrotando o Gigantamax selvagem (${Math.round(GMAX_CONFIG.danoMinPct * 100)}% de dano).</p>${gmax.map((f) => megaFormaHtml(id, f)).join("")}`;
    caixa.innerHTML = html;
  }
  function desenharMegas() {
    const caixa = el("pnMegas");
    if (!megaOk()) { caixa.innerHTML = '<em class="tc-vazio">Mega Evolução indisponível.</em>'; return; }
    const especies = Object.keys(MEGA_FORMAS).map(Number).filter((n) => POKEMONS_POR_ID[n]).sort((a, b) => a - b);
    const total = especies.reduce((t, e) => t + MEGA_FORMAS[e].length, 0);
    const tenho = registradosAgora();
    const meus = especies.filter((e) => tenho.has(e)).length;
    caixa.innerHTML = `<div class="pn-card"><h3>⚡ Como funciona a Mega Evolução</h3>${megaRegrasHtml()}</div>
      <div class="pn-card"><h3>📋 Todas as Megas <small>(${especies.length} Pokémon · ${total} formas · você tem ${meus}/${especies.length})</small></h3>
      <div class="pn-megas-lista">${especies.map((e) => `<div class="pn-mega-bloco${tenho.has(e) ? " tem" : ""}"><button type="button" class="pn-mega-ir" data-id="${e}">#${num3(e)} ${bonito(nomeDe(e))}${tenho.has(e) ? " ✅" : ""}</button>${MEGA_FORMAS[e].map((f) => megaFormaHtml(e, f)).join("")}</div>`).join("")}</div></div>`;
    if (gmaxOk()) {
      const gEsp = Object.keys(GMAX_FORMAS).map(Number).filter((n) => POKEMONS_POR_ID[n]).sort((a, b) => a - b);
      const gMeus = gEsp.filter((e) => tenho.has(e)).length;
      caixa.innerHTML += `<div class="pn-card"><h3>🦖 Como funciona o Gigantamax</h3>${gmaxRegrasHtml()}</div>
      <div class="pn-card"><h3>📋 Todos os Gigantamax <small>(${gEsp.length} Pokémon · você tem ${gMeus}/${gEsp.length})</small></h3>
      <div class="pn-megas-lista">${gEsp.map((e) => `<div class="pn-mega-bloco${tenho.has(e) ? " tem" : ""}"><button type="button" class="pn-mega-ir" data-id="${e}">#${num3(e)} ${bonito(nomeDe(e))}${tenho.has(e) ? " ✅" : ""}</button>${gmaxDe(e).map((f) => megaFormaHtml(e, f)).join("")}</div>`).join("")}</div></div>`;
    }
    caixa.querySelectorAll(".pn-mega-ir").forEach((b) => b.addEventListener("click", () => { mostrarAba("info"); irPara(Number(b.dataset.id)); }));
  }

  function mostrarImagem(id) {
    const img = el("pnImg");
    const sh = usaShiny(id);
    img.onerror = () => { img.onerror = null; img.src = `${SPRITES}/${sh ? "shiny/" : ""}${id}.png`; };
    // A PokéAPI só tem GIF animado até #905; da geração 9 em diante (Iron *, Great Tusk...) usa o Showdown
    if (Number(id) > 905) {
      const slug = String(nomeDe(id)).toLowerCase().replace(/[^a-z0-9]/g, "");
      img.src = `https://play.pokemonshowdown.com/sprites/ani${sh ? "-shiny" : ""}/${slug}.gif?d=${id}`;
    } else img.src = `${SPRITES}/other/showdown/${sh ? "shiny/" : ""}${id}.gif`;
    img.parentElement.classList.toggle("shiny", sh);
    const botao = el("pnShiny");
    if (botao) botao.textContent = sh ? "📕 Ver normal" : "✨ Ver shiny";
    img.alt = bonito(nomeDe(id));
  }

  async function irPara(id, manterEscolha = false) {
    id = Number(id);
    if (!IDS.includes(id)) return;
    if (!manterEscolha) verShiny = null;
    atual = id;
    const meu = ++ticket;
    el("pnSuggest").classList.remove("open");
    el("pnSearch").blur();
    el("pnNum").textContent = `#${num3(id)}`;
    el("pnName").textContent = bonito(nomeDe(id));
    el("pnCounter").textContent = `${IDS.indexOf(id) + 1} / ${IDS.length}`;
    const tenho = typeof inventario !== "undefined" && inventario.some((k) => especieDe(k) === id);
    const tenhoSh = temShiny(id);
    el("pnOwned").textContent = tenho ? (tenhoSh ? "✅ No seu inventário · ✨ shiny registrado" : "✅ No seu inventário") : (tenhoSh ? "✨ Shiny registrado" : "");
    mostrarImagem(id);
    renderRaridade(id);
    renderMega(id);
    el("pnTypes").innerHTML = '<em class="tc-vazio">Carregando…</em>';
    ["pnAdv", "pnRes", "pnDis"].forEach((x) => { el(x).innerHTML = '<em class="tc-vazio">…</em>'; });
    el("pnEvoChain").innerHTML = '<em class="tc-vazio">Carregando evoluções…</em>';
    el("pnEvoStatus").innerHTML = "";
    const [tipos, cadeia] = await Promise.allSettled([tiposDa(id), cadeiaDe(id)]);
    if (meu !== ticket) return;
    if (tipos.status === "fulfilled") renderTipos(tipos.value);
    else { el("pnTypes").innerHTML = '<em class="tc-vazio">Sem conexão</em>'; ["pnAdv", "pnRes", "pnDis"].forEach((x) => { el(x).innerHTML = '<em class="tc-vazio">Sem conexão</em>'; }); }
    if (cadeia.status === "fulfilled") renderEvolucao(cadeia.value, id);
    else { el("pnEvoChain").innerHTML = '<em class="tc-vazio">Não foi possível carregar as evoluções (verifique a internet).</em>'; }
    el("pnBody").scrollTop = 0;
  }

  const mover = (passo) => {
    const pos = IDS.indexOf(atual ?? IDS[0]);
    irPara(IDS[(pos + passo + IDS.length) % IDS.length]);
  };

  function abrir(id) {
    if (IDS.includes(Number(id))) atual = Number(id);
    if (atual === null) {
      let inicial = 1;
      try { const e = especieDe(playerId); if (IDS.includes(e)) inicial = e; } catch (_) {  }
      atual = inicial;
    }
    tela.classList.add("open");
    tela.setAttribute("aria-hidden", "false");
    mostrarAba("info");
    irPara(atual);
  }
  function fechar() {
    tela.classList.remove("open");
    tela.setAttribute("aria-hidden", "true");
    el("pnSuggest").classList.remove("open");
  }


  let regSel = 1;
  const regs = () => (Array.isArray(window.REGIOES_JOGO) ? window.REGIOES_JOGO : []);
  function registradosAgora() {
    const set = new Set();
    try { (dadosConquistas.unicos || []).forEach((n) => set.add(Number(n))); } catch (_) {  }
    try { inventario.forEach((k) => { const e = especieDe(k); if (e >= 1) set.add(e); }); } catch (_) {  }
    return set;
  }
  const idsDaRegiao = (r) => r.ids.filter((n) => POKEMONS_POR_ID[n]);
  function registradosNormalAgora() {
    try { if (typeof window.pokedexRegistradosNormal === "function") return new Set(window.pokedexRegistradosNormal()); } catch (_) {  }
    return registradosAgora();
  }
  function desenharRegiao() {
    const lista = regs();
    if (!lista.length) { el("pnRegiaoGrade").innerHTML = '<em class="tc-vazio">Regiões indisponíveis.</em>'; return; }
    const tenho = registradosNormalAgora();
    const conta = (r) => idsDaRegiao(r).reduce((t, id) => t + (tenho.has(id) ? 1 : 0), 0);
    el("pnRegiaoChips").innerHTML = lista.map((r) => `<button type="button" data-n="${r.n}" class="${r.n === regSel ? "ativa" : ""}"><b>${r.nome}</b><small>${conta(r)}/${idsDaRegiao(r).length}</small></button>`).join("");
    el("pnRegiaoChips").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { regSel = Number(b.dataset.n); desenharRegiao(); el("pnRegiaoGrade").scrollTop = 0; }));
    const r = lista.find((x) => x.n === regSel) || lista[0];
    const ids = idsDaRegiao(r), n = conta(r);
    el("pnRegiaoTitulo").textContent = `${r.rom} · ${r.nome}`;
    el("pnRegiaoContagem").textContent = `${r.nome} ${n}/${ids.length}${n === ids.length && ids.length ? " ✅" : ""}`;
    el("pnRegiaoBarra").style.width = `${ids.length ? Math.round((n / ids.length) * 100) : 0}%`;
    el("pnRegiaoGrade").innerHTML = ids.map((id) => {
      const tem = tenho.has(id);
      return `<button type="button" class="pn-reg-card${tem ? " tem" : ""}" data-id="${id}" title="${bonito(nomeDe(id))}"><img src="${SPRITES}/${id}.png" alt="" loading="lazy"><small>#${num3(id)}</small><span>${tem ? bonito(nomeDe(id)) : "???"}</span>${tem ? "<i>✅</i>" : ""}</button>`;
    }).join("");
    el("pnRegiaoGrade").querySelectorAll(".pn-reg-card").forEach((b) => b.addEventListener("click", () => { mostrarAba("info"); irPara(Number(b.dataset.id)); }));
  }
  function mostrarAba(qual) {
    const reg = qual === "regiao", meg = qual === "megas", info = !reg && !meg;
    el("pnRegiao").hidden = !reg;
    el("pnMegas").hidden = !meg;
    el("pnBody").style.display = info ? "" : "none";
    document.querySelector(".pn-nav").style.display = info ? "" : "none";
    el("pnTabInfo").classList.toggle("ativa", info);
    el("pnTabRegiao").classList.toggle("ativa", reg);
    el("pnTabMega").classList.toggle("ativa", meg);
    if (reg) {
      try { const r = regs().find((x) => x.ids.includes(especieDe(playerId))); if (r && !el("pnRegiao").dataset.visto) regSel = r.n; } catch (_) {  }
      el("pnRegiao").dataset.visto = "1";
      desenharRegiao();
    }
    if (meg) { desenharMegas(); el("pnMegas").scrollTop = 0; }
  }
  el("pnTabInfo").addEventListener("click", () => mostrarAba("info"));
  el("pnTabRegiao").addEventListener("click", () => mostrarAba("regiao"));
  el("pnTabMega").addEventListener("click", () => mostrarAba("megas"));

  window.abrirPokenet = abrir;
  el("pnShiny")?.addEventListener("click", () => {
    if (atual === null) return;
    verShiny = !usaShiny(atual);
    irPara(atual, true);
  });
  el("closePokenet").addEventListener("click", fechar);
  el("pnPrev").addEventListener("click", () => mover(-1));
  el("pnNext").addEventListener("click", () => mover(1));
  el("pnSearchBtn").addEventListener("click", enviarBusca);
  el("pnSearch").addEventListener("input", sugerir);
  el("pnSearch").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); enviarBusca(); } });
  document.addEventListener("keydown", (e) => {
    if (!tela.classList.contains("open")) return;
    if (e.key === "Escape") fechar();
    else if (document.activeElement !== el("pnSearch")) {
      if (e.key === "ArrowRight") mover(1);
      else if (e.key === "ArrowLeft") mover(-1);
    }
  });
})();

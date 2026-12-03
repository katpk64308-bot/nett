import { app, auth, DOMINIO } from "./firebase-app.js?v=conta1";
import { getDatabase, ref, get, set, update, onValue, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, deleteUser, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import { escolherAvatar, imgAvatar, AVATAR_OK, mostrarNaTela } from "./avatar.js?v=av10";

const db = getDatabase(app);
const LS = localStorage;
const INTERVALO_MS = 30000;
const EXCLUIR = new Set(["contaUid", "contaRev", "contaHash", "contaPendente", "presencaId", "pokemonPlayerName", "pokemonAvatar", "resetPeloAdm"]);

const raiz = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const confirmar = (t) => (typeof window.jogoConfirmar === "function" ? window.jogoConfirmar(t) : Promise.resolve(false));
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

const LOGIN_OK = /^[a-z0-9._-]{3,20}$/;
const NOME_OK = /^[\p{L}\p{N} _-]{2,18}$/u;
const normLogin = (v) => String(v || "").normalize("NFKC").replace(/[\u2010-\u2015\u2212\uFE63\uFF0D]/g, "-").replace(/[\u200B-\u200D\u2060\uFEFF\s]/g, "").toLowerCase();
const emailDe = (login) => login + DOMINIO;
const limparNome = (n) => String(n || "").replace(/\s+/g, " ").trim().slice(0, 18);
const chaveNome = (n) => String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 18);
function validarNome(n) {
  if (!NOME_OK.test(n)) return "Nome de exibição: 2 a 18 caracteres (letras, números, espaço, _ ou -).";
  if (chaveNome(n).length < 2) return "Esse nome tem letras ou números de menos.";
  return "";
}
function msgErro(e) {
  if (e && e.userMsg) return e.userMsg;
  const c = String((e && e.code) || ""), m = String((e && e.message) || "");
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return "Login ou senha incorretos.";
  if (c.includes("email-already-in-use")) return "Esse login já existe. Escolha outro.";
  if (c.includes("weak-password")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (c.includes("too-many-requests")) return "Muitas tentativas. Espere alguns minutos e tente de novo.";
  if (c.includes("network")) return "Sem conexão com a internet.";
  if (c.includes("operation-not-allowed")) return "Falta ativar E-mail/senha no Firebase (Authentication > Método de login).";
  if (c.includes("invalid-email")) return "Login inválido.";
  if (c.includes("requires-recent-login")) return "Entre de novo na conta para fazer isso.";
  if (/permission/i.test(c + m)) return "O Firebase recusou. Confira se as regras novas (database.rules.json) foram publicadas.";
  console.warn("[conta] erro", e); return "Algo deu errado. Tente de novo. [" + (c || m || String(e)).slice(0, 90) + "]";
}

function hash(s) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16) + ":" + s.length;
}
function textoSave() {
  const pares = [];
  for (let i = 0; i < LS.length; i++) { const k = LS.key(i); if (!EXCLUIR.has(k)) pares.push([k, LS.getItem(k)]); }
  pares.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  return JSON.stringify(pares);
}
function aplicarSave(texto) {
  const pares = JSON.parse(texto);
  if (!Array.isArray(pares)) throw new Error("save-invalido");
  const manter = [...EXCLUIR].map((k) => [k, LS.getItem(k)]).filter(([, v]) => v !== null);
  LS.clear();
  manter.forEach(([k, v]) => LS.setItem(k, v));
  pares.forEach(([k, v]) => { if (typeof k === "string" && typeof v === "string" && !EXCLUIR.has(k)) LS.setItem(k, v); });
}
// Cópia de segurança da lista de Pokémon. Fica dentro do próprio save (nuvem), então sobrevive
// mesmo que a lista principal seja zerada por algum problema. Só é substituída por listas
// parecidas (vendas/trocas normais); uma queda grande e repentina é tratada como suspeita.
function atualizarBackupInv() {
  try {
    const atual = JSON.parse(LS.getItem("inventarioPokemon") || "[]");
    if (!Array.isArray(atual) || !atual.length) return;
    let bk = JSON.parse(LS.getItem("inventarioBackup") || "[]");
    if (!Array.isArray(bk)) bk = [];
    if (atual.length >= bk.length || bk.length - atual.length <= 5) LS.setItem("inventarioBackup", JSON.stringify(atual));
  } catch (_) {}
}
function naoSalvoLocal() {
  if (LS.getItem("contaUid")) return hash(textoSave()) !== LS.getItem("contaHash");
  try { return (JSON.parse(LS.getItem("inventarioPokemon") || "[]") || []).length > 0; } catch (_) { return false; }
}

const el = (cls) => { const e = document.createElement("section"); e.className = cls; document.body.appendChild(e); return e; };
const modal = el("mp-modal account-modal conta-modal");
modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true");
const painel = el("mp-modal conta-painel");
painel.setAttribute("role", "dialog"); painel.setAttribute("aria-modal", "true");
painel.style.setProperty("z-index", "100000", "important");
const abrir = (m) => m.classList.add("open");
const fechar = (m) => m.classList.remove("open");

function ligarVerSenha(m) {
  const ver = $("#cVer", m); if (!ver) return;
  ver.onchange = () => m.querySelectorAll("[data-senha]").forEach((i) => { i.type = ver.checked ? "text" : "password"; });
}

let uid = null, revLocal = Number(LS.getItem("contaRev")) || 0;
let conflito = false, enviando = false, erroSave = false, ultimoSalvo = 0;
let registrando = false, emSessao = null, timer = null, ouvindoMeta = false;

const statusTexto = () => erroSave ? "⚠ Não consegui salvar agora. Verifique a internet; tento de novo sozinho."
  : ultimoSalvo ? "☁ Salvo na nuvem às " + new Date(ultimoSalvo).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
  : "☁ O progresso é salvo na nuvem automaticamente.";
const atualizarStatus = () => { const s = $("#cStatus", painel); if (s) s.textContent = statusTexto(); };

async function baixar() {
  const s = await get(ref(db, `saves/${uid}`));
  const v = s.val();
  return v && typeof v.dados === "string" && v.meta ? v : null;
}
async function aplicarNuvem() {
  const v = await baixar();
  if (!v) throw new Error("sem-save");
  aplicarSave(v.dados);
  LS.setItem("contaRev", String(Number(v.meta.rev) || 0));
  LS.setItem("contaHash", hash(textoSave()));
  LS.removeItem("contaPendente");
  location.reload();
}
async function enviar(forcar) {
  if (!uid) return "ocupado";
  if (conflito) return "conflito";
  if (enviando) return "ocupado";
  atualizarBackupInv();
  const txt = textoSave(), h = hash(txt);
  if (!forcar && h === LS.getItem("contaHash")) return "igual";
  adotarRevDoAparelho();
  const nova = revLocal + 1;
  enviando = true; revLocal = nova;
  LS.setItem("contaRev", String(nova));
  try {
    await set(ref(db, `saves/${uid}`), { meta: { rev: nova, ts: serverTimestamp() }, dados: txt });
    LS.setItem("contaRev", String(nova)); LS.setItem("contaHash", h); LS.removeItem("contaPendente");
    ultimoSalvo = Date.now(); erroSave = false; atualizarStatus();
    return "ok";
  } catch (e) {
    revLocal = nova - 1; LS.setItem("contaRev", String(revLocal));
    try {
      const s = await get(ref(db, `saves/${uid}/meta/rev`));
      const r = s.exists() ? Number(s.val()) || 0 : 0;
      if (r === nova) {
        const d = await get(ref(db, `saves/${uid}/dados`));
        if (d.exists() && hash(String(d.val())) === h) {
          revLocal = nova; LS.setItem("contaRev", String(nova)); LS.setItem("contaHash", h); LS.removeItem("contaPendente");
          ultimoSalvo = Date.now(); erroSave = false; atualizarStatus();
          return "ok";
        }
      }
      erroSave = true; LS.setItem("contaPendente", "1"); atualizarStatus();
      adotarRevDoAparelho();
      if (r > revLocal) { mostrarConflito(); return "conflito"; }
      if (r < revLocal) { revLocal = r; LS.setItem("contaRev", String(r)); }
    } catch (_) { erroSave = true; LS.setItem("contaPendente", "1"); atualizarStatus(); }
    return "erro";
  } finally { enviando = false; }
}
function adotarRevDoAparelho() { const l = Number(LS.getItem("contaRev")) || 0; if (l > revLocal) revLocal = l; }
function ouvirMeta() {
  if (ouvindoMeta) return; ouvindoMeta = true;
  onValue(ref(db, `saves/${uid}/meta/rev`), (s) => {
    if (!s.exists()) return;
    const r = Number(s.val());
    adotarRevDoAparelho();
    if (r <= revLocal) return;
    setTimeout(() => { adotarRevDoAparelho(); if (r > revLocal && !enviando) mostrarConflito(); }, 2500);
  }, () => {});
}
function agendar() {
  if (timer) return;
  timer = setInterval(() => enviar(false), INTERVALO_MS);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") enviar(false); });
  addEventListener("pagehide", () => enviar(false));
  addEventListener("online", () => enviar(false));
}
function mostrarConflito() {
  if (conflito) return; conflito = true;
  painel.innerHTML = `<div class="mp-box"><h2>OUTRO APARELHO</h2><p>Esta conta foi salva em outro aparelho depois da última sincronização daqui. Qual progresso você quer usar?</p><button id="cfNuvem" type="button">USAR O DA NUVEM</button><button id="cfAqui" type="button">MANTER O DESTE APARELHO</button><p class="conta-aviso">O progresso que você não escolher será perdido.</p><p class="conta-erro" style="color:#ff9a9a" id="cfErro"></p></div>`;
  abrir(painel);
  $("#cfNuvem", painel).onclick = async () => { try { await aplicarNuvem(); } catch (e) { $("#cfErro", painel).textContent = msgErro(e); } };
  $("#cfAqui", painel).onclick = async () => {
    try {
      const s = await get(ref(db, `saves/${uid}/meta/rev`));
      revLocal = s.exists() ? Number(s.val()) || 0 : 0; LS.setItem("contaRev", String(revLocal));
      conflito = false; fechar(painel);
      if ((await enviar(true)) === "erro") alert("Não consegui salvar agora. Tentarei de novo em instantes.");
    } catch (e) { $("#cfErro", painel).textContent = msgErro(e); }
  };
}

function telaLogin(aba = "entrar", erro = "") {
  raiz.classList.add("account-required");
  const criar = aba === "criar";
  modal.innerHTML = `<div class="mp-box account-box conta-box"><h2>POKÉ-NET</h2>
    <div class="conta-tabs"><button type="button" data-aba="entrar" class="${criar ? "" : "active"}">ENTRAR</button><button type="button" data-aba="criar" class="${criar ? "active" : ""}">CRIAR CONTA</button></div>
    <form class="conta-form" novalidate>
      <input id="cLogin" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20" placeholder="Login (ninguém vê)">
      ${criar ? `<input id="cNome" name="nickname" autocomplete="nickname" maxlength="18" placeholder="Nome que aparece no jogo">` : ""}
      <input id="cSenha" name="password" type="password" data-senha autocomplete="${criar ? "new-password" : "current-password"}" placeholder="Senha">
      ${criar ? `<input id="cSenha2" type="password" data-senha autocomplete="new-password" placeholder="Repita a senha">` : ""}
      <label class="conta-ver"><input type="checkbox" id="cVer"> Mostrar senha</label>
      ${criar ? `<p class="conta-aviso">O login serve só para entrar e ninguém vê. Anote login e senha: como não há e-mail, não dá para recuperar a senha.</p>` : ""}
      <p class="conta-erro" style="color:#ff9a9a" id="cErro" role="alert">${esc(erro)}</p>
      <div class="mp-actions"><button type="submit" id="cOk">${criar ? "CRIAR CONTA" : "ENTRAR"}</button><button type="button" id="cSair">SAIR</button></div>
    </form></div>`;
  abrir(modal);
  modal.querySelectorAll("[data-aba]").forEach((b) => { b.onclick = () => telaLogin(b.dataset.aba); });
  ligarVerSenha(modal);
  $("#cSair", modal).onclick = () => (window.pkSairJogo ? window.pkSairJogo() : window.close());
  const msg = (m) => { $("#cErro", modal).textContent = m; };
  $("form", modal).onsubmit = async (ev) => {
    ev.preventDefault();
    const login = normLogin($("#cLogin", modal).value), senha = $("#cSenha", modal).value, btn = $("#cOk", modal);
    if (!criar && (!LOGIN_OK.test(login) || !senha)) return msg("Login ou senha incorretos.");
    if (criar) {
      if (!LOGIN_OK.test(login)) return msg("Login: 3 a 20 caracteres, só letras minúsculas, números, ponto, hífen ou _ (sem espaço nem acento).");
      const nome = limparNome($("#cNome", modal).value), problema = validarNome(nome);
      if (problema) return msg(problema);
      if (senha.length < 6) return msg("A senha precisa ter pelo menos 6 caracteres.");
      if (senha !== $("#cSenha2", modal).value) return msg("As duas senhas não são iguais.");
    }
    btn.disabled = true; msg("");
    try { sessionStorage.setItem("pkEntrou", "1"); } catch (_) {}
    try {
      if (criar) await criarConta(login, limparNome($("#cNome", modal).value), senha);
      else { await signInWithEmailAndPassword(auth, emailDe(login), senha); msg("Entrando..."); }
    } catch (e) { msg(msgErro(e)); btn.disabled = false; }
  };
  setTimeout(() => $("#cLogin", modal)?.focus(), 50);
}

async function criarConta(login, nome, senha) {
  const chave = chaveNome(nome);
  if ((await get(ref(db, `nomes/${chave}`))).exists()) throw { userMsg: "Esse nome de exibição já está em uso. Escolha outro." };
  registrando = true;
  let cred;
  try { cred = await createUserWithEmailAndPassword(auth, emailDe(login), senha); }
  catch (e) { registrando = false; throw e; }
  try {
    await update(ref(db), { [`nomes/${chave}`]: cred.user.uid, [`perfis/${cred.user.uid}`]: { nome, criadoEm: serverTimestamp() } });
  } catch (_) {}
  registrando = false;
  await iniciarSessao(cred.user);
}

function pedirNome(sugestao = "", aviso = "") {
  return new Promise((resolve) => {
    raiz.classList.add("account-required");
    const sug = limparNome(sugestao);
    modal.innerHTML = `<div class="mp-box account-box conta-box"><h2>ESCOLHA SEU NOME</h2><p>Esse é o nome que os outros jogadores vão ver.</p>
      <form class="conta-form" novalidate><input id="cNome" autocomplete="nickname" maxlength="18" placeholder="Nome que aparece no jogo" value="${esc(sug)}">
      <p class="conta-erro" style="color:#ff9a9a" id="cErro" role="alert">${esc(aviso)}</p><div class="mp-actions"><button type="submit" id="cOk">CONFIRMAR</button></div></form></div>`;
    abrir(modal);
    const msg = (m) => { $("#cErro", modal).textContent = m; };
    $("form", modal).onsubmit = async (ev) => {
      ev.preventDefault();
      const nome = limparNome($("#cNome", modal).value), problema = validarNome(nome);
      if (problema) return msg(problema);
      const btn = $("#cOk", modal); btn.disabled = true; msg("");
      try {
        const chave = chaveNome(nome);
        const dono = await get(ref(db, `nomes/${chave}`));
        if (dono.exists() && dono.val() !== uid) throw { userMsg: "Esse nome já está em uso. Escolha outro." };
        await update(ref(db), { [`nomes/${chave}`]: uid, [`perfis/${uid}`]: { nome, criadoEm: serverTimestamp() } });
        resolve(nome);
      } catch (e) { msg(msgErro(e)); btn.disabled = false; }
    };
    setTimeout(() => $("#cNome", modal)?.focus(), 50);
  });
}

function falhaSessao(e) {
  emSessao = null;
  console.warn("[conta]", e);
  modal.innerHTML = `<div class="mp-box account-box conta-box"><h2>NÃO FOI POSSÍVEL ENTRAR</h2><p>${esc(msgErro(e))}</p>
    <div class="mp-actions"><button type="button" id="cTentar">TENTAR DE NOVO</button><button type="button" id="cSairErro">TROCAR DE CONTA</button></div></div>`;
  abrir(modal);
  $("#cTentar", modal).onclick = () => { const u = auth.currentUser; if (u) iniciarSessao(u); else telaLogin(); };
  $("#cSairErro", modal).onclick = () => signOut(auth);
}

function iniciarSessao(user) {
  if (emSessao && emSessao.uid === user.uid) return emSessao.p;
  const p = (async () => { try { await abrirSessao(user); } catch (e) { falhaSessao(e); } })();
  emSessao = { uid: user.uid, p };
  return p;
}

async function salvarAvatar(av) {
  LS.setItem("pokemonAvatar", av);
  try { await update(ref(db), { [`perfis/${uid}/avatar`]: av }); } catch (e) { console.warn("[conta] avatar não salvo no perfil", e); }
}
async function garantirAvatar() {
  let av = "";
  try { av = String((await get(ref(db, `perfis/${uid}/avatar`))).val() || ""); } catch (_) {}
  if (!AVATAR_OK(av)) {
    const loc = LS.getItem("contaUid") === uid ? (LS.getItem("pokemonAvatar") || "") : "";
    if (AVATAR_OK(loc)) { av = loc; salvarAvatar(av); }
    else { av = await escolherAvatar(""); await salvarAvatar(av); }
  }
  LS.setItem("pokemonAvatar", av);
  mostrarNaTela(av);
  return av;
}

async function abrirSessao(user) {
  uid = user.uid;
  const ps = await get(ref(db, `perfis/${uid}`));
  let nome = ps.exists() ? String(ps.val().nome || "") : "";
  if (!nome) nome = await pedirNome(LS.getItem("pokemonPlayerName") || "");
  await garantirAvatar();
  const ms = await get(ref(db, `saves/${uid}/meta`));
  const nuvem = ms.exists() ? Number(ms.val().rev) || 0 : 0;

  if (LS.getItem("contaUid") !== uid) {
    if (nuvem > 0) {
      if (naoSalvoLocal() && !(await confirmar("Este aparelho tem um progresso que não está salvo nesta conta.\nSe continuar, ele será trocado pelo progresso da conta. Continuar?"))) {
        emSessao = null; await signOut(auth); return;
      }
      const v = await baixar();
      if (!v) throw new Error("sem-save");
      aplicarSave(v.dados);
      LS.setItem("contaRev", String(Number(v.meta.rev) || 0));
      LS.setItem("contaHash", hash(textoSave()));
    } else {
      revLocal = 0; LS.setItem("contaRev", "0");
      if ((await enviar(true)) !== "ok") throw new Error("falha-ao-salvar");
    }
    LS.setItem("contaUid", uid); LS.setItem("presencaId", uid); LS.setItem("pokemonPlayerName", nome);
    location.reload();
    return;
  }

  LS.setItem("presencaId", uid);
  if (LS.getItem("pokemonPlayerName") !== nome) { LS.setItem("pokemonPlayerName", nome); location.reload(); return; }
  revLocal = Number(LS.getItem("contaRev")) || 0;
  if (nuvem > revLocal) {
    if (LS.getItem("contaPendente")) mostrarConflito();
    else { await aplicarNuvem(); return; }
  } else if (nuvem < revLocal) { revLocal = nuvem; LS.setItem("contaRev", String(nuvem)); }
  fechar(modal); raiz.classList.remove("account-required");
  ouvirMeta(); agendar(); enviar(false);
  setTimeout(verificarPerda, 3000);
}

onAuthStateChanged(auth, (user) => {
  // Toda vez que o site é aberto (nova aba/visita), começa na tela de login/cadastro
  let jaEntrou = true;
  try { jaEntrou = sessionStorage.getItem("pkEntrou") === "1"; } catch (_) {}
  if (user && !jaEntrou) { uid = null; emSessao = null; telaLogin(); signOut(auth).catch(() => {}); return; }
  if (!user) { uid = null; emSessao = null; telaLogin(); return; }
  if (registrando) return;
  iniciarSessao(user);
});

let telaVoltar = null;
function abrirPainelConta() {
  if (!uid) return;
  telaVoltar = abrirPainelConta;
  const nome = LS.getItem("pokemonPlayerName") || "";
  const loginAtual = String(auth.currentUser?.email || "").replace(DOMINIO, "");
  const inicial = esc((nome.trim().charAt(0) || "?").toUpperCase());
  painel.innerHTML = `<div class="mp-box conta-card"><h2>MINHA CONTA</h2>
    <div class="cc-perfil"><div class="cc-avatar">${imgAvatar(LS.getItem("pokemonAvatar")) || inicial}</div><div class="cc-dados"><b>${esc(nome) || "—"}</b><span>login: ${esc(loginAtual) || "—"}</span></div></div>
    <p class="conta-status" id="cStatus"></p>
    <div class="cc-grid">
      <button id="pSalvar" class="cc-salvar" type="button">☁ SALVAR AGORA</button>
      <button id="pRecuperar" type="button">🔄 RECUPERAR POKÉMON</button>
      <button id="pNome" type="button">✏️ ALTERAR NOME</button>
      <button id="pSenha" type="button">🔑 ALTERAR SENHA</button>
      <button id="pSair" class="cc-sair" type="button">SAIR DA CONTA</button>
      <button id="pFechar" class="cc-fechar" type="button">FECHAR</button>
    </div>
    <p class="conta-erro" style="color:#ff9a9a" id="pErro"></p>
    <small class="cc-dica">A senha não fica salva em lugar nenhum, então anote seu login. Se quiser trocar, use ALTERAR SENHA.</small></div>`;
  abrir(painel); atualizarStatus();
  const erro = (m) => { $("#pErro", painel).textContent = m; };
  $("#pFechar", painel).onclick = () => fechar(painel);
  $("#pSalvar", painel).onclick = async () => {
    erro(""); const r = await enviar(true);
    if (r === "ok") erro("Salvo!"); else if (r === "erro") erro("Não consegui salvar. Verifique a internet.");
  };
  $("#pRecuperar", painel).onclick = async () => { erro("Procurando..."); try { await recuperarPokemon(erro); } catch (e) { erro(msgErro(e)); } };
  $("#pNome", painel).onclick = telaAlterarNome;
  $("#pSenha", painel).onclick = telaAlterarSenha;
  $("#pSair", painel).onclick = sairDaConta;
}

// Reconstrói a lista de Pokémon a partir de tudo que o save ainda guarda sobre eles
// (status, níveis, pontos, esquiva, cópia de segurança e o perfil público da Poké-Net).
async function acharPokemonPerdidos() {
  const achados = new Set();
  const add = (k) => { k = Number(k); if (Number.isFinite(k) && k > 0 && typeof POKEMONS_POR_ID !== "undefined" && POKEMONS_POR_ID[k]) achados.add(k); };
  ["pokemonStats", "pokemonLevels", "pokemonPoints", "evasaoPokemon"].forEach((n) => { try { Object.keys(JSON.parse(LS.getItem(n) || "{}") || {}).forEach(add); } catch (_) {} });
  try { (JSON.parse(LS.getItem("inventarioBackup") || "[]") || []).forEach(add); } catch (_) {}
  try { const s = await get(ref(db, `poknet/jogadores/${uid}/mons`)); if (s.exists()) String(s.val()).split(",").forEach((p) => add(p.split(":")[0])); } catch (_) {}
  const atuais = new Set((typeof inventario !== "undefined" ? inventario : []).map(Number));
  return [...achados].filter((k) => !atuais.has(k));
}
// Devolve a marca RGB 🌈 de quem foi recuperado e estava na quarentena (só vale para Pokémon shiny)
function restaurarRGB(ids) {
  try {
    const q = JSON.parse(LS.getItem("rgbQuarentena") || "{}") || {};
    ids.forEach((k) => { if (q[k]) { if (typeof definirRGB === "function") definirRGB(k); delete q[k]; if (typeof RGB_QUAR !== "undefined") delete RGB_QUAR[k]; } });
    LS.setItem("rgbQuarentena", JSON.stringify(q));
  } catch (_) {}
}
async function recuperarPokemon(aviso) {
  const faltam = await acharPokemonPerdidos();
  if (!faltam.length) { aviso("Não encontrei Pokémon perdidos neste save."); return false; }
  if (!(await confirmar(`Encontrei ${faltam.length} Pokémon que não estão na sua lista.\nQuer recuperar todos?`))) return false;
  faltam.forEach((k) => Array.prototype.push.call(inventario, k));
  restaurarRGB(faltam);
  if (typeof salvarInventario === "function") salvarInventario();
  else LS.setItem("inventarioPokemon", JSON.stringify([...new Set(inventario)]));
  conflito = false;
  await enviar(true);
  location.reload();
  return true;
}
// Ao entrar: se a lista encolheu muito em relação à cópia de segurança, oferece recuperar (uma vez por tamanho)
async function verificarPerda() {
  try {
    const bk = JSON.parse(LS.getItem("inventarioBackup") || "[]");
    const atual = typeof inventario !== "undefined" ? inventario.length : 0;
    if (!Array.isArray(bk) || bk.length - atual <= 5) return;
    if (LS.getItem("recuperarIgnorar") === String(bk.length)) return;
    if (!(await confirmar(`Sua lista de Pokémon está com ${atual}, mas o jogo tem uma cópia de segurança com ${bk.length}.\nQuer recuperar os que estão faltando?`))) { LS.setItem("recuperarIgnorar", String(bk.length)); return; }
    const faltam = await acharPokemonPerdidos();
    faltam.forEach((k) => Array.prototype.push.call(inventario, k));
    restaurarRGB(faltam);
    if (typeof salvarInventario === "function") salvarInventario();
    conflito = false; await enviar(true); location.reload();
  } catch (_) {}
}

function telaAlterarNome() {
  painel.innerHTML = `<div class="mp-box"><h2>ALTERAR NOME</h2><form class="conta-form" novalidate><input id="nNome" maxlength="18" autocomplete="nickname" value="${esc(LS.getItem("pokemonPlayerName") || "")}"><p class="conta-erro" style="color:#ff9a9a" id="nErro"></p>
    <div class="mp-actions"><button type="submit" id="nOk">SALVAR</button><button type="button" id="nVoltar">VOLTAR</button></div></form></div>`;
  $("#nVoltar", painel).onclick = abrirPainelConta;
  $("form", painel).onsubmit = async (ev) => {
    ev.preventDefault();
    const msg = (m) => { $("#nErro", painel).textContent = m; };
    const novo = limparNome($("#nNome", painel).value), problema = validarNome(novo);
    if (problema) return msg(problema);
    const btn = $("#nOk", painel); btn.disabled = true; msg("");
    try {
      const atual = LS.getItem("pokemonPlayerName") || "", ka = chaveNome(atual), kn = chaveNome(novo);
      if (kn !== ka) {
        const d = await get(ref(db, `nomes/${kn}`));
        if (d.exists() && d.val() !== uid) throw { userMsg: "Esse nome já está em uso." };
      }
      const up = { [`perfis/${uid}/nome`]: novo };
      if (kn !== ka) { up[`nomes/${kn}`] = uid; if (ka) up[`nomes/${ka}`] = null; }
      await update(ref(db), up);
      LS.setItem("pokemonPlayerName", novo);
      await enviar(false);
      location.reload();
    } catch (e) { msg(msgErro(e)); btn.disabled = false; }
  };
}

function telaAlterarSenha() {
  painel.innerHTML = `<div class="mp-box"><h2>ALTERAR SENHA</h2><form class="conta-form" novalidate>
    <input id="sAtual" type="password" data-senha autocomplete="current-password" placeholder="Senha atual">
    <input id="sNova" type="password" data-senha autocomplete="new-password" placeholder="Nova senha">
    <input id="sNova2" type="password" data-senha autocomplete="new-password" placeholder="Repita a nova senha">
    <label class="conta-ver"><input type="checkbox" id="cVer"> Mostrar senha</label><p class="conta-erro" style="color:#ff9a9a" id="sErro"></p>
    <div class="mp-actions"><button type="submit" id="sOk">SALVAR</button><button type="button" id="sVoltar">VOLTAR</button></div></form></div>`;
  ligarVerSenha(painel);
  $("#sVoltar", painel).onclick = () => (telaVoltar || abrirPainelConta)();
  $("form", painel).onsubmit = async (ev) => {
    ev.preventDefault();
    const msg = (m) => { $("#sErro", painel).textContent = m; };
    const atual = $("#sAtual", painel).value, nova = $("#sNova", painel).value;
    if (nova.length < 6) return msg("A nova senha precisa ter pelo menos 6 caracteres.");
    if (nova !== $("#sNova2", painel).value) return msg("As duas senhas novas não são iguais.");
    const btn = $("#sOk", painel); btn.disabled = true; msg("");
    try {
      const u = auth.currentUser;
      await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, atual));
      await updatePassword(u, nova);
      painel.innerHTML = `<div class="mp-box"><h2>SENHA ALTERADA</h2><p>Use a nova senha nos próximos acessos.</p><button type="button" id="sFim">OK</button></div>`;
      $("#sFim", painel).onclick = () => (telaVoltar || abrirPainelConta)();
    } catch (e) { msg(msgErro(e)); btn.disabled = false; }
  };
}

// O ADM mandou APAGAR a conta: some tudo (save, perfil, nome reservado, lista de jogadores),
// o login (Firebase Auth) e os dados deste aparelho. Chamado pelo admin-sync.js.
window.pkApagarConta = async function () {
  const u = auth.currentUser;
  if (!u) return false;
  const id = u.uid;
  conflito = true; uid = null;                         // trava o salvamento automático
  if (timer) { clearInterval(timer); timer = null; }
  const nomes = new Set([chaveNome(LS.getItem("pokemonPlayerName"))]);
  try { nomes.add(chaveNome((await get(ref(db, `perfis/${id}/nome`))).val())); } catch (_) {}
  for (const k of nomes) {                             // libera o nome (só se for desta conta)
    if (!k) continue;
    try { if ((await get(ref(db, `nomes/${k}`))).val() === id) await set(ref(db, `nomes/${k}`), null); } catch (_) {}
  }
  await Promise.allSettled([`saves/${id}`, `perfis/${id}`, `poknet/jogadores/${id}`, `poknet/online/${id}`, `poknet/comandos/${id}`]
    .map((c) => set(ref(db, c), null)));
  try { await deleteUser(u); }                         // apaga o login/senha
  catch (e) { console.warn("[conta] não consegui apagar o login (dados já foram apagados)", e && e.code); try { await signOut(auth); } catch (_) {} }
  Storage.prototype.setItem = function () {};          // nada do jogo grava de volta ao recarregar
  LS.clear();
  location.reload();
  return true;
};

async function sairDaConta() {
  if (!(await confirmar("Sair da conta? Seu progresso é salvo na nuvem antes de sair."))) return;
  for (let i = 0; i < 40 && enviando; i++) await dormir(200);
  const r = await enviar(false);
  if (r !== "ok" && r !== "igual") {
    if (!(await confirmar("Não consegui salvar o progresso agora. Se sair, o que você jogou desde o último salvamento será perdido. Sair mesmo assim?"))) return;
  }
  uid = null; conflito = true;
  await signOut(auth);
  LS.clear();
  location.reload();
}

// Salva o progresso na nuvem (usado pelo botão SAIR). true = salvo (ou nada a salvar).
window.pkSalvarAgora = async function () {
  if (!uid) return true;
  for (let i = 0; i < 40 && enviando; i++) await dormir(200);
  const r = await enviar(false);
  return r === "ok" || r === "igual";
};

document.getElementById("menuConfig")?.addEventListener("click", abrirPainelConta);
document.getElementById("contaExtrasButton")?.addEventListener("click", abrirPainelConta);
window.contaAbrirPainel = abrirPainelConta;

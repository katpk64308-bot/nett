/* Botão SAIR: salva o progresso na nuvem e depois fecha a aba do jogo.
 * Navegadores só deixam window.close() fechar abas abertas por script; se bloquear,
 * o jogo vai para uma página em branco (a aba fica vazia, pronta para fechar). */
(function () {
  var saindo = false;

  function fechar() {
    try { window.open("", "_self"); } catch (_) {}
    try { window.close(); } catch (_) {}
    setTimeout(function () {
      try { location.replace("about:blank"); } catch (_) {}
    }, 250);
  }

  async function sair() {
    if (saindo) return;
    saindo = true;
    var btn = document.getElementById("sairJogoButton");
    var txt = btn ? btn.textContent : "";
    if (btn) btn.textContent = "SALVANDO...";
    var ok = true;
    try {
      if (typeof window.pkSalvarAgora === "function") {
        ok = await Promise.race([
          window.pkSalvarAgora(),
          new Promise(function (r) { setTimeout(function () { r(false); }, 10000); })
        ]);
      }
    } catch (_) { ok = false; }
    if (!ok) {
      var quer = typeof window.jogoConfirmar === "function"
        ? await window.jogoConfirmar("Não consegui salvar o progresso agora. Se sair, o que você jogou desde o último salvamento será perdido. Sair mesmo assim?")
        : false;
      if (!quer) { saindo = false; if (btn) btn.textContent = txt; return; }
    }
    fechar();
  }

  window.pkSairJogo = sair;
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#sairJogoButton");
    if (b) sair();
  });
})();

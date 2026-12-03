/* Botão SAIR: fecha a aba do jogo.
 * Navegadores só deixam window.close() fechar abas abertas por script; se bloquear,
 * o jogo vai para uma página em branco (a aba fica vazia, pronta para fechar). */
(function () {
  function sair() {
    try { window.open("", "_self"); } catch (_) {}
    try { window.close(); } catch (_) {}
    setTimeout(function () {
      try { location.replace("about:blank"); } catch (_) {}
    }, 250);
  }
  window.pkSairJogo = sair;
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#sairJogoButton");
    if (b) sair();
  });
})();

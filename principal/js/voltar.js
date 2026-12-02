(() => {
  const P = (id) => document.getElementById(id);
  const painel = (id) => (id === "inventory" ? document.querySelector(".inventory") : P(id));
  const aberto = (id) => !!painel(id)?.classList.contains("open");
  const origem = {};

  function ligarAbertura(seletor, destino, de) {
    document.addEventListener("click", (e) => {
      if (!e.target.closest || !e.target.closest(seletor)) return;
      setTimeout(() => {
        if (aberto(destino) && de) origem[destino] = de; else delete origem[destino];
      }, 0);
    }, true);
  }
  ligarAbertura("#menuInventory", "inventory", "mainMenu");
  ligarAbertura("#inventoryButton, #attackButton3", "inventory", null);
  ligarAbertura(".item-entry", "inventory", "itemInventory");
  ligarAbertura("#menuRecover", "recoverMenu", "mainMenu");
  ligarAbertura("#menuShop", "shop", "mainMenu");
  ligarAbertura("#menuItems", "itemInventory", "mainMenu");
  ligarAbertura("#menuExit", "exitMenu", "mainMenu");
  ligarAbertura("#achievementsButton", "achievementsPanel", "exitMenu");
  ligarAbertura("#extrasButton", "extrasMenu", "exitMenu");
  ligarAbertura("#dailyButton", "dailyPanel", "extrasMenu");
  ligarAbertura("#playersButton", "playersPanel", "extrasMenu");

  P("extrasButton")?.addEventListener("click", () => {
    P("exitMenu")?.classList.remove("open");
    P("extrasMenu")?.classList.add("open");
  });
  P("closeExtras")?.addEventListener("click", () => P("extrasMenu")?.classList.remove("open"));

  const FECHAR = {
    closeItemInventory: "itemInventory", closeRecover: "recoverMenu", closeShop: "shop",
    closeExitMenu: "exitMenu", closeAchievements: "achievementsPanel", closeDaily: "dailyPanel", closeExtras: "extrasMenu", closePlayers: "playersPanel", closeInventoryButton: "inventory"
  };
  Object.entries(FECHAR).forEach(([botao, id]) => {
    P(botao)?.addEventListener("click", () => {
      const de = origem[id]; delete origem[id];
      if (de && !aberto(id)) painel(de)?.classList.add("open");
    });
  });
})();

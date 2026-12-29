/* =====================================================================
 * MİNECRAFT — Başlatıcı (main.js)
 * ===================================================================== */
(function () {
  'use strict';

  function boot() {
    const canvas = document.getElementById('game-canvas');
    const ui = new MC.MinecraftUI();
    const game = new MC.MinecraftGame(canvas, {
      onEnterGame: () => {
        ui.activeModal = null;
        ui.clearOverlay(false);
        ui.hud.classList.remove('hidden');
        ui.renderHud();
      },
      onHudUpdate: () => ui.renderHud(),
      onTickHud: (g) => ui.tickHud(g),
      onToast: (msg) => ui.toast(msg),
      onOpenInventory: (g) => ui.openInventory(g),
      onOpenCrafting: (g) => ui.openCrafting(g),
      onOpenContainer: (g, kind, x, y, z) => ui.openContainer(g, kind, x, y, z),
      onOpenKitchen: (g) => ui.openKitchen(g),
      onOpenComputer: (g) => ui.openComputer(g),
      onOpenSkin: (g) => ui.openSkinEditor(g, false),
      onPause: (g) => ui.openPause(g),
      onDeath: (g) => ui.openDeath(g),
      onCloseModal: () => ui.closeModal(),
    });
    ui.attach(game);
    window.__MINECRAFT_GAME__ = game;
    window.__MINECRAFT_UI__ = ui;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

/* =====================================================================
 * MİNECRAFT — Arayüz Yöneticisi (ui.js)
 * Gerçek Minecraft 36-slot Envanter (sürükle/bırak, sol/sağ tık bölme,
 * Shift+tık, 4 zırh slotu, 4 odun -> çalışma masası), Yaratıcı katalog
 * araması, Çalışma Masası, Sandık/Fıçı, Mutfak, Bilgisayar (1000 blok
 * hızlı ışınlanma!), Steve Boyama Stüdyosu ve canlı Biyom/Pusula HUD.
 * ===================================================================== */
(function (root) {
  'use strict';

  const MC = (root.MC = root.MC || {});

  function yawToCompass(yaw) {
    const deg = (((-yaw * 180) / Math.PI) % 360 + 360) % 360;
    if (deg >= 315 || deg < 45) return 'Kuzey (-Z)';
    if (deg >= 45 && deg < 135) return 'Doğu (+X)';
    if (deg >= 135 && deg < 225) return 'Güney (+Z)';
    return 'Batı (-X)';
  }

  class MinecraftUI {
    constructor() {
      this.hud = document.getElementById('hud');
      this.overlay = document.getElementById('overlay');
      this.game = null;
      this.activeModal = null;
      this.craftFilter = 'tumu';
      this.creativeFilter = 'tumu';
      this.creativeSearch = '';
      this.skinPart = 'face';
      this.skinColor = '#e03131';
      this.skinPainting = false;
      this.pcTab = 'durum';
      this.hudAccum = 0;

      // Gerçek Minecraft imleçte taşınan eşya (drag/click-swap/split)
      this.cursorItem = null;
      this.cursorEl = document.createElement('div');
      this.cursorEl.className = 'mc-cursor-item hidden';
      document.body.appendChild(this.cursorEl);

      window.addEventListener('mousemove', (e) => {
        if (!this.cursorItem) return;
        this.cursorEl.style.left = e.clientX + 'px';
        this.cursorEl.style.top = e.clientY + 'px';
      });

      document.getElementById('btn-hud-touch').addEventListener('click', () => this.toggleTouchControls());
      document.getElementById('btn-hud-mp').addEventListener('click', () => this.openMultiplayer(this.game, false));
      this.touchEnabled = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.innerWidth <= 960;
      this.setupTouchControls();
      document.getElementById('btn-hud-inv').addEventListener('click', () => this.openInventory(this.game));
      document.getElementById('btn-hud-skin').addEventListener('click', () => this.openSkinEditor(this.game, false));
      document.getElementById('btn-hud-cam').addEventListener('click', () => {
        if (!this.game) return;
        this.game.thirdPerson = !this.game.thirdPerson;
        this.toast(this.game.thirdPerson ? '3. Şahıs Kamera (Steve görünümü)' : '1. Şahıs Kamera');
      });
      document.getElementById('btn-hud-pause').addEventListener('click', () => this.openPause(this.game));
      window.addEventListener('mouseup', () => { this.skinPainting = false; });
    }

    setupTouchControls() {
      const wrap = document.getElementById('touch-controls');
      if (!wrap) return;
      wrap.classList.toggle('hidden', !this.touchEnabled);

      // Oksuz yuvarlak sanal Joystick (sol-alt)!
      const stickBase = document.getElementById('touch-stick-base');
      const stickKnob = document.getElementById('touch-stick-knob');
      if (stickBase && stickKnob) {
        let stickId = null;
        const maxR = 38;
        const clearStick = () => {
          stickId = null;
          stickKnob.style.transform = 'translate(0px, 0px)';
          if (this.game) {
            this.game.keys.delete('KeyW');
            this.game.keys.delete('KeyS');
            this.game.keys.delete('KeyA');
            this.game.keys.delete('KeyD');
          }
        };
        const updateStick = (clientX, clientY) => {
          const rect = stickBase.getBoundingClientRect();
          let dx = clientX - (rect.left + rect.width / 2);
          let dy = clientY - (rect.top + rect.height / 2);
          const dist = Math.hypot(dx, dy);
          if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
          stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
          if (!this.game || this.game.mode !== 'playing') return;
          const dead = 10;
          if (dy < -dead) this.game.keys.add('KeyW'); else this.game.keys.delete('KeyW');
          if (dy > dead) this.game.keys.add('KeyS'); else this.game.keys.delete('KeyS');
          if (dx < -dead) this.game.keys.add('KeyA'); else this.game.keys.delete('KeyA');
          if (dx > dead) this.game.keys.add('KeyD'); else this.game.keys.delete('KeyD');
        };
        stickBase.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          MC.sound.ensure();
          stickId = e.pointerId;
          stickBase.setPointerCapture?.(e.pointerId);
          updateStick(e.clientX, e.clientY);
        });
        stickBase.addEventListener('pointermove', (e) => {
          if (stickId === e.pointerId) { e.preventDefault(); updateStick(e.clientX, e.clientY); }
        });
        stickBase.addEventListener('pointerup', (e) => { if (stickId === e.pointerId) clearStick(); });
        stickBase.addEventListener('pointercancel', clearStick);
      }

      wrap.querySelectorAll('[data-key]').forEach((btn) => {
        const code = btn.dataset.key;
        const down = (e) => {
          e.preventDefault();
          btn.classList.add('pressed');
          if (this.game && this.game.mode === 'playing') {
            MC.sound.ensure();
            this.game.keys.add(code);
            if (code === 'Space' && this.game.worldMeta?.gameMode === 'creative') {
              const now = performance.now();
              if (now - this.game.player.lastSpaceAt < 300) {
                this.game.player.flying = !this.game.player.flying;
                this.toast(this.game.player.flying ? 'Uçuş AÇIK' : 'Uçuş KAPALI');
              }
              this.game.player.lastSpaceAt = now;
            }
          }
        };
        const up = (e) => {
          e.preventDefault();
          btn.classList.remove('pressed');
          if (this.game) this.game.keys.delete(code);
        };
        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
        btn.addEventListener('pointerleave', up);
      });

      const brk = document.getElementById('t-break');
      if (brk) {
        const down = (e) => {
          e.preventDefault();
          brk.classList.add('pressed');
          if (!this.game || this.game.mode !== 'playing') return;
          MC.sound.ensure();
          this.game.mouseLeft = true;
          this.game.player.handSwing = 1;
          if (!this.game.tryAttackMob() && this.game.worldMeta?.gameMode === 'creative' && this.game.target) {
            this.game.breakTargetBlock();
          }
        };
        const up = (e) => {
          e.preventDefault();
          brk.classList.remove('pressed');
          if (this.game) { this.game.mouseLeft = false; this.game.breakProgress = 0; }
        };
        brk.addEventListener('pointerdown', down);
        brk.addEventListener('pointerup', up);
        brk.addEventListener('pointercancel', up);
        brk.addEventListener('pointerleave', up);
      }

      const use = document.getElementById('t-use');
      if (use) {
        use.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          use.classList.add('pressed');
          if (!this.game || this.game.mode !== 'playing') return;
          MC.sound.ensure();
          this.game.handleRightClick();
        });
        const up = () => use.classList.remove('pressed');
        use.addEventListener('pointerup', up);
        use.addEventListener('pointercancel', up);
      }
    }

    toggleTouchControls() {
      this.touchEnabled = !this.touchEnabled;
      const wrap = document.getElementById('touch-controls');
      if (wrap) wrap.classList.toggle('hidden', !this.touchEnabled);
      this.toast(this.touchEnabled ? '📱 Dokunmatik tuşlar AÇIK' : '⌨ Dokunmatik tuşlar KAPALI');
    }

    attach(game) {
      this.game = game;
      game.uiRef = this;
      if (game.mp) {
        game.mp.onChange = () => {
          const btn = document.getElementById('btn-hud-mp');
          if (btn) {
            const n = game.mp.getPlayerCount();
            btn.textContent = game.mp.status === 'connected' ? `🌐 ${n} Oyuncu` : '🌐 Çoklu';
          }
          if (this.activeModal === 'multiplayer') this._renderMultiplayer();
        };
      }
      const inviteCode = MC.MP_HELPERS?.getInviteCodeFromUrl?.() || '';
      if (inviteCode) this.openMultiplayer(game, true, inviteCode);
      else this.showMainMenu();
    }

    updateCursorVisual() {
      if (!this.cursorItem) {
        this.cursorEl.classList.add('hidden');
        this.cursorEl.innerHTML = '';
        return;
      }
      this.cursorEl.classList.remove('hidden');
      this.cursorEl.innerHTML = `<img src="${MC.getItemIcon(this.cursorItem.id)}" />${this.cursorItem.count > 1 ? `<span class="cnt">${this.cursorItem.count}</span>` : ''}`;
    }

    returnCursorToBag() {
      if (this.cursorItem && this.game) {
        const def = MC.getDef(this.cursorItem.id);
        MC.addItem(this.game.player.slots, this.cursorItem.id, this.cursorItem.count, def?.maxStack || 64);
        this.cursorItem = null;
        this.updateCursorVisual();
      }
    }

    clearOverlay(showBackdrop) {
      this.overlay.innerHTML = '';
      this.overlay.classList.toggle('active', !!showBackdrop);
      this.overlay.classList.remove('mc-title-bg');
      this.overlay.style.pointerEvents = showBackdrop ? 'auto' : 'none';
    }

    closeModal() {
      this.returnCursorToBag();
      this.activeModal = null;
      this.clearOverlay(false);
      if (this.game && this.game.worldMeta) {
        this.game.setMode('playing');
        this.hud.classList.remove('hidden');
        this.renderHud();
        this.game.requestLock();
      } else {
        this.showMainMenu();
      }
    }

    toast(msg) {
      const box = document.getElementById('toast-box');
      if (!box) return;
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      box.appendChild(el);
      setTimeout(() => el.remove(), 3400);
      while (box.children.length > 3) box.firstChild.remove();
    }

    // ---------------- ANA MENÜ ----------------
    showMainMenu() {
      this.returnCursorToBag();
      this.activeModal = 'menu';
      this.hud.classList.add('hidden');
      if (this.game) this.game.setMode('menu');
      this.clearOverlay(false);
      this.overlay.classList.add('mc-title-bg');
      this.overlay.style.pointerEvents = 'auto';

      const worldCount = MC.storage.listWorlds().length;
      const splashes = ['Kare Dünya!', '100% Çevrimdışı!', 'Modern Mutfak!', 'Demir Golem Hazır!', '4 Odun = Çalışma Masası!', 'Enderman\'e Bakma!'];
      const splash = splashes[Math.floor(Math.random() * splashes.length)];
      const wrap = document.createElement('div');
      wrap.className = 'mc-menu-wrap';
      wrap.innerHTML = `
        <h1 class="mc-logo">MİNECRAFT</h1>
        <div class="mc-splash">${splash}</div>
        <div class="mc-sub">Kare Dünya • Modern Mobilya • Netherie • Çoklu Oyuncu</div>
        <div class="mc-btn-col">
          <button class="mc-btn primary" id="m-new">▶ Yeni Dünya Oluştur</button>
          <button class="mc-btn" id="m-mp" style="background:#0284c7;border-color:#7dd3fc #075985 #075985 #7dd3fc;">🌐 Çoklu Oyna (Davet Linki / Oda)</button>
          <button class="mc-btn" id="m-load">💾 Kayıtlı Dünyalar (${worldCount})</button>
          <button class="mc-btn purple" id="m-skin">🎨 Steve'i Boya / Tasarla</button>
          <button class="mc-btn" id="m-ctrl">⌨ Kontroller &amp; Rehber</button>
          <button class="mc-btn small" id="m-mute">${MC.sound.muted ? '🔇 Ses: Kapalı' : '🔊 Ses: Açık'}</button>
        </div>
      `;
      this.overlay.appendChild(wrap);
      wrap.querySelector('#m-new').onclick = () => this.openCreateWorld();
      wrap.querySelector('#m-mp').onclick = () => this.openMultiplayer(this.game, true);
      wrap.querySelector('#m-load').onclick = () => this.openLoadWorlds();
      wrap.querySelector('#m-skin').onclick = () => this.openSkinEditor(this.game, true);
      wrap.querySelector('#m-ctrl').onclick = () => this.openControls(true);
      wrap.querySelector('#m-mute').onclick = (e) => {
        MC.sound.muted = !MC.sound.muted;
        this.game.settings.muted = MC.sound.muted;
        MC.storage.saveSettings(this.game.settings);
        e.target.textContent = MC.sound.muted ? '🔇 Ses: Kapalı' : '🔊 Ses: Açık';
      };
    }

    // ---------------- DÜNYA OLUŞTURMA ----------------
    openCreateWorld() {
      this.activeModal = 'create';
      this.clearOverlay(true);
      const card = document.createElement('div');
      card.className = 'mc-card narrow';
      let mode = 'survival', diff = 'normal';
      card.innerHTML = `
        <div class="mc-header"><h2>🌍 Yeni Dünya Oluştur (2048×2048)</h2><button class="mc-btn small" id="cw-back">← Geri</button></div>
        <div class="form-grid">
          <div class="field"><label>Dünya Adı</label><input class="mc-input" id="cw-name" value="Steve'in Dev Dünyası" maxlength="32" /></div>
          <div class="field"><label>Dünya Kodu / Seed (isteğe bağlı)</label><input class="mc-input" id="cw-seed" placeholder="Boş bırakırsan rastgele oluşur" maxlength="24" /></div>
          <div class="field"><label>Oyun Modu</label>
            <div class="seg-row" id="cw-mode">
              <button class="seg-btn active" data-val="survival">⚔ Hayatta Kalma</button>
              <button class="seg-btn" data-val="creative">✨ Yaratıcı (Her Blok + Uçuş)</button>
            </div>
          </div>
          <div class="field"><label>Zorluk (Gece: Creeper, Zombi, Örümcek, İskelet)</label>
            <div class="seg-row" id="cw-diff">
              <button class="seg-btn" data-val="peaceful">🕊 Barışçıl</button>
              <button class="seg-btn" data-val="easy">🙂 Kolay</button>
              <button class="seg-btn active" data-val="normal">💀 Normal</button>
            </div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;">
            <input type="checkbox" id="cw-village" checked style="width:18px;height:18px;" />
            Haritada Köy Olsun (Modern Mutfak, Sandık, Fıçı, Bilgisayar, Demir Golem)
          </label>
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;">
            <input type="checkbox" id="cw-spawn-village" style="width:18px;height:18px;" />
            Köyün İçinde Doğ (kapalıyken rastgele vahşi doğada doğarsın!)
          </label>
          <div class="info-note">🗺 Harita: <b>Her yöne 1024 blok ileri</b> (Ova, Orman, Çöl, Karlı Dağlar + Netherie)!<br/>🌙 Gece döngüsü: <b>Her 5 dakikada 1 gece</b>. Parkur yok!</div>
          <button class="mc-btn primary" id="cw-go" style="font-size:16px;">Dünyayı Oluştur ve Başla!</button>
        </div>
      `;
      this.overlay.appendChild(card);
      card.querySelectorAll('#cw-mode .seg-btn').forEach((b) => b.onclick = () => { mode = b.dataset.val; card.querySelectorAll('#cw-mode .seg-btn').forEach((x) => x.classList.toggle('active', x === b)); });
      card.querySelectorAll('#cw-diff .seg-btn').forEach((b) => b.onclick = () => { diff = b.dataset.val; card.querySelectorAll('#cw-diff .seg-btn').forEach((x) => x.classList.toggle('active', x === b)); });
      card.querySelector('#cw-back').onclick = () => this.showMainMenu();
      card.querySelector('#cw-go').onclick = () => {
        MC.sound.ensure();
        this.game.createWorld({
          name: card.querySelector('#cw-name').value,
          seed: card.querySelector('#cw-seed').value,
          gameMode: mode,
          difficulty: diff,
          village: card.querySelector('#cw-village').checked,
          spawnAtVillage: card.querySelector('#cw-spawn-village').checked,
        });
      };
    }

    openLoadWorlds() {
      this.activeModal = 'load';
      this.clearOverlay(true);
      const list = MC.storage.listWorlds();
      const card = document.createElement('div');
      card.className = 'mc-card narrow';
      card.innerHTML = `<div class="mc-header"><h2>💾 Kayıtlı Dünyalar</h2><button class="mc-btn small" id="lw-back">← Geri</button></div><div id="lw-body"></div>`;
      const body = card.querySelector('#lw-body');
      if (!list.length) body.innerHTML = `<div class="info-note">Henüz kayıtlı dünya yok. "Yeni Dünya Oluştur" ile başlayabilirsin!</div>`;
      else list.forEach((w) => {
        const row = document.createElement('div');
        row.className = 'world-row';
        row.innerHTML = `<div><div style="font-weight:800;font-size:15px;">${w.name}</div><div style="font-size:12px;color:#b0b8c4;">${w.gameMode === 'creative' ? '✨ Yaratıcı' : '⚔ Hayatta Kalma'} • Seed: ${w.seed} • Gün ${w.dayCount || 1}</div></div><div style="display:flex;gap:6px;"><button class="mc-btn primary small play-btn">Oyna</button><button class="mc-btn danger small del-btn">Sil</button></div>`;
        row.querySelector('.play-btn').onclick = () => this.game.loadWorld(w);
        row.querySelector('.del-btn').onclick = () => { MC.storage.deleteWorld(w.id); this.openLoadWorlds(); };
        body.appendChild(row);
      });
      card.querySelector('#lw-back').onclick = () => this.showMainMenu();
      this.overlay.appendChild(card);
    }

    // ---------------- ÇOKLU OYUNCU (DAVET LİNKİ / ODA KODU) ----------------
    openMultiplayer(game, fromMenu, prefillCode) {
      this.activeModal = 'multiplayer';
      this._mpFromMenu = !!fromMenu;
      this._mpPrefill = prefillCode || this._mpPrefill || '';
      if (game && !fromMenu) game.setMode('modal');
      this._renderMultiplayer();
    }

    _renderMultiplayer() {
      const g = this.game;
      const mp = g?.mp;
      if (!mp) return;
      this.clearOverlay(true);
      const card = document.createElement('div');
      card.className = 'mc-card narrow';
      const invUrl = mp.getInviteUrl();
      const playerName = g.skin?.name || 'Steve';
      const peerItems = Array.from(mp.peers.values())
        .map((p) => `<div style="padding:4px 8px;background:#1d2129;border-radius:3px;font-size:13px;">🟩 <b>${p.name}</b> <span style="color:#94a3b8;">(${Math.floor(p.x)}, ${Math.floor(p.y)}, ${Math.floor(p.z)})</span></div>`)
        .join('');
      const chatHtml = mp.chat.slice(-8)
        .map((c) => `<div style="font-size:12px;"><b>${c.from}:</b> ${c.text}</div>`)
        .join('') || '<div style="font-size:12px;color:#94a3b8;">Henüz mesaj yok.</div>';

      const statusCol = mp.status === 'connected' ? '#4ade80' : mp.status === 'error' ? '#f87171' : '#facc15';
      const vote = mp.getReadyStats ? mp.getReadyStats() : { ready: 0, total: 1 };
      const allReady = vote.ready >= vote.total && vote.total >= 1;
      card.innerHTML = `
        <div class="mc-header">
          <h2>🌐 Çoklu Oyna (Davet / Oda Kodu)</h2>
          <button class="mc-btn small" id="mp-close">Kapat</button>
        </div>
        <div class="form-grid">
          <div class="field">
            <label>Oyuncu Adın</label>
            <input class="mc-input" id="mp-name" type="text" inputmode="text" autocomplete="off" value="${playerName}" maxlength="14" />
          </div>
          ${mp.statusText ? `<div class="info-note" style="border-left-color:${statusCol};">Durum: <b>${mp.statusText}</b></div>` : ''}
          ${mp.status === 'connected' ? `
            <div style="background:#142847;border:2px solid #0284c7;padding:10px;border-radius:4px;">
              <div style="font-size:12px;color:#7dd3fc;">Oda Kodu</div>
              <div style="font-size:24px;font-weight:900;letter-spacing:4px;color:#fde047;">${mp.roomCode}</div>
              <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;">
                <input class="mc-input" id="mp-url" value="${invUrl}" readonly style="flex:1;font-size:12px;" />
                <button class="mc-btn primary small" id="mp-copy">📋 Linki Kopyala</button>
              </div>
              <div style="margin-top:8px;font-size:12px;color:#cbd5e1;">Bağlı Oyuncular (${mp.getPlayerCount()}):</div>
              <div style="display:grid;gap:4px;margin-top:4px;">
                <div style="padding:4px 8px;background:#1d2129;border-radius:3px;font-size:13px;">⭐ <b>${playerName}</b> (Sen${mp.role === 'host' ? ' - Kurucu' : ''}) ${mp.myReady ? '✅' : '⏳'}</div>
                ${Array.from(mp.peers.values()).map((p) => `<div style="padding:4px 8px;background:#1d2129;border-radius:3px;font-size:13px;">🟩 <b>${p.name}</b> <span style="color:#94a3b8;">(${Math.floor(p.x)}, ${Math.floor(p.y)}, ${Math.floor(p.z)})</span> ${mp.readyMap?.get(p.id) ? '✅' : '⏳'}</div>`).join('')}
              </div>
              <div style="margin-top:10px;background:#11151d;padding:8px;border-radius:3px;max-height:90px;overflow-y:auto;">${chatHtml}</div>
              <div style="display:flex;gap:6px;margin-top:6px;">
                <input class="mc-input" id="mp-chat-in" type="text" inputmode="text" autocomplete="off" placeholder="Kısa mesaj yaz..." maxlength="120" style="flex:1;" />
                <button class="mc-btn small" id="mp-chat-send">Gönder</button>
              </div>
              <div style="display:flex;gap:6px;margin-top:8px;">
                <button class="mc-btn danger small" id="mp-leave">🚪 Odadan Ayrıl</button>
              </div>
            </div>
            <!-- EN ALTA: Oylama Alanı + Büyük Başlat Düğmesi! -->
            <div style="background:#1e293b;border:2px solid ${allReady ? '#4ade80' : '#facc15'};padding:10px;border-radius:4px;display:grid;gap:8px;margin-top:4px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <span style="font-size:13px;font-weight:800;">🗳 Başlama Oylaması: ${vote.ready}/${vote.total} Hazır</span>
                <button class="mc-btn small ${mp.myReady ? 'primary' : ''}" id="mp-vote">${mp.myReady ? '✅ Hazırım!' : '☐ Hazır Oyu Ver'}</button>
              </div>
              <button class="mc-btn primary" id="mp-start" style="font-size:17px;padding:13px;">${mp.role === 'host' ? '▶ Oyunu Başlat (Herkesi Aynı Dünyaya Al!)' : '▶ Dünyaya Gir'}</button>
            </div>
          ` : `
            <div style="display:grid;gap:10px;">
              <button class="mc-btn primary" id="mp-host">🏠 Yeni Oda Kur (Davet Linki Al)</button>
              <div class="field">
                <label>Arkadaşının Oda Kodu</label>
                <div style="display:flex;gap:6px;">
                  <input class="mc-input" id="mp-code" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" placeholder="Örn: AB12CD" value="${this._mpPrefill}" maxlength="8" style="text-transform:uppercase;" />
                  <button class="mc-btn" id="mp-join" style="white-space:nowrap;">Katıl →</button>
                </div>
              </div>
            </div>
            <div class="info-note">Davetiye usulü, şifresiz ve ücretsizdir! Kurucu arkadaşın odasını açtığında otomatik aynı dünyaya ve yan yana doğarsınız.</div>
          `}
        </div>
      `;
      this.overlay.appendChild(card);

      card.querySelector('#mp-close').onclick = () => {
        if (this._mpFromMenu && !g.worldMeta) this.showMainMenu();
        else this.closeModal();
      };
      const hostBtn = card.querySelector('#mp-host');
      if (hostBtn) {
        hostBtn.onclick = () => mp.hostRoom(card.querySelector('#mp-name').value);
      }
      const joinBtn = card.querySelector('#mp-join');
      if (joinBtn) {
        joinBtn.onclick = () => {
          this._mpPrefill = card.querySelector('#mp-code').value;
          mp.joinRoom(this._mpPrefill, card.querySelector('#mp-name').value);
        };
      }
      const copyBtn = card.querySelector('#mp-copy');
      if (copyBtn) {
        copyBtn.onclick = () => {
          navigator.clipboard?.writeText(invUrl).catch(() => {});
          this.toast('📋 Davet linki kopyalandı! Arkadaşına gönder.');
        };
      }
      const leaveBtn = card.querySelector('#mp-leave');
      if (leaveBtn) {
        leaveBtn.onclick = () => { mp.disconnect(); this._renderMultiplayer(); };
      }
      const voteBtn = card.querySelector('#mp-vote');
      if (voteBtn) voteBtn.onclick = () => mp.toggleReady();
      const startBtn = card.querySelector('#mp-start');
      if (startBtn) startBtn.onclick = () => {
        if (mp.role === 'host') mp.startGameTogether();
        else this.closeModal();
      };
      const sendBtn = card.querySelector('#mp-chat-send');
      if (sendBtn) {
        const send = () => {
          const inp = card.querySelector('#mp-chat-in');
          if (inp && inp.value.trim()) { mp.sendChat(inp.value); inp.value = ''; }
        };
        sendBtn.onclick = send;
        card.querySelector('#mp-chat-in').onkeydown = (e) => { if (e.key === 'Enter') send(); };
      }
    }

    // ---------------- KONTROLLER ----------------
    openControls(fromMenu) {
      this.activeModal = 'controls';
      this.clearOverlay(true);
      const card = document.createElement('div');
      card.className = 'mc-card narrow';
      card.innerHTML = `
        <div class="mc-header"><h2>⌨ Kontroller ve Rehber</h2><button class="mc-btn small" id="ct-back">Kapat</button></div>
        <div style="display:grid;gap:6px;font-size:13px;line-height:1.5;">
          <div><b>W A S D / Oklar</b> → Hareket • <b>Ctrl / Çift W</b> → Hızlı Koşu (Sprint)</div>
          <div><b>Space</b> → Zıpla (Yaratıcıda <b>çift Space</b> = Uçuş aç/kapa!)</div>
          <div><b>Sol Tık</b> → Blok kır / Canavara vur • <b>Q</b> → Eldeki eşyayı at</div>
          <div><b>Sağ Tık</b> → Blok koy / Yemek ye / <b>Sandık, Fıçı, Mutfak, Bilgisayar, Çalışma Masası</b> / Portal yak</div>
          <div><b>E</b> → <b>Gerçek 36-Slot Envanter</b> (Sol tık: taşı/değiştir • Sağ tık: böl/1 bırak • Shift+tık: hızlı aktar!)</div>
          <div><b>1–9 / Tekerlek</b> → Hotbar • <b>F5</b> → 3. Şahıs Steve • <b>T</b> → Steve Boyama</div>
        </div>
        <div class="info-note" style="margin-top:12px;">
          🌍 <b>Dev Harita (±1024 blok = 2048×2048):</b> Ova, Orman, Çöl (Kaktüs), Karlı Dağlar (Kar &amp; Buz &amp; Ladin)!<br/>
          💻 Köydeki <b>Bilgisayar</b> üzerinden anında <b>+500 / +1000 Blok İleri</b> ışınlanabilirsin!
        </div>
      `;
      card.querySelector('#ct-back').onclick = () => (fromMenu ? this.showMainMenu() : this.closeModal());
      this.overlay.appendChild(card);
    }

    // ---------------- STEVE BOYAMA STÜDYOSU ----------------
    openSkinEditor(game, fromMenu) {
      this.activeModal = 'skin';
      if (game && !fromMenu) game.setMode('modal');
      const working = MC.cloneSkin(game.skin);
      const render = () => {
        const partDef = MC.SKIN_PARTS.find((p) => p.key === this.skinPart) || MC.SKIN_PARTS[0];
        const gridData = working.parts[partDef.key];
        this.clearOverlay(true);
        const card = document.createElement('div');
        card.className = 'mc-card';
        card.innerHTML = `
          <div class="mc-header"><h2>🎨 Steve'i Boya &amp; Tasarla</h2>
            <div style="display:flex;gap:6px;">
              <button class="mc-btn small" id="sk-rand">🎲 Rastgele</button>
              <button class="mc-btn small" id="sk-reset">↺ Varsayılan</button>
              <button class="mc-btn primary small" id="sk-save">✔ Kaydet</button>
              <button class="mc-btn small" id="sk-close">✕</button>
            </div>
          </div>
          <div class="skin-layout">
            <div class="armor-panel">
              <div style="font-weight:800;color:#fde047;">Karakter: ${working.name}</div>
              <canvas id="sk-preview" width="160" height="230" style="background:#172130;border:2px solid #4b5563;border-radius:4px;"></canvas>
              <div class="field" style="width:100%;"><label>İsim</label><input class="mc-input" id="sk-name" value="${working.name}" maxlength="14" /></div>
            </div>
            <div>
              <div class="tabs" id="sk-tabs"></div>
              <div class="palette" id="sk-palette"></div>
              <div style="display:flex;align-items:center;justify-content:center;gap:8px;font-size:12px;margin-bottom:4px;">
                <span>Özel Renk:</span><input type="color" id="sk-picker" value="${this.skinColor}" style="width:36px;height:26px;cursor:pointer;" />
              </div>
              <div class="pixel-grid" id="sk-grid" style="grid-template-columns: repeat(${partDef.w}, 30px);"></div>
            </div>
          </div>
        `;
        this.overlay.appendChild(card);
        const prev = card.querySelector('#sk-preview');
        MC.drawStevePreview2D(prev, working, game.player?.armor);
        MC.SKIN_PARTS.forEach((pt) => {
          const btn = document.createElement('button');
          btn.className = 'tab-btn' + (pt.key === this.skinPart ? ' active' : '');
          btn.textContent = pt.label;
          btn.onclick = () => { this.skinPart = pt.key; render(); };
          card.querySelector('#sk-tabs').appendChild(btn);
        });
        MC.SKIN_PALETTE.forEach((col) => {
          const sw = document.createElement('div');
          sw.className = 'swatch' + (col.toLowerCase() === this.skinColor.toLowerCase() ? ' active' : '');
          sw.style.background = col;
          sw.onclick = () => { this.skinColor = col; card.querySelector('#sk-picker').value = col; render(); };
          card.querySelector('#sk-palette').appendChild(sw);
        });
        card.querySelector('#sk-picker').oninput = (e) => { this.skinColor = e.target.value; };
        const grid = card.querySelector('#sk-grid');
        for (let y = 0; y < partDef.h; y++) for (let x = 0; x < partDef.w; x++) {
          const cell = document.createElement('div');
          cell.className = 'pixel-cell';
          cell.style.background = gridData[y][x];
          const paint = () => { gridData[y][x] = this.skinColor; cell.style.background = this.skinColor; MC.drawStevePreview2D(prev, working, game.player?.armor); };
          cell.onmousedown = () => { this.skinPainting = true; paint(); };
          cell.onmouseenter = () => { if (this.skinPainting) paint(); };
          grid.appendChild(cell);
        }
        card.querySelector('#sk-name').oninput = (e) => { working.name = e.target.value || 'Steve'; };
        card.querySelector('#sk-rand').onclick = () => { working.parts = MC.randomizeSkin().parts; render(); };
        card.querySelector('#sk-reset').onclick = () => { working.parts = MC.createDefaultSkin().parts; working.name = 'Steve'; render(); };
        card.querySelector('#sk-save').onclick = () => {
          game.skin = MC.validateSkin(working);
          MC.storage.saveSkin(game.skin);
          MC.sound.craft();
          this.toast(`🎨 ${game.skin.name} tasarımı kaydedildi!`);
          if (fromMenu) this.showMainMenu(); else this.closeModal();
        };
        card.querySelector('#sk-close').onclick = () => (fromMenu ? this.showMainMenu() : this.closeModal());
      };
      render();
    }

    // ---------------- SLOT HELPER ----------------
    makeSlotEl(item, keyNum, onClick, isClassic) {
      const el = document.createElement('div');
      el.className = isClassic ? 'mc-slot' : 'slot';
      if (keyNum !== undefined) {
        const kn = document.createElement('span');
        kn.className = 'keynum'; kn.textContent = keyNum; el.appendChild(kn);
      }
      if (item) {
        const img = document.createElement('img');
        img.src = MC.getItemIcon(item.id); el.appendChild(img);
        el.title = `${MC.getName(item.id)} (${item.count})`;
        if (item.count > 1) {
          const cnt = document.createElement('span');
          cnt.className = 'cnt'; cnt.textContent = item.count; el.appendChild(cnt);
        }
      }
      if (onClick) el.onclick = onClick;
      return el;
    }

    // Gerçek Minecraft sol/sağ/shift slot etkileşimi
    attachInventorySlotHandlers(el, slotsArr, idx, rerender, armorSlotKey) {
      el.oncontextmenu = (e) => e.preventDefault();
      el.onmousedown = (e) => {
        e.preventDefault();
        const isRight = e.button === 2;
        const g = this.game;

        if (armorSlotKey) {
          const cur = g.player.armor[armorSlotKey];
          if (this.cursorItem) {
            const def = MC.getDef(this.cursorItem.id);
            if (def && def.slot === armorSlotKey) {
              g.player.armor[armorSlotKey] = { id: this.cursorItem.id, count: 1 };
              this.cursorItem = cur || null;
              MC.sound.placeBlock();
              this.updateCursorVisual(); this.renderHud(); rerender();
            }
          } else if (cur) {
            this.cursorItem = cur;
            g.player.armor[armorSlotKey] = null;
            this.updateCursorVisual(); this.renderHud(); rerender();
          }
          return;
        }

        const slotItem = slotsArr[idx];

        // Shift+Tık: Zırh giy veya Hotbar <-> Çanta hızlı aktar!
        if (e.shiftKey && slotItem && !this.cursorItem) {
          const def = MC.getDef(slotItem.id);
          if (def && def.slot && slotsArr === g.player.slots) {
            const prev = g.player.armor[def.slot];
            g.player.armor[def.slot] = { id: slotItem.id, count: 1 };
            slotsArr[idx] = prev || null;
            MC.sound.placeBlock();
            this.renderHud(); rerender(); return;
          }
          if (slotsArr === g.player.slots) {
            const targetStart = idx < 9 ? 9 : 0;
            const targetEnd = idx < 9 ? 36 : 9;
            for (let i = targetStart; i < targetEnd; i++) {
              if (!slotsArr[i]) { slotsArr[i] = slotItem; slotsArr[idx] = null; this.renderHud(); rerender(); return; }
            }
          }
        }

        if (isRight) {
          if (!this.cursorItem && slotItem) {
            const half = Math.ceil(slotItem.count / 2);
            this.cursorItem = { id: slotItem.id, count: half };
            slotItem.count -= half;
            if (slotItem.count <= 0) slotsArr[idx] = null;
          } else if (this.cursorItem) {
            const def = MC.getDef(this.cursorItem.id);
            const maxS = def?.maxStack || 64;
            if (!slotItem) {
              slotsArr[idx] = { id: this.cursorItem.id, count: 1 };
              this.cursorItem.count--;
            } else if (slotItem.id === this.cursorItem.id && slotItem.count < maxS) {
              slotItem.count++;
              this.cursorItem.count--;
            }
            if (this.cursorItem.count <= 0) this.cursorItem = null;
          }
        } else {
          if (!this.cursorItem) {
            this.cursorItem = slotItem;
            slotsArr[idx] = null;
          } else if (!slotItem) {
            slotsArr[idx] = this.cursorItem;
            this.cursorItem = null;
          } else if (slotItem.id === this.cursorItem.id) {
            const def = MC.getDef(slotItem.id);
            const maxS = def?.maxStack || 64;
            const add = Math.min(maxS - slotItem.count, this.cursorItem.count);
            slotItem.count += add;
            this.cursorItem.count -= add;
            if (this.cursorItem.count <= 0) this.cursorItem = null;
          } else {
            // Takas (Swap)
            const tmp = slotItem;
            slotsArr[idx] = this.cursorItem;
            this.cursorItem = tmp;
          }
        }
        this.updateCursorVisual();
        this.renderHud();
        rerender();
      };
    }

    // ---------------- GERÇEK 36-SLOT MİNECRAFT ENVANTERİ ----------------
    openInventory(game) {
      if (!game || !game.worldMeta) return;
      this.activeModal = 'inventory';
      game.setMode('modal');

      const render = () => {
        const isCreative = game.worldMeta.gameMode === 'creative';
        this.clearOverlay(true);
        const win = document.createElement('div');
        win.className = 'mc-inv-window';

        if (isCreative) {
          // YARATICI MOD: Açılır açılmaz TÜM eşyalar & bloklar dev ızgarada hemen görünür!
          win.innerHTML = `
            <div class="mc-header">
              <h2>✨ Yaratıcı Eşya Menüsü (Tüm Bloklar &amp; Eşyalar)</h2>
              <div style="display:flex;gap:6px;align-items:center;">
                <button class="mc-btn danger small" id="inv-trash" title="Elindeki eşyayı sil">🗑 Çöp</button>
                <button class="mc-btn small" id="inv-close">Kapat (Esc)</button>
              </div>
            </div>
            <input class="mc-search" id="cr-search" placeholder="🔍 Eşya ara... (ör: buzdolabı, koltuk, tv, yatak, balta, elmas, obsidyen)" value="${this.creativeSearch}" />
            <div class="tabs" id="cr-cats"></div>
            <div class="creative-grid-big" id="cr-grid"></div>
            <div style="font-size:11px;font-weight:700;color:#333;margin-bottom:4px;">Hotbar (1–9 • Yukarıdan eşyaya tıkla → seçili slota veya çantaya gelir!)</div>
            <div class="mc-inv-grid-9" id="inv-hotbar"></div>
          `;
          this.overlay.appendChild(win);

          const cats = [['tumu','Tümü'],['mobilya','🛋 Modern Mutfak/Mobilya'],['dogal','Doğal'],['yapi','Yapı'],['islevsel','İşlevsel'],['nether','Netherie'],['alet','Balta/Alet'],['silah','Kılıç'],['zirh','Zırh'],['yemek','Yemek']];
          const tabs = win.querySelector('#cr-cats');
          cats.forEach(([k, lbl]) => {
            const b = document.createElement('button');
            b.className = 'tab-btn' + (this.creativeFilter === k ? ' active' : '');
            b.textContent = lbl;
            b.onclick = () => { this.creativeFilter = k; render(); };
            tabs.appendChild(b);
          });

          const grid = win.querySelector('#cr-grid');
          const renderCatalog = () => {
            grid.innerHTML = '';
            const q = this.creativeSearch.trim().toLowerCase();
            MC.getCreativeCatalog().forEach((itemId) => {
              const def = MC.getDef(itemId);
              if (!def) return;
              if (this.creativeFilter !== 'tumu' && def.category !== this.creativeFilter) return;
              if (q && !def.name.toLowerCase().includes(q)) return;
              const ci = document.createElement('div');
              ci.className = 'cat-item';
              ci.innerHTML = `<img src="${MC.getItemIcon(itemId)}" /><div>${def.name}</div>`;
              ci.onclick = () => {
                const amt = def.maxStack === 1 ? 1 : 64;
                // Yaratıcı modda tıklanan eşya ANINDA görünür hotbar'a gelir!
                const existingHb = game.player.slots.slice(0, 9).findIndex((s) => s && s.id === itemId);
                if (existingHb >= 0) {
                  game.player.selectedSlot = existingHb;
                  game.player.slots[existingHb] = { id: itemId, count: amt };
                } else {
                  const emptyHb = game.player.slots.slice(0, 9).findIndex((s) => !s);
                  const targetIdx = emptyHb >= 0 ? emptyHb : game.player.selectedSlot;
                  const old = game.player.slots[targetIdx];
                  if (old) {
                    const emptyBag = game.player.slots.findIndex((s, idx) => idx >= 9 && !s);
                    if (emptyBag >= 9) game.player.slots[emptyBag] = old;
                  }
                  game.player.slots[targetIdx] = { id: itemId, count: amt };
                  game.player.selectedSlot = targetIdx;
                }
                MC.sound.placeBlock();
                this.toast(`+ ${def.name} hotbar slot ${game.player.selectedSlot + 1}'e alındı!`);
                this.renderHud(); render();
              };
              grid.appendChild(ci);
            });
          };
          win.querySelector('#cr-search').oninput = (e) => { this.creativeSearch = e.target.value; renderCatalog(); };
          renderCatalog();

          const hbEl = win.querySelector('#inv-hotbar');
          for (let i = 0; i < 9; i++) {
            const sl = this.makeSlotEl(game.player.slots[i], i + 1, null, true);
            if (i === game.player.selectedSlot) sl.style.borderColor = '#facc15';
            this.attachInventorySlotHandlers(sl, game.player.slots, i, render);
            hbEl.appendChild(sl);
          }
          win.querySelector('#inv-trash').onclick = () => {
            if (this.cursorItem) { this.cursorItem = null; this.updateCursorVisual(); this.toast('Eşya çöpe atıldı.'); }
            else this.toast('Seçili eşyayı silmek için önce üstüne tıkla.');
          };
          win.querySelector('#inv-close').onclick = () => this.closeModal();
          return;
        }

        win.innerHTML = `
          <div class="mc-header">
            <h2>🎒 Envanter (36 Slot • Gerçek Minecraft Düzeni)</h2>
            <div style="display:flex;gap:6px;align-items:center;">
              <button class="mc-btn danger small" id="inv-trash" title="Elindeki eşyayı sil">🗑 Çöp</button>
              <button class="mc-btn small" id="inv-close">Kapat (Esc)</button>
            </div>
          </div>
          <div class="mc-inv-top">
            <div class="mc-doll-wrap">
              <div class="mc-armor-col" id="inv-armor"></div>
              <div style="text-align:center;">
                <canvas id="inv-steve" width="110" height="164" style="background:#111;border:2px solid #555;"></canvas>
                <div style="font-size:12px;font-weight:800;color:#fff;margin-top:3px;">🛡 Zırh: ${game.getArmorValue()}</div>
              </div>
            </div>
            <div id="inv-right"></div>
          </div>
          <div style="font-size:11px;font-weight:700;color:#333;margin-bottom:4px;">Çanta (Sol tık: Taşı/Takas • Sağ tık: Yarısını al / 1 bırak • Shift+Tık: Hızlı Aktar / Zırh Giy)</div>
          <div class="mc-inv-grid-9" id="inv-bag"></div>
          <div class="mc-inv-sep"></div>
          <div class="mc-inv-grid-9" id="inv-hotbar"></div>
        `;
        this.overlay.appendChild(win);

        MC.drawStevePreview2D(win.querySelector('#inv-steve'), game.skin, game.player.armor);
        const armorEl = win.querySelector('#inv-armor');
        const hints = { head: 'Kask', chest: 'Zırh', legs: 'Pant.', feet: 'Bot' };
        for (const ak of ['head', 'chest', 'legs', 'feet']) {
          const item = game.player.armor[ak];
          const sl = this.makeSlotEl(item, undefined, null, true);
          if (!item) sl.innerHTML = `<span class="slot-hint">${hints[ak]}</span>`;
          this.attachInventorySlotHandlers(sl, null, 0, render, ak);
          armorEl.appendChild(sl);
        }

        const right = win.querySelector('#inv-right');
        right.innerHTML = `<div class="info-note"><b>🪓 Cep Üretimi (4 Odun → Çalışma Masası)</b><br/>Baltalar, zırhlar, modern mutfak, mobilya, sandık, fıçı, bilgisayar ve obsidyen <b>Çalışma Masasından</b> yapılır!</div>`;
        const list = document.createElement('div');
        list.className = 'recipe-list';
        MC.RECIPES.filter((r) => r.pocket).forEach((r) => list.appendChild(this.makeRecipeCard(game, r, render)));
        right.appendChild(list);

        // Çanta (slot 9..35)
        const bagEl = win.querySelector('#inv-bag');
        for (let i = 9; i < 36; i++) {
          const sl = this.makeSlotEl(game.player.slots[i], undefined, null, true);
          this.attachInventorySlotHandlers(sl, game.player.slots, i, render);
          bagEl.appendChild(sl);
        }
        // Hotbar (slot 0..8)
        const hbEl = win.querySelector('#inv-hotbar');
        for (let i = 0; i < 9; i++) {
          const sl = this.makeSlotEl(game.player.slots[i], i + 1, null, true);
          if (i === game.player.selectedSlot) sl.style.borderColor = '#facc15';
          this.attachInventorySlotHandlers(sl, game.player.slots, i, render);
          hbEl.appendChild(sl);
        }

        win.querySelector('#inv-trash').onclick = () => {
          if (this.cursorItem) { this.cursorItem = null; this.updateCursorVisual(); this.toast('Eşya çöpe atıldı.'); }
          else this.toast('Önce bir eşyayı imlece alıp Çöp\'e tıkla.');
        };
        win.querySelector('#inv-close').onclick = () => this.closeModal();
      };
      render();
    }

    makeRecipeCard(game, r, onDone) {
      const ok = MC.canCraft(game.player.slots, r) || game.worldMeta?.gameMode === 'creative';
      const rc = document.createElement('div');
      rc.className = 'recipe-card' + (ok ? ' ready' : '');
      const reqHtml = Object.keys(r.req).map((k) => {
        const have = MC.countItem(game.player.slots, k);
        return `<span class="req-tag ${have >= r.req[k] ? 'ok' : ''}">${MC.getName(k)} ${have}/${r.req[k]}</span>`;
      }).join('');
      rc.innerHTML = `<img src="${MC.getItemIcon(r.out.id)}" /><div class="recipe-info"><div class="recipe-title">${r.name} <span style="color:#fde047;">×${r.out.count}</span></div><div class="recipe-desc">${r.desc || ''}</div><div class="req-tags">${reqHtml}</div></div><button class="mc-btn small ${ok ? 'primary' : ''}" ${ok ? '' : 'disabled style="opacity:.45;"'}>Üret</button>`;
      if (ok) {
        rc.querySelector('button').onclick = () => {
          if (game.worldMeta?.gameMode !== 'creative') MC.consumeItems(game.player.slots, r.req);
          const def = MC.getDef(r.out.id);
          MC.addItem(game.player.slots, r.out.id, r.out.count, def?.maxStack || 64);
          MC.sound.craft();
          this.toast(`✅ Üretildi: ${r.name} ×${r.out.count}`);
          this.renderHud();
          onDone();
        };
      }
      return rc;
    }

    openCrafting(game) {
      this.activeModal = 'crafting'; game.setMode('modal');
      const render = () => {
        this.clearOverlay(true);
        const card = document.createElement('div');
        card.className = 'mc-card';
        card.innerHTML = `<div class="mc-header"><h2>🛠 Çalışma Masası (Tüm Tarifler)</h2><button class="mc-btn small" id="cr-close">Kapat (Esc)</button></div><div class="tabs" id="cr-tabs"></div><div class="recipe-list" id="cr-list"></div>`;
        this.overlay.appendChild(card);
        [['tumu','Tümü'],['temel','Temel'],['mobilya','🛋 Mutfak/Mobilya'],['islevsel','Sandık/Fıçı/PC'],['yapi','Yapı'],['alet','Balta & Kazma'],['silah','Kılıç'],['zirh','Zırhlar'],['nether','Netherie']].forEach(([k, lbl]) => {
          const b = document.createElement('button');
          b.className = 'tab-btn' + (this.craftFilter === k ? ' active' : '');
          b.textContent = lbl; b.onclick = () => { this.craftFilter = k; render(); };
          card.querySelector('#cr-tabs').appendChild(b);
        });
        MC.RECIPES.filter((r) => this.craftFilter === 'tumu' || r.category === this.craftFilter).forEach((r) => card.querySelector('#cr-list').appendChild(this.makeRecipeCard(game, r, render)));
        card.querySelector('#cr-close').onclick = () => this.closeModal();
      };
      render();
    }

    openContainer(game, kind, x, y, z) {
      this.activeModal = 'container'; game.setMode('modal');
      const boxSlots = game.world.getContainer(x, y, z);
      const title = kind === 'barrel' ? '🛢 Fıçı Deposu' : '📦 Sandık Deposu';
      const render = () => {
        this.clearOverlay(true);
        const card = document.createElement('div');
        card.className = 'mc-inv-window';
        card.innerHTML = `<div class="mc-header"><h2>${title}</h2><button class="mc-btn small" id="bx-close">Kapat (Esc)</button></div><div class="mc-inv-grid-9" id="bx-top"></div><div class="mc-inv-sep"></div><div class="mc-inv-grid-9" id="bx-bag"></div><div class="mc-inv-sep"></div><div class="mc-inv-grid-9" id="bx-hot"></div>`;
        this.overlay.appendChild(card);
        boxSlots.forEach((it, i) => {
          const sl = this.makeSlotEl(it, undefined, null, true);
          this.attachInventorySlotHandlers(sl, boxSlots, i, render);
          card.querySelector('#bx-top').appendChild(sl);
        });
        for (let i = 9; i < 36; i++) {
          const sl = this.makeSlotEl(game.player.slots[i], undefined, null, true);
          this.attachInventorySlotHandlers(sl, game.player.slots, i, render);
          card.querySelector('#bx-bag').appendChild(sl);
        }
        for (let i = 0; i < 9; i++) {
          const sl = this.makeSlotEl(game.player.slots[i], i + 1, null, true);
          this.attachInventorySlotHandlers(sl, game.player.slots, i, render);
          card.querySelector('#bx-hot').appendChild(sl);
        }
        card.querySelector('#bx-close').onclick = () => this.closeModal();
      };
      render();
    }

    openKitchen(game) {
      this.activeModal = 'kitchen'; game.setMode('modal');
      const render = () => {
        this.clearOverlay(true);
        const card = document.createElement('div');
        card.className = 'mc-card narrow';
        card.innerHTML = `<div class="mc-header"><h2>🍳 Mutfak &amp; Ocak</h2><button class="mc-btn small" id="kt-close">Kapat (Esc)</button></div><div class="info-note">Sıcak yemek pişirip <b>Can (♥)</b> ve <b>Açlık (🍗)</b> yenileyebilirsin!</div><div class="recipe-list" id="kt-list"></div>`;
        this.overlay.appendChild(card);
        MC.KITCHEN_RECIPES.forEach((r) => card.querySelector('#kt-list').appendChild(this.makeRecipeCard(game, r, render)));
        card.querySelector('#kt-close').onclick = () => this.closeModal();
      };
      render();
    }

    openComputer(game) {
      this.activeModal = 'computer'; game.setMode('modal');
      const render = () => {
        this.clearOverlay(true);
        const clk = game.getClockInfo();
        const biome = game.world.getBiomeAt(game.player.x, game.player.z).name;
        const card = document.createElement('div');
        card.className = 'mc-card pc-theme';
        card.innerHTML = `
          <div class="mc-header"><h2>💻 MİNECRAFT-OS // Steve'in Bilgisayarı</h2><button class="mc-btn small" id="pc-close">Çıkış</button></div>
          <div class="tabs">
            <button class="tab-btn ${this.pcTab === 'durum' ? 'active' : ''}" data-t="durum">📊 Dünya &amp; Işınlanma</button>
            <button class="tab-btn ${this.pcTab === 'canavar' ? 'active' : ''}" data-t="canavar">👾 Canavarlar</button>
            <button class="tab-btn ${this.pcTab === 'nether' ? 'active' : ''}" data-t="nether">🔥 Netherie</button>
          </div>
          <div id="pc-body"></div>
        `;
        this.overlay.appendChild(card);
        card.querySelectorAll('.tab-btn').forEach((b) => b.onclick = () => { MC.sound.beep(); this.pcTab = b.dataset.t; render(); });
        const body = card.querySelector('#pc-body');
        if (this.pcTab === 'durum') {
          body.innerHTML = `
            <div class="stat-grid">
              <div class="stat-box"><div class="lbl">HARİTA BOYUTU</div><div class="val">2048 × 2048</div></div>
              <div class="stat-box"><div class="lbl">MEVCUT BİYOM</div><div class="val">${biome}</div></div>
              <div class="stat-box"><div class="lbl">KOORDİNAT</div><div class="val">${Math.floor(game.player.x)}, ${Math.floor(game.player.y)}, ${Math.floor(game.player.z)}</div></div>
              <div class="stat-box"><div class="lbl">ZAMAN (${clk.phase})</div><div class="val">Gün ${clk.dayCount} • ${clk.countdown}</div></div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
              <button class="mc-btn primary small" id="pc-home">🏠 Köye Dön (0, 0)</button>
              <button class="mc-btn small" id="pc-mine">⛏ Maden Girişi</button>
              <button class="mc-btn small" id="pc-500">🧭 +500 Blok İleri</button>
              <button class="mc-btn small" id="pc-1000">🚀 +1000 Blok İleri</button>
              <button class="mc-btn purple small" id="pc-skin">🎨 Steve Boya</button>
              <button class="mc-btn small" id="pc-day">☀ Gündüz</button>
              <button class="mc-btn small" id="pc-night">🌙 Gece</button>
              <button class="mc-btn small" id="pc-portal">🔥 Netherie</button>
            </div>
          `;
          body.querySelector('#pc-home').onclick = () => { game.activeDim = 'overworld'; game.teleportTo(0, 11, 'Köy'); this.closeModal(); };
          body.querySelector('#pc-mine').onclick = () => { game.activeDim = 'overworld'; game.teleportTo(-14, 0, 'Maden Girişi'); this.closeModal(); };
          body.querySelector('#pc-500').onclick = () => { game.teleportTo(0, -500, '500 Blok İleri'); this.closeModal(); };
          body.querySelector('#pc-1000').onclick = () => { game.teleportTo(0, -1000, '1000 Blok İleri'); this.closeModal(); };
          body.querySelector('#pc-skin').onclick = () => this.openSkinEditor(game, false);
          body.querySelector('#pc-day').onclick = () => { game.setTimePreset('day'); render(); };
          body.querySelector('#pc-night').onclick = () => { game.setTimePreset('night'); render(); };
          body.querySelector('#pc-portal').onclick = () => { game.switchDimension(game.activeDim === 'overworld' ? 'netherie' : 'overworld'); this.closeModal(); };
        } else if (this.pcTab === 'canavar') {
          body.innerHTML = `<div class="stat-grid">
            <div class="stat-box"><div class="lbl">CREEPER</div><div class="val" style="color:#4ade80;">Tıslar &amp; Patlar!</div><div style="font-size:11px;margin-top:4px;">Sabah ölür</div></div>
            <div class="stat-box"><div class="lbl">ZOMBİ</div><div class="val" style="color:#86efac;">Yakından vurur</div><div style="font-size:11px;margin-top:4px;">Sabah ölür</div></div>
            <div class="stat-box"><div class="lbl">ÖRÜMCEK</div><div class="val" style="color:#fca5a5;">Hızlı &amp; Sıçrar</div><div style="font-size:11px;margin-top:4px;">Sabah ölür</div></div>
            <div class="stat-box"><div class="lbl">İSKELET</div><div class="val" style="color:#e5e7eb;">Ok atar!</div><div style="font-size:11px;margin-top:4px;">Sabah ölür</div></div>
            <div class="stat-box"><div class="lbl">ENDERMAN</div><div class="val" style="color:#d966ff;">Işınlanır!</div><div style="font-size:11px;margin-top:4px;">Ganimet: Ender İncisi</div></div>
          </div>`;
        } else {
          body.innerHTML = `<div class="info-note" style="font-size:13px;line-height:1.6;">Köyün doğusundaki 4×5 <b>Obsidyen çerçeveye</b> <b>Çakmaktaşı ve Çelik</b> ile sağ tıkla → <b>Netherie</b> portalı açılır! Netherite cevheri toplayıp en güçlü zırh ve baltayı üret.</div>`;
        }
        card.querySelector('#pc-close').onclick = () => this.closeModal();
      };
      render();
    }

    openPause(game) {
      this.activeModal = 'pause'; game.setMode('paused'); this.clearOverlay(true);
      const card = document.createElement('div');
      card.className = 'mc-card narrow'; card.style.textAlign = 'center';
      card.innerHTML = `<h2 style="margin-top:0;">⏸ Oyun Duraklatıldı</h2><div class="mc-btn-col" style="margin:0 auto;">
        <button class="mc-btn primary" id="pz-resume">▶ Oyuna Dön</button>
        <button class="mc-btn purple" id="pz-skin">🎨 Steve'i Boya</button>
        <button class="mc-btn" id="pz-ctrl">⌨ Kontroller</button>
        <button class="mc-btn" id="pz-save">💾 Dünyayı Kaydet</button>
        <button class="mc-btn danger" id="pz-menu">🏠 Ana Menü</button>
      </div>`;
      this.overlay.appendChild(card);
      card.querySelector('#pz-resume').onclick = () => this.closeModal();
      card.querySelector('#pz-skin').onclick = () => this.openSkinEditor(game, false);
      card.querySelector('#pz-ctrl').onclick = () => this.openControls(false);
      card.querySelector('#pz-save').onclick = () => { game.saveCurrentWorld(); this.toast('💾 Dünya kaydedildi!'); };
      card.querySelector('#pz-menu').onclick = () => { game.saveCurrentWorld(); game.loadMenuBackdrop(); this.showMainMenu(); };
    }

    openDeath(game) {
      this.activeModal = 'death'; this.clearOverlay(true);
      const card = document.createElement('div');
      card.className = 'mc-card narrow'; card.style.textAlign = 'center';
      card.innerHTML = `<h2 style="color:#f87171;margin-top:0;">💀 Steve Yenildi!</h2><div class="mc-btn-col" style="margin:0 auto;"><button class="mc-btn primary" id="d-respawn">↺ Köyde Yeniden Doğ</button><button class="mc-btn" id="d-menu">🏠 Ana Menü</button></div>`;
      this.overlay.appendChild(card);
      card.querySelector('#d-respawn').onclick = () => game.respawn();
      card.querySelector('#d-menu').onclick = () => { game.loadMenuBackdrop(); this.showMainMenu(); };
    }

    renderHud() {
      const g = this.game;
      if (!g || !g.worldMeta) return;
      const isCreative = g.worldMeta.gameMode === 'creative';
      const heartsEl = document.getElementById('hearts-bar');
      const armorEl = document.getElementById('armor-bar');
      const foodEl = document.getElementById('food-bar');
      if (isCreative) {
        heartsEl.innerHTML = '<span style="color:#fde047;">✨ Yaratıcı Mod</span>';
        armorEl.innerHTML = `<span>🛡 ${g.getArmorValue()}</span>`;
        foodEl.innerHTML = '<span style="color:#7dd3fc;">Çift Space = Uçuş</span>';
      } else {
        heartsEl.innerHTML = '❤️'.repeat(Math.ceil(g.player.hp / 2)) + `<span style="margin-left:4px;font-size:12px;">${g.player.hp}/20</span>`;
        armorEl.innerHTML = g.getArmorValue() > 0 ? `🛡 ${g.getArmorValue()}` : '';
        foodEl.innerHTML = '🍗'.repeat(Math.min(5, Math.ceil(g.player.food / 4))) + `<span style="margin-left:4px;font-size:12px;">${g.player.food}/20</span>`;
      }
      const hb = document.getElementById('hotbar');
      hb.innerHTML = '';
      for (let i = 0; i < 9; i++) {
        const el = this.makeSlotEl(g.player.slots[i], i + 1, () => { g.player.selectedSlot = i; this.renderHud(); });
        if (i === g.player.selectedSlot) el.classList.add('selected');
        hb.appendChild(el);
      }
      const held = g.getHeldItem();
      document.getElementById('held-name').textContent = held ? MC.getName(held.id) : '';
      const xpWrap = document.getElementById('xp-wrap');
      if (xpWrap) {
        xpWrap.style.visibility = isCreative ? 'hidden' : 'visible';
        const need = 10 + (g.player.level || 0) * 5;
        const pct = Math.min(100, Math.round(((g.player.xp || 0) / need) * 100));
        document.getElementById('xp-fill').style.width = `${pct}%`;
        document.getElementById('xp-lvl').textContent = String(g.player.level || 0);
      }
    }

    tickHud(g) {
      this.hudAccum += 1;
      if (this.hudAccum % 6 !== 0) return;
      const clk = g.getClockInfo();
      const biome = g.world.getBiomeAt(g.player.x, g.player.z).name;
      document.getElementById('hud-dim').textContent = g.activeDim === 'netherie' ? '🔥 Netherie (±1024)' : `🗺 ${biome} • 2048×2048`;
      document.getElementById('hud-clock').textContent = g.activeDim === 'netherie'
        ? '🔥 Kızıl Boyut • Netherite Cevheri'
        : `${clk.night ? '🌙' : '☀️'} Gün ${clk.dayCount} • ${clk.phase} (${clk.night ? 'Sabaha' : 'Geceye'} ${clk.countdown})`;
      document.getElementById('hud-coords').textContent = `X:${Math.floor(g.player.x)} Y:${Math.floor(g.player.y)} Z:${Math.floor(g.player.z)} • ${yawToCompass(g.player.yaw)}`;

      const tl = document.getElementById('target-label');
      if (g.target) {
        const bd = MC.BLOCK_DEFS[g.target.id];
        const hint = bd?.interact === 'door' ? ' [Sağ tık / Koy: Aç-Kapa]'
          : bd?.interact === 'bed' ? ' [Sağ tık / Koy: Uyu / Kaydet]'
          : bd?.interact ? ' [Sağ tık / Koy: Aç]'
          : g.target.id === MC.B.OBSIDIAN ? ' [Çakmaktaşı + Sağ tık: Portal]' : '';
        tl.textContent = (bd?.name || '') + hint;
        tl.classList.remove('hidden');
      } else tl.classList.add('hidden');

      const bb = document.getElementById('break-bar');
      if (g.breakProgress > 0.02) {
        bb.classList.remove('hidden');
        document.getElementById('break-fill').style.width = `${Math.min(100, Math.round(g.breakProgress * 100))}%`;
      } else bb.classList.add('hidden');
    }
  }

  MC.MinecraftUI = MinecraftUI;
})(typeof window !== 'undefined' ? window : globalThis);

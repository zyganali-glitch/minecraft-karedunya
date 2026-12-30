/* =====================================================================
 * MİNECRAFT — Davetiye Linki / Oda Kodu Çoklu Oyuncu (multiplayer.js)
 * Sunucusuz WebRTC (PeerJS, yalnızca kullanıcı "Çoklu Oyna" seçince yüklenir).
 * Tek oyunculu / çevrimdışı modda sıfır dış istek yapar!
 * ===================================================================== */
(function (root) {
  'use strict';

  const MC = (root.MC = root.MC || {});

  const PEER_PREFIX = 'karedunya-mc-';
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const PEERJS_CDN = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
  const ICE_CONFIG = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:global.stun.twilio.com:3478' },
    ],
  };

  function makeRoomCode() {
    let out = '';
    for (let i = 0; i < 6; i++) {
      out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    return out;
  }

  function sanitizeCode(raw) {
    return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  }

  function buildInviteUrl(code) {
    if (typeof location === 'undefined') return `?oda=${code}`;
    const base = location.origin + location.pathname;
    return `${base}?oda=${encodeURIComponent(code)}`;
  }

  function getInviteCodeFromUrl() {
    try {
      if (typeof location === 'undefined') return '';
      const params = new URLSearchParams(location.search);
      return sanitizeCode(params.get('oda') || '');
    } catch {
      return '';
    }
  }

  function loadPeerJSLib() {
    if (typeof window === 'undefined') return Promise.reject(new Error('Tarayıcı ortamı gerekli.'));
    if (window.Peer) return Promise.resolve(window.Peer);
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-peerjs]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.Peer));
        existing.addEventListener('error', () => reject(new Error('PeerJS yüklenemedi (internet bağlantısını kontrol et).')));
        return;
      }
      const s = document.createElement('script');
      s.src = PEERJS_CDN;
      s.async = true;
      s.dataset.peerjs = '1';
      s.onload = () => (window.Peer ? resolve(window.Peer) : reject(new Error('PeerJS başlatılamadı.')));
      s.onerror = () => reject(new Error('İnternet bağlantısı yok veya PeerJS erişilemedi.'));
      document.head.appendChild(s);
    });
  }

  class MultiplayerManager {
    constructor(game) {
      this.game = game;
      this.role = 'offline'; // 'offline' | 'host' | 'guest'
      this.status = 'idle'; // 'idle' | 'connecting' | 'connected' | 'error'
      this.statusText = '';
      this.roomCode = '';
      this.peer = null;
      this.hostConn = null;
      this.clients = new Map(); // peerId -> conn
      this.peers = new Map(); // id -> { id, name, x, y, z, yaw, walkPhase, dim, skinColors, armor, heldItemId }
      this.chat = []; // { from, text, ts }
      this.readyMap = new Map(); // peerId | 'me' -> boolean (Oylama: Hazırım!)
      this.myReady = false;
      this.worldJoined = false;
      this.sendTimer = 0;
      this.onChange = null;
    }

    getReadyStats() {
      let ready = this.myReady ? 1 : 0;
      const total = this.getPlayerCount();
      for (const pid of this.peers.keys()) {
        if (this.readyMap.get(pid)) ready++;
      }
      return { ready, total };
    }

    toggleReady() {
      this.myReady = !this.myReady;
      const msg = { type: 'ready', id: this.peer?.id || 'me', ready: this.myReady };
      if (this.role === 'host') this._broadcast(msg);
      else if (this.hostConn) try { this.hostConn.send(msg); } catch {}
      this._pushChat('Oylama', `${this.game.skin?.name || 'Steve'} → ${this.myReady ? 'HAZIR ✅' : 'bekliyor...'}`);
      this._notify();
    }

    startGameTogether() {
      const g = this.game;
      if (this.role === 'host') {
        if (!g.worldMeta) {
          g.createWorld({ name: `${g.skin.name}'in Ortak Dünyası`, gameMode: 'survival', difficulty: 'normal', village: true, spawnAtVillage: true });
        }
        this.worldJoined = true;
        this._broadcast({
          type: 'start_game',
          hostId: this.peer?.id,
          world: {
            name: g.worldMeta.name,
            seed: g.worldMeta.seed,
            gameMode: g.worldMeta.gameMode,
            difficulty: g.worldMeta.difficulty,
            village: g.worldMeta.village,
            dayTime: g.dayTime,
            dayCount: g.dayCount,
            deltas: Object.assign({}, g.overworld.exportDeltas(), g.netherie ? g.netherie.exportDeltas() : {}),
          },
          hostPose: this.getLocalPose(),
        });
      }
      g.toast('🎮 Ortak dünya başladı! Arkadaşın hemen yanında.');
      g.uiRef?.closeModal?.();
    }

    getInviteUrl() {
      return this.roomCode ? buildInviteUrl(this.roomCode) : '';
    }

    getPlayerCount() {
      return (this.role === 'offline' ? 1 : 1 + this.peers.size);
    }

    getLocalPose() {
      const g = this.game;
      const p = g.player;
      return {
        name: g.skin?.name || 'Steve',
        x: Math.round(p.x * 100) / 100,
        y: Math.round(p.y * 100) / 100,
        z: Math.round(p.z * 100) / 100,
        yaw: Math.round(p.yaw * 1000) / 1000,
        walkPhase: Math.round(p.walkPhase * 100) / 100,
        dim: g.activeDim,
        skin: g.skin,
        armor: {
          head: p.armor?.head ? { id: p.armor.head.id } : null,
          chest: p.armor?.chest ? { id: p.armor.chest.id } : null,
          legs: p.armor?.legs ? { id: p.armor.legs.id } : null,
          feet: p.armor?.feet ? { id: p.armor.feet.id } : null,
        },
        heldItemId: g.getHeldItem()?.id || null,
      };
    }

    _notify() {
      if (typeof this.onChange === 'function') this.onChange(this);
    }

    _pushChat(from, text) {
      const clean = String(text || '').trim().slice(0, 120);
      if (!clean) return;
      this.chat.push({ from: String(from || 'Oyuncu').slice(0, 18), text: clean, ts: Date.now() });
      if (this.chat.length > 30) this.chat.shift();
      this._notify();
    }

    async hostRoom(customName) {
      this.disconnect();
      const g = this.game;
      if (customName && customName.trim()) {
        g.skin.name = customName.trim().slice(0, 14);
        MC.storage.saveSkin(g.skin);
      }
      if (!g.worldMeta) {
        g.createWorld({ name: `${g.skin.name}'in Ortak Dünyası`, gameMode: 'survival', difficulty: 'normal', village: true, spawnAtVillage: true });
        // Oda ekranında kalsın ki "Başlat" ve "Oylama" alanını görsün!
        g.setMode('modal');
      }
      this.status = 'connecting';
      this.statusText = 'Oda kuruluyor...';
      this.myReady = true;
      this._notify();

      try {
        const Peer = await loadPeerJSLib();
        this.roomCode = makeRoomCode();
        this.role = 'host';
        this.peer = new Peer(PEER_PREFIX + this.roomCode, { config: ICE_CONFIG });

        this.peer.on('open', () => {
          this.status = 'connected';
          this.statusText = `Oda açık: ${this.roomCode}`;
          g.toast(`🌐 Oda kuruldu! Kod: ${this.roomCode}`);
          this._notify();
        });

        this.peer.on('connection', (conn) => this._attachClientConn(conn));

        this.peer.on('error', (err) => {
          this.status = 'error';
          this.statusText = 'Bağlantı hatası: ' + (err?.type || err?.message || 'bilinmiyor');
          this._notify();
        });
      } catch (err) {
        this.role = 'offline';
        this.status = 'error';
        this.statusText = err.message;
        this._notify();
      }
    }

    _attachClientConn(conn) {
      conn.on('open', () => {
        this.clients.set(conn.peer, conn);
        const g = this.game;
        // Yeni gelene mevcut dünyayı, blok değişikliklerini ve diğer oyuncuları gönder!
        conn.send({
          type: 'welcome',
          hostId: this.peer.id,
          world: {
            name: g.worldMeta.name,
            seed: g.worldMeta.seed,
            gameMode: g.worldMeta.gameMode,
            difficulty: g.worldMeta.difficulty,
            village: g.worldMeta.village,
            dayTime: g.dayTime,
            dayCount: g.dayCount,
            deltas: Object.assign({}, g.overworld.exportDeltas(), g.netherie ? g.netherie.exportDeltas() : {}),
          },
          hostPose: this.getLocalPose(),
        });
      });

      conn.on('data', (msg) => {
        if (!msg || typeof msg !== 'object') return;
        this._handleMessage(conn.peer, msg, true);
      });

      conn.on('close', () => {
        this.clients.delete(conn.peer);
        const info = this.peers.get(conn.peer);
        if (info) {
          this.game.toast(`👋 ${info.name} odadan ayrıldı.`);
          this._pushChat('Sistem', `${info.name} odadan ayrıldı.`);
          this.peers.delete(conn.peer);
          this._broadcast({ type: 'peer_leave', id: conn.peer });
        }
        this._notify();
      });
    }

    async joinRoom(codeRaw, customName) {
      const code = sanitizeCode(codeRaw);
      if (code.length < 4) {
        this.status = 'error';
        this.statusText = 'Geçerli bir oda kodu gir.';
        this._notify();
        return;
      }
      this.disconnect();
      const g = this.game;
      if (customName && customName.trim()) {
        g.skin.name = customName.trim().slice(0, 14);
        MC.storage.saveSkin(g.skin);
      }
      this.status = 'connecting';
      this.statusText = `${code} odasına bağlanılıyor...`;
      this.roomCode = code;
      this.role = 'guest';
      this._notify();

      try {
        const Peer = await loadPeerJSLib();
        this.peer = new Peer({ config: ICE_CONFIG });

        this.peer.on('open', () => {
          const conn = this.peer.connect(PEER_PREFIX + code, { reliable: true });
          this.hostConn = conn;
          conn.on('open', () => {
            this.status = 'connected';
            this.statusText = `Bağlandı: ${code}`;
            conn.send({ type: 'hello', pose: this.getLocalPose() });
            this._notify();
          });
          conn.on('data', (msg) => {
            if (!msg || typeof msg !== 'object') return;
            this._handleMessage(conn.peer, msg, false);
          });
          conn.on('close', () => {
            if (this.role === 'guest') {
              this.status = 'error';
              this.statusText = 'Oda kurucusu ayrıldı.';
              this.peers.clear();
              g.toast('Oda kurucusu ayrıldı.');
              this._notify();
            }
          });
          conn.on('error', (err) => {
            this.status = 'error';
            this.statusText = 'Bağlantı koptu: ' + (err?.type || err?.message || '');
            this._notify();
          });
        });

        this.peer.on('error', (err) => {
          this.status = 'error';
          this.statusText = err?.type === 'peer-unavailable'
            ? `"${code}" koduyla açık oda bulunamadı.`
            : 'Hata: ' + (err?.type || err?.message || 'bağlantı hatası');
          this._notify();
        });
      } catch (err) {
        this.role = 'offline';
        this.status = 'error';
        this.statusText = err.message;
        this._notify();
      }
    }

    _handleMessage(senderId, msg, isHost) {
      const g = this.game;
      const enterHostWorld = (wd, hostPose, hostId, closeAfter) => {
        if (!wd) return;
        const hp = hostPose || { x: 0.5, y: 15.1, z: 11.5, dim: 'overworld', name: 'Kurucu' };
        // Misafiri HER ZAMAN host'un yanına (2 blok ötesine) ve AYNI boyuta ışınla!
        const spawnX = (typeof hp.x === 'number' ? hp.x : 0.5) + 2;
        const spawnZ = (typeof hp.z === 'number' ? hp.z : 11.5);
        const spawnDim = hp.dim === 'netherie' ? 'netherie' : 'overworld';
        g.loadWorld({
          id: 'mp_' + this.roomCode,
          name: `${wd.name} (Ortak)`,
          seed: wd.seed,
          gameMode: wd.gameMode,
          difficulty: wd.difficulty,
          village: wd.village,
          dayTime: wd.dayTime,
          dayCount: wd.dayCount,
          deltas: wd.deltas || {},
          activeDim: spawnDim,
          player: {
            x: spawnX,
            y: typeof hp.y === 'number' ? hp.y + 0.5 : 15.5,
            z: spawnZ,
          },
        });
        this.worldJoined = true;
        if (hostPose && hostId) this.peers.set(hostId, Object.assign({ id: hostId }, hostPose));
        if (!closeAfter) {
          // Lobi ekranı açıksa kullanıcı "Başlat" diyene kadar modal kalsın
          g.setMode('modal');
        } else {
          g.uiRef?.closeModal?.();
        }
      };

      if (msg.type === 'welcome' && !isHost) {
        enterHostWorld(msg.world, msg.hostPose, msg.hostId, false);
        g.toast(`🌐 ${msg.hostPose?.name || 'Kurucu'}'nin dünyasına bağlandın!`);
        this._pushChat('Sistem', `${msg.hostPose?.name || 'Kurucu'}'nin odasına katıldın (hazır ver!).`);
        this._notify();
      } else if (msg.type === 'start_game' && !isHost) {
        enterHostWorld(msg.world, msg.hostPose, msg.hostId, true);
        g.toast('🎮 Kurucu oyunu başlattı! Aynı dünyadasınız!');
        this._notify();
      } else if (msg.type === 'ready') {
        const pid = isHost ? senderId : msg.id;
        this.readyMap.set(pid, !!msg.ready);
        if (isHost) this._broadcast({ type: 'ready', id: pid, ready: !!msg.ready }, senderId);
        this._notify();
      } else if (msg.type === 'hello' && isHost) {
        const pose = msg.pose || { name: 'Arkadaş', x: 0, y: 15, z: 10, yaw: 0, dim: 'overworld' };
        this.peers.set(senderId, Object.assign({ id: senderId }, pose));
        g.toast(`🎉 ${pose.name} dünyaya katıldı!`);
        this._pushChat('Sistem', `${pose.name} katıldı!`);
        this._broadcast({ type: 'pose', id: senderId, pose }, senderId);
        this._notify();
      } else if (msg.type === 'pose') {
        const pid = isHost ? senderId : msg.id;
        if (pid === this.peer?.id) return;
        const pose = msg.pose;
        if (!pose) return;
        this.peers.set(pid, Object.assign({ id: pid }, pose));
        if (isHost) this._broadcast({ type: 'pose', id: pid, pose }, senderId);
      } else if (msg.type === 'block') {
        const { dim, x, y, z, id } = msg;
        const w = dim === 'netherie' ? g.netherie : g.overworld;
        if (w) {
          w.set(x, y, z, id);
          if (g.activeDim === dim) {
            g.renderer.rebuildChunkAt(w, x, z);
            g.lightDirty = true;
          }
        }
        if (isHost) this._broadcast(msg, senderId);
      } else if (msg.type === 'chat') {
        this._pushChat(msg.from, msg.text);
        if (g.mode === 'playing') g.toast(`💬 ${msg.from}: ${msg.text}`);
        if (isHost) this._broadcast(msg, senderId);
      } else if (msg.type === 'peer_leave' && !isHost) {
        const info = this.peers.get(msg.id);
        if (info) this._pushChat('Sistem', `${info.name} ayrıldı.`);
        this.peers.delete(msg.id);
        this._notify();
      }
    }

    _broadcast(msg, excludeId) {
      for (const [id, conn] of this.clients.entries()) {
        if (id === excludeId) continue;
        try { conn.send(msg); } catch {}
      }
    }

    sendBlockChange(dim, x, y, z, id) {
      if (this.status !== 'connected') return;
      const msg = { type: 'block', dim, x, y, z, id };
      if (this.role === 'host') this._broadcast(msg);
      else if (this.hostConn) try { this.hostConn.send(msg); } catch {}
    }

    sendChat(text) {
      const clean = String(text || '').trim().slice(0, 120);
      if (!clean) return;
      const from = this.game.skin?.name || 'Steve';
      this._pushChat(from, clean);
      const msg = { type: 'chat', from, text: clean };
      if (this.role === 'host') this._broadcast(msg);
      else if (this.hostConn) try { this.hostConn.send(msg); } catch {}
    }

    tick(dt) {
      if (this.status !== 'connected') return;
      this.sendTimer += dt;
      if (this.sendTimer < 0.08) return; // ~12.5 Hz pürüzsüz senkron
      this.sendTimer = 0;
      const pose = this.getLocalPose();
      if (this.role === 'host') this._broadcast({ type: 'pose', id: this.peer.id, pose });
      else if (this.hostConn) try { this.hostConn.send({ type: 'pose', id: this.peer.id, pose }); } catch {}
    }

    disconnect() {
      try { if (this.hostConn) this.hostConn.close(); } catch {}
      for (const conn of this.clients.values()) try { conn.close(); } catch {}
      this.clients.clear();
      this.hostConn = null;
      try { if (this.peer) this.peer.destroy(); } catch {}
      this.peer = null;
      this.peers.clear();
      this.readyMap.clear();
      this.myReady = false;
      this.worldJoined = false;
      this.role = 'offline';
      this.status = 'idle';
      this.statusText = '';
      this.roomCode = '';
      this._notify();
    }
  }

  MC.MP_HELPERS = { makeRoomCode, sanitizeCode, buildInviteUrl, getInviteCodeFromUrl };
  MC.MultiplayerManager = MultiplayerManager;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { makeRoomCode, sanitizeCode, buildInviteUrl, getInviteCodeFromUrl, MultiplayerManager };
  }
})(typeof window !== 'undefined' ? window : globalThis);

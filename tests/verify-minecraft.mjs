import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jsDir = path.resolve(__dirname, '../js');

const sandbox = { console, Math, Date, JSON, Uint8Array, Array, Object, Set, Map, String, Number, parseInt, isNaN, RegExp };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

for (const file of ['blocks.js', 'recipes.js', 'skin.js', 'storage.js', 'worldgen.js', 'entities.js', 'multiplayer.js']) {
  const code = fs.readFileSync(path.join(jsDir, file), 'utf8');
  vm.runInContext(code, sandbox, { filename: file });
}

const blocks = sandbox.MC;
const recipes = sandbox.MC;
const worldgen = sandbox.MC;
const skin = sandbox.MC;
const storage = sandbox.MC.storage;
const entities = sandbox.MC;

function makeMemStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

test('Bloklar, yeni biyom blokları ve Yaratıcı Mod kataloğu eksiksiz', () => {
  const { B, getCreativeCatalog, getDef } = blocks;
  for (const key of ['GRASS', 'DIRT', 'STONE', 'LOG', 'LEAVES', 'PLANKS', 'CRAFTING_TABLE', 'CHEST', 'BARREL', 'KITCHEN', 'COMPUTER', 'OBSIDIAN', 'PORTAL', 'NETHERRACK', 'NETHER_ORE', 'LAVA', 'SNOW', 'SNOW_GRASS', 'ICE', 'SANDSTONE', 'CACTUS', 'SPRUCE_LOG', 'SPRUCE_LEAVES']) {
    assert.ok(B[key] > 0, `${key} bloğu tanımlı olmalı`);
  }
  const cat = getCreativeCatalog();
  assert.ok(cat.includes(blocks.blockItemId(B.SNOW)));
  assert.ok(cat.includes(blocks.blockItemId(B.CACTUS)));
  assert.ok(cat.includes(blocks.blockItemId(B.COMPUTER)));
  assert.ok(cat.includes('netherite_axe'));
  assert.ok(cat.includes('netherite_chestplate'));
  assert.ok(getDef('diamond_axe').damage >= 8);
});

test('4 Odun -> Çalışma Masası ve tüm üretim tarifleri', () => {
  const logId = blocks.blockItemId(blocks.B.LOG);
  const ctId = blocks.blockItemId(blocks.B.CRAFTING_TABLE);
  const craftFromLogs = recipes.RECIPES.find((r) => r.id === 'crafting_table_from_logs');
  assert.ok(craftFromLogs && craftFromLogs.pocket === true);
  assert.equal(craftFromLogs.req[logId], 4);
  assert.equal(craftFromLogs.out.id, ctId);

  const slots = new Array(36).fill(null);
  slots[0] = { id: logId, count: 4 };
  assert.equal(recipes.canCraft(slots, craftFromLogs), true);
  recipes.consumeItems(slots, craftFromLogs.req);
  recipes.addItem(slots, craftFromLogs.out.id, craftFromLogs.out.count, 64);
  assert.equal(recipes.countItem(slots, logId), 0);
  assert.equal(recipes.countItem(slots, ctId), 1);
});

test('2048x2048 (±1024 blok ileri) ChunkWorld streaming, köy, uzak koordinatlar ve portal', () => {
  const w = worldgen.generateOverworld('dev-dunya-1000', { village: true });
  assert.equal(w.minX, -1024);
  assert.equal(w.maxX, 1024);
  assert.equal(w.minZ, -1024);
  assert.equal(w.maxZ, 1024);

  // Merkez köyde bilgisayar, modern mutfak (buzdolabı), sandık, fıçı var mı?
  assert.equal(w.get(-10, 15, -9), blocks.B.COMPUTER);
  assert.equal(w.get(5, 15, -9), blocks.B.FRIDGE);
  assert.equal(w.get(6, 15, -9), blocks.B.OVEN_MODERN);
  assert.equal(w.get(7, 15, -9), blocks.B.SINK_MODERN);
  assert.equal(w.get(2, 15, 2), blocks.B.CHEST);
  assert.equal(w.get(3, 15, 2), blocks.B.BARREL);
  assert.ok(w.villagerSpawns.length >= 2);

  // 1000 blok ileri (-1000) ve geri (+1000) kesintisiz üretiliyor mu?
  const syNorth = w.findSurfaceY(0, -1000);
  const sySouth = w.findSurfaceY(0, 1000);
  const syEast = w.findSurfaceY(1000, 0);
  const syWest = w.findSurfaceY(-1000, 0);
  assert.ok(syNorth >= 8 && syNorth <= 40);
  assert.ok(sySouth >= 8 && sySouth <= 40);
  assert.ok(syEast >= 8 && syEast <= 40);
  assert.ok(syWest >= 8 && syWest <= 40);

  // Farklı biyomlar (en az 3 biyom) geniş haritada mevcut mu?
  const seen = new Set();
  for (let x = -1000; x <= 1000; x += 200) {
    for (let z = -1000; z <= 1000; z += 200) seen.add(w.getBiomeAt(x, z).id);
  }
  assert.ok(seen.size >= 3, `En az 3 farklı biyom bulunmalı, bulundu: ${[...seen].join(',')}`);

  // Chunk delta kaydı & bellek temizleme
  w.set(10, 20, -950, blocks.B.OBSIDIAN);
  w.unloadFarChunks(0, 0, 4);
  assert.equal(w.get(10, 20, -950), blocks.B.OBSIDIAN, 'Uzak chunk boşaltılıp tekrar yüklenince delta korunmalı');

  // Obsidyen portal aktivasyonu
  const res = worldgen.tryActivatePortalNear(w, w.portalPos.x - 1, w.portalPos.y, w.portalPos.z);
  assert.ok(res, '4x5 obsidyen çerçeve aktifleşmeli');
  assert.equal(w.get(res.ox + 1, res.oy + 1, res.oz), blocks.B.PORTAL);
});

test('Netherie ±1024: Lav, Netherrack, Netherite cevheri ve açık dönüş portalı', () => {
  const n = worldgen.generateNetherie('dev-dunya-1000');
  assert.equal(n.minX, -1024);
  assert.equal(n.maxZ, 1024);
  assert.equal(n.get(0, 14, -3), blocks.B.PORTAL, 'Netherie merkezinde açık dönüş portalı olmalı');
  // Uzak Netherie chunkı da kesintisiz üretilmeli
  const sy = n.findSurfaceY(500, -900);
  assert.ok(sy >= 5 && sy <= 39);
});

test('Steve boyama (skin) ve çevrimdışı depolama', () => {
  const store = makeMemStorage();
  const def = skin.createDefaultSkin();
  def.parts.torso[3][3] = '#ff00aa';
  assert.equal(skin.getSkinColors(def).shirt, '#ff00aa');
  storage.saveSkin(def, store);
  assert.equal(storage.loadSkin(store).parts.torso[3][3], '#ff00aa');
});

test('Gece canavarları (Creeper, Zombi, Örümcek, İskelet, Enderman), sabah ölme ve hayvanlar (Koyun, İnek)', () => {
  for (const m of ['creeper', 'zombie', 'spider', 'skeleton', 'enderman', 'villager', 'sheep', 'cow']) {
    assert.ok(entities.MOB_DEFS[m], `${m} tanımlı olmalı`);
    assert.equal(entities.createEntity(m, 0, 15, 0).type, m);
  }
  // Sabah olunca TÜM gece canavarları ölür
  for (const hostile of ['creeper', 'zombie', 'spider', 'skeleton', 'enderman']) {
    assert.equal(entities.MOB_DEFS[hostile].burnDay, true, `${hostile} sabah güneşinde ölmeli`);
  }
  assert.equal(entities.MOB_DEFS.enderman.drop, 'ender_pearl');
  assert.ok(blocks.ITEMS.ender_pearl.isPearl);
});

test('Büyük köy (Demirci + 7 ev + 6 köylü), doğal delik mağaralar ve evlerde başlangıç meşalesi olmaması', () => {
  const w = worldgen.generateOverworld('maden-test-1', { village: true });
  // Köy meydanında tırmanmadan yer seviyesinde (y=15) istasyonlar
  assert.equal(w.get(-3, 15, 2), blocks.B.CRAFTING_TABLE);
  assert.equal(w.get(-4, 15, 2), blocks.B.KITCHEN);
  assert.equal(w.get(-5, 15, 2), blocks.B.COMPUTER);
  assert.equal(w.get(2, 15, 2), blocks.B.CHEST);
  assert.equal(w.get(3, 15, 2), blocks.B.BARREL);
  // Büyük köy kontrolü: en az 7 ev, Demirci (lav ocağı + sandık) ve 6 köylü
  assert.ok(w.stats.villageHouses >= 7, `Büyük köyde en az 7 ev olmalı: ${w.stats.villageHouses}`);
  assert.equal(w.stats.blacksmith, 1, 'Demirci dükkanı olmalı');
  assert.equal(w.get(16, 15, -18), blocks.B.LAVA, 'Demircide lav ocağı olmalı');
  assert.equal(w.get(19, 15, -14), blocks.B.CHEST, 'Demircide sandık olmalı');
  assert.ok(w.villagerSpawns.length >= 6, 'Büyük köyde en az 6 köylü olmalı');
  // Ev 1 içinde varsayılan meşale yok (gece karanlık, oyuncu koyunca aydınlanır)
  assert.notEqual(w.get(-10, 17, -9), blocks.B.TORCH);
  // Doğal delik/mağara cevherleri var ve yapay ahşap giriş yok
  assert.ok(w.stats.mineOres >= 8, `Doğal mağara deliklerinde cevher olmalı, bulundu: ${w.stats.mineOres}`);
  assert.notEqual(w.get(-15, 17, 0), blocks.B.LOG, 'Yapay ahşap maden kemeri olmamalı');
});

test('Çoklu oyuncu davetiye kodu ve link yardımcıları', () => {
  const mp = sandbox.MC.MP_HELPERS;
  assert.ok(mp, 'MP_HELPERS tanımlı olmalı');
  const code = mp.makeRoomCode();
  assert.equal(code.length, 6);
  assert.equal(mp.sanitizeCode('ab-12 cd!'), 'AB12CD');
  assert.ok(mp.buildInviteUrl('MC482K').includes('oda=MC482K'));
});

test('Gerçek 2-bloklu kapı, Kırmızı Yatak ve Demir Golem', () => {
  const { B, BLOCK_DEFS } = blocks;
  assert.equal(BLOCK_DEFS[B.DOOR_BLOCK].solid, true, 'Kapalı kapı katı olmalı');
  assert.equal(BLOCK_DEFS[B.DOOR_OPEN].solid, false, 'Açık kapıdan geçilebilmeli');
  assert.equal(BLOCK_DEFS[B.DOOR_BLOCK].interact, 'door');
  assert.equal(BLOCK_DEFS[B.BED_RED].interact, 'bed');
  assert.equal(BLOCK_DEFS[B.BED_RED].halfHeight, true);

  assert.ok(entities.MOB_DEFS.iron_golem, 'Demir Golem tanımlı olmalı');
  assert.equal(entities.MOB_DEFS.iron_golem.guardian, true);
  assert.equal(entities.MOB_DEFS.iron_golem.hostile, false);
  assert.ok(entities.MOB_DEFS.iron_golem.hp >= 60);

  assert.ok(recipes.RECIPES.some((r) => r.id === 'bed_red'), 'Kırmızı Yatak tarifi olmalı');

  const w = worldgen.generateOverworld('golem-kapi-yatak', { village: true });
  // Ev 1 kapısı 2 blok yüksekliğinde gerçek kapı olmalı (x=-8, y=15 ve y=16, z=-4)
  assert.equal(w.get(-8, 15, -4), B.DOOR_BLOCK);
  assert.equal(w.get(-8, 16, -4), B.DOOR_BLOCK);
  // Meydanda ve Ev 1 içinde kırmızı yatak var mı?
  assert.equal(w.get(4, 15, 2), B.BED_RED);
  assert.equal(w.get(-7, 15, -6), B.BED_RED);
});

test('Modern mutfak & mobilya blokları, tarifleri ve kataloğu', () => {
  const { B, getCreativeCatalog } = blocks;
  const cat = getCreativeCatalog();
  for (const key of ['FRIDGE', 'OVEN_MODERN', 'SINK_MODERN', 'COUNTER', 'SOFA', 'TABLE_MODERN', 'TV_MODERN', 'LAMP_MODERN']) {
    assert.ok(B[key] > 0, `${key} bloğu tanımlı olmalı`);
    assert.ok(cat.includes(blocks.blockItemId(B[key])), `${key} yaratıcı katalogda olmalı`);
  }
  for (const rid of ['fridge', 'oven_modern', 'sink_modern', 'counter', 'sofa', 'table_modern', 'tv_modern', 'lamp_modern']) {
    assert.ok(recipes.RECIPES.some((r) => r.id === rid), `${rid} tarifi olmalı`);
  }
});

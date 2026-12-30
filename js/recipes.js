/* =====================================================================
 * MİNECRAFT — Tarif Defteri (recipes.js)
 * 4 Odun -> Çalışma Masası (Cep Üretiminde de Çalışma Masasında da açık!)
 * Geri kalan TÜM eşyalar, baltalar, zırhlar, sandık, fıçı, mutfak,
 * bilgisayar, obsidyen ve çakmaktaşı & çelik Çalışma Masasından yapılır.
 * ===================================================================== */
(function (root) {
  'use strict';

  const MC = (root.MC = root.MC || {});
  const B = MC.B || require('./blocks.js').B;
  const bi = MC.blockItemId || require('./blocks.js').blockItemId;

  // Her tarif:
  // id, name, category, out: { id, count }, req: { [itemId]: count }, pocket: boolean (true sadece 4 odun -> çalışma masası!)
  const RECIPES = [
    // --- CEP ÜRETİMİ (SADECE 4 ODUNLA ÇALIŞMA MASASI) ---
    {
      id: 'crafting_table_from_logs',
      name: 'Çalışma Masası (4 Odun)',
      category: 'temel',
      pocket: true,
      out: { id: bi(B.CRAFTING_TABLE), count: 1 },
      req: { [bi(B.LOG)]: 4 },
      desc: '4 Meşe Odunu ile her şeyi üreteceğin Çalışma Masası!',
    },
    {
      id: 'crafting_table_from_planks',
      name: 'Çalışma Masası (4 Tahta)',
      category: 'temel',
      pocket: true,
      out: { id: bi(B.CRAFTING_TABLE), count: 1 },
      req: { [bi(B.PLANKS)]: 4 },
      desc: '4 Meşe Tahtası ile Çalışma Masası üret.',
    },

    // --- TEMEL MALZEMELER (ÇALIŞMA MASASI) ---
    {
      id: 'planks',
      name: 'Meşe Tahtası',
      category: 'temel',
      out: { id: bi(B.PLANKS), count: 4 },
      req: { [bi(B.LOG)]: 1 },
      desc: '1 Odun → 4 Tahta',
    },
    {
      id: 'stick',
      name: 'Çubuk',
      category: 'temel',
      out: { id: 'stick', count: 4 },
      req: { [bi(B.PLANKS)]: 2 },
      desc: 'Baltalar, kazmalar ve meşale için.',
    },
    {
      id: 'torch',
      name: 'Meşale',
      category: 'temel',
      out: { id: bi(B.TORCH), count: 4 },
      req: { coal: 1, stick: 1 },
      desc: 'Geceyi ve köyü aydınlatır.',
    },

    // --- İŞLEVSEL EŞYALAR (Sandık, Fıçı, Fırın, Mutfak, Bilgisayar) ---
    {
      id: 'chest',
      name: 'Sandık',
      category: 'islevsel',
      out: { id: bi(B.CHEST), count: 1 },
      req: { [bi(B.PLANKS)]: 8 },
      desc: 'Eşyalarını saklamak için depo sandığı.',
    },
    {
      id: 'barrel',
      name: 'Fıçı',
      category: 'islevsel',
      out: { id: bi(B.BARREL), count: 1 },
      req: { [bi(B.PLANKS)]: 6, stick: 2 },
      desc: 'Dayanıklı köy depolama fıçısı.',
    },
    {
      id: 'furnace',
      name: 'Fırın',
      category: 'islevsel',
      out: { id: bi(B.FURNACE), count: 1 },
      req: { [bi(B.COBBLESTONE)]: 8 },
      desc: 'Yemek pişirmek ve cevher eritmek için.',
    },
    {
      id: 'kitchen',
      name: 'Mutfak',
      category: 'islevsel',
      out: { id: bi(B.KITCHEN), count: 1 },
      req: { [bi(B.PLANKS)]: 4, [bi(B.COBBLESTONE)]: 2, iron_ingot: 2 },
      desc: 'Biftek, ekmek ve köy çorbası pişir!',
    },
    {
      id: 'computer',
      name: 'Bilgisayar',
      category: 'islevsel',
      out: { id: bi(B.COMPUTER), count: 1 },
      req: { [bi(B.GLASS)]: 2, iron_ingot: 4, [bi(B.PLANKS)]: 2 },
      desc: 'Bilgi ekranı, harita, tarifler ve Steve boyama!',
    },
    // --- MODERN MUTFAK & MOBİLYA ---
    { id: 'fridge', name: 'Buzdolabı', category: 'mobilya', out: { id: bi(B.FRIDGE), count: 1 }, req: { iron_ingot: 4, [bi(B.GLASS)]: 1 }, desc: 'Modern çelik buzdolabı (depo).' },
    { id: 'oven_modern', name: 'Modern Ocak', category: 'mobilya', out: { id: bi(B.OVEN_MODERN), count: 1 }, req: { iron_ingot: 3, coal: 2 }, desc: 'Yemek pişirmek için camlı modern ocak.' },
    { id: 'sink_modern', name: 'Modern Lavabo', category: 'mobilya', out: { id: bi(B.SINK_MODERN), count: 1 }, req: { iron_ingot: 2, [bi(B.STONE)]: 2 }, desc: 'Mermer mutfak lavabosu.' },
    { id: 'counter', name: 'Mutfak Tezgahı', category: 'mobilya', out: { id: bi(B.COUNTER), count: 2 }, req: { [bi(B.PLANKS)]: 2, [bi(B.STONE)]: 2 }, desc: 'Modern mermer üstlü dolap.' },
    { id: 'sofa', name: 'Modern Koltuk', category: 'mobilya', out: { id: bi(B.SOFA), count: 1 }, req: { [bi(B.WOOL_BLUE)]: 2, [bi(B.PLANKS)]: 2 }, desc: 'Oturma odası koltuğu.' },
    { id: 'table_modern', name: 'Yemek Masası', category: 'mobilya', out: { id: bi(B.TABLE_MODERN), count: 2 }, req: { [bi(B.PLANKS)]: 4, iron_ingot: 1 }, desc: 'Modern yemek masası.' },
    { id: 'tv_modern', name: 'Modern TV', category: 'mobilya', out: { id: bi(B.TV_MODERN), count: 1 }, req: { [bi(B.GLASS)]: 2, iron_ingot: 2, [bi(B.PLANKS)]: 2 }, desc: 'Düz ekran televizyon.' },
    { id: 'lamp_modern', name: 'Modern Lamba', category: 'mobilya', out: { id: bi(B.LAMP_MODERN), count: 2 }, req: { [bi(B.TORCH)]: 1, iron_ingot: 1, [bi(B.WOOL_WHITE)]: 1 }, desc: 'Gece odayı sıcak aydınlatır!' },

    // --- YAPI BLOKLARI ---
    {
      id: 'glass',
      name: 'Cam',
      category: 'yapi',
      out: { id: bi(B.GLASS), count: 4 },
      req: { [bi(B.SAND)]: 2, coal: 1 },
      desc: 'Evlerin için şeffaf pencere camı.',
    },
    {
      id: 'brick',
      name: 'Tuğla',
      category: 'yapi',
      out: { id: bi(B.BRICK), count: 4 },
      req: { [bi(B.COBBLESTONE)]: 4, coal: 1 },
      desc: 'Sağlam köy duvarı tuğlası.',
    },
    {
      id: 'bookshelf',
      name: 'Kitaplık',
      category: 'yapi',
      out: { id: bi(B.BOOKSHELF), count: 1 },
      req: { [bi(B.PLANKS)]: 6, [bi(B.WOOL_WHITE)]: 1 },
      desc: 'Evine kütüphane havası katar.',
    },
    {
      id: 'door',
      name: 'Meşe Kapı',
      category: 'yapi',
      out: { id: bi(B.DOOR_BLOCK), count: 3 },
      req: { [bi(B.PLANKS)]: 6 },
      desc: 'Sağ tıkla açılıp kapanan gerçek 2 bloklu kapı!',
    },
    {
      id: 'bed_red',
      name: 'Kırmızı Yatak',
      category: 'islevsel',
      out: { id: bi(B.BED_RED), count: 1 },
      req: { [bi(B.WOOL_WHITE)]: 2, [bi(B.PLANKS)]: 3 },
      desc: 'Gece sağ tıkla uyu → hemen sabah olur!',
    },
    {
      id: 'bed_red_wool',
      name: 'Kırmızı Yatak (Kırmızı Yün)',
      category: 'islevsel',
      out: { id: bi(B.BED_RED), count: 1 },
      req: { [bi(B.WOOL_RED)]: 2, [bi(B.PLANKS)]: 3 },
      desc: 'Gece sağ tıkla uyu → hemen sabah olur!',
    },
    {
      id: 'roof',
      name: 'Kiremit Çatı',
      category: 'yapi',
      out: { id: bi(B.ROOF), count: 4 },
      req: { [bi(B.PLANKS)]: 4 },
      desc: 'Köy evi çatısı bloğu.',
    },

    // --- BALTALAR ---
    {
      id: 'wood_axe',
      name: 'Tahta Balta',
      category: 'alet',
      out: { id: 'wood_axe', count: 1 },
      req: { [bi(B.PLANKS)]: 3, stick: 2 },
      desc: 'Ağaç kesmeyi hızlandırır.',
    },
    {
      id: 'stone_axe',
      name: 'Taş Balta',
      category: 'alet',
      out: { id: 'stone_axe', count: 1 },
      req: { [bi(B.COBBLESTONE)]: 3, stick: 2 },
      desc: 'Daha hızlı kesim, 5 hasar.',
    },
    {
      id: 'iron_axe',
      name: 'Demir Balta',
      category: 'alet',
      out: { id: 'iron_axe', count: 1 },
      req: { iron_ingot: 3, stick: 2 },
      desc: 'Güçlü balta, 7 hasar.',
    },
    {
      id: 'diamond_axe',
      name: 'Elmas Balta',
      category: 'alet',
      out: { id: 'diamond_axe', count: 1 },
      req: { diamond: 3, stick: 2 },
      desc: 'Çok güçlü balta, 9 hasar.',
    },
    {
      id: 'netherite_axe',
      name: 'Netherite Balta',
      category: 'alet',
      out: { id: 'netherite_axe', count: 1 },
      req: { diamond_axe: 1, netherite_ingot: 1 },
      desc: 'Efsanevi balta, 11 hasar!',
    },

    // --- KAZMALAR & KILIÇLAR ---
    {
      id: 'wood_pickaxe',
      name: 'Tahta Kazma',
      category: 'alet',
      out: { id: 'wood_pickaxe', count: 1 },
      req: { [bi(B.PLANKS)]: 3, stick: 2 },
      desc: 'Taş ve kömür kazmak için.',
    },
    {
      id: 'stone_pickaxe',
      name: 'Taş Kazma',
      category: 'alet',
      out: { id: 'stone_pickaxe', count: 1 },
      req: { [bi(B.COBBLESTONE)]: 3, stick: 2 },
      desc: 'Demir cevheri kazmak için.',
    },
    {
      id: 'iron_pickaxe',
      name: 'Demir Kazma',
      category: 'alet',
      out: { id: 'iron_pickaxe', count: 1 },
      req: { iron_ingot: 3, stick: 2 },
      desc: 'Elmas ve altın kazmak için.',
    },
    {
      id: 'diamond_pickaxe',
      name: 'Elmas Kazma',
      category: 'alet',
      out: { id: 'diamond_pickaxe', count: 1 },
      req: { diamond: 3, stick: 2 },
      desc: 'Obsidyen ve Netherite cevheri kazar!',
    },
    {
      id: 'netherite_pickaxe',
      name: 'Netherite Kazma',
      category: 'alet',
      out: { id: 'netherite_pickaxe', count: 1 },
      req: { diamond_pickaxe: 1, netherite_ingot: 1 },
      desc: 'En hızlı kazma!',
    },
    {
      id: 'wood_sword',
      name: 'Tahta Kılıç',
      category: 'silah',
      out: { id: 'wood_sword', count: 1 },
      req: { [bi(B.PLANKS)]: 2, stick: 1 },
      desc: 'İlk savunma kılıcı.',
    },
    {
      id: 'iron_sword',
      name: 'Demir Kılıç',
      category: 'silah',
      out: { id: 'iron_sword', count: 1 },
      req: { iron_ingot: 2, stick: 1 },
      desc: 'Zombi ve iskeletlere karşı güçlü.',
    },
    {
      id: 'diamond_sword',
      name: 'Elmas Kılıç',
      category: 'silah',
      out: { id: 'diamond_sword', count: 1 },
      req: { diamond: 2, stick: 1 },
      desc: 'Yüksek hasarlı elmas kılıç.',
    },
    {
      id: 'netherite_sword',
      name: 'Netherite Kılıç',
      category: 'silah',
      out: { id: 'netherite_sword', count: 1 },
      req: { diamond_sword: 1, netherite_ingot: 1 },
      desc: 'En güçlü kılıç (10 hasar)!',
    },

    // --- ZIRHLAR (Demir, Elmas, Netherite) ---
    { id: 'iron_helmet', name: 'Demir Kask', category: 'zirh', out: { id: 'iron_helmet', count: 1 }, req: { iron_ingot: 5 }, desc: '+2 Zırh' },
    { id: 'iron_chestplate', name: 'Demir Göğüslük', category: 'zirh', out: { id: 'iron_chestplate', count: 1 }, req: { iron_ingot: 8 }, desc: '+4 Zırh' },
    { id: 'iron_leggings', name: 'Demir Pantolon', category: 'zirh', out: { id: 'iron_leggings', count: 1 }, req: { iron_ingot: 7 }, desc: '+3 Zırh' },
    { id: 'iron_boots', name: 'Demir Bot', category: 'zirh', out: { id: 'iron_boots', count: 1 }, req: { iron_ingot: 4 }, desc: '+1 Zırh' },

    { id: 'diamond_helmet', name: 'Elmas Kask', category: 'zirh', out: { id: 'diamond_helmet', count: 1 }, req: { diamond: 5 }, desc: '+3 Zırh' },
    { id: 'diamond_chestplate', name: 'Elmas Göğüslük', category: 'zirh', out: { id: 'diamond_chestplate', count: 1 }, req: { diamond: 8 }, desc: '+6 Zırh' },
    { id: 'diamond_leggings', name: 'Elmas Pantolon', category: 'zirh', out: { id: 'diamond_leggings', count: 1 }, req: { diamond: 7 }, desc: '+4 Zırh' },
    { id: 'diamond_boots', name: 'Elmas Bot', category: 'zirh', out: { id: 'diamond_boots', count: 1 }, req: { diamond: 4 }, desc: '+2 Zırh' },

    { id: 'netherite_helmet', name: 'Netherite Kask', category: 'zirh', out: { id: 'netherite_helmet', count: 1 }, req: { diamond_helmet: 1, netherite_ingot: 1 }, desc: '+4 Zırh' },
    { id: 'netherite_chestplate', name: 'Netherite Göğüslük', category: 'zirh', out: { id: 'netherite_chestplate', count: 1 }, req: { diamond_chestplate: 1, netherite_ingot: 1 }, desc: '+8 Zırh' },
    { id: 'netherite_leggings', name: 'Netherite Pantolon', category: 'zirh', out: { id: 'netherite_leggings', count: 1 }, req: { diamond_leggings: 1, netherite_ingot: 1 }, desc: '+5 Zırh' },
    { id: 'netherite_boots', name: 'Netherite Bot', category: 'zirh', out: { id: 'netherite_boots', count: 1 }, req: { diamond_boots: 1, netherite_ingot: 1 }, desc: '+3 Zırh' },

    // --- NETHERİE & PORTAL ---
    {
      id: 'obsidian',
      name: 'Obsidyen',
      category: 'nether',
      out: { id: bi(B.OBSIDIAN), count: 4 },
      req: { [bi(B.COBBLESTONE)]: 4, coal: 2 },
      desc: 'Netherie portalı çerçevesi için 4 Obsidyen.',
    },
    {
      id: 'flint_and_steel',
      name: 'Çakmaktaşı ve Çelik',
      category: 'nether',
      out: { id: 'flint_and_steel', count: 1 },
      req: { iron_ingot: 1, coal: 1 },
      desc: 'Obsidyen çerçeveye sağ tıkla → Netherie Portalı!',
    },
    {
      id: 'netherite_ingot',
      name: 'Netherite Külçesi',
      category: 'nether',
      out: { id: 'netherite_ingot', count: 1 },
      req: { netherite_scrap: 2, gold_ingot: 2 },
      desc: 'En güçlü zırh ve baltayı üret!',
    },
  ];

  // Mutfak & Fırın tarifleri
  const KITCHEN_RECIPES = [
    {
      id: 'cook_beef',
      name: 'Pişmiş Biftek',
      out: { id: 'cooked_beef', count: 1 },
      req: { raw_beef: 1 },
      desc: '+6 Can, +8 Açlık yeniler.',
    },
    {
      id: 'bake_bread',
      name: 'Taze Ekmek',
      out: { id: 'bread', count: 2 },
      req: { wheat_item: 2 },
      desc: '2 Buğdaydan 2 Ekmek pişir!',
    },
    {
      id: 'village_stew',
      name: 'Köy Çorbası',
      out: { id: 'stew', count: 1 },
      req: { apple: 1, wheat_item: 1 },
      desc: 'Sıcak çorba (+7 Can, +8 Açlık).',
    },
    {
      id: 'roast_apple',
      name: 'Köy Elması (Temizle)',
      out: { id: 'apple', count: 1 },
      req: { rotten_flesh: 2 },
      desc: 'Acil durumda çürük eti arıtır.',
    },
  ];

  function countItem(slots, itemId) {
    let total = 0;
    for (let i = 0; i < slots.length; i++) {
      if (slots[i] && slots[i].id === itemId) total += slots[i].count;
    }
    return total;
  }

  function canCraft(slots, recipe) {
    for (const reqId of Object.keys(recipe.req)) {
      if (countItem(slots, reqId) < recipe.req[reqId]) return false;
    }
    return true;
  }

  function consumeItems(slots, reqMap) {
    for (const reqId of Object.keys(reqMap)) {
      let need = reqMap[reqId];
      for (let i = 0; i < slots.length && need > 0; i++) {
        const s = slots[i];
        if (!s || s.id !== reqId) continue;
        const take = Math.min(need, s.count);
        s.count -= take;
        need -= take;
        if (s.count <= 0) slots[i] = null;
      }
    }
  }

  function addItem(slots, itemId, count, maxStack) {
    const limit = maxStack || 64;
    let left = count;
    // Mevcut yığınlara ekle
    if (limit > 1) {
      for (let i = 0; i < slots.length && left > 0; i++) {
        const s = slots[i];
        if (s && s.id === itemId && s.count < limit) {
          const put = Math.min(left, limit - s.count);
          s.count += put;
          left -= put;
        }
      }
    }
    // Boş slotlara ekle
    for (let i = 0; i < slots.length && left > 0; i++) {
      if (!slots[i]) {
        const put = Math.min(left, limit);
        slots[i] = { id: itemId, count: put };
        left -= put;
      }
    }
    return count - left;
  }

  MC.RECIPES = RECIPES;
  MC.KITCHEN_RECIPES = KITCHEN_RECIPES;
  MC.countItem = countItem;
  MC.canCraft = canCraft;
  MC.consumeItems = consumeItems;
  MC.addItem = addItem;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { RECIPES, KITCHEN_RECIPES, countItem, canCraft, consumeItems, addItem };
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* =====================================================================
 * MİNECRAFT — Blok ve Eşya Kayıt Defteri (blocks.js)
 * Tüm kare dünya blokları, biyom blokları (kar, buz, kaktüs, kumtaşı,
 * ladin), araçlar, baltalar, zırhlar ve yiyecekler.
 * ===================================================================== */
(function (root) {
  'use strict';

  const MC = (root.MC = root.MC || {});

  const B = {
    AIR: 0,
    GRASS: 1,
    DIRT: 2,
    STONE: 3,
    COBBLESTONE: 4,
    SAND: 5,
    WATER: 6,
    LOG: 7,
    LEAVES: 8,
    PLANKS: 9,
    CRAFTING_TABLE: 10,
    FURNACE: 11,
    CHEST: 12,
    BARREL: 13,
    KITCHEN: 14,
    COMPUTER: 15,
    TORCH: 16,
    GLASS: 17,
    BRICK: 18,
    OBSIDIAN: 19,
    PORTAL: 20,
    NETHERRACK: 21,
    NETHER_ORE: 22,
    LAVA: 23,
    GLOWSTONE: 24,
    COAL_ORE: 25,
    IRON_ORE: 26,
    GOLD_ORE: 27,
    DIAMOND_ORE: 28,
    BEDROCK: 29,
    PATH: 30,
    WOOL_WHITE: 31,
    WOOL_RED: 32,
    WOOL_BLUE: 33,
    WOOL_GREEN: 34,
    FARMLAND: 35,
    WHEAT: 36,
    FLOWER_RED: 37,
    FLOWER_YELLOW: 38,
    BOOKSHELF: 39,
    ROOF: 40,
    DOOR_BLOCK: 41,
    // Yeni biyom blokları
    SNOW_GRASS: 42,
    SNOW: 43,
    ICE: 44,
    SANDSTONE: 45,
    CACTUS: 46,
    SPRUCE_LOG: 47,
    SPRUCE_LEAVES: 48,
    // Gerçek kapı & kırmızı yatak
    DOOR_OPEN: 49,
    BED_RED: 50,
    // Modern mutfak eşyaları & mobilya (Modern Furniture)
    FRIDGE: 51,
    OVEN_MODERN: 52,
    SINK_MODERN: 53,
    COUNTER: 54,
    SOFA: 55,
    TABLE_MODERN: 56,
    TV_MODERN: 57,
    LAMP_MODERN: 58,
  };

  // Doku atlasındaki 16x16 tile indeksleri (16 sütun x 6 satır = 96 tile)
  const T = {
    GRASS_TOP: 0, GRASS_SIDE: 1, DIRT: 2, STONE: 3, COBBLESTONE: 4, SAND: 5, WATER: 6,
    LOG_SIDE: 7, LOG_TOP: 8, LEAVES: 9, PLANKS: 10, CRAFT_TOP: 11, CRAFT_SIDE: 12, CRAFT_FRONT: 13,
    FURNACE_FRONT: 14, FURNACE_SIDE: 15, CHEST_FRONT: 16, CHEST_SIDE: 17, CHEST_TOP: 18,
    BARREL_SIDE: 19, BARREL_TOP: 20, KITCHEN_FRONT: 21, KITCHEN_TOP: 22, KITCHEN_SIDE: 23,
    PC_FRONT: 24, PC_SIDE: 25, PC_TOP: 26, TORCH: 27, GLASS: 28, BRICK: 29, OBSIDIAN: 30,
    PORTAL: 31, NETHERRACK: 32, NETHER_ORE: 33, LAVA: 34, GLOWSTONE: 35, COAL_ORE: 36,
    IRON_ORE: 37, GOLD_ORE: 38, DIAMOND_ORE: 39, BEDROCK: 40, PATH_TOP: 41, WOOL_WHITE: 42,
    WOOL_RED: 43, WOOL_BLUE: 44, WOOL_GREEN: 45, FARMLAND: 46, WHEAT: 47, FLOWER_RED: 48,
    FLOWER_YELLOW: 49, BOOKSHELF: 50, ROOF: 51, DOOR: 52, FURNACE_TOP: 53,
    SNOW_TOP: 54, SNOW_GRASS_SIDE: 55, ICE: 56, SANDSTONE_SIDE: 57, SANDSTONE_TOP: 58,
    CACTUS_SIDE: 59, CACTUS_TOP: 60, SPRUCE_LOG_SIDE: 61, SPRUCE_LOG_TOP: 62, SPRUCE_LEAVES: 63,
    DOOR_OPEN: 64, BED_TOP: 65, BED_SIDE: 66, BED_FRONT: 67,
    FRIDGE_FRONT: 68, FRIDGE_SIDE: 69, OVEN_FRONT: 70, OVEN_TOP: 71,
    SINK_TOP: 72, SINK_FRONT: 73, COUNTER_TOP: 74, COUNTER_FRONT: 75,
    SOFA_TOP: 76, SOFA_FRONT: 77, TABLE_TOP: 78, TABLE_SIDE: 79,
    TV_FRONT: 80, TV_SIDE: 81, LAMP_SIDE: 82, LAMP_TOP: 83,
  };

  const BLOCK_DEFS = {
    [B.AIR]: { id: B.AIR, key: 'air', name: 'Hava', solid: false, transparent: true, hardness: 0 },
    [B.GRASS]: { id: B.GRASS, key: 'grass', name: 'Çimen Bloğu', solid: true, transparent: false, hardness: 0.65, tool: 'shovel', drop: B.DIRT, category: 'dogal', faces: { top: T.GRASS_TOP, bottom: T.DIRT, side: T.GRASS_SIDE }, color: '#58a845' },
    [B.DIRT]: { id: B.DIRT, key: 'dirt', name: 'Toprak', solid: true, transparent: false, hardness: 0.55, tool: 'shovel', drop: B.DIRT, category: 'dogal', faces: { all: T.DIRT }, color: '#7b5437' },
    [B.STONE]: { id: B.STONE, key: 'stone', name: 'Taş', solid: true, transparent: false, hardness: 1.4, tool: 'pickaxe', drop: B.COBBLESTONE, category: 'dogal', faces: { all: T.STONE }, color: '#7d8084' },
    [B.COBBLESTONE]: { id: B.COBBLESTONE, key: 'cobblestone', name: 'Kırıktaş', solid: true, transparent: false, hardness: 1.4, tool: 'pickaxe', drop: B.COBBLESTONE, category: 'yapi', faces: { all: T.COBBLESTONE }, color: '#6b6f73' },
    [B.SAND]: { id: B.SAND, key: 'sand', name: 'Kum', solid: true, transparent: false, hardness: 0.5, tool: 'shovel', drop: B.SAND, category: 'dogal', faces: { all: T.SAND }, color: '#e2d29a' },
    [B.WATER]: { id: B.WATER, key: 'water', name: 'Su', solid: false, transparent: true, liquid: true, hardness: 999, category: 'dogal', faces: { all: T.WATER }, color: '#2b7de9' },
    [B.LOG]: { id: B.LOG, key: 'log', name: 'Meşe Odunu', solid: true, transparent: false, hardness: 1.1, tool: 'axe', drop: B.LOG, category: 'dogal', faces: { top: T.LOG_TOP, bottom: T.LOG_TOP, side: T.LOG_SIDE }, color: '#6c4b2c' },
    [B.LEAVES]: { id: B.LEAVES, key: 'leaves', name: 'Yapraklar', solid: true, transparent: false, hardness: 0.25, tool: 'axe', drop: null, category: 'dogal', faces: { all: T.LEAVES }, color: '#3b8c2a' },
    [B.PLANKS]: { id: B.PLANKS, key: 'planks', name: 'Meşe Tahtası', solid: true, transparent: false, hardness: 0.9, tool: 'axe', drop: B.PLANKS, category: 'yapi', faces: { all: T.PLANKS }, color: '#b48a54' },
    [B.CRAFTING_TABLE]: { id: B.CRAFTING_TABLE, key: 'crafting_table', name: 'Çalışma Masası', solid: true, transparent: false, hardness: 1.1, tool: 'axe', drop: B.CRAFTING_TABLE, category: 'islevsel', interact: 'crafting', faces: { top: T.CRAFT_TOP, bottom: T.PLANKS, front: T.CRAFT_FRONT, side: T.CRAFT_SIDE }, color: '#9c6e3b' },
    [B.FURNACE]: { id: B.FURNACE, key: 'furnace', name: 'Fırın', solid: true, transparent: false, hardness: 1.5, tool: 'pickaxe', drop: B.FURNACE, category: 'islevsel', interact: 'kitchen', faces: { top: T.FURNACE_TOP, bottom: T.COBBLESTONE, front: T.FURNACE_FRONT, side: T.FURNACE_SIDE }, color: '#6f7378' },
    [B.CHEST]: { id: B.CHEST, key: 'chest', name: 'Sandık', solid: true, transparent: false, hardness: 1.0, tool: 'axe', drop: B.CHEST, category: 'islevsel', interact: 'chest', faces: { top: T.CHEST_TOP, bottom: T.CHEST_TOP, front: T.CHEST_FRONT, side: T.CHEST_SIDE }, color: '#b27b33' },
    [B.BARREL]: { id: B.BARREL, key: 'barrel', name: 'Fıçı', solid: true, transparent: false, hardness: 1.0, tool: 'axe', drop: B.BARREL, category: 'islevsel', interact: 'barrel', faces: { top: T.BARREL_TOP, bottom: T.BARREL_TOP, side: T.BARREL_SIDE }, color: '#8a5d2e' },
    [B.KITCHEN]: { id: B.KITCHEN, key: 'kitchen', name: 'Mutfak', solid: true, transparent: false, hardness: 1.2, tool: 'pickaxe', drop: B.KITCHEN, category: 'islevsel', interact: 'kitchen', faces: { top: T.KITCHEN_TOP, bottom: T.PLANKS, front: T.KITCHEN_FRONT, side: T.KITCHEN_SIDE }, color: '#d8dee4' },
    [B.COMPUTER]: { id: B.COMPUTER, key: 'computer', name: 'Bilgisayar', solid: true, transparent: false, hardness: 1.0, tool: 'pickaxe', drop: B.COMPUTER, category: 'islevsel', interact: 'computer', faces: { top: T.PC_TOP, bottom: T.PC_SIDE, front: T.PC_FRONT, side: T.PC_SIDE }, color: '#2b394a' },
    [B.TORCH]: { id: B.TORCH, key: 'torch', name: 'Meşale', solid: false, transparent: true, cross: true, light: 14, hardness: 0.1, drop: B.TORCH, category: 'islevsel', faces: { all: T.TORCH }, color: '#ffcf54' },
    [B.GLASS]: { id: B.GLASS, key: 'glass', name: 'Cam', solid: true, transparent: true, hardness: 0.35, drop: B.GLASS, category: 'yapi', faces: { all: T.GLASS }, color: '#a8e4f5' },
    [B.BRICK]: { id: B.BRICK, key: 'brick', name: 'Tuğla', solid: true, transparent: false, hardness: 1.6, tool: 'pickaxe', drop: B.BRICK, category: 'yapi', faces: { all: T.BRICK }, color: '#9c4e3e' },
    [B.OBSIDIAN]: { id: B.OBSIDIAN, key: 'obsidian', name: 'Obsidyen', solid: true, transparent: false, hardness: 3.0, tool: 'pickaxe', drop: B.OBSIDIAN, category: 'nether', faces: { all: T.OBSIDIAN }, color: '#241835' },
    [B.PORTAL]: { id: B.PORTAL, key: 'portal', name: 'Netherie Portalı', solid: false, transparent: true, portal: true, light: 13, hardness: 999, category: 'nether', faces: { all: T.PORTAL }, color: '#9b35ff' },
    [B.NETHERRACK]: { id: B.NETHERRACK, key: 'netherrack', name: 'Nether Taşı', solid: true, transparent: false, hardness: 0.65, tool: 'pickaxe', drop: B.NETHERRACK, category: 'nether', faces: { all: T.NETHERRACK }, color: '#6b2727' },
    [B.NETHER_ORE]: { id: B.NETHER_ORE, key: 'nether_ore', name: 'Netherite Cevheri', solid: true, transparent: false, hardness: 2.5, tool: 'pickaxe', drop: 'netherite_scrap', category: 'nether', faces: { all: T.NETHER_ORE }, color: '#4d3a36' },
    [B.LAVA]: { id: B.LAVA, key: 'lava', name: 'Lav', solid: false, transparent: true, liquid: true, lava: true, light: 15, hardness: 999, category: 'nether', faces: { all: T.LAVA }, color: '#ff5d14' },
    [B.GLOWSTONE]: { id: B.GLOWSTONE, key: 'glowstone', name: 'Işık Taşı', solid: true, transparent: false, light: 15, hardness: 0.5, drop: B.GLOWSTONE, category: 'nether', faces: { all: T.GLOWSTONE }, color: '#f5d26c' },
    [B.COAL_ORE]: { id: B.COAL_ORE, key: 'coal_ore', name: 'Kömür Cevheri', solid: true, transparent: false, hardness: 1.5, tool: 'pickaxe', drop: 'coal', category: 'dogal', faces: { all: T.COAL_ORE }, color: '#45474b' },
    [B.IRON_ORE]: { id: B.IRON_ORE, key: 'iron_ore', name: 'Demir Cevheri', solid: true, transparent: false, hardness: 1.8, tool: 'pickaxe', drop: 'iron_ingot', category: 'dogal', faces: { all: T.IRON_ORE }, color: '#b79e88' },
    [B.GOLD_ORE]: { id: B.GOLD_ORE, key: 'gold_ore', name: 'Altın Cevheri', solid: true, transparent: false, hardness: 1.9, tool: 'pickaxe', drop: 'gold_ingot', category: 'dogal', faces: { all: T.GOLD_ORE }, color: '#d8b74c' },
    [B.DIAMOND_ORE]: { id: B.DIAMOND_ORE, key: 'diamond_ore', name: 'Elmas Cevheri', solid: true, transparent: false, hardness: 2.2, tool: 'pickaxe', drop: 'diamond', category: 'dogal', faces: { all: T.DIAMOND_ORE }, color: '#48dce8' },
    [B.BEDROCK]: { id: B.BEDROCK, key: 'bedrock', name: 'Katman Kayası', solid: true, transparent: false, hardness: 999, category: 'dogal', faces: { all: T.BEDROCK }, color: '#363638' },
    [B.PATH]: { id: B.PATH, key: 'path', name: 'Köy Yolu', solid: true, transparent: false, hardness: 0.6, tool: 'shovel', drop: B.DIRT, category: 'yapi', faces: { top: T.PATH_TOP, bottom: T.DIRT, side: T.DIRT }, color: '#c4ab6c' },
    [B.WOOL_WHITE]: { id: B.WOOL_WHITE, key: 'wool_white', name: 'Beyaz Yün', solid: true, transparent: false, hardness: 0.45, drop: B.WOOL_WHITE, category: 'yapi', faces: { all: T.WOOL_WHITE }, color: '#f2f2f2' },
    [B.WOOL_RED]: { id: B.WOOL_RED, key: 'wool_red', name: 'Kırmızı Yün', solid: true, transparent: false, hardness: 0.45, drop: B.WOOL_RED, category: 'yapi', faces: { all: T.WOOL_RED }, color: '#c93832' },
    [B.WOOL_BLUE]: { id: B.WOOL_BLUE, key: 'wool_blue', name: 'Mavi Yün', solid: true, transparent: false, hardness: 0.45, drop: B.WOOL_BLUE, category: 'yapi', faces: { all: T.WOOL_BLUE }, color: '#2e5ec4' },
    [B.WOOL_GREEN]: { id: B.WOOL_GREEN, key: 'wool_green', name: 'Yeşil Yün', solid: true, transparent: false, hardness: 0.45, drop: B.WOOL_GREEN, category: 'yapi', faces: { all: T.WOOL_GREEN }, color: '#3d9941' },
    [B.FARMLAND]: { id: B.FARMLAND, key: 'farmland', name: 'Tarım Toprağı', solid: true, transparent: false, hardness: 0.55, drop: B.DIRT, category: 'dogal', faces: { top: T.FARMLAND, bottom: T.DIRT, side: T.DIRT }, color: '#5c3c21' },
    [B.WHEAT]: { id: B.WHEAT, key: 'wheat', name: 'Buğday', solid: false, transparent: true, cross: true, hardness: 0.1, drop: 'wheat_item', category: 'dogal', faces: { all: T.WHEAT }, color: '#d8be48' },
    [B.FLOWER_RED]: { id: B.FLOWER_RED, key: 'flower_red', name: 'Gelincik', solid: false, transparent: true, cross: true, hardness: 0.1, drop: B.FLOWER_RED, category: 'dogal', faces: { all: T.FLOWER_RED }, color: '#e03131' },
    [B.FLOWER_YELLOW]: { id: B.FLOWER_YELLOW, key: 'flower_yellow', name: 'Papatya', solid: false, transparent: true, cross: true, hardness: 0.1, drop: B.FLOWER_YELLOW, category: 'dogal', faces: { all: T.FLOWER_YELLOW }, color: '#ffd43b' },
    [B.BOOKSHELF]: { id: B.BOOKSHELF, key: 'bookshelf', name: 'Kitaplık', solid: true, transparent: false, hardness: 1.0, tool: 'axe', drop: B.BOOKSHELF, category: 'yapi', faces: { top: T.PLANKS, bottom: T.PLANKS, side: T.BOOKSHELF }, color: '#9c6e3b' },
    [B.ROOF]: { id: B.ROOF, key: 'roof', name: 'Kiremit Çatı', solid: true, transparent: false, hardness: 1.0, tool: 'axe', drop: B.ROOF, category: 'yapi', faces: { all: T.ROOF }, color: '#8f4730' },
    [B.DOOR_BLOCK]: { id: B.DOOR_BLOCK, key: 'door_block', name: 'Meşe Kapı (Kapalı)', solid: true, transparent: true, interact: 'door', hardness: 0.9, tool: 'axe', drop: B.DOOR_BLOCK, category: 'yapi', faces: { all: T.DOOR }, color: '#7a522a' },
    [B.DOOR_OPEN]: { id: B.DOOR_OPEN, key: 'door_open', name: 'Meşe Kapı (Açık)', solid: false, transparent: true, interact: 'door', hardness: 0.9, tool: 'axe', drop: B.DOOR_BLOCK, category: 'yapi', faces: { all: T.DOOR_OPEN }, color: '#7a522a' },
    [B.BED_RED]: { id: B.BED_RED, key: 'bed_red', name: 'Kırmızı Yatak', solid: true, transparent: false, interact: 'bed', halfHeight: true, hardness: 0.5, tool: 'axe', drop: B.BED_RED, category: 'islevsel', faces: { top: T.BED_TOP, bottom: T.PLANKS, front: T.BED_FRONT, side: T.BED_SIDE }, color: '#c92a2a' },
    // Modern Mutfak & Mobilya
    [B.FRIDGE]: { id: B.FRIDGE, key: 'fridge', name: 'Buzdolabı', solid: true, transparent: false, interact: 'chest', hardness: 1.2, tool: 'pickaxe', drop: B.FRIDGE, category: 'mobilya', faces: { top: T.FRIDGE_SIDE, bottom: T.FRIDGE_SIDE, front: T.FRIDGE_FRONT, side: T.FRIDGE_SIDE }, color: '#cfd8e3' },
    [B.OVEN_MODERN]: { id: B.OVEN_MODERN, key: 'oven_modern', name: 'Modern Ocak', solid: true, transparent: false, interact: 'kitchen', hardness: 1.2, tool: 'pickaxe', drop: B.OVEN_MODERN, category: 'mobilya', faces: { top: T.OVEN_TOP, bottom: T.FRIDGE_SIDE, front: T.OVEN_FRONT, side: T.FRIDGE_SIDE }, color: '#334155' },
    [B.SINK_MODERN]: { id: B.SINK_MODERN, key: 'sink_modern', name: 'Modern Lavabo', solid: true, transparent: false, hardness: 1.0, tool: 'pickaxe', drop: B.SINK_MODERN, category: 'mobilya', faces: { top: T.SINK_TOP, bottom: T.COUNTER_FRONT, front: T.SINK_FRONT, side: T.COUNTER_FRONT }, color: '#e2e8f0' },
    [B.COUNTER]: { id: B.COUNTER, key: 'counter', name: 'Mutfak Tezgahı', solid: true, transparent: false, hardness: 1.0, tool: 'axe', drop: B.COUNTER, category: 'mobilya', faces: { top: T.COUNTER_TOP, bottom: T.COUNTER_FRONT, front: T.COUNTER_FRONT, side: T.COUNTER_FRONT }, color: '#f1f5f9' },
    [B.SOFA]: { id: B.SOFA, key: 'sofa', name: 'Modern Koltuk', solid: true, transparent: false, halfHeight: true, hardness: 0.6, drop: B.SOFA, category: 'mobilya', faces: { top: T.SOFA_TOP, bottom: T.PLANKS, front: T.SOFA_FRONT, side: T.SOFA_FRONT }, color: '#475569' },
    [B.TABLE_MODERN]: { id: B.TABLE_MODERN, key: 'table_modern', name: 'Yemek Masası', solid: true, transparent: false, hardness: 0.8, tool: 'axe', drop: B.TABLE_MODERN, category: 'mobilya', faces: { top: T.TABLE_TOP, bottom: T.PLANKS, front: T.TABLE_SIDE, side: T.TABLE_SIDE }, color: '#b48a54' },
    [B.TV_MODERN]: { id: B.TV_MODERN, key: 'tv_modern', name: 'Modern TV', solid: true, transparent: false, interact: 'computer', hardness: 0.9, tool: 'pickaxe', drop: B.TV_MODERN, category: 'mobilya', faces: { top: T.FRIDGE_SIDE, bottom: T.TABLE_SIDE, front: T.TV_FRONT, side: T.TV_SIDE }, color: '#0f172a' },
    [B.LAMP_MODERN]: { id: B.LAMP_MODERN, key: 'lamp_modern', name: 'Modern Lamba', solid: true, transparent: false, light: 15, hardness: 0.4, drop: B.LAMP_MODERN, category: 'mobilya', faces: { top: T.LAMP_TOP, bottom: T.TABLE_SIDE, front: T.LAMP_SIDE, side: T.LAMP_SIDE }, color: '#fef08a' },
    // Biyom blokları
    [B.SNOW_GRASS]: { id: B.SNOW_GRASS, key: 'snow_grass', name: 'Karlı Çimen', solid: true, transparent: false, hardness: 0.65, tool: 'shovel', drop: B.DIRT, category: 'dogal', faces: { top: T.SNOW_TOP, bottom: T.DIRT, side: T.SNOW_GRASS_SIDE }, color: '#eef6fb' },
    [B.SNOW]: { id: B.SNOW, key: 'snow', name: 'Kar Bloğu', solid: true, transparent: false, hardness: 0.4, tool: 'shovel', drop: B.SNOW, category: 'dogal', faces: { all: T.SNOW_TOP }, color: '#f4f9fc' },
    [B.ICE]: { id: B.ICE, key: 'ice', name: 'Buz', solid: true, transparent: true, hardness: 0.5, tool: 'pickaxe', drop: B.ICE, category: 'dogal', faces: { all: T.ICE }, color: '#9fd8f8' },
    [B.SANDSTONE]: { id: B.SANDSTONE, key: 'sandstone', name: 'Kumtaşı', solid: true, transparent: false, hardness: 1.1, tool: 'pickaxe', drop: B.SANDSTONE, category: 'yapi', faces: { top: T.SANDSTONE_TOP, bottom: T.SANDSTONE_TOP, side: T.SANDSTONE_SIDE }, color: '#d8c58c' },
    [B.CACTUS]: { id: B.CACTUS, key: 'cactus', name: 'Kaktüs', solid: true, transparent: false, hardness: 0.45, drop: B.CACTUS, category: 'dogal', faces: { top: T.CACTUS_TOP, bottom: T.CACTUS_TOP, side: T.CACTUS_SIDE }, color: '#3a7d34' },
    [B.SPRUCE_LOG]: { id: B.SPRUCE_LOG, key: 'spruce_log', name: 'Ladin Odunu', solid: true, transparent: false, hardness: 1.1, tool: 'axe', drop: B.LOG, category: 'dogal', faces: { top: T.SPRUCE_LOG_TOP, bottom: T.SPRUCE_LOG_TOP, side: T.SPRUCE_LOG_SIDE }, color: '#452e19' },
    [B.SPRUCE_LEAVES]: { id: B.SPRUCE_LEAVES, key: 'spruce_leaves', name: 'Ladin Yaprağı', solid: true, transparent: false, hardness: 0.25, tool: 'axe', drop: null, category: 'dogal', faces: { all: T.SPRUCE_LEAVES }, color: '#275938' },
  };

  const ITEMS = {
    stick: { id: 'stick', name: 'Çubuk', category: 'malzeme', maxStack: 64, icon: 'stick', color: '#9e7040' },
    coal: { id: 'coal', name: 'Kömür', category: 'malzeme', maxStack: 64, icon: 'coal', color: '#2b2b2b' },
    iron_ingot: { id: 'iron_ingot', name: 'Demir Külçesi', category: 'malzeme', maxStack: 64, icon: 'ingot', color: '#d9d9de' },
    gold_ingot: { id: 'gold_ingot', name: 'Altın Külçesi', category: 'malzeme', maxStack: 64, icon: 'ingot', color: '#ffd03d' },
    diamond: { id: 'diamond', name: 'Elmas', category: 'malzeme', maxStack: 64, icon: 'diamond', color: '#39e3f0' },
    netherite_scrap: { id: 'netherite_scrap', name: 'Netherite Parçası', category: 'nether', maxStack: 64, icon: 'scrap', color: '#70544e' },
    netherite_ingot: { id: 'netherite_ingot', name: 'Netherite Külçesi', category: 'nether', maxStack: 64, icon: 'ingot', color: '#4d414a' },
    wheat_item: { id: 'wheat_item', name: 'Buğday Demeti', category: 'yemek', maxStack: 64, icon: 'wheat', color: '#e5c84d' },
    gunpowder: { id: 'gunpowder', name: 'Barut', category: 'malzeme', maxStack: 64, icon: 'powder', color: '#5b5b5b' },
    bone: { id: 'bone', name: 'Kemik', category: 'malzeme', maxStack: 64, icon: 'bone', color: '#f0ece1' },
    string: { id: 'string', name: 'İp', category: 'malzeme', maxStack: 64, icon: 'string', color: '#e8e8e8' },
    ender_pearl: { id: 'ender_pearl', name: 'Ender İncisi', category: 'nether', maxStack: 16, icon: 'pearl', color: '#14b8a6', isPearl: true },
    arrow: { id: 'arrow', name: 'Ok', category: 'silah', maxStack: 64, icon: 'arrow', color: '#c4b89a' },
    flint_and_steel: { id: 'flint_and_steel', name: 'Çakmaktaşı ve Çelik', category: 'nether', maxStack: 1, icon: 'flint', color: '#cfd8dc', isLighter: true },

    apple: { id: 'apple', name: 'Elma', category: 'yemek', maxStack: 64, icon: 'apple', color: '#d92f2f', heal: 3, food: 4 },
    raw_beef: { id: 'raw_beef', name: 'Çiğ Et', category: 'yemek', maxStack: 64, icon: 'meat', color: '#cc5b5b', heal: 1, food: 2 },
    cooked_beef: { id: 'cooked_beef', name: 'Pişmiş Biftek', category: 'yemek', maxStack: 64, icon: 'meat', color: '#8f4929', heal: 6, food: 8 },
    bread: { id: 'bread', name: 'Ekmek', category: 'yemek', maxStack: 64, icon: 'bread', color: '#d49a48', heal: 4, food: 6 },
    stew: { id: 'stew', name: 'Köy Çorbası', category: 'yemek', maxStack: 16, icon: 'stew', color: '#e88a2e', heal: 7, food: 8 },
    rotten_flesh: { id: 'rotten_flesh', name: 'Çürük Et', category: 'yemek', maxStack: 64, icon: 'meat', color: '#6f8746', heal: 1, food: 2 },

    wood_axe: { id: 'wood_axe', name: 'Tahta Balta', category: 'alet', maxStack: 1, icon: 'axe', tool: 'axe', speed: 2.2, damage: 4, color: '#b48a54' },
    stone_axe: { id: 'stone_axe', name: 'Taş Balta', category: 'alet', maxStack: 1, icon: 'axe', tool: 'axe', speed: 3.4, damage: 5, color: '#8a8e94' },
    iron_axe: { id: 'iron_axe', name: 'Demir Balta', category: 'alet', maxStack: 1, icon: 'axe', tool: 'axe', speed: 4.8, damage: 7, color: '#e3e6ea' },
    diamond_axe: { id: 'diamond_axe', name: 'Elmas Balta', category: 'alet', maxStack: 1, icon: 'axe', tool: 'axe', speed: 6.5, damage: 9, color: '#3ae3f0' },
    netherite_axe: { id: 'netherite_axe', name: 'Netherite Balta', category: 'alet', maxStack: 1, icon: 'axe', tool: 'axe', speed: 9.0, damage: 11, color: '#4d414a' },

    wood_pickaxe: { id: 'wood_pickaxe', name: 'Tahta Kazma', category: 'alet', maxStack: 1, icon: 'pickaxe', tool: 'pickaxe', speed: 2.2, damage: 2, color: '#b48a54' },
    stone_pickaxe: { id: 'stone_pickaxe', name: 'Taş Kazma', category: 'alet', maxStack: 1, icon: 'pickaxe', tool: 'pickaxe', speed: 3.5, damage: 3, color: '#8a8e94' },
    iron_pickaxe: { id: 'iron_pickaxe', name: 'Demir Kazma', category: 'alet', maxStack: 1, icon: 'pickaxe', tool: 'pickaxe', speed: 5.0, damage: 4, color: '#e3e6ea' },
    diamond_pickaxe: { id: 'diamond_pickaxe', name: 'Elmas Kazma', category: 'alet', maxStack: 1, icon: 'pickaxe', tool: 'pickaxe', speed: 6.8, damage: 5, color: '#3ae3f0' },
    netherite_pickaxe: { id: 'netherite_pickaxe', name: 'Netherite Kazma', category: 'alet', maxStack: 1, icon: 'pickaxe', tool: 'pickaxe', speed: 9.5, damage: 6, color: '#4d414a' },

    wood_sword: { id: 'wood_sword', name: 'Tahta Kılıç', category: 'silah', maxStack: 1, icon: 'sword', tool: 'sword', speed: 1.5, damage: 4, color: '#b48a54' },
    stone_sword: { id: 'stone_sword', name: 'Taş Kılıç', category: 'silah', maxStack: 1, icon: 'sword', tool: 'sword', speed: 1.5, damage: 5, color: '#8a8e94' },
    iron_sword: { id: 'iron_sword', name: 'Demir Kılıç', category: 'silah', maxStack: 1, icon: 'sword', tool: 'sword', speed: 1.5, damage: 6, color: '#e3e6ea' },
    diamond_sword: { id: 'diamond_sword', name: 'Elmas Kılıç', category: 'silah', maxStack: 1, icon: 'sword', tool: 'sword', speed: 1.5, damage: 8, color: '#3ae3f0' },
    netherite_sword: { id: 'netherite_sword', name: 'Netherite Kılıç', category: 'silah', maxStack: 1, icon: 'sword', tool: 'sword', speed: 1.5, damage: 10, color: '#4d414a' },

    iron_helmet: { id: 'iron_helmet', name: 'Demir Kask', category: 'zirh', maxStack: 1, icon: 'helmet', slot: 'head', armor: 2, color: '#dfe3e8' },
    iron_chestplate: { id: 'iron_chestplate', name: 'Demir Göğüslük', category: 'zirh', maxStack: 1, icon: 'chestplate', slot: 'chest', armor: 4, color: '#dfe3e8' },
    iron_leggings: { id: 'iron_leggings', name: 'Demir Pantolon', category: 'zirh', maxStack: 1, icon: 'leggings', slot: 'legs', armor: 3, color: '#dfe3e8' },
    iron_boots: { id: 'iron_boots', name: 'Demir Bot', category: 'zirh', maxStack: 1, icon: 'boots', slot: 'feet', armor: 1, color: '#dfe3e8' },

    diamond_helmet: { id: 'diamond_helmet', name: 'Elmas Kask', category: 'zirh', maxStack: 1, icon: 'helmet', slot: 'head', armor: 3, color: '#3ce4f0' },
    diamond_chestplate: { id: 'diamond_chestplate', name: 'Elmas Göğüslük', category: 'zirh', maxStack: 1, icon: 'chestplate', slot: 'chest', armor: 6, color: '#3ce4f0' },
    diamond_leggings: { id: 'diamond_leggings', name: 'Elmas Pantolon', category: 'zirh', maxStack: 1, icon: 'leggings', slot: 'legs', armor: 4, color: '#3ce4f0' },
    diamond_boots: { id: 'diamond_boots', name: 'Elmas Bot', category: 'zirh', maxStack: 1, icon: 'boots', slot: 'feet', armor: 2, color: '#3ce4f0' },

    netherite_helmet: { id: 'netherite_helmet', name: 'Netherite Kask', category: 'zirh', maxStack: 1, icon: 'helmet', slot: 'head', armor: 4, color: '#4d414a' },
    netherite_chestplate: { id: 'netherite_chestplate', name: 'Netherite Göğüslük', category: 'zirh', maxStack: 1, icon: 'chestplate', slot: 'chest', armor: 8, color: '#4d414a' },
    netherite_leggings: { id: 'netherite_leggings', name: 'Netherite Pantolon', category: 'zirh', maxStack: 1, icon: 'leggings', slot: 'legs', armor: 5, color: '#4d414a' },
    netherite_boots: { id: 'netherite_boots', name: 'Netherite Bot', category: 'zirh', maxStack: 1, icon: 'boots', slot: 'feet', armor: 3, color: '#4d414a' },
  };

  function blockItemId(blockId) { return 'b:' + blockId; }
  function isBlockItem(itemId) { return typeof itemId === 'string' && itemId.startsWith('b:'); }
  function getBlockIdFromItem(itemId) { return isBlockItem(itemId) ? parseInt(itemId.slice(2), 10) : null; }

  function getDef(itemId) {
    if (!itemId) return null;
    if (isBlockItem(itemId)) {
      const b = BLOCK_DEFS[getBlockIdFromItem(itemId)];
      if (!b || b.id === B.AIR) return null;
      return { id: itemId, blockId: b.id, name: b.name, category: b.category || 'yapi', maxStack: 64, color: b.color || '#aaa', isBlock: true, interact: b.interact || null };
    }
    return ITEMS[itemId] || null;
  }

  function getName(itemId) { const d = getDef(itemId); return d ? d.name : ''; }
  function isSolid(blockId) { const d = BLOCK_DEFS[blockId]; return !!(d && d.solid); }
  function isTransparent(blockId) { if (blockId === B.AIR) return true; const d = BLOCK_DEFS[blockId]; return !!(d && d.transparent); }

  function getFaceTile(blockId, face) {
    const d = BLOCK_DEFS[blockId];
    if (!d || !d.faces) return 0;
    if (d.faces.all !== undefined) return d.faces.all;
    if (face === 'top') return d.faces.top ?? d.faces.side ?? 0;
    if (face === 'bottom') return d.faces.bottom ?? d.faces.side ?? 0;
    if (face === 'front') return d.faces.front ?? d.faces.side ?? 0;
    return d.faces.side ?? 0;
  }

  function getCreativeCatalog() {
    const list = [];
    for (const key of Object.keys(BLOCK_DEFS)) {
      const b = BLOCK_DEFS[key];
      if (b.id === B.AIR || b.id === B.PORTAL || b.id === B.DOOR_OPEN) continue;
      list.push(blockItemId(b.id));
    }
    list.push(blockItemId(B.PORTAL));
    for (const key of Object.keys(ITEMS)) list.push(key);
    return list;
  }

  MC.B = B; MC.T = T; MC.BLOCK_DEFS = BLOCK_DEFS; MC.ITEMS = ITEMS;
  MC.blockItemId = blockItemId; MC.isBlockItem = isBlockItem; MC.getBlockIdFromItem = getBlockIdFromItem;
  MC.getDef = getDef; MC.getName = getName; MC.isSolid = isSolid; MC.isTransparent = isTransparent;
  MC.getFaceTile = getFaceTile; MC.getCreativeCatalog = getCreativeCatalog;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { B, T, BLOCK_DEFS, ITEMS, blockItemId, isBlockItem, getBlockIdFromItem, getDef, getName, isSolid, isTransparent, getFaceTile, getCreativeCatalog };
  }
})(typeof window !== 'undefined' ? window : globalThis);

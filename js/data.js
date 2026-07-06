/* ==========================================================
   星语谷物语 · 游戏数据库
   全局对象 D：作物 / 物品 / 鱼类 / NPC / 商店 / 成就
   ========================================================== */
const D = {};

D.TILE = 64;
D.SEASONS = ['spring', 'summer', 'fall', 'winter'];
D.SEASON_CN = { spring: '春', summer: '夏', fall: '秋', winter: '冬' };
D.SEASON_DAYS = 28;
D.WEATHER_CN = { sunny: '晴', rain: '雨', storm: '雷雨', snow: '雪' };
D.WEATHER_ICO = { sunny: '🌤', rain: '🌧', storm: '⛈', snow: '❄️' };

/* ----------------------------------------------------------
   作物  stages: 每个生长阶段所需天数; regrow: 收获后再生天数(0=一次性)
   archetype: root(根茎)/bush(灌木浆果)/vine(藤架)/gourd(地面瓜果)/flower(花)/tall(高株)
---------------------------------------------------------- */
D.CROPS = {
  turnip:     { name: '芜菁',   seasons: ['spring'], stages: [1, 1, 1, 1],  regrow: 0, sell: 38,  seedPrice: 20,  energy: 15, archetype: 'root',   colors: { fruit: '#F3EFFB', accent: '#B48FD9', leaf: '#7DBB57' } },
  potato:     { name: '土豆',   seasons: ['spring'], stages: [1, 2, 1, 2],  regrow: 0, sell: 85,  seedPrice: 50,  energy: 20, archetype: 'root',   colors: { fruit: '#D8B26E', accent: '#C09A50', leaf: '#6DA84E' } },
  strawberry: { name: '草莓',   seasons: ['spring'], stages: [2, 2, 2, 2],  regrow: 4, sell: 95,  seedPrice: 100, energy: 18, archetype: 'bush',   colors: { fruit: '#EF5A6F', accent: '#FCE6EA', leaf: '#5FA348' } },
  tulip:      { name: '郁金香', seasons: ['spring'], stages: [1, 1, 2, 1],  regrow: 0, sell: 50,  seedPrice: 30,  energy: 0,  archetype: 'flower', colors: { fruit: '#F49BC4', accent: '#E86FA6', leaf: '#77B45C' }, flower: true },
  tomato:     { name: '番茄',   seasons: ['summer'], stages: [2, 2, 2, 1],  regrow: 4, sell: 75,  seedPrice: 60,  energy: 18, archetype: 'vine',   colors: { fruit: '#E8503A', accent: '#F3846F', leaf: '#5E9E45' } },
  melon:      { name: '西瓜',   seasons: ['summer'], stages: [2, 3, 2, 2],  regrow: 0, sell: 165, seedPrice: 80,  energy: 30, archetype: 'gourd',  colors: { fruit: '#4E9E52', accent: '#2E6F38', leaf: '#6FAF52' } },
  blueberry:  { name: '蓝莓',   seasons: ['summer'], stages: [3, 3, 2, 2],  regrow: 4, sell: 65,  seedPrice: 120, energy: 12, archetype: 'bush',   colors: { fruit: '#5C6FC4', accent: '#8CA0E8', leaf: '#4E8E45' }, qty: 2 },
  sunflower:  { name: '向日葵', seasons: ['summer', 'fall'], stages: [2, 2, 2], regrow: 0, sell: 75, seedPrice: 50, energy: 0, archetype: 'tall',  colors: { fruit: '#F4C430', accent: '#8A5A28', leaf: '#6FA34D' }, flower: true },
  pumpkin:    { name: '南瓜',   seasons: ['fall'],   stages: [2, 3, 3, 2],  regrow: 0, sell: 260, seedPrice: 100, energy: 25, archetype: 'gourd',  colors: { fruit: '#E8913A', accent: '#C46F1E', leaf: '#5E9145' } },
  eggplant:   { name: '茄子',   seasons: ['fall'],   stages: [2, 2, 1, 1],  regrow: 5, sell: 72,  seedPrice: 40,  energy: 15, archetype: 'vine',   colors: { fruit: '#7A4FA8', accent: '#9B72C8', leaf: '#5E9E52' } },
  cosmos:     { name: '波斯菊', seasons: ['fall'],   stages: [2, 2, 1],     regrow: 0, sell: 62,  seedPrice: 40,  energy: 0,  archetype: 'flower', colors: { fruit: '#EE85B5', accent: '#F7B9D6', leaf: '#7FA85A' }, flower: true },
  snowdrop:   { name: '雪水仙', seasons: ['winter'], stages: [3, 3, 3, 3],  regrow: 0, sell: 310, seedPrice: 150, energy: 0,  archetype: 'flower', colors: { fruit: '#EFF4FF', accent: '#AFC8F0', leaf: '#8BA8C4' }, flower: true },
};

/* ----------------------------------------------------------
   采集物（按季节每日刷新）
---------------------------------------------------------- */
D.FORAGE = {
  spring: [
    { id: 'dandelion',  name: '蒲公英',   sell: 30, energy: 12 },
    { id: 'wildberry',  name: '野草莓',   sell: 45, energy: 15 },
  ],
  summer: [
    { id: 'sweetberry', name: '甜浆果',   sell: 50, energy: 18 },
    { id: 'mint',       name: '野薄荷',   sell: 35, energy: 10 },
  ],
  fall: [
    { id: 'mushroom',   name: '野蘑菇',   sell: 60, energy: 20 },
    { id: 'chestnut',   name: '甜栗子',   sell: 45, energy: 15 },
  ],
  winter: [
    { id: 'edelweiss',  name: '雪绒花',   sell: 65, energy: 0, flower: true },
    { id: 'winterroot', name: '冬根',     sell: 40, energy: 15 },
  ],
};

/* ----------------------------------------------------------
   鱼  zone: pond/river/*   time: day/night/*   w: 权重
---------------------------------------------------------- */
D.FISH = [
  { id: 'fish_carp',    name: '鲫鱼',     seasons: ['*'],               zone: '*',     time: '*',     sell: 35,  diff: 1.0, w: 30 },
  { id: 'fish_crawdad', name: '小龙虾',   seasons: ['spring', 'summer'], zone: 'pond', time: '*',     sell: 55,  diff: 1.1, w: 20 },
  { id: 'fish_sakura',  name: '樱花鳟',   seasons: ['spring'],          zone: '*',     time: 'day',   sell: 70,  diff: 1.5, w: 16 },
  { id: 'fish_sunperch',name: '阳光鲈鱼', seasons: ['summer'],          zone: '*',     time: 'day',   sell: 85,  diff: 1.6, w: 15 },
  { id: 'fish_mooneel', name: '月光鳗',   seasons: ['summer'],          zone: 'river', time: 'night', sell: 130, diff: 2.2, w: 9 },
  { id: 'fish_leafsal', name: '落叶鲑',   seasons: ['fall'],            zone: 'river', time: '*',     sell: 95,  diff: 1.7, w: 14 },
  { id: 'fish_goldkoi', name: '金桂锦鲤', seasons: ['fall'],            zone: 'pond',  time: '*',     sell: 150, diff: 2.3, w: 8 },
  { id: 'fish_snowcod', name: '雪鳕',     seasons: ['winter'],          zone: '*',     time: '*',     sell: 90,  diff: 1.6, w: 15 },
  { id: 'fish_aurora',  name: '极光鱼',   seasons: ['winter'],          zone: 'river', time: 'night', sell: 180, diff: 2.5, w: 7 },
  { id: 'fish_star',    name: '星之鱼',   seasons: ['*'],               zone: '*',     time: 'night', sell: 250, diff: 3.0, w: 2, rare: true },
  /* 海洋鱼（东部大海 / 栈桥） */
  { id: 'fish_sardine', name: '沙丁鱼',   seasons: ['*'],               zone: 'ocean', time: '*',     sell: 40,  diff: 1.0, w: 26 },
  { id: 'fish_flounder',name: '比目鱼',   seasons: ['*'],               zone: 'ocean', time: '*',     sell: 85,  diff: 1.5, w: 14 },
  { id: 'fish_seabream',name: '红鲷鱼',   seasons: ['*'],               zone: 'ocean', time: 'day',   sell: 110, diff: 1.8, w: 12 },
  { id: 'fish_lantern', name: '灯笼鱼',   seasons: ['*'],               zone: 'ocean', time: 'night', sell: 140, diff: 2.2, w: 8 },
];

/* ----------------------------------------------------------
   区域采集物（不分季节，每日在对应场景刷新）
---------------------------------------------------------- */
D.ZONE_FORAGE = {
  beach:  [
    { id: 'sakurashell', name: '樱贝',     sell: 55,  energy: 0 },
    { id: 'starfishy',   name: '小海星',   sell: 60,  energy: 0 },
    { id: 'seaglass',    name: '海玻璃',   sell: 75,  energy: 0 },
  ],
  forest: [
    { id: 'pinecone',    name: '松果',     sell: 35,  energy: 8 },
    { id: 'moonshroom',  name: '月光蘑菇', sell: 80,  energy: 25 },
  ],
  hill:   [
    { id: 'stardust',    name: '星尘花',   sell: 120, energy: 0, flower: true },
  ],
};

/* ----------------------------------------------------------
   野生动物（靠近观察即可收录图鉴）
---------------------------------------------------------- */
D.ANIMALS = [
  { id: 'rabbit',   name: '小白兔', ico: '🐰' },
  { id: 'bird',     name: '三色雀', ico: '🐦' },
  { id: 'deer',     name: '小鹿',   ico: '🦌' },
  { id: 'seagull',  name: '海鸥',   ico: '🕊' },
  { id: 'frog',     name: '青蛙',   ico: '🐸' },
  { id: 'squirrel', name: '松鼠',   ico: '🐿' },
];

/* ----------------------------------------------------------
   魔物（星陨遗迹 & 瘴气之夜）
   drops: [物品id, 最少, 最多, 概率]
---------------------------------------------------------- */
D.MONSTERS = {
  slime:    { name: '史莱姆',       hp: 12, speed: 42, dmg: 5,  drops: [['slimegel', 1, 2, 1], ['magicgem', 1, 1, 0.25]] },
  bat:      { name: '洞窟蝙蝠',     hp: 8,  speed: 80, dmg: 4,  drops: [['batwing', 1, 1, 0.9], ['magicgem', 1, 1, 0.15]] },
  imp:      { name: '小恶魔',       hp: 22, speed: 56, dmg: 8,  minFloor: 4, drops: [['imphorn', 1, 1, 0.85], ['magicgem', 1, 2, 0.35]] },
  bigslime: { name: '古代大史莱姆', hp: 64, speed: 32, dmg: 10, boss: true, drops: [['slimegel', 2, 4, 1], ['magicgem', 2, 3, 1], ['crystal', 1, 1, 0.5]] },
};
D.DUNGEON = {
  name: '星陨遗迹',
  W: 16, H: 10,
  monstersOn: f => Math.min(7, 3 + Math.floor(f / 3)),
  bossEvery: 5,
};
D.SWORD_DMG = { tool_sword_wood: 6, tool_sword_iron: 13 };
D.FIREBOLT = { dmg: 11, cost: 8, speed: 330 };

/* ----------------------------------------------------------
   世界之书（Lore · 异世界观，逐步解锁）
---------------------------------------------------------- */
D.LORE = [
  { id: 'estella',   title: '艾斯特拉大陆',   hint: '来到星语谷',
    text: '人们把这片大陆称作「艾斯特拉」——星辰坠落之地。人族的王国、精灵的森都、矮人的山城与龙裔的火峡在漫长的岁月里彼此结盟又彼此提防。而在大陆的最北端，灰烬之环的彼侧，是无人归来的魔王领。' },
  { id: 'barrier',   title: '星语谷的结界',   hint: '在星之祠许愿',
    text: '星语谷之所以四季如诗，是因为古老的星之结界仍在呼吸。祠中供奉的并非神明，而是一枚坠星的碎片。每一个真诚的愿望，都是给结界续上的一根丝线——这也是爷爷留在信末没有写完的那句话。' },
  { id: 'ruins',     title: '星陨遗迹',       hint: '踏入采石场北侧的遗迹之门',
    text: '采石场深处的石门，通向一段被掩埋的旧文明。矮人的先祖曾在此开凿「星髓」，直到某一天矿道尽头传来低语，他们便封门离去。如今结界松动，门缝里渗出瘴气，也渗出闪着微光的魔晶石。' },
  { id: 'miasma',    title: '瘴气与魔族',     hint: '经历一次瘴气之夜',
    text: '魔族并非生来邪恶——古书上说，他们是被瘴气改写的生灵。瘴气自北方漫来，浓重之夜便有魔物越过结界的薄弱处。别怕，它们畏惧星光、铁刃，以及一颗不肯退让的心。' },
  { id: 'elves',     title: '精灵的流亡',     hint: '和菈菈熟络起来',
    text: '十二年前，精灵森都「翠冠」一夜易主。旧王庭的忠臣们流散四方，有人隐姓埋名，有人以行商为掩护传递消息。菈菈的货车上除了药水和剑，还藏着写满暗语的叶笺——她在等一个回森都的时机。' },
  { id: 'races',     title: '诸族的棋局',     hint: '菈菈的信任（好感 2♥）',
    text: '「魔族入侵是真的，但借魔族之名做买卖的，人、精灵、矮人都有。」菈菈拨弄着灯芯轻声说。王国想借讨伐令收拢兵权，山城想抬高铁价，森都的新贵想让旧党回不了家。棋盘很大，星语谷只是边角——所以它才安全，也才重要。' },
  { id: 'demonlord', title: '魔王领的传闻',   hint: '抵达遗迹第 10 层',
    text: '没有人见过如今的魔王。有人说王座早已空了百年，瘴气不过是无主的哀嚎；也有人说，魔王只是把国土向下挖去——挖向所有遗迹的最深处。你在第十层听到的那声极轻的心跳，最好别告诉任何人。' },
  { id: 'sword',     title: '剑之祝福',       hint: '得到一把像样的剑',
    text: '在艾斯特拉，剑不只是武器。锻剑师会在剑脊里封入一句祝词，出鞘时低声念它，剑刃会记住主人的心跳。菈菈卖你的那把剑里封着什么？她眨眨眼：「秘密。等你用它护住重要的东西，自然会听见。」' },
];

/* ----------------------------------------------------------
   物品总表（背包里出现的一切）
   type: tool/seed/crop/forage/fish/mineral/food/gift/placeable/potion
---------------------------------------------------------- */
D.ITEMS = {
  /* 工具 */
  tool_hoe:     { name: '锄头',   type: 'tool', desc: '开垦土地', icon: 'hoe' },
  tool_can:     { name: '洒水壶', type: 'tool', desc: '浇灌作物 · 在水边补水', icon: 'can' },
  tool_axe:     { name: '斧头',   type: 'tool', desc: '砍伐树木', icon: 'axe' },
  tool_pick:    { name: '十字镐', type: 'tool', desc: '敲碎矿石', icon: 'pick' },
  tool_scythe:  { name: '镰刀',   type: 'tool', desc: '割除杂草和枯萎作物', icon: 'scythe' },
  tool_rod:     { name: '鱼竿',   type: 'tool', desc: '面向水面抛竿钓鱼', icon: 'rod' },
  tool_sword_wood: { name: '木剑', type: 'tool', desc: '冒险的第一步 · 攻击 6', icon: 'sword_wood' },
  tool_sword_iron: { name: '铁剑', type: 'tool', desc: '锻剑师的祝福 · 攻击 13', icon: 'sword_iron' },
  /* 魔物素材 & 冒险用品 */
  slimegel: { name: '史莱姆凝胶', type: 'mineral', sell: 25,  icon: 'slimegel' },
  batwing:  { name: '蝙蝠之翼',   type: 'mineral', sell: 35,  icon: 'batwing' },
  imphorn:  { name: '小恶魔之角', type: 'mineral', sell: 80,  icon: 'imphorn' },
  magicgem: { name: '魔晶石',     type: 'mineral', sell: 90,  icon: 'magicgem' },
  potion:   { name: '治愈药水',   type: 'potion', price: 150, sell: 75, heal: 30, icon: 'potion', desc: '按 F 饮用，恢复 30 生命' },
  /* 矿物 & 素材 */
  wood:    { name: '木材',     type: 'mineral', sell: 8,   icon: 'wood' },
  stone:   { name: '石头',     type: 'mineral', sell: 5,   icon: 'stone' },
  fiber:   { name: '纤维',     type: 'mineral', sell: 3,   icon: 'fiber' },
  copper:  { name: '铜矿石',   type: 'mineral', sell: 38,  icon: 'copper' },
  silver:  { name: '银矿石',   type: 'mineral', sell: 70,  icon: 'silver' },
  gold:    { name: '金矿石',   type: 'mineral', sell: 120, icon: 'gold' },
  crystal: { name: '星辉水晶', type: 'mineral', sell: 220, icon: 'crystal' },
  /* 食物 & 礼物 */
  riceball:  { name: '饭团',     type: 'food', price: 80,  sell: 40,  energy: 45, icon: 'riceball', desc: '软软糯糯，恢复 45 体力' },
  honeycake: { name: '蜂蜜蛋糕', type: 'food', price: 200, sell: 100, energy: 80, icon: 'honeycake', desc: '恢复 80 体力 · 大家都爱的礼物' },
  hairpin:   { name: '星星发卡', type: 'gift', price: 400, sell: 200, icon: 'hairpin', desc: '每个女孩都梦想的发饰' },
  /* 放置物 */
  sprinkler: { name: '洒水器', type: 'placeable', price: 600, sell: 300, icon: 'sprinkler', desc: '放在耕地上，每天清晨浇灌四周' },
};
/* 种子 / 作物 / 采集物 / 鱼 自动注册进物品总表 */
for (const [cid, c] of Object.entries(D.CROPS)) {
  D.ITEMS['seed_' + cid] = { name: c.name + '种子', type: 'seed', crop: cid, price: c.seedPrice, sell: Math.floor(c.seedPrice / 2), icon: 'seed_' + cid, desc: `${c.seasons.map(s => D.SEASON_CN[s]).join('·')}季 · ${c.stages.reduce((a, b) => a + b, 0)}天成熟` + (c.regrow ? ` · 可再生` : '') };
  D.ITEMS['crop_' + cid] = { name: c.name, type: 'crop', crop: cid, sell: c.sell, energy: c.energy, icon: 'crop_' + cid, flower: !!c.flower };
}
for (const list of Object.values(D.FORAGE)) for (const f of list)
  D.ITEMS[f.id] = { name: f.name, type: 'forage', sell: f.sell, energy: f.energy || 0, icon: f.id, flower: !!f.flower };
for (const list of Object.values(D.ZONE_FORAGE)) for (const f of list)
  D.ITEMS[f.id] = { name: f.name, type: 'forage', sell: f.sell, energy: f.energy || 0, icon: f.id, flower: !!f.flower };
for (const f of D.FISH)
  D.ITEMS[f.id] = { name: f.name, type: 'fish', sell: f.sell, icon: 'fish', fish: f };

D.item = id => D.ITEMS[id];

/* ----------------------------------------------------------
   商店（小铃杂货店）
---------------------------------------------------------- */
D.SHOP = [
  { id: 'seed_turnip' }, { id: 'seed_potato' }, { id: 'seed_strawberry' }, { id: 'seed_tulip' },
  { id: 'seed_tomato' }, { id: 'seed_melon' }, { id: 'seed_blueberry' }, { id: 'seed_sunflower' },
  { id: 'seed_pumpkin' }, { id: 'seed_eggplant' }, { id: 'seed_cosmos' }, { id: 'seed_snowdrop' },
  { id: 'riceball' }, { id: 'honeycake' }, { id: 'hairpin' }, { id: 'sprinkler' },
  { special: 'rod',     name: '鱼竿',       price: 300,  icon: 'rod',   desc: '雪乃同款！可以去钓鱼了' },
  { special: 'canUp',   name: '青瓷洒水壶', price: 1200, icon: 'can',   desc: '容量 40 → 80' },
  { special: 'houseUp', name: '小屋焕新',   price: 2500, icon: 'house', desc: '粉刷小屋 · 体力上限 +20' },
];

/* ----------------------------------------------------------
   菈菈的行商货单（森林营地）
---------------------------------------------------------- */
D.LALA_SHOP = [
  { id: 'tool_sword_wood', price: 300,  once: true },
  { id: 'tool_sword_iron', price: 1800, once: true },
  { id: 'potion' },
  { special: 'firebolt', name: '星火之书', price: 800, icon: 'spellbook', desc: '学会星火术：按 V 释放魔法飞弹' },
];

/* ----------------------------------------------------------
   NPC
---------------------------------------------------------- */
D.NPCS = {
  lala: {
    name: '菈菈', role: '精灵行商',
    chibi: { hair: '#BFE3D0', hairStyle: 'long', dress: '#4E7E5A', accent: '#E8D8A8', eye: '#C8963C', elf: true },
    home: { x: 22, y: 46 },
    schedule: [
      { from: 9, to: 20, rect: [19, 45, 6, 2], label: '在森林营地' },
    ],
    loved: ['magicgem', 'stardust', 'crystal', 'hairpin'],
    liked: t => t.type === 'mineral' || !!t.flower,
    disliked: ['fish_carp', 'fish_crawdad', 'slimegel'],
    dialog: {
      daily: [
        '欢迎光临流浪商队「叶之影」。今天想要剑，还是故事？',
        '瘴气最近浓了些……夜里出门的话，腰间别忘了带铁器。',
        '人族的税官、矮人的账本、精灵的誓言——三样都碰过之后，我选择相信货真价实。',
        '这盏灯芯是森都的萤石，离家越远，它就越亮。奇怪吧？',
        '星语谷的风里没有刀光的味道。我喜欢在这里歇脚。',
        '你身上有土地的气息。在艾斯特拉，这比任何徽章都可靠。',
      ],
      rain: ['雨天赶路的都是傻瓜和信使。我两样都当过。', '听，雨点落在篷布上——像不像森都的叶琴？'],
      winter: ['精灵不怕冷，但精灵的货车怕。给它也许个愿吧。', '雪落下来的时候，连瘴气都会安静一会儿。'],
      heart4: ['告诉你一个进货价的秘密……不，比那更值钱的：北边的商路，最近在查「叶笺」。', '如果有一天我突然收摊离开，别找我。……但我会给你留一把好剑。'],
      heart8: ['我的名字其实不止「菈菈」两个字。剩下的部分，等回到森都那天，讲给你听。', '你护住了这片谷子。以精灵旧王庭之名——这句谢谢，分量很重哦。'],
      gift_loved: '……！这个光泽，是星髓级的！你知道它在森都能换一座桥吗？收下了，作为挚友的信物。',
      gift_liked: '眼光不错嘛。加入我的商队考虑一下？玩笑，半个玩笑。',
      gift_neutral: '谢谢。旅人不拒绝任何心意。',
      gift_disliked: '呃……精灵对这个，实在提不起食欲。（她礼貌地收进了货车最底层）',
    },
  },
  suzu: {
    name: '小铃', role: '杂货店店主',
    chibi: { hair: '#E8965A', hairStyle: 'bob', dress: '#8FCBB4', accent: '#FFF6E8' },
    home: { x: 42, y: 11 },
    schedule: [
      { from: 8.5, to: 17, rect: [40, 11, 7, 3], label: '在店门口' },
      { from: 17, to: 20, rect: [44, 13, 6, 5], label: '在广场散步' },
    ],
    loved: ['honeycake', 'hairpin', 'crop_melon', 'crop_pumpkin'],
    liked: t => t.type === 'crop' || t.type === 'food',
    disliked: ['stone', 'fiber', 'fish_carp'],
    dialog: {
      daily: [
        '欢迎光临～今天想买点什么种子呀？',
        '进货的马车又晚到了……乡下就是这点不方便，嘿嘿。',
        '你的农场最近很热闹呢，我在店里都能听到浇水的声音。',
        '偷偷告诉你，蜂蜜蛋糕是我按奶奶的方子烤的哦。',
        '记账好难呀……欸，你会心算吗？',
      ],
      rain: ['下雨天客人就少啦，正好陪你聊聊天～', '雨天记得别忘了收衣服……啊，是我忘了！'],
      winter: ['冬天店里生意清淡，但暖炉边打盹很幸福……', '雪水仙的种子进货了哦，冬天也能种花呢。'],
      heart4: ['最近的账本都是笑着记完的，因为总想到你会来。', '下次进货，我给你留最新鲜的种子，说好了哦。'],
      heart8: ['其实我一直在想，要是每天都能和你一起看店就好了……', '你来的日子，铃铛响的声音都格外好听。'],
      gift_loved: '欸？！这个送给我吗？！是我最喜欢的！谢谢你！',
      gift_liked: '哇，谢谢你～我会好好珍惜的！',
      gift_neutral: '谢谢你的心意～',
      gift_disliked: '啊……谢、谢谢？（她的笑容有点僵硬）',
    },
  },
  karin: {
    name: '花梨', role: '花匠少女',
    chibi: { hair: '#F5A8C8', hairStyle: 'twintail', dress: '#FDF3F6', accent: '#F09CB8' },
    home: { x: 49, y: 11 },
    schedule: [
      { from: 8, to: 18, rect: [47, 9, 6, 5], label: '在花摊旁' },
      { from: 18, to: 20, rect: [44, 14, 7, 4], label: '在广场看花' },
    ],
    loved: ['crop_tulip', 'crop_sunflower', 'crop_cosmos', 'crop_snowdrop', 'edelweiss', 'stardust', 'hairpin'],
    liked: t => !!t.flower || t.type === 'forage',
    disliked: ['fish_carp', 'fish_crawdad', 'stone'],
    dialog: {
      daily: [
        '风里有花开的声音……你听到了吗？',
        '每朵花都有自己的名字哦，我全都记得。',
        '你指尖有泥土的味道，是认真生活的味道呢。',
        '如果有一天我变成一朵花，希望是开在你田边的那朵。',
        '郁金香在悄悄跟我说，它想被你种在向阳的地方。',
      ],
      rain: ['雨水是天空给花儿的信……我们躲在屋檐下偷看好啦。', '花瓣上滚动的雨珠，像不像小小的星星？'],
      winter: ['雪下面，种子们都在做春天的梦。', '雪绒花是冬天唯一的温柔，送你一朵的话……会太害羞啦。'],
      heart4: ['我给新开的那株波斯菊取了名字，用的是……你的名字。', '和你说话的时候，连风都变得软软的。'],
      heart8: ['其实花语我最喜欢的一句是——"遇见你，是我全部的花期"。', '以后每个春天，我都想第一个带你去看花开。'],
      gift_loved: '这、这是花……你怎么知道我的心事！我会把它压进最珍贵的那本书里。',
      gift_liked: '谢谢……它在你手里的时候，就已经很好看了。',
      gift_neutral: '谢谢你，心意我收下啦。',
      gift_disliked: '呜……它、它对花粉过敏啦……（她小声嘀咕）',
    },
  },
  yukino: {
    name: '雪乃', role: '钓鱼少女',
    chibi: { hair: '#BCD3E8', hairStyle: 'long', dress: '#3E5C8A', accent: '#FFFFFF' },
    home: { x: 30, y: 32 },
    schedule: [
      { from: 8, to: 19, rect: [27, 30, 8, 3], label: '在码头钓鱼' },
    ],
    loved: ['fish_mooneel', 'fish_goldkoi', 'fish_aurora', 'fish_star', 'fish_lantern', 'seaglass', 'hairpin'],
    liked: t => t.type === 'fish',
    disliked: ['copper', 'stone', 'fiber'],
    dialog: {
      daily: [
        '……嘘。鱼儿在听我们说话。',
        '浮标沉下去的那一秒，世界是安静的。',
        '今天的河水，是和你眼睛一样的颜色。',
        '钓鱼不是等鱼，是等自己静下来。……你要坐在我旁边等吗？',
        '风向变了。……嗯，只是想跟你说句话而已。',
      ],
      rain: ['雨点落在水面上，鱼会以为是饵。……人也一样，会被温柔骗到。', '别打伞了，屋檐下站得下两个人。'],
      winter: ['冰面下的鱼，游得比夏天慢，但一直在游。', '极光鱼只在最冷的夜里出现……要一起等吗？'],
      heart4: ['你走路的脚步声，我隔着水面就能认出来。', '……今天钓到的最大的一条，想分你一半。'],
      heart8: ['我不太会说话。但如果沉默也能传达心意，我已经说了很多很多了。', '以后的每个黄昏，码头上都会留一个位置给你。'],
      gift_loved: '……！这条鱼，是我一直想钓到的那条。你比我先钓到了——连同别的什么，一起。',
      gift_liked: '嗯……谢谢。鱼很新鲜，心意也是。',
      gift_neutral: '……谢谢。',
      gift_disliked: '……这个，会吓跑鱼的。（她把它轻轻放到了一边）',
    },
  },
  mahiru: {
    name: '真昼', role: '矿山少女',
    chibi: { hair: '#F2CB68', hairStyle: 'ponytail', dress: '#C98A5A', accent: '#FBE9A8' },
    home: { x: 10, y: 8 },
    schedule: [
      { from: 8, to: 18, rect: [5, 4, 10, 6], label: '在采石场' },
      { from: 18, to: 20, rect: [44, 13, 6, 5], label: '在广场休息' },
    ],
    loved: ['gold', 'crystal', 'hairpin', 'honeycake'],
    liked: t => t.type === 'mineral' || t.type === 'food',
    disliked: ['crop_tulip', 'crop_cosmos', 'dandelion'],
    dialog: {
      daily: [
        '嘿！今天也是干劲满满的一天！石头们都在等我～',
        '你猜这块石头里有什么？我猜是宝石！……好吧上次也这么猜的。',
        '手臂酸酸的，但是敲开矿石那一下，超——痛快！',
        '肚子饿了……有没有闻到饭团的味道？没有吗？幻觉吗！',
        '星辉水晶哦，传说是星星落进山里变成的。浪漫吧！',
      ],
      rain: ['下雨天矿坑会滑，所以今天休假！陪我聊天吧聊天吧！', '轰隆隆的雷声，比我敲石头的声音还响耶。'],
      winter: ['冬天的矿石摸起来冰冰的，像汽水味的冰棒！', '挖矿取暖，科学有效！你要试试吗？'],
      heart4: ['给你看！今天挖到最亮的一块，第一个想到的就是给你看！', '有你在旁边，一镐头下去都更有劲了！'],
      heart8: ['我决定了！以后挖到的第一块星辉水晶，都归你！', '喂……如果我说，比起宝石更想每天见到你，你会笑我吗？'],
      gift_loved: '哇啊啊！！它在发光！你也在发光！今天是什么好日子！',
      gift_liked: '嘿嘿，谢啦！干活更有劲了！',
      gift_neutral: '哦哦，谢谢～',
      gift_disliked: '呃……这个当抛光布用可以吗？开玩笑的开玩笑的！',
    },
  },
};

/* 好感度 */
D.HEART_PTS = 250;         // 每颗心
D.MAX_HEARTS = 10;
D.PTS = { talk: 20, gift_loved: 160, gift_liked: 80, gift_neutral: 45, gift_disliked: -30 };

/* ----------------------------------------------------------
   成就
---------------------------------------------------------- */
D.ACHIEVEMENTS = [
  { id: 'money1',   ico: '🪙', name: '第一桶金',   desc: '累计赚取 1,000 金',        check: s => s.earned >= 1000 },
  { id: 'money2',   ico: '👛', name: '小富婆',     desc: '累计赚取 10,000 金',       check: s => s.earned >= 10000 },
  { id: 'money3',   ico: '🏰', name: '谷中首富',   desc: '累计赚取 50,000 金',       check: s => s.earned >= 50000 },
  { id: 'crops1',   ico: '🌱', name: '绿手指',     desc: '收获 50 个作物',           check: s => s.cropsHarvested >= 50 },
  { id: 'crops2',   ico: '🌾', name: '大丰收',     desc: '收获 200 个作物',          check: s => s.cropsHarvested >= 200 },
  { id: 'fish1',    ico: '🎣', name: '钓鱼新手',   desc: '钓上 10 条鱼',             check: s => s.fishCaught >= 10 },
  { id: 'fish2',    ico: '🐟', name: '钓鱼达人',   desc: '钓上 50 条鱼',             check: s => s.fishCaught >= 50 },
  { id: 'starfish', ico: '🌠', name: '星之鱼！',   desc: '钓到传说中的星之鱼',       check: s => s.caughtStar },
  { id: 'mine1',    ico: '⛏️', name: '敲敲打打',   desc: '敲碎 50 块矿石',           check: s => s.rocksBroken >= 50 },
  { id: 'heart5',   ico: '💗', name: '心动的信号', desc: '与任意一人达到 5 颗心',    check: s => s.bestHearts >= 5 },
  { id: 'heart10',  ico: '💞', name: '挚友',       desc: '与任意一人达到 10 颗心',   check: s => s.bestHearts >= 10 },
  { id: 'heartAll', ico: '🌸', name: '万人迷',     desc: '与所有人达到 5 颗心',      check: s => s.allHearts5 },
  { id: 'dex',      ico: '📖', name: '田野图鉴',   desc: '出售过所有 12 种作物',     check: s => s.shippedCrops >= 12 },
  { id: 'cat',      ico: '🐱', name: '汤圆的朋友', desc: '抚摸小猫汤圆 7 次',        check: s => s.petCount >= 7 },
  { id: 'year2',    ico: '🎊', name: '四季轮转',   desc: '迎来第二年的春天',         check: s => s.year >= 2 },
  { id: 'floor5',   ico: '🗡️', name: '遗迹探索者', desc: '抵达星陨遗迹第 5 层',      check: s => s.maxFloor >= 5 },
  { id: 'floor10',  ico: '🏛️', name: '深渊的回响', desc: '抵达星陨遗迹第 10 层',     check: s => s.maxFloor >= 10 },
  { id: 'kills30',  ico: '⚔️', name: '讨伐魔物',   desc: '击退 30 只魔物',           check: s => s.kills >= 30 },
  { id: 'nightgu',  ico: '🌫️', name: '守夜人',     desc: '在瘴气之夜击退 3 只魔物',  check: s => s.nightKills >= 3 },
  { id: 'animals',  ico: '🐰', name: '自然观察家', desc: '悄悄观察全部 6 种小动物',  check: s => s.observedAnimals >= 6 },
  { id: 'wish7',    ico: '⛩️', name: '星愿之人',   desc: '在星之祠许愿 7 次',        check: s => s.wishes >= 7 },
  { id: 'starhill', ico: '🌌', name: '摘星之丘',   desc: '夜晚登上星见坡眺望星空',   check: s => s.visitedStarHill },
  { id: 'beach3',   ico: '🐚', name: '赶海少女',   desc: '集齐海滩的三种漂流物',     check: s => s.beachSet },
];

/* ----------------------------------------------------------
   杂项文案
---------------------------------------------------------- */
D.TIPS = [
  '雨天不用浇水，是老天爷在帮忙哦。',
  '洒水器会在每天清晨自动浇灌四周的耕地。',
  '送礼物前想想她喜欢什么——花梨爱花，雪乃爱鱼。',
  '出货箱在小屋旁边，睡前放进去的东西第二天清晨结算。',
  '体力不够的时候，吃个饭团或者早点睡觉吧。',
  '星之鱼只在夜晚出没……据说很难很难钓到。',
  '换季时不合时令的作物会枯萎，记得提前收获。',
  '和大家每天聊聊天，好感度会慢慢累积。',
  '按住 Shift 点击商店物品可以一次买五个。',
  '夜里的萤火虫聚集的地方，说不定有好东西。',
  '汤圆喜欢被摸头。谁不喜欢呢？',
  '镰刀可以割掉枯萎的作物和杂草。',
  '过了南边的木桥就是森林深处，小鹿住在那里。',
  '森林尽头的星之祠，每天可以许一个愿望。',
  '海滩上会冲上来樱贝和海玻璃，雪乃喜欢海玻璃。',
  '栈桥尽头能钓到海里的鱼，夜里有灯笼鱼。',
  '放轻脚步慢慢靠近小动物，就能把它们记进图鉴。',
  '星见坡的星尘花，是花梨最想收到的花。',
  '按 Tab 可以打开小地图。',
];

D.LETTER = {
  head: '致 亲爱的你',
  body: [
    '当你读到这封信的时候，我大概正坐在星语谷的山坡上，看蒲公英飞过河面吧。',
    '爷爷把这座小小的农场留给你——连同清晨的雾、傍晚的风，和四季开不完的花。',
    '城市里的日子太吵了，孩子。来这里，把种子埋进土里，把心事交给星星。',
    '谷里的女孩子们都很好。杂货店的小铃、花田的花梨、码头的雪乃、矿山的真昼……替我向她们问好。',
    '哦对了，屋前的小猫叫汤圆，它比看起来更想念有人陪。',
  ],
  sign: '—— 永远爱你的爷爷',
};

D.PLAYER_HAIRS = [
  { id: 'sakura', name: '樱粉', color: '#F5A8C8' },
  { id: 'flax',   name: '亚麻金', color: '#EFD49A' },
  { id: 'mint',   name: '薄荷蓝', color: '#A8D8E0' },
  { id: 'violet', name: '夜空紫', color: '#B49AD9' },
];

D.CAT_NAME = '汤圆';

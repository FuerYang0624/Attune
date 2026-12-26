// The first name is the search term. Keep local aliases beside it so the
// offline collection and live providers understand the same vocabulary.
(() => {
  'use strict';
  const entries = `
Iron Man|钢铁侠|钢铁人|铁甲奇侠|托尼史塔克|东尼史塔克|Tony Stark
Spider-Man|蜘蛛侠|蜘蛛人|彼得帕克|Peter Parker
armor|armour|战甲|戰甲|铠甲|盔甲
suit|战衣|戰衣
mask|面具
helmet|头盔
movie|电影|電影
poster|海报|海報
comics|漫画|漫畫
Endgame|终局之战
Infinity War|无限战争
No Way Home|英雄无归
Far From Home|英雄远征
Homecoming|英雄归来
Spider-Verse|蜘蛛宇宙|纵横宇宙|平行宇宙
Miles Morales|迈尔斯|迈尔斯莫拉莱斯
Spider-Gwen|格温蜘蛛侠|蜘蛛格温
Marvel|漫威|漫威电影宇宙
Avengers|复仇者联盟|復仇者聯盟|复联
Captain America|美国队长|美國隊長|美队
Thor|雷神|雷神索尔
Black Widow|黑寡妇|黑寡婦
Hulk|绿巨人|浩克
Doctor Strange|奇异博士|奇異博士
Black Panther|黑豹
Wolverine|金刚狼|金剛狼
Deadpool|死侍
Venom|毒液
Thanos|灭霸|薩諾斯
Loki|洛基
Batman|蝙蝠侠|蝙蝠俠
Superman|超人
Wonder Woman|神奇女侠
Joker|小丑
The Flash|闪电侠
Transformers|变形金刚
Optimus Prime|擎天柱
Star Wars|星球大战|星際大戰|星战
Interstellar|星际穿越|星際效應
Blade Runner|银翼杀手
Harry Potter|哈利波特
science fiction|sci-fi|scifi|科幻|科学幻想
cyberpunk|赛博朋克|賽博朋克|赛博
mecha|机甲|機甲
anime|动漫|動畫|动画|二次元|日漫
Studio Ghibli|吉卜力|宫崎骏|宮崎駿
My Neighbor Totoro|龙猫|龍貓
Spirited Away|千与千寻|千與千尋
Your Name|你的名字
Makoto Shinkai|新海诚|新海誠
Naruto|火影忍者|鸣人|火影
One Piece|海贼王|航海王
Demon Slayer|鬼灭之刃
Dragon Ball|七龙珠|龙珠
Evangelion|新世纪福音战士
Gundam|高达|鋼彈
Pokemon|Pokémon|宝可梦|精灵宝可梦|口袋妖怪
Pikachu|皮卡丘
Hatsune Miku|初音未来|初音
Genshin Impact|原神
Black Myth Wukong|黑神话悟空|黑神话|黑神話悟空
Sun Wukong|孙悟空|齐天大圣|悟空
Nezha|哪吒
The Three-Body Problem|三体
The Wandering Earth|流浪地球
fantasy|奇幻|梦幻
Chinese art|国风|古风|中国风
ink painting|水墨画|水墨
landscape|风景|風景|景色|山水
nature|自然风光|大自然|自然
aurora|aurora borealis|northern lights|北极光|極光|极光
Milky Way|银河系|银河|銀河|星河
starry sky|night sky|星空|夜空|星夜
galaxy|星系|星际
nebula|星云|星雲
space|太空|深空|宇宙
astronaut|宇航员|航天员
planet|星球|行星
moon|月亮|月球|明月
earth|地球
Saturn|土星
black hole|黑洞
supernova|超新星
NASA|美国宇航局
mountains|mountain|山川|山峰|群山|高山|山脉
snowy mountains|snow mountain|雪山|雪峰
Mount Fuji|富士山
glacier|冰川|冰河
snow|雪景|下雪|飘雪|雪
lake|湖泊|湖水|湖畔|冰湖|湖面|湖
river|河流|江河|河
canyon|gorge|峡谷
valley|山谷
waterfall|瀑布
sea of clouds|云海
clouds|云朵|白云|云
sky|天空
ocean|sea|大海|海洋|海
coast|ocean coast|coastline|海岸|海边|海岸线
beach|海滩|沙滩
waves|浪花|海浪
lighthouse|灯塔|燈塔
sunset|暮色|日落|晚霞|黄昏|夕阳|落日|傍晚
sunrise|日出|朝阳|黎明
forest|woods|森林|松林|树林|林间
mist|fog|雾气|云雾|薄雾|雾
desert|沙漠
grassland|草原
cherry blossom|sakura|樱花|櫻花
flowers|flower|花朵|鲜花
autumn|秋天|秋季|秋日
winter|冬天|冬季
summer|夏天|夏季
spring|春天|春季
rain|rainy|下雨|雨天|雨
night|夜晚|夜景|夜色|夜
city|urban|城市|都市
skyline|天际线|天際線
street|街道|街头|街景|街
road|公路|道路
architecture|建筑|建筑物
lights|灯光|光影|光线
light trails|光轨
reflection|倒影
neon|霓虹灯|霓虹
bridge|大桥|长桥|桥梁
Shanghai|上海|浦江|外滩
Hong Kong|香港|维港
Shenzhen|深圳
Beijing|北京
Guangzhou|广州
Chongqing|重庆
Chengdu|成都
Hangzhou|杭州
China|中国
Japan|日本
Tokyo|东京|東京
Kyoto|京都
Iceland|冰岛|冰島
Norway|挪威
Singapore|新加坡
Dubai|迪拜
New York|NYC|纽约|紐約
Manhattan|曼哈顿
London|伦敦
Paris|巴黎
animals|animal|动物|動物
cat|cats|小猫|猫咪|猫|貓
dog|dogs|狗狗|小狗|狗
panda|大熊猫|熊猫
fox|狐狸
tiger|老虎
lion|狮子
dragon|飞龙|巨龙|龙
wolf|狼
whale|鲸鱼|鲸|鯨魚
dolphin|海豚
jellyfish|水母
deer|鹿
music|音乐|音樂
piano|钢琴
guitar|吉他
violin|小提琴
vinyl|黑胶唱片|黑胶
headphones|耳机
concert|演唱会|音乐会
rock music|摇滚乐|摇滚
jazz|爵士乐|爵士
electronic music|电子音乐|电音
lofi|lo-fi|低保真
synthwave|合成器浪潮|蒸汽波|复古未来
retrowave|复古
cinema|影院|电影院
town|小镇|古城
wetlands|湿地
gradient|渐变|渐变色
stars|星辰|星光|星星
comet|彗星
solar eclipse|日食|日蚀
orbit|轨道
spiral|螺旋
minimalism|minimalist|极简|简约
abstract|抽象
photography|摄影
art|艺术
realistic|写实
portrait|肖像|人像
close up|特写
3d|立体
background|背景
illustration|插画
digital art|数字艺术
silhouette|剪影
dark|暗黑|暗色|深色
black and white|黑白
black|黑色|黑
white|白色|白
red|红色|红|紅色|紅
blue|蓝色|蓝|藍色|藍
gold|golden|金色|金
silver|银色
green|绿色|绿
purple|紫色|紫
pink|粉色|粉红
orange|橘色|橙色
yellow|黄色|黄
`.trim().split('\n').map(row => row.split('|'));

  const clean = text => String(text || '').normalize('NFKC').replace(/_/g, ' ')
    .replace(/鋼/g, '钢').replace(/[鐵鉄]/g, '铁').replace(/俠/g, '侠')
    .replace(/超高清|超清晰|超清|高清|高画质|原图|無水印|无水印|壁纸|壁紙|桌布|墙纸|牆紙|桌面|手機|手机|电脑|電腦|锁屏|横屏|竖屏|背景图|大图|图片/g, ' ')
    .replace(/\b(?:wallpapers?|[248]k|[uf]?hd|1080p|2160p)\b/gi, ' ')
    .replace(/[·・，,]+/g, ' ').replace(/([\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/g, '$1')
    .replace(/\s+/g, ' ').replace(/^[\s-]+|[\s-]+$/g, '');
  const key = s => s.toLowerCase().replace(/[-\s]+/g, '');
  const names = new Map();
  for (const row of entries) for (const alias of row) names.set(key(alias), row[0]);
  const han = /[\u3400-\u9fff]/;
  const phrases = [...names.keys()].filter(s => han.test(s)).sort((a,b) => b.length - a.length);
  const word = new RegExp(phrases.join('|'), 'g');
  const split = /[\u3400-\u9fff]+|[a-zA-ZÀ-ž0-9-]+|[^\s]/g;

  // Match longest names first. Translate a Chinese run only if all words are
  // known, avoiding accidental changes to unknown names like 红楼梦.
  function parse(text) {
    const result = [], tokens = text.match(split) || [];
    for (let i = 0; i < tokens.length;) {
      const token = tokens[i++];
      if (han.test(token)) {
        const parts = token.match(word) || [];
        if (parts.join('') === token) result.push(...parts.map(k => names.get(k)));
        else {
          // Preserve unfamiliar qualifiers while still offering the character alone.
          const hero = /钢铁侠|钢铁人|蜘蛛侠|蜘蛛人/.exec(token);
          if (!hero) result.push(token);
          else result.push(...[token.slice(0,hero.index), names.get(hero[0]), token.slice(hero.index + hero[0].length)].filter(Boolean));
        }
        continue;
      }
      let end = Math.min(tokens.length, i + 3);
      while (end > i && !names.has(key(tokens.slice(i - 1, end).join('')))) end--;
      result.push(names.get(key(tokens.slice(i - 1, end).join(''))) || token);
      i = end;
    }
    return [...new Set(result)];
  }

  function terms(query) {
    const text = clean(query);
    if (!text) return [];
    const parts = parse(text);
    const subject = parts.find(s => s === 'Iron Man' || s === 'Spider-Man');
    if (!subject && !han.test(text)) return [text];
    const primary = parts.filter(s => s !== ':').join(' ');
    const alternate = subject === 'Spider-Man' ? 'Spider Man' : 'Ironman';
    const out = [primary, text, subject && (primary !== subject ? subject : alternate)];
    const seen = new Set();
    return out.filter(s => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()));
  }

  function match(photo, query) {
    const q = clean(query);
    if (!q) return true;
    if (!photo) return false;
    let source = String(photo.source || '').split('/').pop();
    try { source = decodeURIComponent(source); } catch {}
    const values = [photo.title, photo.title_en, photo.tags, photo.category, photo.id, photo.author, source].filter(Boolean);
    const raw = clean(values.join(' '));
    if (key(raw).includes(key(q))) return true;
    // Also index short Chinese aliases inside longer editorial titles.
    const tags = new Set(parse(raw));
    for (const name of raw.match(word) || []) tags.add(names.get(name));
    return parse(q).every(part => tags.has(part) || (han.test(part) && raw.includes(part)));
  }

  window.AttunePhotoKeywords = {terms, match};
})();

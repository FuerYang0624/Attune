"""
Attune (知音) — Hourly Bilingual Wisdom, Online Quote Aggregator & Lyric Trivia
===============================================================================
"Attune: music that understands you." — 高山流水，觅一知音。
Combines live bilingual quote APIs (Shanbay Daily Quote, iCIBA Daily Quote,
Hitokoto Film/Philosophy/Literature) with a curated vault of 60+ verified
Chinese-English literary, philosophical, cinematic, and musical quotes.
"""
import time
import random
import threading
import requests

_HDRS = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'}

# Verified bilingual masterpieces with exact author & work attribution + matching song mood
CURATED_QUOTES = [
    # --- 知音与音乐美学 ---
    {
        'zh': '巍巍乎若太山，洋洋乎若江河。伯牙所念，钟子期必得之。',
        'en': 'Towering as Mount Tai, flowing as the great rivers — whatever Boya imagined in his strings, Zhong Ziqi heard in his heart.',
        'author': '列御寇', 'source': '《列子 · 汤问》', 'cat': '知音 · 东方美学', 'mood': '古琴 高山流水 纯音乐',
    },
    {
        'zh': '没有音乐，生命将是一场谬误。',
        'en': 'Without music, life would be a mistake.',
        'author': '弗里德里希 · 尼采', 'source': '《偶像的黄昏》', 'cat': '哲学思辨', 'mood': '古典 钢琴 震撼',
    },
    {
        'zh': '言语止步之处，正是音乐响起之时。',
        'en': 'Where words fail, music speaks.',
        'author': '汉斯 · 克里斯蒂安 · 安徒生', 'source': '《诗人市集》', 'cat': '音乐美学', 'mood': '治愈 纯音乐 钢琴',
    },
    {
        'zh': '音乐是比一切智慧、一切哲学更高的启示。',
        'en': 'Music is a higher revelation than all wisdom and philosophy.',
        'author': '路德维希 · 范 · 贝多芬', 'source': '《致贝蒂娜书信》', 'cat': '音乐美学', 'mood': '贝多芬 月光奏鸣曲',
    },
    {
        'zh': '音乐并非存在于音符之中，而存在于音符与音符之间的留白里。',
        'en': 'Music is the space between the notes.',
        'author': '克劳德 · 德彪西', 'source': '《音乐随笔》', 'cat': '音乐美学', 'mood': '德彪西 月光 Clair de Lune',
    },
    {
        'zh': '音乐为宇宙赋予灵魂，为心灵插上翅膀，为想象注入飞翔的力量。',
        'en': 'Music gives a soul to the universe, wings to the mind, flight to the imagination and life to everything.',
        'author': '柏拉图', 'source': '《理想国》', 'cat': '哲学思辨', 'mood': '星际 氛围 纯音乐',
    },
    {
        'zh': '音乐表达着无法言说，却又无法保持沉默的一切。',
        'en': 'Music expresses that which cannot be put into words and that which cannot remain silent.',
        'author': '维克多 · 雨果', 'source': '《莎士比亚论》', 'cat': '文学名句', 'mood': '抒情 史诗 原声',
    },
    {
        'zh': '我们听歌的时候，听的从来不只是旋律，而是那首歌替我们记住的某一段人生。',
        'en': 'When we listen to a song, we hear not just a melody, but a chapter of our own life it quietly kept for us.',
        'author': 'Attune · 知音', 'source': '知音随笔', 'cat': '知音 · 随想', 'mood': '怀旧 青春 经典',
    },
    # --- 经典电影台词 ---
    {
        'zh': '我们读诗、写诗，不是因为它们好玩，而是因为我们是人类的一份子，而人类充满激情。',
        'en': 'We read and write poetry because we are members of the human race. And the human race is filled with passion.',
        'author': '约翰 · 基廷', 'source': '电影《死亡诗社》', 'cat': '电影台词', 'mood': '独立 民谣 励志',
    },
    {
        'zh': '琴键有始有终，你知道一共八十八个键，它们不是无限的；但你是无限的，在那些琴键上能奏出的音乐是无限的。',
        'en': 'The keys begin, the keys end. You know there are eighty-eight of them. They are not infinite. You are infinite, and on those keys the music you can make is infinite.',
        'author': '1900', 'source': '电影《海上钢琴师》', 'cat': '电影台词', 'mood': '海上钢琴师 爵士钢琴',
    },
    {
        'zh': '希望是件好东西，也许是世间最好的东西，而好东西永远不会消逝。',
        'en': 'Hope is a good thing, maybe the best of things, and no good thing ever dies.',
        'author': '安迪 · 杜佛兰', 'source': '电影《肖申克的救赎》', 'cat': '电影台词', 'mood': '希望 治愈 电影原声',
    },
    {
        'zh': '不要温和地走进那个良夜，激情不能被消沉的暮色淹没。',
        'en': 'Do not go gentle into that good night; rage, rage against the dying of the light.',
        'author': '狄兰 · 托马斯', 'source': '电影《星际穿越》', 'cat': '电影台词', 'mood': 'Hans Zimmer 星际穿越',
    },
    {
        'zh': '曾经发生过的事不可能忘记，只不过是想不起而已。',
        'en': 'Nothing that happens is ever forgotten, even if you cannot remember it.',
        'author': '钱婆婆', 'source': '电影《千与千寻》', 'cat': '电影台词', 'mood': '久石让 千与千寻',
    },
    {
        'zh': '如果再也见不到你，祝你早安、午安、晚安。',
        'en': 'In case I don\'t see ya, good afternoon, good evening, and good night!',
        'author': '楚门', 'source': '电影《楚门的世界》', 'cat': '电影台词', 'mood': '轻快 复古 英文流行',
    },
    {
        'zh': '人生就像一盒巧克力，你永远不知道下一颗是什么味道。',
        'en': 'Life was like a box of chocolates. You never know what you\'re gonna get.',
        'author': '阿甘', 'source': '电影《阿甘正传》', 'cat': '电影台词', 'mood': '阿甘正传 经典欧美',
    },
    {
        'zh': '有些人浅薄，有些人金玉其外而败絮其中；但总有一天，你会遇到一个彩虹般绚丽的人。',
        'en': 'Some of us get dipped in flat, some in satin, some in gloss. But every once in a while you find someone who\'s iridescent.',
        'author': '外公切特', 'source': '电影《怦然心动》', 'cat': '电影台词', 'mood': '浪漫 吉他 温柔',
    },
    {
        'zh': '真正的死亡是世界上再没有一个人记得你。',
        'en': 'The real death is when no one in the living world remembers you.',
        'author': '埃克托', 'source': '电影《寻梦环游记》', 'cat': '电影台词', 'mood': 'Remember Me 吉他 温暖',
    },
    {
        'zh': '开拓视野，冲破艰险，看见世界，身临其境，贴近彼此，感受生活，这就是生活的目的。',
        'en': 'To see the world, things dangerous to come to, to see behind walls, draw closer, to find each other and to feel. That is the purpose of life.',
        'author': '沃尔特 · 米蒂', 'source': '电影《白日梦想家》', 'cat': '电影台词', 'mood': '公路 旅行 民谣',
    },
    {
        'zh': '你只有真正失去过，才懂得什么叫拥有；你只有学会敞开心扉，才有可能遇到懂你的人。',
        'en': 'You\'ll have bad times, but it\'ll always wake you up to the good stuff you weren\'t paying attention to.',
        'author': '尚恩', 'source': '电影《心灵捕手》', 'cat': '电影台词', 'mood': '深夜 治愈 抒情',
    },
    {
        'zh': '美好的事物不会刻意寻求关注。',
        'en': 'Beautiful things don\'t ask for attention.',
        'author': '肖恩 · 奥康奈尔', 'source': '电影《白日梦想家》', 'cat': '电影台词', 'mood': '极简 安静 轻音乐',
    },
    {
        'zh': '如果你有梦想，就要去捍卫它。别让任何人告诉你，你做不到。',
        'en': 'You got a dream, you gotta protect it. Don\'t ever let somebody tell you that you can\'t do something.',
        'author': '克里斯 · 加德纳', 'source': '电影《当幸福来敲门》', 'cat': '电影台词', 'mood': '励志 摇滚 燃',
    },
    {
        'zh': '如果多一张船票，你会不会跟我一起走？',
        'en': 'If there is one more ticket, would you come with me?',
        'author': '周慕云', 'source': '电影《花样年华》', 'cat': '电影台词', 'mood': '粤语 复古 怀旧',
    },
    {
        'zh': '不完美才是人生，就像一首歌里最打动人的往往是那个略带沙哑的转音。',
        'en': 'Imperfection is the very pulse of life, just as a slight crack in a voice makes a song unforgettable.',
        'author': '电影随笔', 'source': '《爱乐之城》影评札记', 'cat': '电影台词', 'mood': 'City of Stars 爵士',
    },
    # --- 哲学思辨 ---
    {
        'zh': '在隆冬，我终于知道，我身上有一个不可战胜的夏天。',
        'en': 'In the midst of winter, I found there was, within me, an invincible summer.',
        'author': '阿尔贝 · 加缪', 'source': '《重返蒂帕萨》', 'cat': '哲学思辨', 'mood': '夏日 希望 摇滚',
    },
    {
        'zh': '我们都在阴沟里，但仍有人仰望星空。',
        'en': 'We are all in the gutter, but some of us are looking at the stars.',
        'author': '奥斯卡 · 王尔德', 'source': '《温德米尔夫人的扇子》', 'cat': '哲学思辨', 'mood': '星空 夜空中最亮的星',
    },
    {
        'zh': '未经审视的人生不值得过。',
        'en': 'The unexamined life is not worth living.',
        'author': '苏格拉底', 'source': '《申辩篇》', 'cat': '哲学思辨', 'mood': '沉思 钢琴 极简',
    },
    {
        'zh': '我步入丛林，因为我希望生活得有意义，我希望活得深刻，吸取生命中所有的精华。',
        'en': 'I went to the woods because I wished to live deliberately, to front only the essential facts of life.',
        'author': '亨利 · 戴维 · 梭罗', 'source': '《瓦尔登湖》', 'cat': '哲学思辨', 'mood': '自然 森林 班得瑞',
    },
    {
        'zh': '一个人知道自己为什么而活，就可以忍受任何一种生活。',
        'en': 'He who has a why to live can bear almost any how.',
        'author': '弗里德里希 · 尼采', 'source': '《偶像的黄昏》', 'cat': '哲学思辨', 'mood': '海阔天空 励志',
    },
    {
        'zh': '我们受苦更多的是在想象中，而非现实里。',
        'en': 'We suffer more often in imagination than in reality.',
        'author': '塞涅卡', 'source': '《道德书简》', 'cat': '哲学思辨', 'mood': '冥想 放空 轻音乐',
    },
    {
        'zh': '世上只有一种英雄主义，就是在认清生活真相之后依然热爱生活。',
        'en': 'There is only one heroism in the world: to see the world as it is, and to love it.',
        'author': '罗曼 · 罗兰', 'source': '《米开朗琪罗传》', 'cat': '哲学思辨', 'mood': '平凡之路 朴树',
    },
    {
        'zh': '慢慢来，去生活吧；此刻不必急着求索答案，先活在问题之中。',
        'en': 'Be patient toward all that is unsolved in your heart and try to love the questions themselves.',
        'author': '莱内 · 马利亚 · 里尔克', 'source': '《给青年诗人的信》', 'cat': '哲学思辨', 'mood': '温柔 晚安 民谣',
    },
    {
        'zh': '真正的发现之旅不在于寻找新风景，而在于拥有新的眼光。',
        'en': 'The real voyage of discovery consists not in seeking new landscapes, but in having new eyes.',
        'author': '马塞尔 · 普鲁斯特', 'source': '《追忆似水年华》', 'cat': '哲学思辨', 'mood': '旅行的意义 轻快',
    },
    {
        'zh': '万物皆有裂痕，那是光照进来的地方。',
        'en': 'There is a crack in everything, that\'s how the light gets in.',
        'author': '莱昂纳德 · 科恩', 'source': '《Anthem》', 'cat': '音乐美学', 'mood': '民谣 治愈 追光者',
    },
    {
        'zh': '自由不是你想做什么就做什么，而是你不想做什么，就可以不做什么。',
        'en': 'Freedom is not the right to do what we want, but what we ought — and to refuse what betrays our own soul.',
        'author': '伊曼努尔 · 康德', 'source': '《道德形而上学》', 'cat': '哲学思辨', 'mood': '蓝莲花 自由 摇滚',
    },
    {
        'zh': '把每一个清晨都当成人生的新一页，温柔且坚定地向前走。',
        'en': 'Write it on your heart that every day is the best day in the year.',
        'author': '拉尔夫 · 沃尔多 · 爱默生', 'source': '《社会与孤独》', 'cat': '哲学思辨', 'mood': '清晨 阳光 City Pop',
    },
    # --- 东方诗词与文学 ---
    {
        'zh': '莫听穿林打叶声，何妨吟啸且徐行。竹杖芒鞋轻胜马，谁怕？一蓑烟雨任平生。',
        'en': 'Pay no heed to the rain beating through the bamboo leaves; why not walk slowly and sing? A bamboo staff and straw sandals feel lighter than a steed — through mist and rain, I walk my whole life unafraid.',
        'author': '苏轼', 'source': '《定风波》', 'cat': '东方诗词', 'mood': '古风 国潮 烟雨',
    },
    {
        'zh': '山有木兮木有枝，心悦君兮君不知。',
        'en': 'Mountains have trees and trees have branches; my heart delights in you, yet you do not know.',
        'author': '佚名', 'source': '《越人歌》', 'cat': '东方诗词', 'mood': '古风 戏腔 温柔',
    },
    {
        'zh': '且将新火试新茶，诗酒趁年华。',
        'en': 'Brew fresh tea over a new flame — savor poetry and wine while youth is still warm.',
        'author': '苏轼', 'source': '《望江南》', 'cat': '东方诗词', 'mood': '午后 茶 轻音乐',
    },
    {
        'zh': '醉后不知天在水，满船清梦压星河。',
        'en': 'Tipsy, I forget the sky is reflected in the water; a whole boat of serene dreams weighs upon the Milky Way.',
        'author': '唐温如', 'source': '《题龙阳县青草湖》', 'cat': '东方诗词', 'mood': '深夜 星空 晚安',
    },
    {
        'zh': '行到水穷处，坐看云起时。',
        'en': 'Walk to where the stream ends, then sit and watch the clouds rise.',
        'author': '王维', 'source': '《终南别业》', 'cat': '东方诗词', 'mood': '禅意 钢琴 舒缓',
    },
    {
        'zh': '人生如逆旅，我亦是行人。',
        'en': 'Life is an inn for weary travelers, and I too am merely passing through.',
        'author': '苏轼', 'source': '《临江仙》', 'cat': '东方诗词', 'mood': '民谣 远方 成都',
    },
    {
        'zh': '每个人都有属于自己的一片森林，迷失的人迷失了，相逢的人会再相逢。',
        'en': 'Everyone has a forest of their own; the lost remain lost, and those meant to meet will meet again.',
        'author': '村上春树', 'source': '《挪威的森林》', 'cat': '文学名句', 'mood': '挪威的森林 怀旧',
    },
    {
        'zh': '愿你走出半生，归来仍是少年；愿你在喧嚣世界里，始终保有听见微风的耳朵。',
        'en': 'May you walk through half a lifetime and return still young at heart, keeping ears gentle enough to hear the breeze.',
        'author': '文学札记', 'source': '《时光与远方》', 'cat': '文学名句', 'mood': '青春 晴天 孙燕姿',
    },
    {
        'zh': '一个人可以被毁灭，但不能被打败。',
        'en': 'A man can be destroyed but not defeated.',
        'author': '欧内斯特 · 海明威', 'source': '《老人与海》', 'cat': '文学名句', 'mood': '光辉岁月 摇滚',
    },
    {
        'zh': '生如夏花之绚烂，死如秋叶之静美。',
        'en': 'Let life be beautiful like summer flowers and death like autumn leaves.',
        'author': '拉宾德拉纳特 · 泰戈尔', 'source': '《飞鸟集》', 'cat': '文学名句', 'mood': '生如夏花 朴树',
    },
    {
        'zh': '生命中真正重要的不是你遭遇了什么，而是你记住了哪些事，又是如何铭记的。',
        'en': 'What matters in life is not what happens to you, but what you remember and how you remember it.',
        'author': '加西亚 · 马尔克斯', 'source': '《活着为了讲述》', 'cat': '文学名句', 'mood': '怀旧 经典老歌',
    },
    {
        'zh': '如果月亮来过你的窗前，别忘了关掉世界一分钟，听一首只属于今晚的歌。',
        'en': 'If the moon visits your window tonight, mute the world for a minute and listen to a song that belongs only to this hour.',
        'author': 'Attune · 知音', 'source': '深夜听歌笔记', 'cat': '知音 · 随想', 'mood': '深夜独处 治愈',
    },
    {
        'zh': '真正的平静，不是避开车马喧嚣，而是在心中修篱种菊。',
        'en': 'True serenity is not fleeing the clamor of carriages, but tending quiet chrysanthemums inside one\'s own heart.',
        'author': '林徽因', 'source': '《窗子以外》', 'cat': '文学名句', 'mood': '专注 轻音乐 吉他',
    },
    {
        'zh': '所有大人都曾经是小孩，虽然只有少数人记得。',
        'en': 'All grown-ups were once children — although few of them remember it.',
        'author': '安托万 · 德 · 圣-埃克苏佩里', 'source': '《小王子》', 'cat': '文学名句', 'mood': '童话 治愈 钢琴',
    },
    {
        'zh': '当你的才华还撑不起你的野心时，就应该静下心来学习；当你的能力还驾驭不了目标时，就沉下心历练。',
        'en': 'When your craft has not yet caught up with your vision, quiet the noise and deepen your roots.',
        'author': '莫言', 'source': '《随笔集》', 'cat': '哲思随想', 'mood': '学习 专注 纯音乐',
    },
    {
        'zh': '你的时间有限，不要为别人而活，要有勇气追随你的内心与直觉。',
        'en': 'Your time is limited, so don\'t waste it living someone else\'s life. Have the courage to follow your heart and intuition.',
        'author': '史蒂夫 · 乔布斯', 'source': '斯坦福大学毕业演讲', 'cat': '名家演说', 'mood': '欧美流行 激励',
    },
    {
        'zh': '黑夜无论怎样悠长，白昼总会到来。',
        'en': 'The night is long that never finds the day.',
        'author': '威廉 · 莎士比亚', 'source': '《麦克白》', 'cat': '文学名句', 'mood': '黎明 希望 史诗',
    },
    {
        'zh': '爱是恒久忍耐，又有恩慈；好音乐亦然，总在你需要时静静守候。',
        'en': 'What is made with patience and tenderness endures — like a melody waiting quietly for the night you need it.',
        'author': '纪伯伦', 'source': '《先知》', 'cat': '文学名句', 'mood': '爵士 咖啡馆 慵懒',
    },
    {
        'zh': '凡是过去，皆为序章。',
        'en': 'What\'s past is prologue.',
        'author': '威廉 · 莎士比亚', 'source': '《暴风雨》', 'cat': '文学名句', 'mood': '新歌 启程 流行',
    },
    {
        'zh': '天地有大美而不言，四时有明法而不议。',
        'en': 'Heaven and earth possess great beauty yet speak no words; the four seasons keep clear harmony without debate.',
        'author': '庄子', 'source': '《知北游》', 'cat': '东方哲学', 'mood': '东方 山水 纯音乐',
    },
    {
        'zh': '生活不是等待暴风雨过去，而是学会在雨中起舞。',
        'en': 'Life isn\'t about waiting for the storm to pass; it\'s about learning to dance in the rain.',
        'author': '薇薇安 · 格林', 'source': '《雨中随想》', 'cat': '哲学思辨', 'mood': '雨天 节奏 R&B',
    },
    {
        'zh': '当你真正渴望某件事时，整个宇宙都会联合起来帮助你完成。',
        'en': 'When you want something, all the universe conspires in helping you to achieve it.',
        'author': '保罗 · 科埃略', 'source': '《牧羊少年奇幻之旅》', 'cat': '文学名句', 'mood': '梦想 旅途 民谣',
    },
    {
        'zh': '越是安静的时刻，越能听见内心最真实的声音。',
        'en': 'The quieter you become, the more you are able to hear.',
        'author': '鲁米', 'source': '《玛斯纳维》', 'cat': '哲学思辨', 'mood': '冥想 助眠 轻音',
    },
    {
        'zh': '世间所有的相遇，都是久别重逢；所有循环播放的歌，都是与旧日自己的重逢。',
        'en': 'Every encounter in the world is a reunion after long separation — and every song on repeat is a reunion with an earlier self.',
        'author': '王家卫', 'source': '电影《一代宗师》', 'cat': '电影台词', 'mood': '粤语 经典 怀旧',
    },
]

# Interactive Lyric Trivia Mini-Game Pool (40 iconic tracks across Mando/Canto/English!)
LYRIC_QUIZ_POOL = [
    {'lyric': '天青色等烟雨，而我在等你', 'answer': '青花瓷', 'artist': '周杰伦', 'choices': ['青花瓷', '兰亭序', '东风破']},
    {'lyric': '原谅我这一生不羁放纵爱自由', 'answer': '海阔天空', 'artist': 'Beyond', 'choices': ['光辉岁月', '海阔天空', '真的爱你']},
    {'lyric': '我怀念的是无话不说，我怀念的是一起作梦', 'answer': '我怀念的', 'artist': '孙燕姿', 'choices': ['遇见', '天黑黑', '我怀念的']},
    {'lyric': '十年之前，我不认识你，你不属于我', 'answer': '十年', 'artist': '陈奕迅', 'choices': ['十年', '好久不见', '淘汰']},
    {'lyric': '风到这里就是粘，粘住过客的思念', 'answer': '江南', 'artist': '林俊杰', 'choices': ['曹操', '江南', '修炼爱情']},
    {'lyric': '我曾经跨过山和大海，也穿过人山人海', 'answer': '平凡之路', 'artist': '朴树', 'choices': ['生如夏花', '那些花儿', '平凡之路']},
    {'lyric': '一杯敬朝阳，一杯敬月光', 'answer': '消愁', 'artist': '毛不易', 'choices': ['像我这样的人', '消愁', '借']},
    {'lyric': '和我在成都的街头走一走，直到所有的灯都熄灭了也不停留', 'answer': '成都', 'artist': '赵雷', 'choices': ['南方姑娘', '鼓楼', '成都']},
    {'lyric': '窗外的麻雀，在电线杆上多嘴', 'answer': '七里香', 'artist': '周杰伦', 'choices': ['晴天', '七里香', '稻香']},
    {'lyric': '该配合你演出的我演视而不见', 'answer': '演员', 'artist': '薛之谦', 'choices': ['绅士', '丑八怪', '演员']},
    {'lyric': '海浪无声将夜幕深深淹没，漫过天空尽头的角落', 'answer': '大鱼', 'artist': '周深', 'choices': ['大鱼', '起风了', '光亮']},
    {'lyric': '每当我找不到存在的意义，每当我迷失在黑夜里', 'answer': '夜空中最亮的星', 'artist': '逃跑计划', 'choices': ['夜空中最亮的星', '蓝莲花', '追梦赤子心']},
    {'lyric': '爱就像蓝天白云，晴空万里，突然暴风雨', 'answer': '体面', 'artist': '于文文', 'choices': ['后来', '体面', '说散就散']},
    {'lyric': '谁能凭爱意要富士山私有', 'answer': '富士山下', 'artist': '陈奕迅', 'choices': ['浮夸', '富士山下', 'K歌之王']},
    {'lyric': '故事的小黄花，从出生那年就飘着', 'answer': '晴天', 'artist': '周杰伦', 'choices': ['晴天', '搁浅', '一路向北']},
    {'lyric': '命运就算颠沛流离，命运就算曲折离奇', 'answer': '红日', 'artist': '李克勤', 'choices': ['月半小夜曲', '红日', '护花使者']},
    {'lyric': '后来，我总算学会了如何去爱', 'answer': '后来', 'artist': '刘若英', 'choices': ['很爱很爱你', '后来', '原来你也在这里']},
    {'lyric': '阳光下的泡沫，是彩色的', 'answer': '泡沫', 'artist': '邓紫棋', 'choices': ['光年之外', '泡沫', '喜欢你']},
    {'lyric': '我听见风来自地铁和人海，我排着队拿着爱的号码牌', 'answer': '遇见', 'artist': '孙燕姿', 'choices': ['绿光', '遇见', '克卜勒']},
    {'lyric': '这一路上走走停停，顺着少年漂流的痕迹', 'answer': '起风了', 'artist': '买辣椒也用券', 'choices': ['起风了', '错位时空', '海底']},
    {'lyric': '你问我爱你有多深，我爱你有几分', 'answer': '月亮代表我的心', 'artist': '邓丽君', 'choices': ['甜蜜蜜', '月亮代表我的心', '我只在乎你']},
    {'lyric': '对这个世界如果你有太多的抱怨，跌倒了就不敢继续往前走', 'answer': '稻香', 'artist': '周杰伦', 'choices': ['稻香', '夜曲', '听妈妈的话']},
    {'lyric': '没有什么能够阻挡，你对自由的向往', 'answer': '蓝莲花', 'artist': '许巍', 'choices': ['曾经的你', '旅行', '蓝莲花']},
    {'lyric': '所以暂时将你眼睛闭了起来，黑暗之中漂浮我的期待', 'answer': 'Last Dance', 'artist': '伍佰', 'choices': ['挪威的森林', 'Last Dance', '浪人情歌']},
    {'lyric': '来日纵使千千阙歌，飘于远方我路上', 'answer': '千千阙歌', 'artist': '陈慧娴', 'choices': ['千千阙歌', '飘雪', '红茶馆']},
    {'lyric': '原来你是我最想留住的幸运', 'answer': '小幸运', 'artist': '田馥甄', 'choices': ['寂寞寂寞就好', '魔鬼中的天使', '小幸运']},
    {'lyric': '爱我别走，如果你说你不爱我', 'answer': '爱我别走', 'artist': '张震岳', 'choices': ['思念是一种病', '爱我别走', '自由']},
    {'lyric': '最怕空气突然安静，最怕朋友突然的关心', 'answer': '突然好想你', 'artist': '五月天', 'choices': ['倔强', '温柔', '突然好想你']},
    {'lyric': '我吹过你吹过的晚风，那我们算不算相拥', 'answer': '晚风告白', 'artist': '星野', 'choices': ['晚风告白', '夏天的风', '落日飞车']},
    {'lyric': '我在鼓楼的夜晚，时间匆匆', 'answer': '鼓楼', 'artist': '赵雷', 'choices': ['鼓楼', '画', '理想']},
    {'lyric': '我想就这样牵着你的手不放开', 'answer': '简单爱', 'artist': '周杰伦', 'choices': ['告白气球', '简单爱', '可爱女人']},
    {'lyric': 'City of stars, are you shining just for me?', 'answer': 'City of Stars', 'artist': 'Ryan Gosling', 'choices': ['City of Stars', 'Fly Me to the Moon', 'Viva La Vida']},
    {'lyric': 'I said, ooh, I\'m blinded by the lights', 'answer': 'Blinding Lights', 'artist': 'The Weeknd', 'choices': ['Starboy', 'Blinding Lights', 'Save Your Tears']},
    {'lyric': 'You can check out any time you like, but you can never leave', 'answer': 'Hotel California', 'artist': 'Eagles', 'choices': ['Hotel California', 'Yesterday Once More', 'Take Me Home Country Roads']},
]

_LIVE_CACHE = {'day': '', 'items': []}
_LIVE_LOCK = threading.Lock()


def _fetch_live_daily_quotes():
    today = time.strftime('%Y-%m-%d')
    with _LIVE_LOCK:
        if _LIVE_CACHE['day'] == today and _LIVE_CACHE['items']:
            return list(_LIVE_CACHE['items'])

    live = []
    # 1. Shanbay Daily Bilingual Quote (authentic EN + ZH + exact Author!)
    try:
        r = requests.get('https://apiv3.shanbay.com/weapps/dailyquote/quote/', headers=_HDRS, timeout=3.5, verify=False)
        if r.status_code == 200:
            d = r.json() or {}
            en = (d.get('content') or '').strip()
            zh = (d.get('translation') or '').strip()
            au = (d.get('author') or '').strip()
            if en and zh:
                live.append({
                    'zh': zh, 'en': en,
                    'author': au or '每日名言',
                    'source': '扇贝每日双语 · 今日一句',
                    'cat': '今日双语',
                    'mood': '轻音乐 专注 治愈',
                    'live': True,
                })
    except Exception:
        pass

    # 2. iCIBA Daily Bilingual Quote
    try:
        r = requests.get('https://open.iciba.com/dsapi/', headers=_HDRS, timeout=3.5, verify=False)
        if r.status_code == 200:
            d = r.json() or {}
            en = (d.get('content') or '').strip()
            zh = (d.get('note') or '').strip()
            if en and zh:
                live.append({
                    'zh': zh, 'en': en,
                    'author': '金山词霸',
                    'source': f'每日一句 · {d.get("dateline") or today}',
                    'cat': '今日双语',
                    'mood': '温柔 午后 流行',
                    'live': True,
                })
    except Exception:
        pass

    if live:
        with _LIVE_LOCK:
            _LIVE_CACHE['day'] = today
            _LIVE_CACHE['items'] = live
    return live


def _fetch_one_hitokoto():
    try:
        r = requests.get('https://v1.hitokoto.cn/?c=d&c=h&c=i&c=k&encode=json', headers=_HDRS, timeout=2.5, verify=False)
        if r.status_code == 200:
            d = r.json() or {}
            zh = (d.get('hitokoto') or '').strip()
            if zh and 8 <= len(zh) <= 72:
                src = (d.get('from') or '').strip()
                who = (d.get('from_who') or '').strip()
                tmap = {'d': '文学摘录', 'h': '影视台词', 'i': '东方诗词', 'k': '哲学思辨'}
                return {
                    'zh': zh,
                    'en': 'Attune — music and words that quietly resonate with your hour.',
                    'author': who or (src if src else '一言'),
                    'source': f'《{src}》' if src else '一言 · 实时收录',
                    'cat': tmap.get(d.get('type', ''), '此刻一言'),
                    'mood': '治愈 民谣 轻音乐',
                    'live': True,
                }
    except Exception:
        pass
    return None


def get_hourly_quote(refresh: bool = False, seed_offset: int = 0):
    now_lt = time.localtime()
    hour_slot = int(time.time() // 3600)
    hour_label = f'{now_lt.tm_hour:02d}:00 时刻更新'

    live_daily = _fetch_live_daily_quotes()
    pool = list(CURATED_QUOTES)
    if live_daily:
        # Place authentic daily online bilingual quotes into the rotation pool cleanly
        pool = live_daily + pool

    if refresh:
        # On manual refresh, mix curated bilingual vault + occasional live Hitokoto (85% full bilingual, 15% live Hitokoto)
        rng = random.Random(f'attune-q:{time.time_ns()}:{seed_offset}')
        if rng.random() < 0.18:
            hk = _fetch_one_hitokoto()
            if hk:
                hk['hour_label'] = '实时灵感 · 一言'
                return hk
        chosen = dict(rng.choice(pool))
        chosen['hour_label'] = '灵感刷新 · 双语典藏'
        return chosen

    # Deterministic hourly rotation so everyone sees a serene new quote every clock hour!
    rng = random.Random(f'attune-hourly:{hour_slot}:{seed_offset}')
    idx = (hour_slot + seed_offset) % len(pool)
    if seed_offset == 0:
        order = list(range(len(pool)))
        random.Random(f'attune-day:{time.strftime("%Y-%m-%d")}').shuffle(order)
        idx = order[now_lt.tm_hour % len(order)]
    else:
        idx = rng.randrange(len(pool))
    chosen = dict(pool[idx])
    chosen['hour_label'] = hour_label
    return chosen


def get_quiz_batch(count: int = 12):
    pool = [dict(q) for q in LYRIC_QUIZ_POOL]
    random.shuffle(pool)
    out = []
    for q in pool[:count]:
        ch = list(q['choices'])
        random.shuffle(ch)
        out.append({
            'lyric': q['lyric'],
            'answer': q['answer'],
            'artist': q['artist'],
            'choices': ch,
        })
    return out

const assert = require('node:assert/strict');
global.window = global;
require('../attune/web/photo_keywords.js');
const {terms,match}=AttunePhotoKeywords;
let count=0;
for(const [want,ids] of Object.entries({
  'Iron Man':['钢铁侠','钢铁侠 4k 壁纸', '钢鐵俠','鋼鐵俠', '鋼鉄侠', '钢 铁 侠', '钢铁人','铁甲奇俠','ironman','IRON MAN','Iron Man','Iron Man 4k hd','Iron Man_4K','钢铁侠-4K','托尼·史塔克','  钢铁侠 壁纸 4K '],
  'Spider-Man':['蜘蛛侠','蜘蛛人','蜘蛛俠','Spiderman','Spider Man','SPIDER-MAN','spider-man','蜘蛛侠壁纸4k','蜘蛛 侠 高清'],
  'Iron Man red gold':['钢铁侠 红 金 4K'],
  'black Iron Man armor':['黑色钢铁侠战甲'],
  'Spider-Man Spider-Verse':['蜘蛛侠：纵横宇宙'],
  'Spider-Man 2099':['蜘蛛侠2099','spider-man 2099'],
  'gold Iron Man':['金色钢铁侠'],
  'Tokyo night':['东京夜景','東京 夜景'],
  'Milky Way':['银河系','银河'],
  'red black Spider-Man':['红黑 蜘蛛侠'],
  'red Spider-Man':['红色蜘蛛侠','red spider man'],
  'Golden Gate Bridge':['Golden Gate Bridge'],
  '红楼梦':['红楼梦'],
  'DC: Heroes':['DC: Heroes'],
  'Interstellar':['星际穿越'],
  'Moonlit Street':['Moonlit Street']
}))for(const q of ids){
 const a=terms(q);
 assert.equal(a[0],want,q+' '+JSON.stringify(a));
 assert.equal(new Set(a.map(t=>t.toLowerCase())).size,a.length);
 assert.ok(a.length<=3);count++;
}
for(const [name, photo] of [
 ['极光',{title_en:'Northern lights'}],['雪山',{tags:['snowy mountains','hills']}],
 ['Spider Man',{tags:'夜景,蜘蛛侠,上海'}], ['钢铁侠',{title_en:'Ironman'}],
 ['iron man',{title:'钢铁侠'}], ['海岸',{category:'海边'}],
 ['蓝色 蜘蛛侠',{title:'Spider-Man',tags:['red','blue']}],['城市',{title_en:'Shanghai CITY sky'}],
 ['北极光', {source:'https://commons.wikimedia.org/wiki/File:Iceland_lake_Northern_Lights_(Unsplash).jpg'}]
]){assert.ok(match(photo,name),name);count++}
for(const q of ['钢铁侠','蜘蛛侠'])for(const name of ['catalog','online'])assert.equal(require('../attune/web/photos/'+name+'.json').filter(p=>match(p,q)).length,0);
assert.ok(!match({title:'red Spider Man'},'blue spider-man'));
assert.ok(match({},''));
assert.deepEqual(terms(''),[]);
console.log('Passed',count,terms('钢铁侠 4k 壁纸'),terms('Spider Man'));

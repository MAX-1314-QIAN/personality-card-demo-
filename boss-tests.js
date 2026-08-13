const fs=require('fs');
const vm=require('vm');
const assert=require('assert');
function element(){return{innerHTML:'',textContent:'',disabled:false,open:false,value:'all',style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},setAttribute(){},append(){},prepend(){},querySelector(){return element()},querySelectorAll(){return[]},addEventListener(){},getBoundingClientRect(){return{left:0,top:0,width:1,height:1}},showModal(){this.open=true},close(){this.open=false}}}
const elements=new Map(),documentStub={documentElement:element(),querySelector(selector){if(!elements.has(selector))elements.set(selector,element());return elements.get(selector)},querySelectorAll(){return[]},createElement(){return element()},addEventListener(){}};
const context={console,setTimeout(){},clearTimeout,document:documentStub,window:{},localStorage:{getItem(){return null},setItem(){}},Math,Date,Set,Map,JSON,Number,Array,Object,String};context.window=context;vm.createContext(context);vm.runInContext(fs.readFileSync('game.js','utf8'),context);
const card=(r,s='♠')=>({r,ri:r==='A'?14:['J','Q','K'].includes(r)?{J:11,Q:12,K:13}[r]:Number(r),s,si:{'♠':0,'♥':1,'♦':2,'♣':3}[s],uid:`${r}${s}`,bonus:0});
for(let difficulty=0;difficulty<3;difficulty++){vm.runInContext(`battleIndex=${difficulty}`,context);for(let i=0;i<80;i++){const encounter=context.createEncounter();assert.ok(vm.runInContext(`bossRulePools[${difficulty}].some(rule=>rule.id==='${encounter.rule.id}')`,context));assert.notStrictEqual(encounter.rule.effectKey,encounter.event.effectKey)}}
vm.runInContext("currentEncounter={rule:{id:'repeat_judgment',name:'重复审判',effectKey:'repeat_down'},event:{id:'extra_chance',name:'额外机会',effectKey:'discard_up',targetFactor:1,maxSelection:5},startingHands:4};hands=4;lastHandType='对子';equippedPersonaIds=[];bossOpeningBonus=0",context);
const repeated=context.resolveScore([card('8'),card('8','♥')],false);assert.strictEqual(repeated.xmult,.6);
vm.runInContext("currentEncounter={rule:{id:'suit_silence',name:'花色沉默',effectKey:'suit_silence'},event:{id:'extra_chance',name:'额外机会',effectKey:'discard_up',silencedSuit:'♥',targetFactor:1,maxSelection:5},startingHands:4};hands=4;lastHandType=null",context);
const silenced=context.resolveScore([card('A','♥'),card('9','♥'),card('4','♥'),card('3','♥'),card('2','♥')],false);assert.strictEqual(silenced.chips,35);
vm.runInContext("battleIndex=2;currentEncounter={rule:{id:'last_chance',name:'最后机会',effectKey:'hands_down'},event:{id:'extra_chance',name:'额外机会',effectKey:'discard_up',targetFactor:.85,maxSelection:5}}",context);assert.strictEqual(context.battleTarget(),527);
console.log('boss-tests: pools and core effects passed');

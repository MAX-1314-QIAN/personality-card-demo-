const suits = [['♠','black'],['♥','red'],['♦','red'],['♣','black']];
const ranks = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const personaPool = [
  {id:'observer',baseId:'observer',effectType:'chips',value:45,mode:'映照',name:'终局观察者',code:'PERSONA_01',tone:'#54445f',portrait:'assets/art/persona-observer-v1.webp',desc:'顺子成立时，+45 基础分。',effect:'顺子 +45'},
  {id:'wanderer',baseId:'wanderer',effectType:'mult',value:2,mode:'偏转',name:'花色漫游者',code:'PERSONA_02',tone:'#797284',portrait:'assets/art/persona-wanderer-v1.webp',desc:'一手牌包含至少 2 种花色时，+2 倍率。',effect:'多花色 +2 倍率'},
  {id:'pathfinder',baseId:'pathfinder',effectType:'xmult',value:1.5,mode:'裂变',name:'险境寻路者',code:'PERSONA_03',tone:'#7f787f',portrait:'assets/art/persona-pathfinder-v1.webp',desc:'仅打出 2 张牌时，最终得分 ×1.5。',effect:'双牌 ×1.5'},
  {id:'restraint',baseId:'restraint',effectType:'chips',value:35,mode:'映照',name:'克制的赌徒',code:'PERSONA_04',tone:'#48414f',portrait:'assets/art/persona-restraint-v1.webp',desc:'仅打出 1 张牌时，+35 基础分。',effect:'单牌 +35'},
  {id:'collector',baseId:'collector',effectType:'chips',value:25,mode:'映照',name:'结构收藏家',code:'PERSONA_05',tone:'#654857',portrait:'assets/art/persona-collector-v1.webp',desc:'打出的牌形成对子或更高同点结构时，+25 基础分。',effect:'成对 +25'},
  {id:'resonance',baseId:'resonance',effectType:'mult',value:3,mode:'偏转',name:'同色共鸣者',code:'PERSONA_06',tone:'#3e5868',portrait:'assets/art/persona-resonance-v1.webp',desc:'形成同花或同花顺时，+3 倍率。',effect:'同花 +3 倍率'},
  {id:'commitment',baseId:'commitment',effectType:'chips',value:40,mode:'偏转',name:'满手承诺者',code:'PERSONA_07',tone:'#6b5947',portrait:'assets/art/persona-commitment-v1.webp',desc:'一次打满 5 张牌时，+40 基础分。',effect:'五张 +40'},
  {id:'purger',baseId:'purger',effectType:'mult',value:3,mode:'裂变',name:'断舍离者',code:'PERSONA_08',tone:'#4d3e61',portrait:'assets/art/persona-purger-v1.webp',desc:'一次弃掉至少 4 张牌后，下一手 +3 倍率。',effect:'大弃牌蓄力'}
];
let equippedPersonaIds=['observer','wanderer','pathfinder','restraint'];
let runDeck=[],deck=[],hand=[],selected=new Set(),currentPlayed=[],usedCards=[],discardedCards=[],animatePlayed=false,inputLocked=false,usedCount=0,discardBoost=0,score=0,hands=4,discards=3,played=0,suitPlays=0,pairs=0;
let battleIndex=0,battlePlayed=0,coins=0,earnedThisBattle=0,extraDiscard=0,bossOpeningBonus=0;
let forgeStep=0,forgeResults=[],acquiredPersona=null,reopenBossAfterRules=false;
let librarySelectedId='observer',deckTab='deck',deckTargetMode=false,deckSelectedUid=null,deckReturnToReport=false,choiceSelectedIndex=0;
let handSortMode='rank',perfectEchoUsed=new Set();
const battleTargets=[280,420,620];
const bossRulePools=[
  [
    {id:'opening_tax',name:'开局征税',desc:'第一手结算时倍率 -2，最低为 1。',effectKey:'opening_mult_down'},
    {id:'suit_audit',name:'花色审查',desc:'随机一种花色在第一手不提供牌面筹码。',effectKey:'first_suit_silence'},
    {id:'temperance',name:'节制命令',desc:'本场弃牌次数 -1。',effectKey:'discard_down'}
  ],
  [
    {id:'suit_silence',name:'花色沉默',desc:'随机一种花色全场不提供牌面筹码和单牌强化。',effectKey:'suit_silence'},
    {id:'persona_delay',name:'人格延迟',desc:'最左侧人格牌在前两手无法触发。',effectKey:'persona_disable'},
    {id:'narrow_table',name:'狭窄桌面',desc:'本场每次最多只能打出 4 张牌。',effectKey:'selection_down'}
  ],
  [
    {id:'persona_seal',name:'人格封印',desc:'随机禁用一张已装备人格牌。',effectKey:'persona_disable'},
    {id:'repeat_judgment',name:'重复审判',desc:'本手牌型与上一手相同时，最终得分 ×0.60。',effectKey:'repeat_down'},
    {id:'last_chance',name:'最后机会',desc:'出牌次数 -1，同时目标分降低 15%。',effectKey:'hands_down'}
  ]
];
const bossEvents=[
  {id:'extra_chance',kind:'reward',name:'额外机会',desc:'本场弃牌次数 +1。',effectKey:'discard_up'},
  {id:'opening_encourage',kind:'reward',name:'先手鼓励',desc:'第一手获得 +30 筹码。',effectKey:'opening_chip_up'},
  {id:'temporary_boost',kind:'reward',name:'临时强化',desc:'随机一张起始手牌本场获得 +20 筹码。',effectKey:'card_chip_up'},
  {id:'reduced_choice',kind:'penalty',name:'减少选择',desc:'本场弃牌次数 -1。',effectKey:'discard_down'},
  {id:'opening_pressure',kind:'penalty',name:'先手压制',desc:'第一手倍率 -2，最低为 1。',effectKey:'opening_mult_down'},
  {id:'suit_probe',kind:'penalty',name:'花色试探',desc:'随机一种花色在第一手不提供牌面筹码。',effectKey:'first_suit_silence'}
];
let currentEncounter=null,lastHandType=null,behavior=null,currentPersonaReport=null;
const $=s=>document.querySelector(s);

function createBehaviorAggregate(){return{handTypes:{},scores:[],plays:[],discardActions:0,discardedCards:0,maxDiscard:0,suitCounts:{'♥':0,'♦':0,'♣':0,'♠':0},rankBands:{low:0,middle:0,face:0,ace:0},personaTriggers:{},bossEffects:0,battles:[],availableHands:0,availableDiscards:0,spentCoins:0,earnedCoins:0,purchases:[],deckChanges:0,shopVisits:0,refreshes:0}}
function rankBand(card){return card.r==='A'?'ace':['J','Q','K'].includes(card.r)?'face':card.ri<=6?'low':'middle'}
function recordBattleStart(){behavior.availableHands+=hands;behavior.availableDiscards+=discards;behavior.battles.push({index:battleIndex,target:battleTarget(),startScore:score,endScore:null,remainingHands:null,remainingDiscards:null,win:null})}
function recordPlay(cards,result){
  behavior.handTypes[result.type]=(behavior.handTypes[result.type]||0)+1;behavior.scores.push(result.total);
  result.scoringCards.forEach(card=>{behavior.suitCounts[card.s]++;behavior.rankBands[rankBand(card)]++});
  result.events.filter(event=>event.phase==='人格牌'&&!event.detail.includes('禁用')).forEach(event=>behavior.personaTriggers[event.source]=(behavior.personaTriggers[event.source]||0)+1);
  const bossEvents=result.events.filter(event=>event.phase==='Boss');behavior.bossEffects+=bossEvents.length;
  behavior.plays.push({battleIndex,type:result.type,selectedCount:cards.length,scoringCount:result.scoringCards.length,score:result.total,suits:[...new Set(cards.map(card=>card.s))],bossEffects:bossEvents.map(event=>event.source)});
}
function recordDiscard(count){behavior.discardActions++;behavior.discardedCards+=count;behavior.maxDiscard=Math.max(behavior.maxDiscard,count)}
function recordBattleEnd(win){const battle=[...behavior.battles].reverse().find(item=>item.endScore===null);if(battle){battle.endScore=score;battle.remainingHands=hands;battle.remainingDiscards=discards;battle.win=win}}
function pct(value){return Math.max(0,Math.min(100,Math.round(value||0)))}
function buildPersonaReport(){
  const totalPlays=behavior.plays.length,typeEntries=Object.entries(behavior.handTypes).sort((a,b)=>b[1]-a[1]),dominantType=typeEntries[0]?.[0]||'高牌',uniqueTypes=typeEntries.length,totalScoring=Object.values(behavior.suitCounts).reduce((a,b)=>a+b,0),dominantSuit=Object.entries(behavior.suitCounts).sort((a,b)=>b[1]-a[1])[0],totalRanks=Object.values(behavior.rankBands).reduce((a,b)=>a+b,0),dominantRank=Object.entries(behavior.rankBands).sort((a,b)=>b[1]-a[1])[0],mean=behavior.scores.reduce((a,b)=>a+b,0)/Math.max(1,behavior.scores.length),deviation=behavior.scores.reduce((sum,value)=>sum+Math.abs(value-mean),0)/Math.max(1,behavior.scores.length),repeats=behavior.plays.filter((play,index)=>index&&play.type===behavior.plays[index-1].type).length,lastBattle=behavior.battles[behavior.battles.length-1],lastBattleScores=behavior.plays.filter(play=>play.battleIndex===lastBattle?.index),lastScore=lastBattleScores.at(-1)?.score||0;
  const remaining=behavior.battles.reduce((sum,battle)=>sum+(battle.remainingHands||0)+(battle.remainingDiscards||0),0),available=behavior.availableHands+behavior.availableDiscards,earned=Math.max(1,behavior.earnedCoins),overkill=behavior.battles.filter(b=>b.endScore!==null).map(b=>Math.max(0,(b.endScore-b.target)/Math.max(1,b.target))),avgSelected=behavior.plays.reduce((sum,play)=>sum+play.selectedCount,0)/Math.max(1,totalPlays);
  const metrics={focus:pct((typeEntries[0]?.[1]||0)/Math.max(1,totalPlays)*100),diversity:pct(uniqueTypes/Math.max(1,Math.min(9,totalPlays))*100),discard:pct(behavior.discardActions/Math.max(1,behavior.availableDiscards)*100),reserve:pct(remaining/Math.max(1,available)*100),finale:pct(lastScore/Math.max(1,lastBattle?.endScore||score)*100),volatility:pct(deviation/Math.max(1,mean)*100),suit:pct((dominantSuit?.[1]||0)/Math.max(1,totalScoring)*100),rank:pct((dominantRank?.[1]||0)/Math.max(1,totalRanks)*100),spending:pct(behavior.spentCoins/earned*100),refresh:pct(behavior.refreshes/Math.max(1,behavior.shopVisits)*50),adaptation:pct((totalPlays>1?(totalPlays-1-repeats)/(totalPlays-1):0)*100),overkill:pct((overkill.reduce((a,b)=>a+b,0)/Math.max(1,overkill.length))*100)};
  const metricDefs=[['focus','牌型集中度'],['diversity','牌型多样度'],['discard','弃牌使用率'],['reserve','资源保留率'],['finale','终局贡献率'],['volatility','得分波动'],['suit','花色偏好'],['rank','点数偏好'],['spending','消费率'],['refresh','刷新倾向'],['adaptation','策略适应度'],['overkill','过量得分率']],top=[...metricDefs].sort((a,b)=>metrics[b[0]]-metrics[a[0]]),topKeys=new Set(top.slice(0,3).map(item=>item[0]));
  let title='均衡的镜厅行者',tags=['均衡','观察','适应'];if(topKeys.has('focus')){title=`专注的${dominantType}构筑者`;tags=['专注',dominantType,'构筑']}else if(topKeys.has('reserve')){title='克制的资源守望者';tags=['克制','保留','判断']}else if(topKeys.has('volatility')){title='高波动的机会追逐者';tags=['波动','投入','机会']}else if(topKeys.has('adaptation')){title='灵活的牌型漫游者';tags=['灵活','多样','适应']}else if(topKeys.has('spending')){title='积极的牌库塑形者';tags=['投资','构筑','行动']}
  const suitName=dominantSuit?.[0]||'无',rankNames={low:'低点牌',middle:'中点牌',face:'人头牌',ace:'A'},evidence=[`共完成 ${totalPlays} 次出牌，最常使用“${dominantType}” ${typeEntries[0]?.[1]||0} 次，使用过 ${uniqueTypes} 种牌型。`,`共弃牌 ${behavior.discardActions} 次、${behavior.discardedCards} 张；单次最多弃 ${behavior.maxDiscard} 张。`,`计分牌中 ${suitName} 占比 ${metrics.suit}%，最常贡献的点数分组为${rankNames[dominantRank?.[0]]||'未知'}。`,`本局获得 ${behavior.earnedCoins} 金币、消费 ${behavior.spentCoins} 金币，完成 ${behavior.deckChanges} 次牌库修改。`,`人格牌共触发 ${Object.values(behavior.personaTriggers).reduce((a,b)=>a+b,0)} 次，Boss 规则影响计分 ${behavior.bossEffects} 次。`];
  const forgeBias={reflect:dominantType,deviate:metrics.diversity<50?'多样化牌型':'资源管理',fracture:metrics.volatility>=45?'高波动爆发':'高投入回报',risk:pct((metrics.volatility+metrics.discard+avgSelected/5*100)/3)};
  return{title,tags,copy:`你的本局画像来自 ${totalPlays} 次有效出牌和 ${behavior.discardActions} 次弃牌。最明显的玩法倾向是${tags.join('、')}。`,metrics,metricDefs,evidence,forgeBias,dominantType};
}

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function pick(list){return list[Math.floor(Math.random()*list.length)]}
function createEncounter(){
  const rule={...pick(bossRulePools[Math.min(battleIndex,bossRulePools.length-1)])},rewardChance=[.5,.4,.3][battleIndex]||.3;
  let candidates=bossEvents.filter(event=>event.effectKey!==rule.effectKey&&((Math.random()<rewardChance)?event.kind==='reward':event.kind==='penalty'));
  const event={...pick(candidates.length?candidates:bossEvents.filter(item=>item.effectKey!==rule.effectKey)),silencedSuit:null,disabledPersonaIndex:null,targetFactor:1,maxSelection:5};
  if(['first_suit_silence','suit_silence'].includes(rule.effectKey)||event.effectKey==='first_suit_silence')event.silencedSuit=pick(suits)[0];
  if(rule.effectKey==='persona_disable')event.disabledPersonaIndex=rule.id==='persona_delay'?0:Math.floor(Math.random()*Math.max(1,equippedPersonaIds.length));
  if(rule.effectKey==='selection_down')event.maxSelection=4;if(rule.effectKey==='hands_down')event.targetFactor=.85;
  return{rule,event};
}
function battleTarget(){return Math.round(battleTargets[battleIndex]*(currentEncounter?.event.targetFactor||1))}
function encounterHas(key){return currentEncounter?.rule.effectKey===key||currentEncounter?.event.effectKey===key}
function encounterIsFirstHand(){return hands===(currentEncounter?.startingHands??hands)}
function describeEncounterEffect(item){return item.desc+(currentEncounter?.event.silencedSuit&&['first_suit_silence','suit_silence'].includes(item.effectKey)?` 本场目标花色：${currentEncounter.event.silencedSuit}`:'')}
function prepareEncounter(){
  currentEncounter=createEncounter();lastHandType=null;bossOpeningBonus=0;
  if(encounterHas('discard_down'))discards=Math.max(0,discards-1);if(encounterHas('discard_up'))discards+=1;if(encounterHas('hands_down'))hands=Math.max(1,hands-1);
  currentEncounter.startingHands=hands;
  if(currentEncounter.event.effectKey==='opening_chip_up')bossOpeningBonus=30;
  if(currentEncounter.event.effectKey==='card_chip_up'&&hand.length){const card=pick(hand);card.bonus=(card.bonus||0)+20;currentEncounter.event.targetCardUid=card.uid;currentEncounter.event.desc=`随机起始手牌 ${card.r}${card.s} 本场获得 +20 筹码。`}
  $('#boss-rule-name').textContent=currentEncounter.rule.name;$('#boss-rule-desc').textContent=describeEncounterEffect(currentEncounter.rule);$('#boss-event-name').textContent=currentEncounter.event.name;$('#boss-event-desc').textContent=describeEncounterEffect(currentEncounter.event);$('#boss-reveal-quote').textContent=battleIndex===2?'“重复，是最容易被镜子识破的习惯。”':battleIndex===1?'“你的习惯已经开始显形。”':'“让我看看你如何面对第一道规则。”';
  $('#active-boss-rule').textContent=currentEncounter.rule.name;$('#active-boss-rule-desc').textContent=describeEncounterEffect(currentEncounter.rule);
}
function createRunDeck(){let uid=0;return ranks.flatMap((r,ri)=>suits.map(([s,c],si)=>({r,ri:ri+2,s,c,si,templateId:`base-${uid++}`,bonus:0})))}
function createFreshBattleDeck(){return shuffle(runDeck.map((card,index)=>({...card,uid:`battle-${battleIndex}-${index}-${Date.now()}`})))}
function sortHandCards(){
  const selectedUids=new Set([...selected].map(index=>hand[index]?.uid).filter(Boolean)),suitOrder={'♥':0,'♦':1,'♣':2,'♠':3};
  hand.sort((a,b)=>handSortMode==='suit'?(suitOrder[a.s]-suitOrder[b.s]||b.ri-a.ri):(b.ri-a.ri||suitOrder[a.s]-suitOrder[b.s]));
  selected=new Set(hand.map((card,index)=>selectedUids.has(card.uid)?index:-1).filter(index=>index>=0));
}
function setHandSort(mode){if(inputLocked||!['rank','suit'].includes(mode))return;handSortMode=mode;sortHandCards();render();window.gameSfx?.('button')}
function setupBattleDeck(){deck=createFreshBattleDeck();hand=[];selected.clear();currentPlayed=[];usedCards=[];discardedCards=[];usedCount=0;discardBoost=0;drawTo(8);sortHandCards()}
function reset(){runDeck=createRunDeck();battleIndex=0;battlePlayed=0;coins=0;earnedThisBattle=0;extraDiscard=0;score=0;hands=4;discards=3;played=0;suitPlays=0;pairs=0;inputLocked=false;currentEncounter=null;lastHandType=null;perfectEchoUsed=new Set();behavior=createBehaviorAggregate();currentPersonaReport=null;setupBattleDeck();$('#log').innerHTML='';addLog('镜厅已开启，Boss 正在观察。');render()}
function drawTo(n){while(hand.length<n&&deck.length)hand.push(deck.pop())}
function toggle(i){if(inputLocked)return;const limit=currentEncounter?.event.maxSelection||5;selected.has(i)?selected.delete(i):selected.size<limit&&selected.add(i);render()}
function evaluate(cards){
  const values=cards.map(c=>c.ri).sort((a,b)=>a-b),counts={};cards.forEach(c=>counts[c.ri]=(counts[c.ri]||0)+1);
  const amounts=Object.values(counts).sort((a,b)=>b-a),flush=cards.length===5&&cards.every(c=>c.si===cards[0].si),uniq=[...new Set(values)];
  const straight=cards.length===5&&uniq.length===5&&(uniq[4]-uniq[0]===4||JSON.stringify(uniq)==='[2,3,4,5,14]');
  let type='高牌',chips=5,mult=1,scoringCards=[cards.reduce((highest,card)=>card.ri>highest.ri?card:highest)];
  if(flush&&straight){type='同花顺';chips=100;mult=8}else if(amounts[0]===4){type='四条';chips=60;mult=7}else if(amounts[0]===3&&amounts[1]===2){type='葫芦';chips=45;mult=4}else if(flush){type='同花';chips=35;mult=4}else if(straight){type='顺子';chips=30;mult=4}else if(amounts[0]===3){type='三条';chips=20;mult=3}else if(amounts[0]===2&&amounts[1]===2){type='两对';chips=15;mult=2}else if(amounts[0]===2){type='对子';chips=10;mult=2}
  if(flush||straight||(amounts[0]===3&&amounts[1]===2))scoringCards=[...cards];
  else if(amounts[0]>=2){const scoringRanks=new Set(Object.entries(counts).filter(([,amount])=>amount>=2).map(([rank])=>Number(rank)));scoringCards=cards.filter(card=>scoringRanks.has(card.ri))}
  return{type,chips,mult,flush,straight,pair:amounts[0]>=2,scoringCards};
}
function cardFace(card){
  const bonus=card.bonus?`<em class="card-bonus">+${card.bonus}</em>`:'';
  const corner=`${bonus}<span class="corner top"><b class="corner-rank">${card.r}</b><i class="corner-suit">${card.s}</i></span><span class="corner bottom"><b class="corner-rank">${card.r}</b><i class="corner-suit">${card.s}</i></span>`;
  if(card.r==='A')return `${corner}<span class="ace-field"><i class="ace-suit">${card.s}</i></span>`;
  if(['J','Q','K'].includes(card.r))return `${corner}<span class="court-field"><i class="court-letter">${card.r}</i><i class="court-suit">${card.s}</i></span>`;
  const layouts={
    '2':[2,14],'3':[2,8,14],'4':[1,3,13,15],'5':[1,3,8,13,15],
    '6':[1,3,7,9,13,15],'7':[1,3,5,7,9,13,15],
    '8':[1,3,5,7,9,11,13,15],'9':[1,3,5,7,8,9,11,13,15],
    '10':[1,2,3,5,7,9,11,13,14,15]
  };
  const pips=(layouts[card.r]||[]).map(cell=>{const row=Math.ceil(cell/3),col=(cell-1)%3+1;return `<i class="pip ${row>=4?'flipped':''}" style="grid-area:${row}/${col}">${card.s}</i>`}).join('');
  return `${corner}<span class="pip-field">${pips}</span>`;
}
function renderPlayedCards(){
  const row=$('#played-cards'),slots=new Array(5).fill(null),start=Math.floor((5-currentPlayed.length)/2);currentPlayed.forEach((card,index)=>slots[start+index]=card);
  row.innerHTML=slots.map(card=>card?`<div class="card playing-card played-card ${animatePlayed?'':'settled'} ${card.c}" aria-label="已打出 ${card.r}${card.s}">${cardFace(card)}</div>`:`<div class="enemy-card empty-slot" aria-hidden="true"><span>✦</span><i>P</i></div>`).join('');animatePlayed=false;
}
function render(){
  const target=battleTarget();$('#score').textContent=score;$('#target').textContent=target;$('#hands').textContent=hands;$('#discards').textContent=discards;$('#earned-coins').textContent=earnedThisBattle;$('#current-coins').textContent=coins;$('#deck-count').textContent=deck.length;$('#used-count').textContent=usedCount;$('#progress').style.width=Math.min(100,score/target*100)+'%';$('#run-node').textContent=`镜厅节点 ${battleIndex+1} / 3 · THE MIRROR KEEPER`;
  const equipped=equippedPersonaIds.map(id=>personaPool.find(p=>p.id===id)).filter(Boolean);$('#personas').innerHTML=equipped.map((p,index)=>`<article class="persona"><div class="portrait ${p.portrait?'has-art':''}" style="--tone:${p.tone};${p.portrait?`--portrait:url('${p.portrait}')`:''}"><span></span></div><div class="persona-copy"><small>${['I','II','III','IV'][index]} · ${p.mode}</small><h3>${p.name}</h3><b class="persona-effect">${p.effect}</b></div></article>`).join('');
  renderPlayedCards();
  $('#cards').innerHTML='';hand.forEach((card,i)=>{const d=document.createElement('button');d.className=`card playing-card ${card.c} ${selected.has(i)?'selected':''}`;d.dataset.uid=card.uid;d.setAttribute('aria-label',`${card.r}${card.s}`);d.innerHTML=cardFace(card);d.onclick=()=>toggle(i);$('#cards').append(d)});$('#cards').classList.toggle('flow-locked',inputLocked);
  $('#sort-by-rank').classList.toggle('active',handSortMode==='rank');$('#sort-by-rank').setAttribute('aria-pressed',handSortMode==='rank');$('#sort-by-suit').classList.toggle('active',handSortMode==='suit');$('#sort-by-suit').setAttribute('aria-pressed',handSortMode==='suit');$('#sort-by-rank').disabled=inputLocked;$('#sort-by-suit').disabled=inputLocked;
  $('#play-btn').disabled=inputLocked||!selected.size||!hands;$('#discard-btn').disabled=inputLocked||!selected.size||!discards;updatePreview();
}
function updatePreview(){const cards=[...selected].map(i=>hand[i]);if(!cards.length){$('#preview-type').textContent='等待选择';$('#preview-chips').textContent='—';$('#preview-mult').textContent='×—';$('#preview-score').textContent='—';return}const result=resolveScore(cards,false);$('#preview-type').textContent=result.type;$('#preview-chips').textContent=result.chips;$('#preview-mult').textContent=`×${result.mult}${result.xmult!==1?` ×${result.xmult}`:''}`;$('#preview-score').textContent=result.total}
function addLog(text){const li=document.createElement('li');li.innerHTML=text;$('#log').prepend(li)}
function removeSelected(){hand=hand.filter((_,i)=>!selected.has(i));selected.clear()}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function replayClass(element,className,duration=420){
  if(!element||document.documentElement.classList.contains('reduce-motion'))return;
  element.classList.remove(className);void element.offsetWidth;element.classList.add(className);
  setTimeout(()=>element.classList.remove(className),duration);
}
function showBattleFloat(text,kind='score'){
  if(document.documentElement.classList.contains('reduce-motion'))return;
  const stage=document.querySelector('.battle-stage'),float=document.createElement('div');
  float.className=`battle-float ${kind}`;float.textContent=text;stage.append(float);
  float.addEventListener('animationend',()=>float.remove(),{once:true});
}
function pulseResolutionEvent(event){
  replayClass(document.querySelector('.score-preview'),'resolution-pulse',360);
  if(event.phase==='Boss'){
    replayClass(document.querySelector('.boss-rail'),'boss-rule-hit',520);
    showBattleFloat(event.source,'boss');window.gameSfx?.('boss');return;
  }
  const personaIndex=equippedPersonaIds.findIndex(id=>personaPool.find(persona=>persona.id===id)?.name===event.source);
  if(personaIndex>=0){
    replayClass(document.querySelectorAll('.persona')[personaIndex],'persona-hit',540);
    showBattleFloat(event.source,'persona');window.gameSfx?.('persona');
  }else window.gameSfx?.('tick');
}
async function collectPlayedCards(){
  const pile=$('#table-pile'),target=pile.getBoundingClientRect(),cards=[...document.querySelectorAll('#played-cards .played-card')];if(!cards.length)return;
  if(document.documentElement.classList.contains('reduce-motion')){usedCount+=cards.length;usedCards.push(...currentPlayed.map(card=>({...card})));currentPlayed=[];renderPlayedCards();$('#used-count').textContent=usedCount;return}
  pile.classList.add('receiving');
  await Promise.all(cards.map(async(card,index)=>{await wait(index*85);const rect=card.getBoundingClientRect(),dx=target.left+20-(rect.left+rect.width/2),dy=target.top+26-(rect.top+rect.height/2);const animation=card.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${dx}px,${dy}px) scale(.22) rotate(${index%2?18:-18}deg)`,opacity:.15}],{duration:420,easing:'cubic-bezier(.55,.05,.7,.25)',fill:'forwards'});await animation.finished.catch(()=>{})}));
  usedCount+=cards.length;usedCards.push(...currentPlayed.map(card=>({...card})));currentPlayed=[];pile.classList.remove('receiving');renderPlayedCards();$('#used-count').textContent=usedCount;
}
async function drawCardsAnimated(){
  if(document.documentElement.classList.contains('reduce-motion')){drawTo(8);sortHandCards();render();return}
  const pile=$('#table-pile');while(hand.length<8&&deck.length){const card=deck.pop();hand.push(card);sortHandCards();render();const element=document.querySelector(`#cards [data-uid="${card.uid}"]`),from=pile.getBoundingClientRect(),to=element?.getBoundingClientRect();if(element&&to){const dx=from.left+20-(to.left+to.width/2),dy=from.top+25-(to.top+to.height/2);const animation=element.animate([{transform:`translate(${dx}px,${dy}px) scale(.35) rotate(-14deg)`,opacity:.15},{transform:'translate(0,0) scale(1) rotate(0)',opacity:1}],{duration:300,easing:'cubic-bezier(.2,.78,.25,1)',fill:'both'});window.gameSfx?.('select');await animation.finished.catch(()=>{})}else await wait(180);await wait(65)}
}
async function dealOpeningHandAnimated(){
  const cards=[...document.querySelectorAll('#cards .playing-card')],pile=$('#table-pile');$('#cards').classList.remove('opening-deal-pending');if(!cards.length)return;
  if(document.documentElement.classList.contains('reduce-motion')){cards.forEach(card=>card.style.opacity='');return}
  const from=pile.getBoundingClientRect();cards.forEach(card=>card.style.opacity='0');$('#cards').classList.add('opening-deal-active');pile.classList.add('dealing');
  await Promise.all(cards.map(async(card,index)=>{await wait(index*115);const to=card.getBoundingClientRect(),endTransform=getComputedStyle(card).transform==='none'?'translate(0,0)':getComputedStyle(card).transform,dx=from.left+from.width/2-(to.left+to.width/2),dy=from.top+from.height/2-(to.top+to.height/2);card.style.opacity='';const animation=card.animate([{transform:`translate(${dx}px,${dy}px) scale(.18) rotate(${-22+index*4}deg)`,opacity:0,filter:'brightness(1.8)'},{offset:.72,opacity:1,filter:'brightness(1.15)'},{transform:endTransform,opacity:1,filter:'brightness(1)'}],{duration:520,easing:'cubic-bezier(.18,.76,.25,1)',fill:'both'});window.gameSfx?.('select');await animation.finished.catch(()=>{});animation.cancel()}));
  $('#cards').classList.remove('opening-deal-active');pile.classList.remove('dealing');
}
function faceChipValue(card){return card.r==='A'?11:['J','Q','K'].includes(card.r)?10:Number(card.r)}
function resolveScore(cards,consume=false){
  const e=evaluate(cards),events=[{phase:'牌型',source:e.type,detail:`${e.chips} 筹码 ×${e.mult}`,chipsDelta:e.chips,multDelta:e.mult}],uniqueSuits=new Set(cards.map(c=>c.si)).size;
  let chips=e.chips,mult=e.mult,xmult=1;
  for(const card of e.scoringCards){const silenced=currentEncounter?.event.silencedSuit===card.s&&(encounterHas('suit_silence')||(encounterHas('first_suit_silence')&&encounterIsFirstHand())),face=silenced?0:faceChipValue(card),bonus=silenced?0:(card.bonus||0);chips+=face+bonus;events.push({phase:'计分牌',source:`${card.r}${card.s}`,detail:silenced?'受 Boss 花色规则影响，不提供筹码':`+${face}${bonus?`，强化 +${bonus}`:''} 筹码`,chipsDelta:face+bonus})}
  const equipped=equippedPersonaIds.map(id=>personaPool.find(p=>p.id===id)).filter(Boolean);
  for(const [personaIndex,persona] of equipped.entries()){
    const disabled=currentEncounter?.event.disabledPersonaIndex===personaIndex&&(currentEncounter.rule.id==='persona_seal'||(currentEncounter.rule.id==='persona_delay'&&battlePlayed<2));if(disabled){events.push({phase:'人格牌',source:persona.name,detail:'本手被 Boss 禁用'});continue}
    const baseId=persona.baseId||persona.id,value=persona.value??({observer:45,wanderer:2,pathfinder:1.5,restraint:35,collector:25,resonance:3,commitment:40,purger:3}[baseId]),triggered=(baseId==='observer'&&e.straight)||(baseId==='wanderer'&&uniqueSuits>=2)||(baseId==='pathfinder'&&cards.length===2)||(baseId==='restraint'&&cards.length===1)||(baseId==='collector'&&e.pair)||(baseId==='resonance'&&e.flush)||(baseId==='commitment'&&cards.length===5)||(baseId==='purger'&&discardBoost>0);if(!triggered)continue;
    const repetitions=persona.perfectEcho&&!perfectEchoUsed.has(persona.id)?2:1;
    for(let repeat=0;repeat<repetitions;repeat++){if(persona.effectType==='xmult'||baseId==='pathfinder'){xmult*=value;events.push({phase:'人格牌',source:persona.name,detail:`最终倍率 ×${value}${repeat?'（完美回响）':''}`,xmultFactor:value})}else if(persona.effectType==='mult'||['wanderer','resonance','purger'].includes(baseId)){mult+=value;events.push({phase:'人格牌',source:persona.name,detail:`+${value} 倍率${repeat?'（完美回响）':''}`,multDelta:value})}else{chips+=value;events.push({phase:'人格牌',source:persona.name,detail:`+${value} 筹码${repeat?'（完美回响）':''}`,chipsDelta:value})}}
    if(persona.perfectEcho&&consume)perfectEchoUsed.add(persona.id);if(baseId==='purger'&&consume)discardBoost=0;
  }
  if(encounterIsFirstHand()&&encounterHas('opening_mult_down')){const reduction=Math.min(2,Math.max(0,mult-1));mult-=reduction;events.push({phase:'Boss',source:currentEncounter.rule.effectKey==='opening_mult_down'?currentEncounter.rule.name:currentEncounter.event.name,detail:`倍率 -${reduction}（最低为 1）`,multDelta:-reduction})}
  if(bossOpeningBonus){chips+=bossOpeningBonus;events.push({phase:'Boss',source:currentEncounter?.event.name||'先手鼓励',detail:`+${bossOpeningBonus} 筹码`,chipsDelta:bossOpeningBonus});if(consume)bossOpeningBonus=0}
  if(encounterHas('repeat_down')&&lastHandType===e.type){xmult*=.6;events.push({phase:'Boss',source:'重复审判',detail:'与上一手牌型相同，最终倍率 ×0.60',xmultFactor:.6})}
  const total=Math.max(1,Math.round(chips*mult*xmult));events.push({phase:'汇总',source:'最终得分',detail:`${chips} × ${mult}${xmult!==1?` × ${xmult}`:''} = ${total}`});
  return{...e,chips,mult,xmult,total,events};
}
function addScoreEvents(result){
  [...result.events].reverse().forEach(event=>addLog(`<span class="log-phase">${event.phase}</span> <strong>${event.source}</strong> · ${event.detail}`));
  addLog(`<strong>${result.type} +${result.total}</strong> · ${result.scoringCards.map(card=>`${card.r}${card.s}`).join('、')} 参与计分`);
}
async function animateScoreResolution(result){
  const reduced=document.documentElement.classList.contains('reduce-motion');let chips=0,mult=0,xmult=1;
  for(const event of result.events){
    if(event.phase==='汇总')continue;
    if(event.chipsDelta)chips+=event.chipsDelta;if(event.multDelta)mult+=event.multDelta;if(event.xmultFactor)xmult*=event.xmultFactor;
    $('#preview-type').textContent=result.type;$('#preview-chips').textContent=chips;$('#preview-mult').textContent=`×${mult}${xmult!==1?` ×${Number(xmult.toFixed(2))}`:''}`;$('#preview-score').textContent=Math.max(1,Math.round(chips*mult*xmult));$('#message').innerHTML=`<span></span>${event.phase} · ${event.source}：${event.detail}`;
    pulseResolutionEvent(event);
    if(!reduced)await wait(event.phase==='计分牌'?150:210);
  }
  $('#preview-chips').textContent=result.chips;$('#preview-mult').textContent=`×${result.mult}${result.xmult!==1?` ×${Number(result.xmult.toFixed(2))}`:''}`;$('#preview-score').textContent=result.total;$('#message').innerHTML=`<span></span>${result.type} · 本次获得 ${result.total} 分`;
  replayClass(document.querySelector('.battle-stage'),'battle-impact',320);showBattleFloat(`+${result.total}`);window.gameSfx?.('score');
  if(!reduced)await wait(260);
}
async function play(){
  if(inputLocked)return;inputLocked=true;
  const cards=[...selected].map(i=>hand[i]),result=resolveScore(cards,true);recordPlay(cards,result);currentPlayed=cards.map(card=>({...card}));animatePlayed=true;if(new Set(cards.map(c=>c.si)).size>=2)suitPlays++;
  hands--;played++;battlePlayed++;lastHandType=result.type;if(result.pair)pairs++;removeSelected();render();addScoreEvents(result);await animateScoreResolution(result);score+=result.total;render();await collectPlayedCards();if(score>=battleTarget()){inputLocked=false;render();finish(true);return}if(!hands){inputLocked=false;render();finish(false);return}await drawCardsAnimated();inputLocked=false;render()
}
async function discard(){if(inputLocked)return;inputLocked=true;const thrown=[...selected].map(i=>hand[i]),n=thrown.length;recordDiscard(n);discardedCards.push(...thrown.map(card=>({...card})));hand=hand.filter((_,i)=>!selected.has(i));selected.clear();usedCount+=n;const hasPurger=equippedPersonaIds.some(id=>{const persona=personaPool.find(p=>p.id===id);return (persona?.baseId||persona?.id)==='purger'});if(n>=4&&hasPurger)discardBoost=1;discards--;$('#message').innerHTML=`<span></span>已弃掉 ${n} 张牌，正在重新补牌。`;addLog(`弃牌 ${n} 张，剩余 ${discards} 次。${discardBoost?' 断舍离者已蓄力。':''}`);render();await drawCardsAnimated();inputLocked=false;render()}
function finish(win){inputLocked=true;recordBattleEnd(win);$('#play-btn').disabled=true;$('#discard-btn').disabled=true;$('#message').innerHTML=`<span></span>${win?'你穿过了这一层镜厅。':'牌局结束，但你的选择已留下倒影。'}`;if(win){earnedThisBattle=6+battleIndex*2+hands;coins+=earnedThisBattle;behavior.earnedCoins+=earnedThisBattle;addLog(`<strong>战斗胜利</strong> · 获得 ${earnedThisBattle} 金币`)}else addLog('<strong>战斗失败</strong> · 行为画像已记录');setTimeout(()=>openSettlement(win),450)}

let settlementWasWin=false;
function openSettlement(win){settlementWasWin=win;const dialog=$('#settlement-dialog'),target=battleTarget();dialog.dataset.result=win?'success':'failure';$('#result-emblem').textContent=win?'♛':'♢';$('#result-overline').textContent=win?'BATTLE VICTORY':'BATTLE FAILED';$('#result-title').textContent=win?'战斗胜利':'战斗失败';$('#result-subtitle').textContent=win?'镜厅暂时承认了你的选择。':'你未能在出牌耗尽前击败 Boss。';$('#result-score').textContent=score;$('#result-target').textContent=target;$('#result-coins').textContent=earnedThisBattle;$('#result-hands').textContent=hands;$('#result-gap').textContent=Math.max(0,target-score);$('#result-primary').textContent=win&&battleIndex<2?'领取奖励':'查看人格报告';dialog.showModal();window.gameSfx?.(win?'win':'discard')}
function continueAfterSettlement(){const dialog=$('#settlement-dialog');dialog.close();if(settlementWasWin&&battleIndex<2)openShop();else openReport()}
function retryAfterSettlement(){$('#settlement-dialog').close();reset();window.openBossReveal?.()}
function menuAfterSettlement(){$('#settlement-dialog').close();reset();window.goMainMenuFromRun?.()}

function openShop(){
  behavior.shopVisits++;
  $('#shop-coins').textContent=coins;$('#shop-note').textContent='Boss 的目光暂时离开了牌桌。';
  document.querySelectorAll('.shop-item').forEach(item=>{item.classList.remove('sold');const b=item.querySelector('button');b.disabled=false;b.textContent={trim:'4 金币',temper:'6 金币',breath:'5 金币'}[item.dataset.service]});
  updateShopButtons();$('#shop-dialog').showModal();
}
function updateShopButtons(){const prices={trim:4,temper:6,breath:5};document.querySelectorAll('[data-buy]').forEach(b=>{if(!b.closest('.shop-item').classList.contains('sold'))b.disabled=coins<prices[b.dataset.buy]});$('#shop-coins').textContent=coins}
function buyService(service){
  const prices={trim:4,temper:6,breath:5},item=document.querySelector(`[data-service="${service}"]`);if(coins<prices[service]||item.classList.contains('sold'))return;coins-=prices[service];
  behavior.spentCoins+=prices[service];behavior.purchases.push({battleIndex,service,price:prices[service]});if(service==='trim'||service==='temper')behavior.deckChanges++;
  if(service==='trim'){if(runDeck.length){let low=Math.min(...runDeck.map(c=>c.ri)),idx=runDeck.findIndex(c=>c.ri===low),removed=runDeck.splice(idx,1)[0];$('#shop-note').textContent=`已从后续战斗牌库移除 ${removed.r}${removed.s}。`}}
  if(service==='temper'){if(runDeck.length){const card=runDeck[Math.floor(Math.random()*runDeck.length)],before=card.r;card.ri=Math.min(14,card.ri+2);card.r=ranks[card.ri-2];$('#shop-note').textContent=`${before}${card.s} 已重刻为 ${card.r}${card.s}，下场战斗生效。`}}
  if(service==='breath'){extraDiscard=1;$('#shop-note').textContent='下一场战斗将拥有 1 次额外弃牌。'}
  item.classList.add('sold');const button=item.querySelector('button');button.disabled=true;button.textContent='已购买';updateShopButtons();
}
function nextBattle(){battleIndex++;battlePlayed=0;score=0;hands=4;discards=3+extraDiscard;extraDiscard=0;earnedThisBattle=0;inputLocked=true;currentEncounter=null;lastHandType=null;perfectEchoUsed=new Set();setupBattleDeck();$('#shop-dialog').close();$('#encounter-title').textContent=battleIndex===2?'Boss · 真镜':'Boss';$('#message').innerHTML='<span></span>新牌库已洗牌，等待揭示本场规则。';$('#log').innerHTML='';addLog(`进入镜厅节点 ${battleIndex+1}，已生成独立牌库。`);document.querySelector('.battle-stage').classList.add('node-flash');setTimeout(()=>document.querySelector('.battle-stage').classList.remove('node-flash'),750);render();window.openBossReveal?.()}
function renderPersonaLibrary(){
  $('#loadout-slots').innerHTML=new Array(4).fill(null).map((_,index)=>{const p=personaPool.find(card=>card.id===equippedPersonaIds[index]);return `<div class="loadout-slot ${p?'filled':''}">${p?.portrait?`<span class="loadout-portrait" style="--portrait:url('${p.portrait}')"></span>`:''}<span class="loadout-index">${index+1}</span><div>${p?`<b>${p.name}</b><small>${p.effect}</small>`:'空槽位'}</div></div>`}).join('');
  const mode=$('#persona-mode-filter').value,query=$('#persona-search').value.trim().toLowerCase(),visible=personaPool.filter(p=>(mode==='all'||p.mode===mode)&&(!query||`${p.name}${p.desc}${p.effect}`.toLowerCase().includes(query)));
  $('#persona-library').innerHTML=visible.map(p=>`<button class="library-card ${equippedPersonaIds.includes(p.id)?'equipped':''} ${librarySelectedId===p.id?'selected':''}" data-persona-id="${p.id}">${p.portrait?`<span class="library-portrait" style="--portrait:url('${p.portrait}')"></span>`:''}<span class="mode">${p.mode} · ${p.code}</span><h3>${p.name}</h3><p>${p.desc}</p><b>${p.effect}</b></button>`).join('');
  document.querySelectorAll('[data-persona-id]').forEach(button=>button.onclick=()=>selectPersonaLibrary(button.dataset.personaId));
  const selectedPersona=personaPool.find(p=>p.id===librarySelectedId)||personaPool[0];$('#library-detail-name').textContent=selectedPersona.name;$('#library-detail-tags').innerHTML=`<span>${selectedPersona.mode}</span><span>${selectedPersona.effect}</span>`;$('#library-detail-desc').textContent=selectedPersona.desc;$('#library-toggle-equip').textContent=equippedPersonaIds.includes(selectedPersona.id)?'卸下':'装备';
}
function selectPersonaLibrary(id){librarySelectedId=id;renderPersonaLibrary();window.gameSfx?.('select')}
function togglePersonaEquip(id){const index=equippedPersonaIds.indexOf(id);if(index>=0){equippedPersonaIds.splice(index,1);$('#library-note').textContent='已卸下人格牌。'}else if(equippedPersonaIds.length<4){equippedPersonaIds.push(id);$('#library-note').textContent='已装备到最右侧槽位。'}else{$('#library-note').textContent='四个槽位已满，请先卸下一张人格牌。';window.gameSfx?.('discard');return}renderPersonaLibrary();window.gameSfx?.('select')}
window.openPersonaLibrary=()=>{librarySelectedId=equippedPersonaIds[0]||personaPool[0].id;renderPersonaLibrary();$('#persona-dialog').showModal()};
function saveForgedPersonas(){try{localStorage.setItem('persona-forged-instances',JSON.stringify(personaPool.filter(persona=>Number.isInteger(persona.roll))))}catch{}}
function savePersonaLoadout(){saveForgedPersonas();try{localStorage.setItem('persona-loadout',JSON.stringify(equippedPersonaIds))}catch{}$('#persona-dialog').close();render()}
function deckCardsForTab(){return deckTab==='used'?usedCards:deckTab==='discarded'?discardedCards:[...hand,...deck]}
function renderDeckDialog(){
  const cards=deckCardsForTab();document.querySelectorAll('[data-deck-tab]').forEach(button=>button.classList.toggle('active',button.dataset.deckTab===deckTab));$('#deck-total').textContent=cards.length;$('#deck-selectable').textContent=deckTab==='deck'?cards.length:0;$('#deck-target-mode').textContent=deckTargetMode?'取消目标选择':'选择强化目标';
  $('#deck-grid').innerHTML=cards.map(card=>`<button class="deck-item ${card.c} ${deckSelectedUid===card.uid?'selected':''}" data-deck-uid="${card.uid}" ${deckTab!=='deck'||!deckTargetMode?'disabled':''}><b>${card.r}</b><span>${card.s}</span>${card.bonus?`<em>+${card.bonus}</em>`:''}</button>`).join('')||'<p class="deck-empty">这里暂时没有牌。</p>';
  document.querySelectorAll('[data-deck-uid]').forEach(button=>button.onclick=()=>selectDeckTarget(button.dataset.deckUid));$('#deck-confirm').disabled=!deckTargetMode||!deckSelectedUid;
}
function openDeckDialog(returnToReport=false){deckReturnToReport=returnToReport;deckTab='deck';deckTargetMode=false;deckSelectedUid=null;if(returnToReport&&$('#report-dialog').open)$('#report-dialog').close();renderDeckDialog();$('#deck-dialog').showModal()}
function selectDeckTarget(uid){if(!deckTargetMode)return;deckSelectedUid=uid;const card=[...hand,...deck].find(item=>item.uid===uid);$('#deck-detail-card').textContent=card?`${card.s} ${card.r}`:'—';$('#deck-detail-name').textContent=card?`${card.r}${card.s} · 强化目标`:'尚未选择';$('#deck-detail-desc').textContent=card?'确认后，该牌在本局每次计分时提供 +3 基础筹码。':'选择一张牌。';renderDeckDialog()}
function confirmDeckTarget(){const card=[...hand,...deck].find(item=>item.uid===deckSelectedUid);if(card){card.bonus=(card.bonus||0)+3;const template=runDeck.find(item=>item.templateId===card.templateId);if(template)template.bonus=(template.bonus||0)+3;$('#message').innerHTML=`<span></span>${card.r}${card.s} 已获得 +3 计分筹码，后续战斗保留。`;addLog(`<strong>牌库强化</strong> · ${card.r}${card.s} +3`);window.gameSfx?.('forge')}closeDeckDialog();render()}
function closeDeckDialog(){if($('#deck-dialog').open)$('#deck-dialog').close();if(deckReturnToReport){deckReturnToReport=false;$('#report-dialog').showModal()}}
function openReport(){
  currentPersonaReport=buildPersonaReport();const report=currentPersonaReport;$('#report-title').textContent=report.title;$('#report-tags').innerHTML=report.tags.map(tag=>`<span>${tag}</span>`).join('');$('#report-copy').textContent=report.copy;
  $('#report-metrics').innerHTML=report.metricDefs.map(([key,label])=>`<div class="report-metric"><span>${label}</span><i style="--value:${report.metrics[key]}%"></i><b>${report.metrics[key]}%</b></div>`).join('');$('#report-evidence').innerHTML=report.evidence.map(text=>`<li>${text}</li>`).join('');$('#report-dialog').showModal();window.gameSfx?.('win')
}
const forgeModes=['映照','偏转','裂变'];
const forgePools=[['observer','collector','restraint','commitment'],['wanderer','resonance','commitment'],['pathfinder','purger','collector']];
function personaBehaviorMatch(persona,modeIndex){
  const m=currentPersonaReport?.metrics||{},dominant=currentPersonaReport?.dominantType||'高牌',structured=['对子','两对','三条','葫芦','四条'].includes(dominant),scores={observer:(dominant.includes('顺')?75:25)+(m.focus||0)*.2,collector:(structured?70:25)+(m.focus||0)*.2,restraint:(dominant==='高牌'?70:20)+(m.reserve||0)*.25,commitment:(m.overkill||0)*.45+(100-(m.reserve||0))*.35+20,wanderer:(m.diversity||0)*.55+(m.adaptation||0)*.35+10,resonance:(m.suit||0)*.7+20,pathfinder:(m.volatility||0)*.5+(100-(m.reserve||0))*.25+(currentPersonaReport?.forgeBias.risk||0)*.25,purger:(m.discard||0)*.55+(m.volatility||0)*.25+20};
  let match=scores[persona.id]||30;if(modeIndex===1)match=match*.65+(100-(m.focus||0))*.35;if(modeIndex===2)match=match*.55+(currentPersonaReport?.forgeBias.risk||0)*.45;return pct(match)
}
function forgeTier(roll){return roll===20?'完美闪光':roll>=16?'闪光':roll>=11?'高阶':roll>=6?'强化':'基础'}
function forgeValue(effectType,roll){const index=roll<=5?0:roll<=10?1:roll<=15?2:3,values={chips:[20,35,55,80],mult:[2,4,7,10],xmult:[1.1,1.2,1.35,1.5]};return values[effectType][index]}
function personaTriggerText(baseId){return{observer:'形成顺子时',wanderer:'一手牌包含至少 2 种花色时',pathfinder:'仅打出 2 张牌时',restraint:'仅打出 1 张牌时',collector:'形成对子或更高同点结构时',resonance:'形成同花或同花顺时',commitment:'一次打满 5 张牌时',purger:'一次弃掉至少 4 张牌后的下一手'}[baseId]||'条件成立时'}
function forgePersonaInstance(template,roll,modeIndex,match){
  const value=forgeValue(template.effectType,roll),tier=forgeTier(roll),valueText=template.effectType==='chips'?`+${value} 筹码`:template.effectType==='mult'?`+${value} 倍率`:`最终倍率 ×${value}`,perfectEcho=roll===20,baseId=template.baseId||template.id;
  return{...template,id:`forge-${Date.now()}-${modeIndex}-${Math.random().toString(36).slice(2,7)}`,baseId,mode:forgeModes[modeIndex],code:`D20_${roll}_${baseId.toUpperCase()}`,value,tier,roll,match,perfectEcho,effect:`${personaTriggerText(baseId)} ${valueText}`,desc:`${personaTriggerText(baseId)}，${valueText}。${perfectEcho?'本场首次成功触发时额外回响一次。':''}`}
}
function recommendedForgeIndex(){return forgeResults.reduce((best,result,index)=>result.match>forgeResults[best].match?index:best,0)}
function renderForge(){
  document.querySelectorAll('[data-forge-tab]').forEach((tab,index)=>{tab.classList.toggle('active',index===forgeStep&&forgeStep<3);tab.classList.toggle('done',index<forgeStep)});
  $('#forge-generated').innerHTML=new Array(3).fill(null).map((_,index)=>{const result=forgeResults[index];return result?`<div class="forge-slot filled"><small>${forgeModes[index]} · D20 ${result.roll} · ${result.persona.tier}</small><b>${result.persona.name}</b><span>${result.persona.effect}</span></div>`:`<div class="forge-slot"><small>${forgeModes[index]}</small><b>＋</b><span>等待生成</span></div>`}).join('');
  const next=$('#forge-next');next.disabled=false;next.querySelector('span').textContent=forgeStep<3?'投掷 D20':'进入三选一';next.querySelector('small').textContent=forgeStep<3?`生成${forgeModes[forgeStep]}结果`:'查看三张完整人格牌';
}
function setPersonaPortrait(element,persona){element.classList.toggle('has-art',Boolean(persona?.portrait));if(persona?.portrait)element.style.setProperty('--portrait',`url('${persona.portrait}')`);else element.style.removeProperty('--portrait')}
function openForge(){if(!currentPersonaReport)currentPersonaReport=buildPersonaReport();forgeStep=0;forgeResults=[];$('#summary').textContent=`画像倾向：${currentPersonaReport.tags.join('、')}。D20 决定强度，行为匹配决定机制候选。`;$('#forge-roll-value').textContent='?';$('#forge-point').textContent='—';$('#forge-tier').textContent='等待投掷';$('#forge-mode-label').textContent='映照结果';$('#forge-result-name').textContent='尚未生成';$('#forge-result-desc').textContent='投掷 D20，生成符合本局行为画像的人格牌。';setPersonaPortrait(document.querySelector('.forge-avatar'),null);renderForge();$('#forge-dialog').showModal();window.gameSfx?.('forge')}
async function rollForge(){
  if(forgeStep>=3)return;const step=forgeStep,dice=document.querySelector('.d20-shape'),roll=Math.floor(Math.random()*20)+1,pool=forgePools[step].map(id=>personaPool.find(p=>p.id===id)).filter(Boolean),used=new Set(forgeResults.map(result=>result.persona.baseId));let candidates=pool.filter(persona=>!used.has(persona.baseId||persona.id));if(!candidates.length)candidates=personaPool.filter(persona=>!persona.roll&&!used.has(persona.baseId||persona.id));candidates.sort((a,b)=>personaBehaviorMatch(b,step)-personaBehaviorMatch(a,step));const template=candidates[0],match=personaBehaviorMatch(template,step),persona=forgePersonaInstance(template,roll,step,match);
  $('#forge-next').disabled=true;dice.classList.remove('rolling');void dice.offsetWidth;dice.classList.add('rolling');window.gameSfx?.('select');await wait(650);$('#forge-roll-value').textContent=roll;$('#forge-point').textContent=roll;$('#forge-tier').textContent=forgeTier(roll);$('#forge-mode-label').textContent=`${forgeModes[step]}结果 · 匹配 ${match}%`;$('#forge-result-name').textContent=persona.name;$('#forge-result-desc').textContent=persona.desc;setPersonaPortrait(document.querySelector('.forge-avatar'),persona);forgeResults.push({roll,persona,match});forgeStep++;renderForge();
}
function forgeNextAction(){forgeStep<3?rollForge():openPersonaChoice()}
function renderPersonaChoice(){
  const recommended=recommendedForgeIndex();$('#choice-cards').innerHTML=forgeResults.map((result,index)=>`<button class="choice-card ${index===recommended?'recommended':''} ${index===choiceSelectedIndex?'selected':''}" data-choice-index="${index}"><div class="choice-portrait ${result.persona.portrait?'has-art':''}" ${result.persona.portrait?`style="--portrait:url('${result.persona.portrait}')"`:''}></div><small>${forgeModes[index]} · D20 ${result.roll} · 匹配 ${result.match}%</small><h3>${result.persona.name}</h3><div class="acquire-tags"><span>${result.persona.mode}</span><span>${result.persona.effect}</span></div><p>${result.persona.desc}</p></button>`).join('');document.querySelectorAll('[data-choice-index]').forEach(button=>button.onclick=()=>{choiceSelectedIndex=Number(button.dataset.choiceIndex);renderPersonaChoice();window.gameSfx?.('select')});const result=forgeResults[choiceSelectedIndex],isRecommended=choiceSelectedIndex===recommended;$('#choice-name').textContent=result.persona.name;$('#choice-tags').innerHTML=`<span>${result.persona.mode}</span><span>D20 ${result.roll}</span><span>匹配 ${result.match}%</span>`;$('#choice-desc').textContent=result.persona.desc;$('#choice-reason').textContent=isRecommended?`本地画像显示“${currentPersonaReport.tags.join('、')}”是本局主要倾向；该候选匹配度最高。`:`该候选匹配度为 ${result.match}%，提供与主要倾向不同的成长方向。`;$('#choice-confirm').disabled=false;
}
function openPersonaChoice(){choiceSelectedIndex=recommendedForgeIndex();$('#forge-dialog').close();renderPersonaChoice();$('#choice-dialog').showModal()}
function confirmPersonaChoice(){const result=forgeResults[choiceSelectedIndex];if(!result)return;if(!personaPool.some(persona=>persona.id===result.persona.id))personaPool.push(result.persona);saveForgedPersonas();$('#choice-dialog').close();openAcquire(result.persona)}
function returnToForge(){if($('#choice-dialog').open)$('#choice-dialog').close();$('#forge-dialog').showModal()}
function renderAcquireLoadout(){
  $('#acquire-loadout').innerHTML=new Array(4).fill(null).map((_,index)=>{const persona=personaPool.find(p=>p.id===equippedPersonaIds[index]);return persona?`<div class="acquire-slot filled"><div class="slot-portrait ${persona.portrait?'has-art':''}" ${persona.portrait?`style="--portrait:url('${persona.portrait}')"`:''}></div><b>${String(index+1).padStart(2,'0')} · ${persona.name}</b><small>${persona.effect}</small></div>`:`<div class="acquire-slot"><b>${String(index+1).padStart(2,'0')}</b><span>＋ 空位</span></div>`}).join('');
}
function openAcquire(persona){acquiredPersona=persona;$('#forge-dialog').close();$('#acquire-name').textContent=persona.name;$('#acquire-tags').innerHTML=`<span>${persona.mode}</span><span>D20 ${persona.roll}</span><span>${persona.tier}</span>`;$('#acquire-desc').textContent=persona.desc;$('#acquire-detail-name').textContent=persona.name;$('#acquire-detail-desc').textContent=persona.desc;setPersonaPortrait(document.querySelector('.acquire-portrait'),persona);renderAcquireLoadout();$('#acquire-dialog').showModal();window.gameSfx?.('win')}
function finishAcquire(){const dialog=$('#acquire-dialog');if(dialog.open)dialog.close();reset();window.goMainMenuFromRun?.()}
function equipAcquired(){if(acquiredPersona&&!equippedPersonaIds.includes(acquiredPersona.id)){if(equippedPersonaIds.length<4)equippedPersonaIds.push(acquiredPersona.id);else equippedPersonaIds[3]=acquiredPersona.id;saveForgedPersonas();try{localStorage.setItem('persona-loadout',JSON.stringify(equippedPersonaIds))}catch{}}finishAcquire()}
window.openBossReveal=()=>{if(!currentEncounter)prepareEncounter();inputLocked=true;$('#cards').classList.add('opening-deal-pending');render();const dialog=$('#boss-reveal-dialog');if(!dialog.open)dialog.showModal()};
async function startBossBattle(){inputLocked=true;$('#boss-reveal-dialog').close();$('#message').innerHTML='<span></span>正在发放起始手牌……';render();await dealOpeningHandAnimated();recordBattleStart();inputLocked=false;$('#message').innerHTML=`<span></span>规则已揭示。选择至多 ${currentEncounter.event.maxSelection} 张牌开始战斗。`;addLog(`<strong>Boss 规则</strong> · ${currentEncounter.rule.name}：${describeEncounterEffect(currentEncounter.rule)}`);addLog(`<strong>介入事件</strong> · ${currentEncounter.event.name}：${describeEncounterEffect(currentEncounter.event)}`);render();window.gameSfx?.('select')}
function openHandRules(returnToBoss=false){reopenBossAfterRules=returnToBoss;if(returnToBoss&&$('#boss-reveal-dialog').open)$('#boss-reveal-dialog').close();$('#hand-rules-dialog').showModal()}
function closeHandRules(){if($('#hand-rules-dialog').open)$('#hand-rules-dialog').close();if(reopenBossAfterRules){reopenBossAfterRules=false;$('#boss-reveal-dialog').showModal()}}
function cancelForge(){if($('#forge-dialog').open)$('#forge-dialog').close();reset();window.goMainMenuFromRun?.()}
$('#sort-by-rank').onclick=()=>setHandSort('rank');
$('#sort-by-suit').onclick=()=>setHandSort('suit');
try{const forged=JSON.parse(localStorage.getItem('persona-forged-instances')||'[]');if(Array.isArray(forged))forged.filter(persona=>persona&&persona.id&&persona.baseId&&Number.isInteger(persona.roll)).forEach(persona=>{const template=personaPool.find(existing=>existing.id===persona.baseId);const hydrated={...persona,portrait:persona.portrait||template?.portrait,tone:persona.tone||template?.tone};if(!personaPool.some(existing=>existing.id===hydrated.id))personaPool.push(hydrated)})}catch{}
$('#play-btn').onclick=play;$('#discard-btn').onclick=discard;$('#new-run').onclick=reset;$('#dialog-x').onclick=cancelForge;$('#forge-next').onclick=forgeNextAction;$('#boss-start').onclick=startBossBattle;$('#boss-view-rules').onclick=()=>openHandRules(true);$('#acquire-equip').onclick=equipAcquired;$('#acquire-store').onclick=finishAcquire;$('#acquire-later').onclick=finishAcquire;$('#shop-leave').onclick=nextBattle;$('#persona-close').onclick=()=>$('#persona-dialog').close();$('#persona-done').onclick=savePersonaLoadout;$('#library-toggle-equip').onclick=()=>togglePersonaEquip(librarySelectedId);$('#persona-mode-filter').onchange=renderPersonaLibrary;$('#persona-search').oninput=renderPersonaLibrary;$('#result-primary').onclick=continueAfterSettlement;$('#result-retry').onclick=retryAfterSettlement;$('#result-menu').onclick=menuAfterSettlement;$('#open-hand-rules').onclick=()=>openHandRules(false);$('#hand-rules-close').onclick=closeHandRules;$('#hand-rules-done').onclick=closeHandRules;$('#table-pile').onclick=()=>{if(!inputLocked)openDeckDialog(false)};$('#table-pile').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&!inputLocked){e.preventDefault();openDeckDialog(false)}};$('#deck-close').onclick=closeDeckDialog;$('#deck-done').onclick=closeDeckDialog;$('#deck-target-mode').onclick=()=>{deckTargetMode=!deckTargetMode;deckSelectedUid=null;renderDeckDialog()};$('#deck-confirm').onclick=confirmDeckTarget;document.querySelectorAll('[data-deck-tab]').forEach(button=>button.onclick=()=>{deckTab=button.dataset.deckTab;deckSelectedUid=null;renderDeckDialog()});$('#choice-confirm').onclick=confirmPersonaChoice;$('#choice-back').onclick=returnToForge;$('#report-details').onclick=()=>openDeckDialog(true);$('#report-forge').onclick=()=>{$('#report-dialog').close();openForge()};document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>buyService(b.dataset.buy));document.addEventListener('keydown',e=>{const battleVisible=!$('#battle-screen').classList.contains('hidden'),rulesOpen=$('#hand-rules-dialog').open||$('#boss-reveal-dialog').open;if(battleVisible&&e.code==='Space'&&!rulesOpen&&!$('#play-btn').disabled&&!$('#shop-dialog').open&&!$('#forge-dialog').open&&!$('#settlement-dialog').open&&!$('#deck-dialog').open){e.preventDefault();play()}if(battleVisible&&e.key.toLowerCase()==='d'&&!rulesOpen&&!$('#discard-btn').disabled&&!$('#shop-dialog').open&&!$('#settlement-dialog').open&&!$('#deck-dialog').open)discard()});try{const saved=JSON.parse(localStorage.getItem('persona-loadout')||'null');if(Array.isArray(saved))equippedPersonaIds=saved.filter(id=>personaPool.some(p=>p.id===id)).slice(0,4)}catch{}reset();

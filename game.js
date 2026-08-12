const suits = [['♠','black'],['♥','red'],['♦','red'],['♣','black']];
const ranks = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const personaPool = [
  {id:'observer',mode:'映照',name:'终局观察者',code:'PERSONA_01',tone:'#54445f',desc:'顺子成立时，+45 基础分。',effect:'顺子 +45'},
  {id:'wanderer',mode:'偏转',name:'花色漫游者',code:'PERSONA_02',tone:'#797284',desc:'一手牌包含至少 2 种花色时，+2 倍率。',effect:'多花色 +2 倍率'},
  {id:'pathfinder',mode:'裂变',name:'险境寻路者',code:'PERSONA_03',tone:'#7f787f',desc:'仅打出 2 张牌时，最终得分 ×1.5。',effect:'双牌 ×1.5'},
  {id:'restraint',mode:'映照',name:'克制的赌徒',code:'PERSONA_04',tone:'#48414f',desc:'仅打出 1 张牌时，+35 基础分。',effect:'单牌 +35'},
  {id:'collector',mode:'映照',name:'结构收藏家',code:'PERSONA_05',tone:'#654857',desc:'打出的牌形成对子或更高同点结构时，+25 基础分。',effect:'成对 +25'},
  {id:'resonance',mode:'偏转',name:'同色共鸣者',code:'PERSONA_06',tone:'#3e5868',desc:'形成同花或同花顺时，+3 倍率。',effect:'同花 +3 倍率'},
  {id:'commitment',mode:'偏转',name:'满手承诺者',code:'PERSONA_07',tone:'#6b5947',desc:'一次打满 5 张牌时，+40 基础分。',effect:'五张 +40'},
  {id:'purger',mode:'裂变',name:'断舍离者',code:'PERSONA_08',tone:'#4d3e61',desc:'一次弃掉至少 4 张牌后，下一手 +3 倍率。',effect:'大弃牌蓄力'}
];
let equippedPersonaIds=['observer','wanderer','pathfinder','restraint'];
let deck=[],hand=[],selected=new Set(),currentPlayed=[],usedCards=[],discardedCards=[],animatePlayed=false,inputLocked=false,usedCount=0,discardBoost=0,score=0,hands=4,discards=3,played=0,suitPlays=0,pairs=0;
let battleIndex=0,coins=0,earnedThisBattle=0,extraDiscard=0,bossOpeningBonus=0;
let forgeStep=0,forgeResults=[],acquiredPersona=null,reopenBossAfterRules=false;
let librarySelectedId='observer',deckTab='deck',deckTargetMode=false,deckSelectedUid=null,deckReturnToReport=false,choiceSelectedIndex=0;
const battleTargets=[280,420,620];
const $=s=>document.querySelector(s);

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function reset(){let uid=0;deck=shuffle(ranks.flatMap((r,ri)=>suits.map(([s,c],si)=>({r,ri:ri+2,s,c,si,uid:`card-${uid++}`,bonus:0}))));hand=[];selected.clear();currentPlayed=[];usedCards=[];discardedCards=[];inputLocked=false;usedCount=0;discardBoost=0;score=0;hands=4;discards=3;played=0;suitPlays=0;pairs=0;battleIndex=0;coins=0;earnedThisBattle=0;extraDiscard=0;$('#log').innerHTML='';addLog('镜厅已开启，Boss 正在观察。');drawTo(8);render()}
function drawTo(n){while(hand.length<n&&deck.length)hand.push(deck.pop())}
function toggle(i){if(inputLocked)return;selected.has(i)?selected.delete(i):selected.size<5&&selected.add(i);render()}
function evaluate(cards){
  const values=cards.map(c=>c.ri).sort((a,b)=>a-b),counts={};cards.forEach(c=>counts[c.ri]=(counts[c.ri]||0)+1);
  const amounts=Object.values(counts).sort((a,b)=>b-a),flush=cards.length===5&&cards.every(c=>c.si===cards[0].si),uniq=[...new Set(values)];
  const straight=cards.length===5&&uniq.length===5&&(uniq[4]-uniq[0]===4||JSON.stringify(uniq)==='[2,3,4,5,14]');
  let type='高牌',chips=Math.max(...values)+5,mult=1;
  if(flush&&straight){type='同花顺';chips=100;mult=8}else if(amounts[0]===4){type='四条';chips=60;mult=7}else if(amounts[0]===3&&amounts[1]===2){type='葫芦';chips=45;mult=4}else if(flush){type='同花';chips=35;mult=4}else if(straight){type='顺子';chips=30;mult=4}else if(amounts[0]===3){type='三条';chips=20;mult=3}else if(amounts[0]===2&&amounts[1]===2){type='两对';chips=15;mult=2}else if(amounts[0]===2){type='对子';chips=10;mult=2}
  return{type,chips,mult,flush,straight,pair:amounts[0]>=2};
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
  const target=battleTargets[battleIndex];$('#score').textContent=score;$('#target').textContent=target;$('#hands').textContent=hands;$('#discards').textContent=discards;$('#earned-coins').textContent=earnedThisBattle;$('#current-coins').textContent=coins;$('#deck-count').textContent=deck.length;$('#used-count').textContent=usedCount;$('#progress').style.width=Math.min(100,score/target*100)+'%';$('#run-node').textContent=`镜厅节点 ${battleIndex+1} / 3 · THE MIRROR KEEPER`;
  const equipped=equippedPersonaIds.map(id=>personaPool.find(p=>p.id===id)).filter(Boolean);$('#personas').innerHTML=equipped.map((p,index)=>`<article class="persona"><div class="portrait" style="--tone:${p.tone}"><span></span></div><div class="persona-copy"><small>${['I','II','III','IV'][index]} · ${p.mode}</small><h3>${p.name}</h3><b class="persona-effect">${p.effect}</b></div></article>`).join('');
  renderPlayedCards();
  $('#cards').innerHTML='';hand.forEach((card,i)=>{const d=document.createElement('button');d.className=`card playing-card ${card.c} ${selected.has(i)?'selected':''}`;d.dataset.uid=card.uid;d.setAttribute('aria-label',`${card.r}${card.s}`);d.innerHTML=cardFace(card);d.onclick=()=>toggle(i);$('#cards').append(d)});$('#cards').classList.toggle('flow-locked',inputLocked);
  $('#play-btn').disabled=inputLocked||!selected.size||!hands;$('#discard-btn').disabled=inputLocked||!selected.size||!discards;updatePreview();
}
function updatePreview(){const cards=[...selected].map(i=>hand[i]);if(!cards.length){$('#preview-type').textContent='等待选择';$('#preview-chips').textContent='—';$('#preview-mult').textContent='×—';$('#preview-score').textContent='—';return}const e=evaluate(cards),savedBoost=discardBoost,cardBonus=cards.reduce((sum,card)=>sum+(card.bonus||0),0),applied=applyPersonaEffects(cards,e,e.chips+cardBonus,e.mult);discardBoost=savedBoost;let total=Math.round(applied.chips*applied.mult*applied.xmult);if(e.flush)total=Math.round(total*1.25);$('#preview-type').textContent=e.type;$('#preview-chips').textContent=applied.chips;$('#preview-mult').textContent=`×${applied.mult}${applied.xmult!==1?` ×${applied.xmult}`:''}`;$('#preview-score').textContent=total}
function addLog(text){const li=document.createElement('li');li.innerHTML=text;$('#log').prepend(li)}
function removeSelected(){hand=hand.filter((_,i)=>!selected.has(i));selected.clear()}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function collectPlayedCards(){
  const pile=$('#table-pile'),target=pile.getBoundingClientRect(),cards=[...document.querySelectorAll('#played-cards .played-card')];if(!cards.length)return;
  pile.classList.add('receiving');
  await Promise.all(cards.map(async(card,index)=>{await wait(index*85);const rect=card.getBoundingClientRect(),dx=target.left+20-(rect.left+rect.width/2),dy=target.top+26-(rect.top+rect.height/2);const animation=card.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${dx}px,${dy}px) scale(.22) rotate(${index%2?18:-18}deg)`,opacity:.15}],{duration:420,easing:'cubic-bezier(.55,.05,.7,.25)',fill:'forwards'});await animation.finished.catch(()=>{})}));
  usedCount+=cards.length;usedCards.push(...currentPlayed.map(card=>({...card})));currentPlayed=[];pile.classList.remove('receiving');renderPlayedCards();$('#used-count').textContent=usedCount;
}
async function drawCardsAnimated(){
  const pile=$('#table-pile');while(hand.length<8&&deck.length){const card=deck.pop();hand.push(card);render();const element=document.querySelector(`#cards [data-uid="${card.uid}"]`),from=pile.getBoundingClientRect(),to=element?.getBoundingClientRect();if(element&&to){const dx=from.left+20-(to.left+to.width/2),dy=from.top+25-(to.top+to.height/2);const animation=element.animate([{transform:`translate(${dx}px,${dy}px) scale(.35) rotate(-14deg)`,opacity:.15},{transform:'translate(0,0) scale(1) rotate(0)',opacity:1}],{duration:300,easing:'cubic-bezier(.2,.78,.25,1)',fill:'both'});window.gameSfx?.('select');await animation.finished.catch(()=>{})}else await wait(180);await wait(65)}
}
async function dealOpeningHandAnimated(){
  const cards=[...document.querySelectorAll('#cards .playing-card')],pile=$('#table-pile');$('#cards').classList.remove('opening-deal-pending');if(!cards.length)return;
  if(document.documentElement.classList.contains('reduce-motion')){cards.forEach(card=>card.style.opacity='');return}
  const from=pile.getBoundingClientRect();cards.forEach(card=>card.style.opacity='0');$('#cards').classList.add('opening-deal-active');pile.classList.add('dealing');
  await Promise.all(cards.map(async(card,index)=>{await wait(index*115);const to=card.getBoundingClientRect(),endTransform=getComputedStyle(card).transform==='none'?'translate(0,0)':getComputedStyle(card).transform,dx=from.left+from.width/2-(to.left+to.width/2),dy=from.top+from.height/2-(to.top+to.height/2);card.style.opacity='';const animation=card.animate([{transform:`translate(${dx}px,${dy}px) scale(.18) rotate(${-22+index*4}deg)`,opacity:0,filter:'brightness(1.8)'},{offset:.72,opacity:1,filter:'brightness(1.15)'},{transform:endTransform,opacity:1,filter:'brightness(1)'}],{duration:520,easing:'cubic-bezier(.18,.76,.25,1)',fill:'both'});window.gameSfx?.('select');await animation.finished.catch(()=>{});animation.cancel()}));
  $('#cards').classList.remove('opening-deal-active');pile.classList.remove('dealing');
}
function applyPersonaEffects(cards,e,chips,mult){
  let xmult=1,notes=[];const equipped=equippedPersonaIds.map(id=>personaPool.find(p=>p.id===id)).filter(Boolean),uniqueSuits=new Set(cards.map(c=>c.si)).size;
  for(const persona of equipped){
    if(persona.id==='observer'&&e.straight){chips+=45;notes.push(`${persona.name} +45`)}
    if(persona.id==='wanderer'&&uniqueSuits>=2){mult+=2;notes.push(`${persona.name} +2 倍率`)}
    if(persona.id==='pathfinder'&&cards.length===2){xmult*=1.5;notes.push(`${persona.name} ×1.5`)}
    if(persona.id==='restraint'&&cards.length===1){chips+=35;notes.push(`${persona.name} +35`)}
    if(persona.id==='collector'&&e.pair){chips+=25;notes.push(`${persona.name} +25`)}
    if(persona.id==='resonance'&&e.flush){mult+=3;notes.push(`${persona.name} +3 倍率`)}
    if(persona.id==='commitment'&&cards.length===5){chips+=40;notes.push(`${persona.name} +40`)}
    if(persona.id==='purger'&&discardBoost>0){mult+=3;discardBoost=0;notes.push(`${persona.name} 蓄力 +3 倍率`)}
  }
  return{chips,mult,xmult,notes};
}
async function play(){
  if(inputLocked)return;inputLocked=true;
  const cards=[...selected].map(i=>hand[i]),e=evaluate(cards),cardBonus=cards.reduce((sum,card)=>sum+(card.bonus||0),0);currentPlayed=cards.map(card=>({...card}));animatePlayed=true;let applied=applyPersonaEffects(cards,e,e.chips+cardBonus,e.mult),chips=applied.chips,mult=applied.mult,notes=applied.notes;if(cardBonus)notes.push(`牌库强化 +${cardBonus}`);if(bossOpeningBonus){chips+=bossOpeningBonus;notes.push(`先手观测 +${bossOpeningBonus}`);bossOpeningBonus=0}if(new Set(cards.map(c=>c.si)).size>=2)suitPlays++;
  let total=Math.round(chips*mult*applied.xmult);if(e.flush){total=Math.round(total*1.25);notes.push('镜像协议 ×1.25')}
  score+=total;hands--;played++;if(e.pair)pairs++;$('#message').innerHTML=`<span></span>${e.type} · 本次获得 ${total} 分`;addLog(`<strong>${e.type} +${total}</strong>　${notes.join(' / ')}`);removeSelected();render();await wait(620);await collectPlayedCards();await drawCardsAnimated();inputLocked=false;render();if(score>=battleTargets[battleIndex])finish(true);else if(!hands)finish(false)
}
async function discard(){if(inputLocked)return;inputLocked=true;const thrown=[...selected].map(i=>hand[i]),n=thrown.length;discardedCards.push(...thrown.map(card=>({...card})));hand=hand.filter((_,i)=>!selected.has(i));selected.clear();usedCount+=n;if(n>=4&&equippedPersonaIds.includes('purger'))discardBoost=1;discards--;$('#message').innerHTML=`<span></span>已弃掉 ${n} 张牌，正在重新补牌。`;addLog(`弃牌 ${n} 张，剩余 ${discards} 次。${discardBoost?' 断舍离者已蓄力。':''}`);render();await drawCardsAnimated();inputLocked=false;render()}
function finish(win){$('#play-btn').disabled=true;$('#discard-btn').disabled=true;$('#message').innerHTML=`<span></span>${win?'你穿过了这一层镜厅。':'牌局结束，但你的选择已留下倒影。'}`;if(win){earnedThisBattle=6+battleIndex*2+hands;coins+=earnedThisBattle;addLog(`<strong>战斗胜利</strong> · 获得 ${earnedThisBattle} 金币`)}else addLog('<strong>战斗失败</strong> · 行为画像已记录');setTimeout(()=>openSettlement(win),450)}

let settlementWasWin=false;
function openSettlement(win){settlementWasWin=win;const dialog=$('#settlement-dialog'),target=battleTargets[battleIndex];dialog.dataset.result=win?'success':'failure';$('#result-emblem').textContent=win?'♛':'♢';$('#result-overline').textContent=win?'BATTLE VICTORY':'BATTLE FAILED';$('#result-title').textContent=win?'战斗胜利':'战斗失败';$('#result-subtitle').textContent=win?'镜厅暂时承认了你的选择。':'你未能在出牌耗尽前击败 Boss。';$('#result-score').textContent=score;$('#result-target').textContent=target;$('#result-coins').textContent=earnedThisBattle;$('#result-hands').textContent=hands;$('#result-gap').textContent=Math.max(0,target-score);$('#result-primary').textContent=win&&battleIndex<2?'领取奖励':'查看人格报告';dialog.showModal();window.gameSfx?.(win?'win':'discard')}
function continueAfterSettlement(){const dialog=$('#settlement-dialog');dialog.close();if(settlementWasWin&&battleIndex<2)openShop();else openReport()}
function retryAfterSettlement(){$('#settlement-dialog').close();reset();window.openBossReveal?.()}
function menuAfterSettlement(){$('#settlement-dialog').close();reset();window.goMainMenuFromRun?.()}

function openShop(){
  $('#shop-coins').textContent=coins;$('#shop-note').textContent='Boss 的目光暂时离开了牌桌。';
  document.querySelectorAll('.shop-item').forEach(item=>{item.classList.remove('sold');const b=item.querySelector('button');b.disabled=false;b.textContent={trim:'4 金币',temper:'6 金币',breath:'5 金币'}[item.dataset.service]});
  updateShopButtons();$('#shop-dialog').showModal();
}
function updateShopButtons(){const prices={trim:4,temper:6,breath:5};document.querySelectorAll('[data-buy]').forEach(b=>{if(!b.closest('.shop-item').classList.contains('sold'))b.disabled=coins<prices[b.dataset.buy]});$('#shop-coins').textContent=coins}
function buyService(service){
  const prices={trim:4,temper:6,breath:5},item=document.querySelector(`[data-service="${service}"]`);if(coins<prices[service]||item.classList.contains('sold'))return;coins-=prices[service];
  if(service==='trim'){const all=[...deck];if(all.length){let low=Math.min(...all.map(c=>c.ri)),idx=deck.findIndex(c=>c.ri===low),removed=deck.splice(idx,1)[0];$('#shop-note').textContent=`已从牌库移除 ${removed.r}${removed.s}。`}}
  if(service==='temper'){const card=hand[Math.floor(Math.random()*hand.length)];const before=card.r;card.ri=Math.min(14,card.ri+2);card.r=ranks[card.ri-2];$('#shop-note').textContent=`${before}${card.s} 已重刻为 ${card.r}${card.s}。`}
  if(service==='breath'){extraDiscard=1;$('#shop-note').textContent='下一场战斗将拥有 1 次额外弃牌。'}
  item.classList.add('sold');const button=item.querySelector('button');button.disabled=true;button.textContent='已购买';updateShopButtons();
}
function nextBattle(){battleIndex++;score=0;hands=4;discards=3+extraDiscard;extraDiscard=0;earnedThisBattle=0;selected.clear();currentPlayed=[];drawTo(8);$('#shop-dialog').close();$('#encounter-title').textContent=battleIndex===2?'Boss · 真镜':'Boss';$('#message').innerHTML='<span></span>新的镜面升起，规则仍在注视你。';$('#log').innerHTML='';addLog(`进入镜厅节点 ${battleIndex+1}，目标 ${battleTargets[battleIndex]} 分。`);document.querySelector('.battle-stage').classList.add('node-flash');setTimeout(()=>document.querySelector('.battle-stage').classList.remove('node-flash'),750);render();window.openBossReveal?.()}
function renderPersonaLibrary(){
  $('#loadout-slots').innerHTML=new Array(4).fill(null).map((_,index)=>{const p=personaPool.find(card=>card.id===equippedPersonaIds[index]);return `<div class="loadout-slot ${p?'filled':''}"><span class="loadout-index">${index+1}</span><div>${p?`<b>${p.name}</b><small>${p.effect}</small>`:'空槽位'}</div></div>`}).join('');
  const mode=$('#persona-mode-filter').value,query=$('#persona-search').value.trim().toLowerCase(),visible=personaPool.filter(p=>(mode==='all'||p.mode===mode)&&(!query||`${p.name}${p.desc}${p.effect}`.toLowerCase().includes(query)));
  $('#persona-library').innerHTML=visible.map(p=>`<button class="library-card ${equippedPersonaIds.includes(p.id)?'equipped':''} ${librarySelectedId===p.id?'selected':''}" data-persona-id="${p.id}"><span class="mode">${p.mode} · ${p.code}</span><h3>${p.name}</h3><p>${p.desc}</p><b>${p.effect}</b></button>`).join('');
  document.querySelectorAll('[data-persona-id]').forEach(button=>button.onclick=()=>selectPersonaLibrary(button.dataset.personaId));
  const selectedPersona=personaPool.find(p=>p.id===librarySelectedId)||personaPool[0];$('#library-detail-name').textContent=selectedPersona.name;$('#library-detail-tags').innerHTML=`<span>${selectedPersona.mode}</span><span>${selectedPersona.effect}</span>`;$('#library-detail-desc').textContent=selectedPersona.desc;$('#library-toggle-equip').textContent=equippedPersonaIds.includes(selectedPersona.id)?'卸下':'装备';
}
function selectPersonaLibrary(id){librarySelectedId=id;renderPersonaLibrary();window.gameSfx?.('select')}
function togglePersonaEquip(id){const index=equippedPersonaIds.indexOf(id);if(index>=0){equippedPersonaIds.splice(index,1);$('#library-note').textContent='已卸下人格牌。'}else if(equippedPersonaIds.length<4){equippedPersonaIds.push(id);$('#library-note').textContent='已装备到最右侧槽位。'}else{$('#library-note').textContent='四个槽位已满，请先卸下一张人格牌。';window.gameSfx?.('discard');return}renderPersonaLibrary();window.gameSfx?.('select')}
window.openPersonaLibrary=()=>{librarySelectedId=equippedPersonaIds[0]||personaPool[0].id;renderPersonaLibrary();$('#persona-dialog').showModal()};
function savePersonaLoadout(){try{localStorage.setItem('persona-loadout',JSON.stringify(equippedPersonaIds))}catch{}$('#persona-dialog').close();render()}
function deckCardsForTab(){return deckTab==='used'?usedCards:deckTab==='discarded'?discardedCards:[...hand,...deck]}
function renderDeckDialog(){
  const cards=deckCardsForTab();document.querySelectorAll('[data-deck-tab]').forEach(button=>button.classList.toggle('active',button.dataset.deckTab===deckTab));$('#deck-total').textContent=cards.length;$('#deck-selectable').textContent=deckTab==='deck'?cards.length:0;$('#deck-target-mode').textContent=deckTargetMode?'取消目标选择':'选择强化目标';
  $('#deck-grid').innerHTML=cards.map(card=>`<button class="deck-item ${card.c} ${deckSelectedUid===card.uid?'selected':''}" data-deck-uid="${card.uid}" ${deckTab!=='deck'||!deckTargetMode?'disabled':''}><b>${card.r}</b><span>${card.s}</span>${card.bonus?`<em>+${card.bonus}</em>`:''}</button>`).join('')||'<p class="deck-empty">这里暂时没有牌。</p>';
  document.querySelectorAll('[data-deck-uid]').forEach(button=>button.onclick=()=>selectDeckTarget(button.dataset.deckUid));$('#deck-confirm').disabled=!deckTargetMode||!deckSelectedUid;
}
function openDeckDialog(returnToReport=false){deckReturnToReport=returnToReport;deckTab='deck';deckTargetMode=false;deckSelectedUid=null;if(returnToReport&&$('#report-dialog').open)$('#report-dialog').close();renderDeckDialog();$('#deck-dialog').showModal()}
function selectDeckTarget(uid){if(!deckTargetMode)return;deckSelectedUid=uid;const card=[...hand,...deck].find(item=>item.uid===uid);$('#deck-detail-card').textContent=card?`${card.s} ${card.r}`:'—';$('#deck-detail-name').textContent=card?`${card.r}${card.s} · 强化目标`:'尚未选择';$('#deck-detail-desc').textContent=card?'确认后，该牌在本局每次计分时提供 +3 基础筹码。':'选择一张牌。';renderDeckDialog()}
function confirmDeckTarget(){const card=[...hand,...deck].find(item=>item.uid===deckSelectedUid);if(card){card.bonus=(card.bonus||0)+3;$('#message').innerHTML=`<span></span>${card.r}${card.s} 已获得 +3 计分筹码。`;addLog(`<strong>牌库强化</strong> · ${card.r}${card.s} +3`);window.gameSfx?.('forge')}closeDeckDialog();render()}
function closeDeckDialog(){if($('#deck-dialog').open)$('#deck-dialog').close();if(deckReturnToReport){deckReturnToReport=false;$('#report-dialog').showModal()}}
function openReport(){
  const target=battleTargets[battleIndex],completion=Math.min(100,Math.round(score/target*100)),focus=Math.min(96,48+pairs*9+played*4),reserve=Math.max(28,Math.min(94,42+hands*11+discards*7));$('#report-title').textContent=focus>=75?'谨慎的终局者':suitPlays>=2?'灵活的漫游者':'克制的观察者';$('#report-copy').textContent=`你完成了 ${played} 次有效出牌，形成 ${pairs} 次结构牌型，并以 ${completion}% 的目标完成度留下本局人格画像。`;
  const metrics=[['牌型集中度',focus],['资源保留率',reserve],['终局贡献率',completion]];$('#report-metrics').innerHTML=metrics.map(([label,value])=>`<div class="report-metric"><span>${label}</span><i style="--value:${value}%"></i><b>${value}%</b></div>`).join('');$('#report-evidence').innerHTML=`<li>结构牌型形成 ${pairs} 次，多花色策略触发 ${suitPlays} 次</li><li>局终保留 ${hands} 次出牌与 ${discards} 次弃牌</li><li>最终得分 ${score} / ${target}，本局获得 ${coins} 金币</li>`;$('#report-dialog').showModal();window.gameSfx?.('win')
}
const forgeModes=['映照','偏转','裂变'];
const forgePools=[['observer','collector','restraint','commitment'],['wanderer','resonance','commitment'],['pathfinder','purger','collector']];
function forgeTier(roll){return roll>=18?'卓越映像':roll>=14?'清晰映像':roll>=8?'稳定映像':'微弱映像'}
function renderForge(){
  document.querySelectorAll('[data-forge-tab]').forEach((tab,index)=>{tab.classList.toggle('active',index===forgeStep&&forgeStep<3);tab.classList.toggle('done',index<forgeStep)});
  $('#forge-generated').innerHTML=new Array(3).fill(null).map((_,index)=>{const result=forgeResults[index];return result?`<div class="forge-slot filled"><small>${forgeModes[index]} · D20 ${result.roll}</small><b>${result.persona.name}</b><span>${result.persona.effect}</span></div>`:`<div class="forge-slot"><small>${forgeModes[index]}</small><b>＋</b><span>等待生成</span></div>`}).join('');
  const next=$('#forge-next');next.disabled=false;next.querySelector('span').textContent=forgeStep<3?'投掷 D20':'进入三选一';next.querySelector('small').textContent=forgeStep<3?`生成${forgeModes[forgeStep]}结果`:'查看三张完整人格牌';
}
function openForge(){forgeStep=0;forgeResults=[];$('#summary').textContent=`本局完成 ${played} 次有效出牌，${pairs?'结构型组合留下了更清晰的倒影。':'镜厅将依据你的选择铸造人格。'}`;$('#forge-roll-value').textContent='?';$('#forge-point').textContent='—';$('#forge-tier').textContent='等待投掷';$('#forge-mode-label').textContent='映照结果';$('#forge-result-name').textContent='尚未生成';$('#forge-result-desc').textContent='投掷 D20，生成符合本局行为画像的人格牌。';renderForge();$('#forge-dialog').showModal();window.gameSfx?.('forge')}
async function rollForge(){
  if(forgeStep>=3)return;const step=forgeStep,dice=document.querySelector('.d20-shape'),roll=Math.floor(Math.random()*20)+1,pool=forgePools[step].map(id=>personaPool.find(p=>p.id===id)).filter(Boolean),used=new Set(forgeResults.map(result=>result.persona.id));let candidates=pool.filter(persona=>!used.has(persona.id));if(!candidates.length)candidates=personaPool.filter(persona=>!used.has(persona.id));const persona=candidates[(roll-1)%candidates.length];
  $('#forge-next').disabled=true;dice.classList.remove('rolling');void dice.offsetWidth;dice.classList.add('rolling');window.gameSfx?.('select');await wait(650);$('#forge-roll-value').textContent=roll;$('#forge-point').textContent=roll;$('#forge-tier').textContent=forgeTier(roll);$('#forge-mode-label').textContent=`${forgeModes[step]}结果`;$('#forge-result-name').textContent=persona.name;$('#forge-result-desc').textContent=persona.desc;forgeResults.push({roll,persona});forgeStep++;renderForge();
}
function forgeNextAction(){forgeStep<3?rollForge():openPersonaChoice()}
function renderPersonaChoice(){
  const recommended=forgeResults.reduce((best,result,index)=>result.roll>forgeResults[best].roll?index:best,0);$('#choice-cards').innerHTML=forgeResults.map((result,index)=>`<button class="choice-card ${index===recommended?'recommended':''} ${index===choiceSelectedIndex?'selected':''}" data-choice-index="${index}"><div class="choice-portrait"></div><small>${forgeModes[index]} · D20 ${result.roll}</small><h3>${result.persona.name}</h3><div class="acquire-tags"><span>${result.persona.mode}</span><span>${result.persona.effect}</span></div><p>${result.persona.desc}</p></button>`).join('');document.querySelectorAll('[data-choice-index]').forEach(button=>button.onclick=()=>{choiceSelectedIndex=Number(button.dataset.choiceIndex);renderPersonaChoice();window.gameSfx?.('select')});const result=forgeResults[choiceSelectedIndex],isRecommended=choiceSelectedIndex===recommended;$('#choice-name').textContent=result.persona.name;$('#choice-tags').innerHTML=`<span>${result.persona.mode}</span><span>D20 ${result.roll}</span>`;$('#choice-desc').textContent=result.persona.desc;$('#choice-reason').textContent=isRecommended?'该结果的 D20 点数最高，并与本局行为画像最为接近。':'这张牌提供另一种成长方向，可用于改变下一局的出牌节奏。';$('#choice-confirm').disabled=false;
}
function openPersonaChoice(){choiceSelectedIndex=forgeResults.reduce((best,result,index)=>result.roll>forgeResults[best].roll?index:best,0);$('#forge-dialog').close();renderPersonaChoice();$('#choice-dialog').showModal()}
function confirmPersonaChoice(){const result=forgeResults[choiceSelectedIndex];if(!result)return;$('#choice-dialog').close();openAcquire(result.persona)}
function returnToForge(){if($('#choice-dialog').open)$('#choice-dialog').close();$('#forge-dialog').showModal()}
function renderAcquireLoadout(){
  $('#acquire-loadout').innerHTML=new Array(4).fill(null).map((_,index)=>{const persona=personaPool.find(p=>p.id===equippedPersonaIds[index]);return persona?`<div class="acquire-slot filled"><div class="slot-portrait"></div><b>${String(index+1).padStart(2,'0')} · ${persona.name}</b><small>${persona.effect}</small></div>`:`<div class="acquire-slot"><b>${String(index+1).padStart(2,'0')}</b><span>＋ 空位</span></div>`}).join('');
}
function openAcquire(persona){acquiredPersona=persona;$('#forge-dialog').close();$('#acquire-name').textContent=persona.name;$('#acquire-tags').innerHTML=`<span>${persona.mode}</span><span>${persona.effect}</span>`;$('#acquire-desc').textContent=persona.desc;$('#acquire-detail-name').textContent=persona.name;$('#acquire-detail-desc').textContent=persona.desc;renderAcquireLoadout();$('#acquire-dialog').showModal();window.gameSfx?.('win')}
function finishAcquire(){const dialog=$('#acquire-dialog');if(dialog.open)dialog.close();reset();window.goMainMenuFromRun?.()}
function equipAcquired(){if(acquiredPersona&&!equippedPersonaIds.includes(acquiredPersona.id)){if(equippedPersonaIds.length<4)equippedPersonaIds.push(acquiredPersona.id);else equippedPersonaIds[3]=acquiredPersona.id;try{localStorage.setItem('persona-loadout',JSON.stringify(equippedPersonaIds))}catch{}}finishAcquire()}
window.openBossReveal=()=>{bossOpeningBonus=20;inputLocked=true;$('#cards').classList.add('opening-deal-pending');render();const dialog=$('#boss-reveal-dialog');if(!dialog.open)dialog.showModal()};
async function startBossBattle(){bossOpeningBonus=20;inputLocked=true;$('#boss-reveal-dialog').close();$('#message').innerHTML='<span></span>正在发放起始手牌……';render();await dealOpeningHandAnimated();inputLocked=false;$('#message').innerHTML='<span></span>规则已揭示。选择至多 5 张牌开始战斗。';addLog('<strong>Boss 规则</strong> · 首手 +20 基础筹码，同花 ×1.25');render();window.gameSfx?.('select')}
function openHandRules(returnToBoss=false){reopenBossAfterRules=returnToBoss;if(returnToBoss&&$('#boss-reveal-dialog').open)$('#boss-reveal-dialog').close();$('#hand-rules-dialog').showModal()}
function closeHandRules(){if($('#hand-rules-dialog').open)$('#hand-rules-dialog').close();if(reopenBossAfterRules){reopenBossAfterRules=false;$('#boss-reveal-dialog').showModal()}}
function cancelForge(){if($('#forge-dialog').open)$('#forge-dialog').close();reset();window.goMainMenuFromRun?.()}
$('#play-btn').onclick=play;$('#discard-btn').onclick=discard;$('#new-run').onclick=reset;$('#dialog-x').onclick=cancelForge;$('#forge-next').onclick=forgeNextAction;$('#boss-start').onclick=startBossBattle;$('#boss-view-rules').onclick=()=>openHandRules(true);$('#acquire-equip').onclick=equipAcquired;$('#acquire-store').onclick=finishAcquire;$('#acquire-later').onclick=finishAcquire;$('#shop-leave').onclick=nextBattle;$('#persona-close').onclick=()=>$('#persona-dialog').close();$('#persona-done').onclick=savePersonaLoadout;$('#library-toggle-equip').onclick=()=>togglePersonaEquip(librarySelectedId);$('#persona-mode-filter').onchange=renderPersonaLibrary;$('#persona-search').oninput=renderPersonaLibrary;$('#result-primary').onclick=continueAfterSettlement;$('#result-retry').onclick=retryAfterSettlement;$('#result-menu').onclick=menuAfterSettlement;$('#open-hand-rules').onclick=()=>openHandRules(false);$('#hand-rules-close').onclick=closeHandRules;$('#hand-rules-done').onclick=closeHandRules;$('#table-pile').onclick=()=>{if(!inputLocked)openDeckDialog(false)};$('#table-pile').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&!inputLocked){e.preventDefault();openDeckDialog(false)}};$('#deck-close').onclick=closeDeckDialog;$('#deck-done').onclick=closeDeckDialog;$('#deck-target-mode').onclick=()=>{deckTargetMode=!deckTargetMode;deckSelectedUid=null;renderDeckDialog()};$('#deck-confirm').onclick=confirmDeckTarget;document.querySelectorAll('[data-deck-tab]').forEach(button=>button.onclick=()=>{deckTab=button.dataset.deckTab;deckSelectedUid=null;renderDeckDialog()});$('#choice-confirm').onclick=confirmPersonaChoice;$('#choice-back').onclick=returnToForge;$('#report-details').onclick=()=>openDeckDialog(true);$('#report-forge').onclick=()=>{$('#report-dialog').close();openForge()};document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>buyService(b.dataset.buy));document.addEventListener('keydown',e=>{const battleVisible=!$('#battle-screen').classList.contains('hidden'),rulesOpen=$('#hand-rules-dialog').open||$('#boss-reveal-dialog').open;if(battleVisible&&e.code==='Space'&&!rulesOpen&&!$('#play-btn').disabled&&!$('#shop-dialog').open&&!$('#forge-dialog').open&&!$('#settlement-dialog').open&&!$('#deck-dialog').open){e.preventDefault();play()}if(battleVisible&&e.key.toLowerCase()==='d'&&!rulesOpen&&!$('#discard-btn').disabled&&!$('#shop-dialog').open&&!$('#settlement-dialog').open&&!$('#deck-dialog').open)discard()});try{const saved=JSON.parse(localStorage.getItem('persona-loadout')||'null');if(Array.isArray(saved))equippedPersonaIds=saved.filter(id=>personaPool.some(p=>p.id===id)).slice(0,4)}catch{}reset();

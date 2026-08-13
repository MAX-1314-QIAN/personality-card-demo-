const screens={menu:document.querySelector('#main-menu'),settings:document.querySelector('#settings-screen'),battle:document.querySelector('#battle-screen')};
let previousScreen='menu',runStarted=false;
function showScreen(name){Object.values(screens).forEach(screen=>screen.classList.add('hidden'));screens[name].classList.remove('hidden');screens[name].classList.remove('screen-enter');void screens[name].offsetWidth;screens[name].classList.add('screen-enter');document.body.dataset.screen=name}
function openSettings(){previousScreen=screens.battle.classList.contains('hidden')?'menu':'battle';document.querySelector('#return-main-menu').classList.toggle('hidden',previousScreen!=='battle');loadSettings();showScreen('settings')}
function closeSettings(){showScreen(previousScreen)}
function startRun(){reset();runStarted=true;showScreen('battle');window.openBossReveal?.()}
window.goMainMenuFromRun=()=>{runStarted=false;showScreen('menu');document.querySelector('#menu-hint').textContent='上一局已经结束，可以开始新的牌局'};
const defaults={brightness:100,volume:80,motion:true,shake:true};
function readControls(){return{brightness:Number(document.querySelector('#brightness').value),volume:Number(document.querySelector('#master-volume').value),motion:document.querySelector('#ui-motion').checked,shake:document.querySelector('#screen-shake').checked}}
function writeControls(settings){document.querySelector('#brightness').value=settings.brightness;document.querySelector('#master-volume').value=settings.volume;document.querySelector('#ui-motion').checked=settings.motion;document.querySelector('#screen-shake').checked=settings.shake;updateSettingPreview()}
function loadSettings(){let saved=defaults;try{saved={...defaults,...JSON.parse(localStorage.getItem('persona-settings')||'{}')}}catch{}writeControls(saved)}
function updateSettingPreview(){const values=readControls();document.querySelector('#brightness-value').textContent=values.brightness+'%';document.querySelector('#volume-value').textContent=values.volume+'%';document.documentElement.style.filter=`brightness(${values.brightness}%)`;document.documentElement.classList.toggle('reduce-motion',!values.motion);document.documentElement.classList.toggle('allow-shake',values.motion&&values.shake)}
function saveSettings(){const values=readControls();localStorage.setItem('persona-settings',JSON.stringify(values));updateSettingPreview();closeSettings()}
document.querySelector('#start-game').onclick=startRun;
document.querySelector('#continue-game').onclick=()=>runStarted?showScreen('battle'):document.querySelector('#menu-hint').textContent='当前没有可继续的牌局';
document.querySelector('#open-settings').onclick=openSettings;
document.querySelector('.gear').onclick=openSettings;
document.querySelector('#settings-back').onclick=()=>{loadSettings();closeSettings()};
document.querySelector('#settings-cancel').onclick=()=>{loadSettings();closeSettings()};
document.querySelector('#settings-save').onclick=saveSettings;
document.querySelector('#settings-default').onclick=()=>writeControls(defaults);
document.querySelector('#return-main-menu').onclick=()=>{loadSettings();showScreen('menu');document.querySelector('#menu-hint').textContent='牌局已暂停，可选择继续游戏返回'};
document.querySelector('#brightness').oninput=updateSettingPreview;
document.querySelector('#master-volume').oninput=updateSettingPreview;
document.querySelector('#ui-motion').onchange=updateSettingPreview;
document.querySelector('#open-gallery').onclick=()=>window.openPersonaLibrary?.();
document.querySelector('#exit-game').onclick=()=>document.querySelector('#menu-hint').textContent='网页 Demo 可直接关闭浏览器标签页';
document.addEventListener('keydown',event=>{if(event.key==='Escape'){if(!screens.settings.classList.contains('hidden')){loadSettings();closeSettings()}else if(!screens.battle.classList.contains('hidden'))openSettings()}});
loadSettings();showScreen('menu');

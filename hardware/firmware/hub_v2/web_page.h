// The phone page the hub serves at http://hydrotrack.local (home Wi-Fi).
#pragma once
static const char WEB_PAGE[] PROGMEM = R"HTML(<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>HydroTrack Home</title>
<style>
:root{--bg:#f4f7f7;--card:#fff;--ink:#142023;--muted:#66787b;--line:#e0e7e6;--water:#2a55ff;--green:#2f9e44;--amber:#d98a00;--red:#c4442b;--accent:#0a7884}
@media(prefers-color-scheme:dark){:root{--bg:#0d1517;--card:#172326;--ink:#e3ecec;--muted:#93a6a8;--line:#26363a;--water:#6f8cff;--green:#5cc27a;--amber:#f0ab3c;--red:#f07a62;--accent:#47bdcb}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;
padding:16px max(16px,env(safe-area-inset-left)) 32px max(16px,env(safe-area-inset-right))}
main{max-width:460px;margin:0 auto;display:grid;gap:12px}h1{margin:4px 0 0;font-size:26px}h2{margin:0;font-size:16px}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px;display:grid;gap:10px}
.big{font-size:30px;font-weight:800;font-variant-numeric:tabular-nums}.muted{color:var(--muted);font-size:13px}
.state b{display:block;font-size:24px;color:var(--st)}
button{font:700 14px/1 inherit;cursor:pointer;border:0;border-radius:12px;padding:11px}
button.main{padding:14px;font-size:16px;color:#fff;background:var(--red)}button.main.on{background:var(--water)}
.alert{border-color:var(--amber)}.alert b{color:var(--amber)}.row{display:flex;justify-content:space-between;gap:10px;align-items:center}
.two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.four{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.danger{background:var(--red);color:#fff}.ghost{background:var(--line);color:var(--ink)}
.bar{height:12px;border-radius:6px;background:var(--line);overflow:hidden}.bar i{display:block;height:100%;width:0;background:var(--green);transition:width .4s}
.week{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;align-items:end;height:70px}.week div{background:var(--accent);border-radius:4px 4px 0 0;min-height:2px}
.wl{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;font-size:11px;color:var(--muted);text-align:center}
.sw{width:44px;height:26px;border-radius:13px;padding:0;background:var(--line);position:relative}
.sw::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s}
.sw[aria-checked=true]{background:var(--accent)}.sw[aria-checked=true]::after{transform:translateX(18px)}
input{width:76px;padding:8px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:inherit;text-align:right}
.dot{display:inline-block;width:12px;height:12px;border-radius:50%;vertical-align:-1px;margin-right:6px;background:var(--line)}
</style></head><body><main>
<div class="row"><h1>Home</h1><span class="muted" id="conn">connecting…</span></div>
<div class="card alert" id="alert" hidden><b id="aTitle"></b><span class="muted" id="aBody"></span>
<div class="two"><button class="danger" id="aClose">Close water</button><button class="ghost" id="aDismiss">It’s me</button></div></div>
<div class="card alert" id="night" hidden><b>Possible leak</b><span class="muted" id="nBody"></span><button class="ghost" id="nOk">OK, I’ll check</button></div>
<div class="card"><div class="state"><b id="vTitle">…</b><span class="muted" id="vSub"></span></div><button class="main" id="vBtn" disabled>…</button></div>
<div class="card"><div class="row"><h2>Today</h2><span class="muted" id="flow"></span></div>
<div class="row"><span class="big" id="today">0 L</span><span class="muted" id="budgetTxt"></span></div>
<div class="bar"><i id="bar"></i></div><span class="muted" id="lightsNow"></span></div>
<div class="card"><h2>Water</h2><div class="two"><div><span class="big" id="tds">–</span> <span class="muted">ppm TDS</span></div>
<div><span class="big" id="temp">–</span> <span class="muted">°C</span></div></div><span class="muted" id="tdsTxt"></span></div>
<div class="card"><h2>Last 7 days</h2><div class="week" id="week"></div><div class="wl" id="weekL"></div></div>
<div class="card"><h2>Settings</h2>
<div class="row"><span>Close the water if it runs non-stop for <input id="runLimit" type="number" min="2" max="240"> min</span><button class="sw" id="swAuto" role="switch" aria-checked="true" aria-label="Auto-close"></button></div>
<div class="row"><span>Away mode (any water shuts the valve)</span><button class="sw" id="swAway" role="switch" aria-checked="false" aria-label="Away mode"></button></div>
<div class="row"><span>Daily budget <input id="budget" type="number" min="20" max="10000"> L</span><button class="ghost" id="save">Save</button></div>
<span class="muted">About 135 L per person per day is the CPHEEO norm for Indian cities.</span></div>
<div class="card"><h2>Tap lights</h2>
<span class="muted">To pair a tap light: take it off, lift its lid and press the receiver’s learn button the way its manual says for interlock mode. Then tap Pair here within a few seconds. Do one light at a time.</span>
<button class="ghost" id="pair">Pair tap lights (20 s)</button>
<span class="muted">Test which colour each light shows:</span>
<div class="four"><button class="ghost" data-c="green"><span class="dot" style="background:var(--green)"></span>Green</button><button class="ghost" data-c="amber"><span class="dot" style="background:var(--amber)"></span>Amber</button>
<button class="ghost" data-c="red"><span class="dot" style="background:var(--red)"></span>Red</button><button class="ghost" data-c="off"><span class="dot"></span>Off</button></div>
<span class="muted" id="lightInfo"></span></div>
<p class="muted">HydroTrack hub · this page works on your home Wi-Fi without the internet.</p>
</main><script>
const $=id=>document.getElementById(id);let S=null,editing=false;
async function post(path){try{const r=await fetch(path,{method:'POST'});S=await r.json();draw()}catch(e){}}
function draw(){if(!S)return;$('conn').textContent='live';
const v=S.valve,open=v==='open'||v==='opening';
const T={open:['Water on','var(--water)'],closed:['Water off','var(--red)'],closing:['Closing…','var(--amber)'],opening:['Opening…','var(--amber)'],fault:['Valve stuck','var(--red)']}[v];
$('vTitle').textContent=T[0];document.querySelector('.state').style.setProperty('--st',T[1]);
$('vSub').textContent=S.reason||(S.away?'Away mode is on':'');
const b=$('vBtn');b.disabled=v==='closing'||v==='opening';b.textContent=open?'Close water':'Open water';b.className='main'+(open?'':' on');
$('alert').hidden=!S.alert;if(S.alert){$('aTitle').textContent=S.alert.title;$('aBody').textContent=S.alert.body+(S.alert.left>=0?' ('+S.alert.left+' s)':'')}
$('night').hidden=!S.night;if(S.night)$('nBody').textContent=S.night;
$('today').textContent=Math.round(S.today)+' L';$('budgetTxt').textContent='of '+S.budget+' L';
const f=Math.min(1,S.today/S.budget),col={green:'var(--green)',amber:'var(--amber)',red:'var(--red)'}[S.colour];
$('bar').style.width=(f*100)+'%';$('bar').style.background=col;
$('flow').textContent=S.running?S.flow.toFixed(1)+' L/min now':'no water running';
$('lightsNow').textContent='Tap lights glow '+S.colour+' while water runs.';
$('tds').textContent=Math.round(S.tds);$('temp').textContent=S.temp===null?'–':S.temp.toFixed(1);
$('tdsTxt').textContent=S.tds<=500?'Within the BIS IS 10500 acceptable limit (500 ppm).':S.tds<=2000?'Above 500 ppm: only permissible if there is no other source (BIS IS 10500).':'Above 2000 ppm: not fit to drink (BIS IS 10500).';
const mx=Math.max(1,...S.history);$('week').innerHTML=S.history.slice().reverse().map(x=>'<div title="'+x+' L" style="height:'+(x/mx*100)+'%"></div>').join('');
$('weekL').innerHTML=S.history.slice().reverse().map((x,i)=>'<span>'+x+'</span>').join('');
$('swAuto').setAttribute('aria-checked',S.autoClose);$('swAway').setAttribute('aria-checked',S.away);
if(!editing){$('runLimit').value=S.runLimit;$('budget').value=S.budget}
const L=S.lights;$('lightInfo').textContent='Light code '+L.address+' · last sent: '+L.sent+' · radio use '+L.duty.toFixed(1)+'% of the last hour (limit 10%)'+(L.pairing?' · pairing, '+L.pairing+' s left':'');}
async function poll(){try{S=await (await fetch('/api/state')).json();draw()}catch(e){$('conn').textContent='offline'}setTimeout(poll,1500)}
$('vBtn').onclick=()=>post('/api/valve?action='+(S.valve==='open'?'close':'open'));
$('aClose').onclick=()=>post('/api/valve?action=close');$('aDismiss').onclick=()=>post('/api/dismiss');$('nOk').onclick=()=>post('/api/dismiss');
$('swAuto').onclick=()=>post('/api/settings?auto='+(S.autoClose?0:1));$('swAway').onclick=()=>post('/api/settings?away='+(S.away?0:1));
for(const id of['runLimit','budget']){$(id).onfocus=()=>editing=true;$(id).onblur=()=>editing=false}
$('runLimit').onchange=()=>post('/api/settings?runLimit='+$('runLimit').value);
$('save').onclick=()=>{editing=false;post('/api/settings?budget='+$('budget').value)};
$('pair').onclick=()=>post('/api/lights?action=pair');
document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>post('/api/lights?action=test&colour='+b.dataset.c));
poll();
</script></body></html>)HTML";

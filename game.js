const colors=[
 {id:"coral",name:"Коралловый",hex:"#e87969",emoji:"🧡"},
 {id:"blue",name:"Голубой",hex:"#6f9fc7",emoji:"💙"},
 {id:"green",name:"Зелёный",hex:"#79a98a",emoji:"💚"},
 {id:"purple",name:"Фиолетовый",hex:"#9b83bd",emoji:"💜"},
 {id:"yellow",name:"Жёлтый",hex:"#d9ad50",emoji:"💛"},
 {id:"pink",name:"Розовый",hex:"#d987a5",emoji:"🩷"}
];
const levels=[
 {buses:2,capacity:3,counts:[3,3]},
 {buses:3,capacity:3,counts:[3,3,3]},
 {buses:3,capacity:4,counts:[4,4,4]},
 {buses:4,capacity:3,counts:[3,3,3,3]},
 {buses:4,capacity:4,counts:[4,4,4,4]},
 {buses:5,capacity:3,counts:[3,3,3,3,3]},
 {buses:5,capacity:4,counts:[4,4,4,4,4]}
];
let level=Number(localStorage.getItem("busjam-level")||0), buses=[], queue=[], selected=null, moves=0, history=[], sound=true;
const $=id=>document.getElementById(id);
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function start(){
 const spec=levels[Math.min(level,levels.length-1)], palette=colors.slice(0,spec.buses);
 buses=palette.map((c,i)=>({color:c,people:[]}));
 queue=shuffle(palette.flatMap((c,i)=>Array(spec.counts[i]).fill(c.id))).map((c,i)=>({id:i,color:c}));
 selected=null;moves=0;history=[];render();
}
function snapshot(){history.push(JSON.stringify({buses,queue,moves}));if(history.length>30)history.shift()}
function render(){
 $("levelLabel").textContent=`Уровень ${level+1}`;$("movesLabel").textContent=`Ходы: ${moves}`;
 const total=buses.reduce((n,b)=>n+b.people.length,0)+queue.length,done=buses.reduce((n,b)=>n+b.people.length,0);
 $("progressBar").style.width=(done/Math.max(1,total)*100)+"%";
 $("queue").innerHTML=queue.map(p=>`<button class="person ${selected?.type==="person"&&selected.id===p.id?"selected":""}" data-person="${p.id}" style="background:${colors.find(c=>c.id===p.color).hex}" aria-label="Пассажир ${colors.find(c=>c.id===p.color).name}">●</button>`).join("");
 $("buses").innerHTML=buses.map((b,i)=>`<button class="bus ${selected?.type==="bus"&&selected.id===i?"selected-target":""}" data-bus="${i}" style="background:${b.color.hex}22;border-color:${selected?.type==="bus"&&selected.id===i?"#e6b95d":"transparent"}"><div class="bus-top"><span>АВТОБУС ${i+1}</span><span class="bus-icon">🚌</span></div><div class="seats">${Array.from({length:levels[Math.min(level,levels.length-1)].capacity},(_,j)=>`<span class="seat ${b.people[j]?"filled":""}">${b.people[j]?"🙂":""}</span>`).join("")}</div><div class="bus-name">${b.color.name} · ${b.people.length}/${levels[Math.min(level,levels.length-1)].capacity}</div></button>`).join("");
 document.querySelectorAll("[data-person]").forEach(el=>el.onclick=()=>choosePerson(Number(el.dataset.person)));
 document.querySelectorAll("[data-bus]").forEach(el=>el.onclick=()=>chooseBus(Number(el.dataset.bus)));
 $("undo").disabled=!history.length;
}
function choosePerson(id){selected={type:"person",id};$("hint").textContent="Теперь выбери автобус нужного цвета.";render()}
function chooseBus(i){
 if(!selected||selected.type!=="person"){selected={type:"bus",id:i};$("hint").textContent="Сначала выбери пассажира.";render();return}
 const p=queue.find(x=>x.id===selected.id),b=buses[i],cap=levels[Math.min(level,levels.length-1)].capacity;
 if(!p)return;
 if(p.color!==b.color.id){$("hint").textContent="Этот пассажир ждёт автобус другого цвета. Попробуй ещё раз.";return}
 if(b.people.length>=cap){$("hint").textContent="В этом автобусе уже нет мест.";return}
 snapshot();queue=queue.filter(x=>x.id!==p.id);b.people.push(p);moves++;selected=null;$("hint").textContent="Отлично! Следующий пассажир.";render();beep();
 if(queue.length===0){setTimeout(()=>win(),350)}
}
function win(){$("winText").textContent=`Пассажиры расселись за ${moves} ходов. Можно спокойно ехать дальше.`;$("modal").classList.remove("hidden")}
$("next").onclick=()=>{level++;localStorage.setItem("busjam-level",level);$("modal").classList.add("hidden");start()};
$("restart").onclick=()=>start();
$("undo").onclick=()=>{if(!history.length)return;let s=JSON.parse(history.pop());buses=s.buses;queue=s.queue;moves=s.moves;selected=null;$("hint").textContent="Ход отменён.";render()};
$("sound").onclick=()=>{sound=!sound;$("sound").textContent=sound?"🔊":"🔇"};
function beep(){if(!sound)return;try{const C=window.AudioContext||window.webkitAudioContext,c=new C(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=560;g.gain.value=.035;o.start();o.stop(c.currentTime+.07)}catch(e){}}
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js"));
start();
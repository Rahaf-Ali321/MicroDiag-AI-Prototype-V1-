// MicroDiag AI - demo interface. The camera, the stage and the AI models are NOT connected.
// ===== 1. HELPERS =====
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const kv=a=>a.map(([k,v])=>`<span>${k}</span><span>${v}</span>`).join("");
const field=i=>"ABCD"[(i/6)|0]+(i%6+1);
const xy=i=>`X ${(i%6)*4+2}.0 · Y ${((i/6)|0)*4+2}.0 mm`;
const today=()=>new Date().toISOString().slice(0,10);
const NOTCOMP='<span class="cap">Not computed</span>';

// ===== 2. DEMO DATA: examples only, NOT real patients. Nothing is saved when the page refreshes =====
let P=[
  {id:"MD-0001",ini:"A.K.",age:54,sex:"M",sam:"Peripheral blood smear",sym:"Fever, weight loss, cough",hist:"No prior hematologic diagnosis",t:[{d:"2026-10-18",s:"Peripheral blood smear"}]},
  {id:"MD-0002",ini:"S.M.",age:61,sex:"F",sam:"Bone marrow aspirate",sym:"Fever, skin papules, lymphadenopathy",hist:"Follow-up visit",t:[{d:"2026-09-02",s:"Bone marrow aspirate"},{d:"2026-10-20",s:"Bone marrow aspirate"}]},
  {id:"MD-0003",ini:"R.H.",age:38,sex:"M",sam:"Peripheral blood smear",sym:"Night sweats, hepatosplenomegaly",hist:"Elevated white cell count",t:[{d:"2026-10-25",s:"Peripheral blood smear"}]},
  {id:"MD-0004",ini:"N.T.",age:47,sex:"F",sam:"Peripheral blood smear",sym:"Fever, oral ulcers, fatigue",hist:"None reported",t:[{d:"2026-11-02",s:"Peripheral blood smear"}]}
];
let nextTest=1;
const newTestId=()=>"T-"+String(nextTest++).padStart(4,"0");
P.forEach(p=>p.t.forEach(t=>t.id=newTestId()));

// Date field accepts English or Arabic digits and always stores YYYY-MM-DD in English digits.
const dateEn=v=>{v=(v||"").replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).trim();return /^\d{4}-\d{2}-\d{2}$/.test(v)?v:today()};

// ===== 3. STATE: what the user selected =====
let sel="MD-0001",tid=0,cell=7;
const cur=()=>P.find(p=>p.id===sel);
const sorted=()=>[...P].sort((a,b)=>a.id.localeCompare(b.id));

// ===== 4. SCREENS: show() switches pages, render() redraws everything from the data =====
function toast(m){
  const t=$("#toast");
  t.textContent=m;
  t.classList.add("on");
  clearTimeout(toast.h);
  toast.h=setTimeout(()=>t.classList.remove("on"),3600)
}
const titles={live:"Live capture",patients:"Patients",results:"Results",history:"History"};
function show(v){
  $$(".view").forEach(e=>e.classList.toggle("on",e.id==="v-"+v));
  $$(".nav").forEach(e=>e.classList.toggle("on",e.dataset.v===v));
  $("#title").textContent=titles[v];
  $("#sideCap").classList.toggle("hide",v!=="live");
  try{location.hash=v}catch(e){}
  render()
}
$$(".nav").forEach(b=>b.onclick=()=>show(b.dataset.v));
function render(){
  const p=cur(),q=$("#q").value;
  $("#psel").innerHTML=sorted().map(x=>`<option value="${x.id}" ${x.id===sel?"selected":""}>${x.id} · ${x.ini}</option>`).join("");
  $("#k1").textContent=P.length;
  $("#k2").textContent=P.reduce((s,x)=>s+x.t.length,0);
  $("#k3").textContent=0;
  // live capture page (interface only)
  $("#hud").textContent=`Target field ${field(cell)} · ${xy(cell)} · stage not connected`;
  $("#pos").textContent=`Target: ${field(cell)}`;
  $("#map").innerHTML=Array.from({length:24},(_,i)=>`<button class="${i===cell?"on":""}" data-i="${i}">${field(i)}</button>`).join("");
  $$("#map button").forEach(b=>b.onclick=()=>{cell=+b.dataset.i;render()});
  $("#pcard").innerHTML=kv([["ID",`<b class="mono">${p.id}</b>`],["Initials",p.ini],["Age / Sex",ageText(p)+" / "+p.sex],["Sample",p.sam],["Symptoms",p.sym],["Record type","Demo Data"]]);
  // patients page: list, record and previous tests
  $("#ptb").innerHTML=sorted().filter(x=>matches(x,q)).map(x=>`<tr data-id="${x.id}" class="${x.id===sel?"sel":""}"><td class="mono">${x.id}</td><td>${x.ini}</td><td>${ageText(x,true)} / ${x.sex}</td><td>${x.sam}</td><td>${x.t.length?x.t[x.t.length-1].d:"—"}</td></tr>`).join("");
  $$("#ptb tr").forEach(r=>r.onclick=()=>{sel=r.dataset.id;tid=Math.max(0,cur().t.length-1);render()});
  $("#pdet").innerHTML=kv([["ID",`<b class="mono">${p.id}</b>`],["Initials",p.ini],["Age / Sex",ageText(p)+" / "+p.sex],["Sample type",p.sam],["Symptoms",p.sym],["History",p.hist],
    ["Last test",p.t.length?p.t[p.t.length-1].d:"None"],["Record type","Demo Data (not a real record)"]]);
  const rows=[...p.t.keys()].reverse().map(i=>`<tr data-i="${i}"><td class="mono">${p.t[i].id}</td><td>${p.t[i].d}</td><td>${p.t[i].s}</td><td>0</td><td>${NOTCOMP}</td></tr>`).join("");
  $("#ptests").innerHTML=rows||'<tr><td colspan="5" class="cap">No tests yet. Press New Test.</td></tr>';
  $$("#ptests tr[data-i]").forEach(r=>r.onclick=()=>{tid=+r.dataset.i;show("results")});
  // results page: only the test selector is active
  if(tid>=p.t.length)tid=Math.max(0,p.t.length-1);
  $("#tsel").innerHTML=p.t.map((t,i)=>`<option value="${i}" ${i===tid?"selected":""}>${t.id} · ${t.d}</option>`).join("");
  $("#rmeta").textContent=p.t.length?`${p.id} · ${p.t[tid].s} · 0 images`:`${p.id} · no tests yet`;
  // history page
  $("#hh").textContent=`Test history · ${p.id} · ${p.ini}`;
  $("#htb").innerHTML=[...p.t.keys()].reverse().map(i=>`<tr data-i="${i}"><td class="mono">${p.t[i].id}</td><td>${p.t[i].d}</td><td>${p.t[i].s}</td><td>0</td><td>${NOTCOMP}</td><td><button class="btn">Open</button></td></tr>`).join("")||'<tr><td colspan="6" class="cap">No tests yet.</td></tr>';
  $$("#htb tr[data-i]").forEach(r=>r.onclick=()=>{tid=+r.dataset.i;show("results")})
}

// ===== 5. ACTIONS =====
// Age: demo patients keep their stored age; new patients enter a date of birth and the age is calculated and shown in years only.
const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
function ageParts(dob){const n=new Date();let y=n.getFullYear()-dob.y,m=n.getMonth()-(dob.m-1),d=n.getDate()-dob.d;
  if(d<0){m--;d+=new Date(n.getFullYear(),n.getMonth(),0).getDate()}
  if(m<0){y--;m+=12}
  return[y,m,d]}
function ageText(p){if(!p.dob)return p.age?String(p.age):"—";
  const[y]=ageParts(p.dob);
  return String(y)}
(function fillDob(){const opt=(t,v)=>`<option value="${v}"${v===""?" selected":""}>${t}</option>`;
  $("#nDay").innerHTML=opt("Day","")+Array.from({length:31},(_,i)=>opt(i+1,i+1)).join("");
  $("#nMon").innerHTML=opt("Month","")+MONTHS.map((m,i)=>opt(m,i+1)).join("");
  const y=new Date().getFullYear();
  $("#nYear").innerHTML=opt("Year","")+Array.from({length:121},(_,i)=>opt(y-i,y-i)).join("")})();
// Enter moves on: Day -> Month -> Year -> Sample, so the specialist can type or pick each value and press Enter.
[["#nDay","#nMon"],["#nMon","#nYear"],["#nYear","#nSam"]].forEach(([a,b])=>$(a).addEventListener("keydown",e=>{
  if(e.key==="Enter"){e.preventDefault();$(b).focus()}}));

// Search: matches the patient ID, the initials (with or without dots) or the full name. The full name is never displayed.
const norm=s=>(s||"").toLowerCase().replace(/[.\s]/g,"");
const matches=(x,q)=>{const nq=norm(q);return[x.id,x.ini,x.name].some(f=>norm(f).includes(nq))};
// Initials: the specialist types the full name; only the initials (e.g. "Ahmed Khalid Saleh" -> "A.K.S.") are shown in the record; the full name is stored hidden for search only.
const initials=n=>n.split(/[\s\-]+/).filter(Boolean).map(w=>Array.from(w)[0].toUpperCase()+".").join("");
// New Patient: adds a demo patient record to this page only (the system assigns the next ID).
$("#bNewP").onclick=()=>{$("#fT").classList.add("hide");$("#fP").classList.remove("hide");$("#nIni").focus()};
$("#nCancel").onclick=()=>$("#fP").classList.add("hide");
$("#nAdd").onclick=()=>{
  const full=$("#nIni").value.trim();
  if(!full){toast("Enter the patient full name");return}
  const ini=initials(full);
  const dd=+$("#nDay").value,mm=+$("#nMon").value,yy=+$("#nYear").value;
  let dob=null;
  if(dd||mm||yy){
    const dt=new Date(yy,mm-1,dd);
    if(!(dd&&mm&&yy)||dt.getDate()!==dd||dt.getMonth()!==mm-1||dt>new Date()){toast("Select a valid date of birth (day, month and year)");return}
    dob={y:yy,m:mm,d:dd}}
  const id="MD-"+String(P.length+1).padStart(4,"0");
  P.push({id,ini,name:full,dob,age:0,sex:$("#nSex").value,sam:$("#nSam").value,sym:$("#nSym").value||"—",hist:$("#nHist").value||"—",t:[]});
  sel=id;tid=0;
  ["#nIni","#nSym","#nHist"].forEach(s=>$(s).value="");["#nDay","#nMon","#nYear"].forEach(s=>$(s).value="");
  $("#fP").classList.add("hide");
  render();
  toast(`Demo patient ${id} added to this page. It is not saved.`)
};
// New Test: adds a test (a record without images) to the selected patient, new or existing.
function openTestForm(){
  const p=cur();
  $("#fP").classList.add("hide");$("#fT").classList.remove("hide");
  $("#tWho").textContent=`${p.id} · ${p.ini}`;$("#tSam").value=p.sam;$("#tDate").value=today()
}
$("#bNewT").onclick=openTestForm;
$("#tCancel").onclick=()=>$("#fT").classList.add("hide");
$("#tAdd").onclick=()=>{
  const p=cur(),t={id:newTestId(),d:dateEn($("#tDate").value),s:$("#tSam").value};
  p.t.push(t);tid=p.t.length-1;
  $("#fT").classList.add("hide");
  render();
  toast(`Demo test ${t.id} added for ${p.id}. It has no images and it is not saved.`)
};
// Planned functions: these buttons only explain why they do nothing yet.
const planned=(id,msg)=>$(id).onclick=()=>toast(msg);
planned("#capNow","Camera not connected. Capture is a planned function.");
planned("#af","Camera not connected. Auto-focus is a planned function.");
planned("#mvCap","Stage not connected. Stage movement is a planned function.");
planned("#reimg","Camera not connected. Re-imaging is a planned function.");
planned("#save","Not saved. Permanent storage is not available in this version.");
$("#psel").onchange=e=>{sel=e.target.value;tid=Math.max(0,cur().t.length-1);render()};
$("#tsel").onchange=e=>{tid=+e.target.value;render()};
$("#q").oninput=render;

// ===== 6. START =====
const h=(location.hash||"").slice(1);
show(titles[h]?h:"live");

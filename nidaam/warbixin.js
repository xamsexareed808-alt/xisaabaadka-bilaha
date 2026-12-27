/* Warbixinta hal qayb. Waxaa wacda app.js marka xogta la helo. */
function warbixin({FASALLADA,BILAHA,XISAABXIDH,QAYB}){
const MAGACA_BILAHA=["Janaayo","Febraayo","Maarso","Abriil","Maajo","Juun","Luulyo","Agoosto","Sebtembar","Oktoobar","Nofembar","Diseembar"];
const bilName=b=>{const[y,m]=b.split("-");return MAGACA_BILAHA[+m-1]+" "+y};
const bilShort=b=>{const[y,m]=b.split("-");return MAGACA_BILAHA[+m-1].slice(0,3)+" "+y.slice(2)};
const f2=n=>n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const f0=n=>n.toLocaleString("en-US");
const pc=n=>(n*100).toFixed(1)+"%";
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ---- data prep ---- */
const MONTHS=BILAHA.slice().sort((a,b)=>a.bil.localeCompare(b.bil)).map(m=>{
  const rows=m.fasallo.filter(r=>r[2]>0||r[1]>0).map(([id,ard,tot,paid,due,disc,bal])=>{
    const c=FASALLADA[id]||{ar:id,so:id,heer:"Kale"};
    disc=disc==null?null:+disc;bal=bal==null?null:+bal;
    const r={id,ar:c.ar,so:c.so,heer:c.heer,ard,tot,paid,due,disc,bal,hore:bal==null?null:bal-due,rate:tot?paid/tot:0};
    if(Math.abs(tot-paid-(disc||0)-due)>0.01)console.warn("Hubi xogta",m.bil,id,"Wadarta ≠ La bixiyay + Discount + Haraaga");
    return r;
  });
  return{bil:m.bil,xigasho:m.xigasho||"",rows,t:sum(rows),hasD:rows.some(r=>r.disc!=null),hasB:rows.some(r=>r.bal!=null)};
});
function sum(rows){const t={ard:0,tot:0,paid:0,due:0,disc:null,bal:null,hore:null,n:rows.length};rows.forEach(r=>{t.ard+=r.ard;t.tot+=r.tot;t.paid+=r.paid;t.due+=r.due;["disc","bal","hore"].forEach(k=>{if(r[k]!=null)t[k]=(t[k]||0)+r[k]})});t.rate=t.tot?t.paid/t.tot:0;return t}
/* Heerarka (Dhexe, Sare, ...) xogta ayaa laga soo saaraa, si qayb walba kuweeda u yeelato. */
const HEERAR=[...new Set(MONTHS.flatMap(m=>m.rows.map(r=>r.heer)))].filter(Boolean);
const heerName=h=>h==="Dhexe"||h==="Sare"?"Dugsiga "+h.toLowerCase():h;
{const s=document.querySelector(".seg");s.hidden=HEERAR.length<2;HEERAR.forEach(h=>{const b=document.createElement("button");b.dataset.h=h;b.setAttribute("aria-pressed","false");b.textContent=heerName(h);s.append(b)})}
const status=r=>r>=.95?["g","●","Fiican"]:r>=.85?["w","▲","Dhexdhexaad"]:["b","■","Hoose"];
const pill=r=>{const[s,i,l]=status(r);return`<span class="pill ${s}" title="${l}"><i>${i}</i>${pc(r)}</span>`};

/* ---- tooltip ---- */
const tip=document.getElementById("tip");
const hideTip=()=>{tip.style.opacity=0};
let lastPtr="mouse";
document.addEventListener("pointerdown",e=>{lastPtr=e.pointerType||"mouse";if(lastPtr!=="mouse")hideTip()},true);
addEventListener("scroll",hideTip,{passive:true});
document.addEventListener("pointerleave",hideTip);
/* Telefoon/taabasho: sanduuq sabeynaya ma jiro. Taabo bar ama dhibic: faahfaahinta waxay ka soo baxdaa hoosteeda; taabo mar kale si ay u xidhmato. */
document.addEventListener("click",e=>{if(lastPtr==="mouse")return;const t=e.target.closest("[data-tip]");if(!t)return;
  const host=t.classList.contains("hbr")?t:(t.closest("svg")||t).parentElement;
  const nx=t.classList.contains("hbr")?t.nextElementSibling:host.querySelector(":scope > .inl");
  const open=nx&&nx.classList.contains("inl")?nx:null,same=open&&open._src===t;
  document.querySelectorAll(".inl").forEach(x=>x.remove());
  if(same)return;
  const d=document.createElement("div");d.className="inl";d.innerHTML=t.dataset.tip+'<button type="button" class="inlx" aria-label="Xidh">✕</button>';d._src=t;
  d.querySelector(".inlx").onclick=ev=>{ev.stopPropagation();d.remove()};
  if(t.classList.contains("hbr"))t.after(d);else host.appendChild(d);
});
document.addEventListener("pointermove",e=>{if(e.pointerType&&e.pointerType!=="mouse"){hideTip();return}const t=e.target.closest("[data-tip]");if(!t){tip.style.opacity=0;return}
  tip.innerHTML=t.dataset.tip;tip.style.opacity=1;const w=tip.offsetWidth,h=tip.offsetHeight;
  let x=e.clientX+14,y=e.clientY+14;if(x+w>innerWidth-8)x=e.clientX-w-14;if(y+h>innerHeight-8)y=e.clientY-h-14;tip.style.left=x+"px";tip.style.top=y+"px"});

/* ---- state ---- */
document.getElementById("menu").hidden=false;document.getElementById("menuBtn").hidden=false;document.getElementById("printBtn").onclick=()=>print();
let cur=MONTHS.length-1,sortK="rate",sortDir=1,heer="all",q="";
const sel=document.getElementById("bil");
sel.innerHTML=MONTHS.map((m,i)=>`<option value="${i}">${bilName(m.bil)}</option>`).join("");
const fo=v=>v==null?"—":f2(v);
const ANY_D=MONTHS.some(m=>m.hasD),ANY_B=MONTHS.some(m=>m.hasB);
const fromHash=MONTHS.findIndex(m=>"#"+m.bil===location.hash);if(fromHash>=0)cur=fromHash;
sel.value=cur;sel.onchange=()=>{cur=+sel.value;history.replaceState(null,"","#"+MONTHS[cur].bil);muuji()};

function renderMonth(){
  const M=MONTHS[cur],P=MONTHS[cur-1],t=M.t;
  document.getElementById("hBil").textContent=bilName(M.bil);
  document.getElementById("hSub").textContent=`${t.n} fasal · ${f0(t.ard)} arday · Wadarta biilasha ${f2(t.tot)}`;
  document.getElementById("src").textContent="Xigasho: "+M.xigasho;
  // ring
  const R=80,C=2*Math.PI*R,v=t.rate;
  document.getElementById("ring").innerHTML=`<svg viewBox="0 0 200 200" role="img" aria-label="Heerka ururinta ${pc(v)}"><circle cx="100" cy="100" r="${R}" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="18"/><circle cx="100" cy="100" r="${R}" fill="none" stroke="#d9a62e" stroke-width="18" stroke-linecap="round" stroke-dasharray="${C*v} ${C}" transform="rotate(-90 100 100)"/><text x="100" y="104" text-anchor="middle" fill="#fff" style="font:800 38px Inter,sans-serif">${pc(v)}</text><text x="100" y="130" text-anchor="middle" fill="#ffe2a0" style="font:700 13px Inter,sans-serif">LA URURIYAY</text></svg><small>${f2(t.paid)} ka mid ah ${f2(t.tot)}</small>`;
  // kpis
  const d=(a,b,fmt,goodUp=true,pts=false)=>{if(!P)return`<span class="d">Bisha ugu horreysa ee xogta</span>`;const x=a-b;if(Math.abs(x)<1e-9)return`<span class="d">Isku mid ${bilShort(P.bil)}</span>`;const up=x>0;const cls=(up===goodUp)?"up":"down";return`<span class="d ${cls}">${up?"▲":"▼"} ${pts?(Math.abs(x)*100).toFixed(1)+" dhibcood":fmt(Math.abs(x))} marka la barbardhigo ${bilShort(P.bil)}</span>`};
  const p=P?P.t:{};
  const K=[["Wadarta biilasha",f2(t.tot),d(t.tot,p.tot,f2),"#13315c"],["La bixiyay",f2(t.paid),d(t.paid,p.paid,f2),"#16683a"],["Haraaga",f2(t.due),d(t.due,p.due,f2,false),"#a4161a"],["Heerka ururinta",pc(t.rate),d(t.rate,p.rate,null,true,true),"#d9a62e"],
    ...(M.hasD?[["Discount",f2(t.disc),P&&P.hasD?d(t.disc,p.disc,f2,false):`<span class="d">La siiyay marka lacagta la qaadayay</span>`,"#7a4fb5"]]:[]),
    ...(M.hasB?[["Balance (wadarta lagu leeyahay)",f2(t.bal),P&&P.hasB?d(t.bal,p.bal,f2,false):`<span class="d">Haraa hore ${f2(t.hore)} + bishan ${f2(t.due)}</span>`,"#7a1d1d"]]:[]),["Ardayda",f0(t.ard),d(t.ard,p.ard,f0),"#2d5c99"],["Fasallada",f0(t.n),d(t.n,p.n,f0),"#5b6779"]];
  document.getElementById("kpis").style.setProperty("--cols",K.length>6?4:6);document.getElementById("kpis").innerHTML=K.map(([l,v,dd,c])=>`<div class="kpi" style="--c:${c}"><div class="l">${l}</div><div class="v num">${v}</div>${dd}</div>`).join("");
  // summary
  const by=[...M.rows].sort((a,b)=>b.due-a.due),lo=[...M.rows].sort((a,b)=>a.rate-b.rate),hi=[...M.rows].sort((a,b)=>b.rate-a.rate);
  const lv=HEERAR.map(h=>{const r=M.rows.filter(x=>x.heer===h);return r.length?[h,sum(r)]:null}).filter(Boolean);
  let s=`Warbixinta ururinta · ${bilName(M.bil)}\n${QAYB}\n\n`+
  `• Wadarta biilasha: ${f2(t.tot)}\n• La bixiyay: ${f2(t.paid)}\n• Haraaga bishan: ${f2(t.due)}\n`+(M.hasD?`• Discount: ${f2(t.disc)}\n`:"")+(M.hasB?`• Balance (haraa hore ${f2(t.hore)} + bishan ${f2(t.due)}): ${f2(t.bal)}\n`:"")+`• Heerka ururinta: ${pc(t.rate)}\n• Ardayda: ${f0(t.ard)} · Fasallada: ${t.n}\n`;
  if(P)s+=`\nMarka la barbardhigo ${bilName(P.bil)}: heerka ururinta ${t.rate>=P.t.rate?"kor":"hoos"} ayuu u dhacay ${(Math.abs(t.rate-P.t.rate)*100).toFixed(1)} dhibcood (${pc(P.t.rate)} → ${pc(t.rate)}).\n`;
  if(lv.length>1)s+=`\n`+lv.map(([h,x])=>`• ${heerName(h)}: ${pc(x.rate)} la ururiyay, haraa ${f2(x.due)}`).join("\n")+"\n";
  if(M.hasB){const bb=[...M.rows].filter(r=>r.bal!=null).sort((a,b)=>b.bal-a.bal);s+=`\nBalance-ka ugu badan: ${bb.slice(0,3).map(r=>`${r.so} (${f2(r.bal)})`).join(", ")}`}
  s+=`\nHaraaga ugu badan: ${by.slice(0,3).map(r=>`${r.so} (${f2(r.due)})`).join(", ")}\n`+
  `Ururinta ugu hooseysa: ${lo.slice(0,3).map(r=>`${r.so} (${pc(r.rate)})`).join(", ")}\n`+
  `Ururinta ugu sarreysa: ${hi.slice(0,3).map(r=>`${r.so} (${pc(r.rate)})`).join(", ")}`;
  document.getElementById("summary").textContent=s;
  document.getElementById("wa").href="https://wa.me/?text="+encodeURIComponent(s);
  renderTable();renderDue();renderRate();renderTrends();renderClass();
}
document.getElementById("copy").onclick=async()=>{const t=document.getElementById("summary").textContent,o=document.getElementById("copied");
  try{await navigator.clipboard.writeText(t);o.textContent="Waa la koobi gareeyay ✓"}catch(e){const r=document.createRange();r.selectNodeContents(document.getElementById("summary"));getSelection().removeAllRanges();getSelection().addRange(r);o.textContent="Qoraalka waa la doortay, riix Ctrl+C"}setTimeout(()=>o.textContent="",3000)};

/* ---- class table ---- */
const colsFor=M=>[["name","Fasalka","l"],["ard","Ardayda"],["tot","Wadarta"],["paid","La bixiyay"],...(M.hasD?[["disc","Discount"]]:[]),["due","Haraaga bishan"],...(M.hasB?[["hore","Haraa hore"],["bal","Balance"]]:[]),["rate","Heerka ururinta"]];
const cells=(M,x)=>`<td class="num">${f0(x.ard)}</td><td class="num">${f2(x.tot)}</td><td class="num">${f2(x.paid)}</td>`+(M.hasD?`<td class="num">${fo(x.disc)}</td>`:"")+`<td class="num">${f2(x.due)}</td>`+(M.hasB?`<td class="num">${fo(x.hore)}</td><td class="num"><b>${fo(x.bal)}</b></td>`:"");
document.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{heer=b.dataset.h;document.querySelectorAll(".seg button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderTable()});
document.getElementById("q").oninput=e=>{q=e.target.value.trim().toLowerCase();renderTable()};
function renderTable(){
  const M=MONTHS[cur];const tb=document.getElementById("tbl");const COLS=colsFor(M);
  tb.tHead.innerHTML="<tr>"+COLS.map(([k,l,c])=>`<th class="${c||""}" aria-sort="${sortK===k?(sortDir>0?"ascending":"descending"):"none"}"><button data-k="${k}">${l}${sortK===k?(sortDir>0?" ▲":" ▼"):""}</button></th>`).join("")+"</tr>";
  tb.tHead.querySelectorAll("button").forEach(b=>b.onclick=()=>{const k=b.dataset.k;if(sortK===k)sortDir*=-1;else{sortK=k;sortDir=k==="name"||k==="rate"?1:-1}renderTable()});
  let rows=M.rows.filter(r=>(heer==="all"||r.heer===heer)&&(!q||(r.ar+" "+r.so+" "+r.id).toLowerCase().includes(q)));
  rows.sort((a,b)=>sortK==="name"?sortDir*a.id.localeCompare(b.id,undefined,{numeric:true}):sortDir*((a[sortK]??-1)-(b[sortK]??-1)));
  const tr=r=>`<tr><td class="l"><span class="ar">${esc(r.ar)}</span><span class="so">${esc(r.so)}</span></td>${cells(M,r)}<td><span class="minibar"><b style="width:${(r.rate*100).toFixed(1)}%"></b></span>${pill(r.rate)}</td></tr>`;
  tb.tBodies[0].innerHTML=rows.length?rows.map(tr).join(""):`<tr><td colspan="${COLS.length}" class="l empty">Fasal ku habboon lama helin.</td></tr>`;
  const t=sum(rows);let foot="";
  if(heer==="all"&&!q){HEERAR.forEach(h=>{const r=rows.filter(x=>x.heer===h);if(r.length&&r.length<rows.length){const s=sum(r);foot+=`<tr class="sub"><td class="l">${heerName(h)} (${s.n} fasal)</td>${cells(M,s)}<td>${pill(s.rate)}</td></tr>`}})}
  foot+=`<tr><td class="l">Wadarta${heer!=="all"||q?" (la shaandheeyay)":""}</td>${cells(M,t)}<td>${rows.length?pill(t.rate):""}</td></tr>`;
  tb.tFoot.innerHTML=foot;
}

/* ---- horizontal bar chart helper (HTML) ---- */
function hbars(el,rows,val,fmt,max,tipf,ref){
  const ticks=[0,.25,.5,.75,1].map(k=>`<span style="left:${k*100}%">${fmt.ax(max*k)}</span>`).join("");
  el.innerHTML=`<div class="hb">`+rows.map(r=>{const v=val(r);return`<div class="hbr" data-tip="${esc(tipf(r))}"><span class="hbl"><span class="ar">${esc(r.ar)}</span><small>${esc(r.so)}</small></span><span class="hbt">${ref!=null?`<i class="ref" style="left:${ref/max*100}%"></i>`:""}<b style="width:${Math.max(.5,v/max*100)}%"></b><em class="num" style="margin-right:-66px">${fmt.v(v)}</em></span></div>`}).join("")+
  `<div class="hbr ax"><span></span><span class="hbt">${ticks}</span></div></div>`;
}
const tipC=r=>`<b>${r.ar}</b> · ${r.so}<br>Ardayda: ${f0(r.ard)}<br>Wadarta: ${f2(r.tot)}<br>La bixiyay: ${f2(r.paid)}${r.disc!=null?`<br>Discount: ${f2(r.disc)}`:""}<br>Haraaga bishan: ${f2(r.due)}${r.bal!=null?`<br>Haraa hore: ${f2(r.hore)}<br><b>Balance: ${f2(r.bal)}</b>`:""}<br>Ururinta: ${pc(r.rate)}`;
function renderDue(){const M=MONTHS[cur],rows=[...M.rows].sort((a,b)=>b.due-a.due),mx=Math.ceil(Math.max(...rows.map(r=>r.due),1)/20)*20;
  hbars(document.getElementById("dueChart"),rows,r=>r.due,{v:f2,ax:v=>f0(Math.round(v))},mx,tipC)}
function renderRate(){const M=MONTHS[cur],rows=[...M.rows].sort((a,b)=>a.rate-b.rate);
  hbars(document.getElementById("rateChart"),rows,r=>r.rate,{v:pc,ax:v=>Math.round(v*100)+"%"},1,tipC,M.t.rate)}

/* ---- trends ---- */
function renderTrends(){
  const ms=MONTHS,W=560,H=240,l=48,r=16,t=16,b=34,pw=W-l-r,ph=H-t-b,n=ms.length;
  const xs=i=>n===1?l+pw/2:l+pw*i/(n-1);
  // rate line
  const lo=Math.max(0,Math.floor((Math.min(...ms.map(m=>m.t.rate))-.05)*10)/10),hi=1,y=v=>t+ph*(1-(v-lo)/(hi-lo));
  let g="";for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4;g+=`<line class="grid" x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${l-8}" y="${y(v)+4}" text-anchor="end">${Math.round(v*100)}%</text>`}
  if(n>1)g+=`<polyline fill="none" stroke="var(--bar)" stroke-width="2.5" stroke-linejoin="round" points="${ms.map((m,i)=>xs(i)+","+y(m.t.rate)).join(" ")}"/>`;
  ms.forEach((m,i)=>{g+=`<g data-tip="<b>${bilName(m.bil)}</b><br>Ururinta: ${pc(m.t.rate)}<br>La bixiyay: ${f2(m.t.paid)}<br>Haraaga: ${f2(m.t.due)}"><circle cx="${xs(i)}" cy="${y(m.t.rate)}" r="16" fill="transparent"/><circle cx="${xs(i)}" cy="${y(m.t.rate)}" r="5.5" fill="var(--bar)" stroke="var(--card)" stroke-width="2"/>${(i===n-1||i===cur)?`<text x="${xs(i)}" y="${y(m.t.rate)-12}" text-anchor="middle" class="num" style="font-weight:800">${pc(m.t.rate)}</text>`:""}</g><text class="ax" x="${xs(i)}" y="${H-10}" text-anchor="middle">${bilShort(m.bil)}</text>`});
  document.getElementById("trendRate").innerHTML=`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>`+(n===1?`<p class="empty">Hal bil oo keliya ayaa xogta ku jirta. Markaad bisha xigta ku darto, khadka isbeddelka ayaa soo bixi doona.</p>`:"");
  // stacked paid/due bars
  const mx=Math.ceil(Math.max(...ms.map(m=>m.t.tot))*1.08/2000)*2000||2000,yy=v=>t+ph*(1-v/mx),bw=Math.min(56,pw/n*.55),bx=i=>l+pw*(i+.5)/n-bw/2;
  g="";for(let i=0;i<=4;i++){const v=mx*i/4;g+=`<line class="grid" x1="${l}" x2="${W-r}" y1="${yy(v)}" y2="${yy(v)}"/><text class="ax" x="${l-8}" y="${yy(v)+4}" text-anchor="end">${f0(Math.round(v))}</text>`}
  ms.forEach((m,i)=>{const x0=bx(i),yp=yy(m.t.paid),yd=yy(m.t.tot),base=yy(0);
    g+=`<g data-tip="<b>${bilName(m.bil)}</b><br>Wadarta: ${f2(m.t.tot)}<br>La bixiyay: ${f2(m.t.paid)}<br>Haraaga: ${f2(m.t.due)}"><rect x="${x0-6}" y="${t}" width="${bw+12}" height="${ph}" fill="transparent"/><rect x="${x0}" y="${yp+1}" width="${bw}" height="${base-yp-1}" fill="var(--bar)"/><path fill="#c0392b" d="M${x0},${yp-1}V${yd+4}a4,4 0 0 1 4,-4h${bw-8}a4,4 0 0 1 4,4V${yp-1}z"/><text x="${x0+bw/2}" y="${yd-6}" text-anchor="middle" class="num" style="font-weight:800">${f0(Math.round(m.t.tot))}</text></g><text class="ax" x="${x0+bw/2}" y="${H-10}" text-anchor="middle">${bilShort(m.bil)}</text>`});
  document.getElementById("trendAmt").innerHTML=`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${g}</svg><div class="legend"><span><i style="background:var(--bar)"></i>La bixiyay</span><span><i style="background:#c0392b"></i>Haraaga</span></div>`;
  // month table
  const P=i=>i>0?ms[i-1].t:null;
  document.getElementById("mtbl").innerHTML=`<thead><tr><th>Bisha</th><th>Fasallada</th><th>Ardayda</th><th>Wadarta</th><th>La bixiyay</th>${ANY_D?"<th>Discount</th>":""}<th>Haraaga bishan</th>${ANY_B?"<th>Balance</th>":""}<th>Heerka ururinta</th><th>Isbeddel</th></tr></thead><tbody>`+
   ms.map((m,i)=>{const p=P(i),dd=p?((m.t.rate-p.rate)*100):null;return`<tr${i===cur?' style="outline:2px solid var(--gold);outline-offset:-2px"':""}><td class="l"><b>${bilName(m.bil)}</b></td><td class="num">${m.t.n}</td><td class="num">${f0(m.t.ard)}</td><td class="num">${f2(m.t.tot)}</td><td class="num">${f2(m.t.paid)}</td>${ANY_D?`<td class="num">${fo(m.t.disc)}</td>`:""}<td class="num">${f2(m.t.due)}</td>${ANY_B?`<td class="num"><b>${fo(m.t.bal)}</b></td>`:""}<td>${pill(m.t.rate)}</td><td class="num" style="font-weight:700;color:${dd==null?"var(--mute)":dd>=0?"var(--good)":"var(--bad)"}">${dd==null?"—":(dd>=0?"▲ +":"▼ ")+dd.toFixed(1)+" dhibcood"}</td></tr>`}).join("")+
   (ms.length>1?`</tbody><tfoot><tr><td class="l">Wadarta ${ms.length} bilood</td><td></td><td></td><td class="num">${f2(ms.reduce((a,m)=>a+m.t.tot,0))}</td><td class="num">${f2(ms.reduce((a,m)=>a+m.t.paid,0))}</td>${ANY_D?`<td class="num">${f2(ms.reduce((a,m)=>a+(m.t.disc||0),0))}</td>`:""}<td class="num">${f2(ms.reduce((a,m)=>a+m.t.due,0))}</td>${ANY_B?`<td class="num" title="Balance-ka bisha ugu dambaysa">${fo(ms[ms.length-1].t.bal)}</td>`:""}<td>${pill(ms.reduce((a,m)=>a+m.t.paid,0)/ms.reduce((a,m)=>a+m.t.tot,0))}</td><td></td></tr></tfoot>`:"</tbody>");
}

/* ---- class history ---- */
const clsSel=document.getElementById("cls");
const allIds=[...new Set(MONTHS.flatMap(m=>m.rows.map(r=>r.id)))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
clsSel.innerHTML=allIds.map(id=>{const c=FASALLADA[id]||{ar:id,so:id};return`<option value="${id}">${c.so} · ${c.ar}</option>`}).join("");
clsSel.onchange=renderClass;
function renderClass(){const id=clsSel.value;
  const rs=MONTHS.map(m=>[m,m.rows.find(r=>r.id===id)]);
  document.getElementById("ctbl").innerHTML=`<thead><tr><th>Bisha</th><th>Ardayda</th><th>Wadarta</th><th>La bixiyay</th>${ANY_D?"<th>Discount</th>":""}<th>Haraaga bishan</th>${ANY_B?"<th>Balance</th>":""}<th>Heerka ururinta</th><th>Kaalinta (ururinta)</th></tr></thead><tbody>`+
  rs.map(([m,r])=>{if(!r)return`<tr><td class="l"><b>${bilName(m.bil)}</b></td><td colspan="${6+ANY_D+ANY_B}" class="l empty">Xog lama hayo bishan</td></tr>`;
    const rank=[...m.rows].sort((a,b)=>b.rate-a.rate).findIndex(x=>x.id===id)+1;
    return`<tr><td class="l"><b>${bilName(m.bil)}</b></td><td class="num">${f0(r.ard)}</td><td class="num">${f2(r.tot)}</td><td class="num">${f2(r.paid)}</td>${ANY_D?`<td class="num">${fo(r.disc)}</td>`:""}<td class="num">${f2(r.due)}</td>${ANY_B?`<td class="num"><b>${fo(r.bal)}</b></td>`:""}<td>${pill(r.rate)}</td><td class="num">${rank} / ${m.rows.length}</td></tr>`}).join("")+"</tbody>";
}

/* ---- dropdown menu ---- */
const nav=document.querySelector("nav"),mis=[...document.querySelectorAll(".mi")];
const hoverable=matchMedia("(hover:hover) and (min-width:821px)");
const closeAll=ex=>mis.forEach(m=>{if(m!==ex){m.classList.remove("open");m.querySelector(".mt").setAttribute("aria-expanded","false")}});
mis.forEach(m=>{const b=m.querySelector(".mt");let t;
  b.onclick=e=>{e.stopPropagation();const o=!m.classList.contains("open");closeAll(m);m.classList.toggle("open",o);b.setAttribute("aria-expanded",o)};
  m.onmouseenter=()=>{if(!hoverable.matches)return;clearTimeout(t);closeAll(m);m.classList.add("open");b.setAttribute("aria-expanded","true")};
  m.onmouseleave=()=>{if(!hoverable.matches)return;t=setTimeout(()=>{m.classList.remove("open");b.setAttribute("aria-expanded","false")},180)};
});
document.addEventListener("click",e=>{if(!e.target.closest("nav")){closeAll();nav.classList.remove("open")}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeAll();nav.classList.remove("open")}});
document.getElementById("menuBtn").onclick=e=>{e.stopPropagation();const o=nav.classList.toggle("open");e.currentTarget.setAttribute("aria-expanded",o)};
const done=()=>{closeAll();nav.classList.remove("open")};
document.querySelectorAll("#menu a.di, #menu .ddall").forEach(a=>a.addEventListener("click",e=>{
  const act=a.dataset.act;
  if(act){e.preventDefault();if(act==="wa")window.open(document.getElementById("wa").href,"_blank","noopener");if(act==="print")setTimeout(print,50);if(act==="copy"){document.getElementById("copy").click();document.getElementById("kooban").scrollIntoView()}}
  done()}));
function buildMenus(){
  document.getElementById("ddMonths").innerHTML=MONTHS.map((m,i)=>`<button class="di${i===cur?" on":""}" data-m="${i}"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></span><span><b>${bilName(m.bil)}</b><small>Wadarta ${f2(m.t.tot)} · Haraa ${f2(m.t.due)}</small></span>${pill(m.t.rate)}</button>`).slice().reverse().join("");
  document.querySelectorAll("#ddMonths .di").forEach(b=>b.onclick=()=>{cur=+b.dataset.m;sel.value=cur;history.replaceState(null,"","#"+MONTHS[cur].bil);muuji();done();scrollTo({top:0,behavior:"smooth"})});
  const M=MONTHS[cur];
  document.getElementById("ddHeer").innerHTML=(HEERAR.length?HEERAR:[""]).map(h=>`<div><p class="ddh">${esc(heerName(h)||"Fasallada")}</p><div class="ddl">${M.rows.filter(r=>r.heer===h).sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true})).map(r=>`<button class="di cls" data-c="${r.id}"><span><span class="ar">${esc(r.ar)}</span><small>${esc(r.so)}</small></span>${pill(r.rate)}</button>`).join("")}</div></div>`).join("");
  document.querySelectorAll("#ddHeer .di").forEach(b=>b.onclick=()=>{clsSel.value=b.dataset.c;renderClass();done();document.getElementById("fasal").scrollIntoView({behavior:"smooth"})});
}
/* ---- monthly cashier closing ---- */
const SUMA=a=>Array.isArray(a)?a.reduce((x,y)=>x+y,0):(a||0);
const wk=(m,k)=>Array.isArray(m[k])?m[k]:[0,0,0,0];
const CLOSES=XISAABXIDH.map(m=>{
  const W=i=>{const g=wk(m,"fee_full")[i]+wk(m,"fee_qayb")[i],d=wk(m,"disc_full")[i]+wk(m,"disc_qayb")[i];return{gross:g,disc:d,net:g-d,canc:wk(m,"baajin_inv")[i]+wk(m,"baajin_pay")[i],exp:wk(m,"mushahar")[i]+wk(m,"kharash")[i]}};
  const weeks=[0,1,2,3].map(W);
  const T=k=>SUMA(m[k]);
  const gross=T("fee_full")+T("fee_qayb"),disc=T("disc_full")+T("disc_qayb"),net=gross-disc,canc=T("baajin_inv")+T("baajin_pay"),exp=T("mushahar")+T("kharash");
  const kale=T("bas")+T("beddel")+T("shahaado"),inc=T("hore")+net+kale+T("deebaaji"),out=canc+exp,baaqi=inc-out;
  return{...m,weeks,T,gross,disc,net,canc,exp,kale,inc,out,baaqi,variance:m.la_tiriyay-baaqi};
}).sort((a,b)=>a.bil.localeCompare(b.bil));
const vPill=v=>Math.abs(v)<0.005?`<span class="pill g"><i>✓</i>0.00</span>`:`<span class="pill b"><i>!</i>${v>0?"+":""}${f2(v)}</span>`;
const closeOf=bil=>CLOSES.find(c=>c.bil===bil);
const wdates=bil=>{const[y,m]=bil.split("-").map(Number),last=new Date(y,m,0).getDate(),mm=String(m).padStart(2,"0");return[["01","07"],["08","14"],["15","21"],["22",String(last)]].map(([a,b])=>`${a}/${mm}–${b}/${mm}`)};
function closeText(c,M){return `Xisaab-xidhka bisha · ${bilName(c.bil)}\n${QAYB} · ${c.lambar}\nQasnajiga: ${c.qasnaji}\n\n`+
 `• Hadhaa hore: ${f2(c.T("hore"))}\n• Fee dhammaystiran: ${f2(c.T("fee_full"))}\n• Fee qayb ah: ${f2(c.T("fee_qayb"))}\n`+(c.disc?`• Discount: -${f2(c.disc)}\n`:"")+`• Fee saafi: ${f2(c.net)}\n`+
 (c.T("deebaaji")?`• Deebaaji: ${f2(c.T("deebaaji"))}\n`:"")+(c.kale?`• Bas/Beddel/Shahaado: ${f2(c.kale)}\n`:"")+
 `\nSoo xarootay: ${f2(c.inc)}\nKa baxday: ${f2(c.out)}\nBaaqi: ${f2(c.baaqi)}\nBangiga lagu shubay: ${f2(c.bangi)}\nLa tiriyay: ${f2(c.la_tiriyay)}\nKala-duwanaansho: ${f2(c.variance)}`+(Math.abs(c.variance)<0.005?" ✓":"")+
 (c.sharaxaad?`\nSharaxaad: ${c.sharaxaad}`:"")+`\n\nLacagta la filayay: ${f2(c.la_filayay)}\nWeli lama bixin: ${f2(c.aan_bixin)}`}
function renderClose(){
  const M=MONTHS[cur],c=closeOf(M.bil),lead=document.getElementById("cLead"),body=document.getElementById("cBody"),kp=document.getElementById("cKpis");
  if(!c){lead.textContent=`Xisaab-xidhka bisha ${bilName(M.bil)} weli lama gelin.`;kp.innerHTML="";body.innerHTML="";return}
  lead.innerHTML=`${bilName(M.bil)} · <b>${esc(c.lambar)}</b> · Qasnajiga: ${esc(c.qasnaji)}. Lacagta qasnadda soo gashay, deebaajiga, kharashka, bangiga iyo xaqiijinta, usbuuc kasta.`;
  const K=[["Soo xarootay",f2(c.inc),"#13315c"],["Fee saafi",f2(c.net),"#16683a"],["Deebaaji",f2(c.T("deebaaji")),"#2d5c99"],["Ka baxday",f2(c.out),"#a4161a"],["Bangiga lagu shubay",f2(c.bangi),"#d9a62e"],["Kala-duwanaansho",f2(c.variance),Math.abs(c.variance)<0.005?"#16683a":"#a4161a"]];
  kp.innerHTML=K.map(([l,v,col])=>`<div class="kpi" style="--c:${col}"><div class="l">${l}</div><div class="v num">${v}</div>${l==="Kala-duwanaansho"?`<span class="d">${Math.abs(c.variance)<0.005?"✓ Lacagta la tiriyay = baaqi":"Lacagta la tiriyay ≠ baaqi"}</span>`:""}</div>`).join("");
  const wd=wdates(c.bil);
  const R4=(l,arr,cls="")=>`<tr class="${cls}"><td class="l">${l}</td>${arr.map(v=>`<td class="num">${v?f2(v):""}</td>`).join("")}<td class="num"><b>${f2(SUMA(arr))}</b></td></tr>`;
  const R1=(l,v,cls="")=>`<tr class="${cls}"><td class="l">${l}</td><td colspan="4"></td><td class="num"><b>${v}</b></td></tr>`;
  const H=t=>`<tr class="h"><td colspan="6" class="l">${t}</td></tr>`;
  const ws=c.weeks;
  const varOk=Math.abs(c.variance)<0.005;
  // reconciliation with class invoices
  const rec=[["Fee saafi (qasnadda) / La bixiyay (biilasha fasallada)",c.net,M.t.paid],["Lacagta la filayay / Wadarta biilasha",c.la_filayay,M.t.tot],["Weli lama bixin / Haraaga biilasha",c.aan_bixin,M.t.due]];
  body.innerHTML=`${varOk?"":`<div class="card" style="margin-top:18px;border-left:6px solid var(--bad)"><h3 style="color:var(--bad)">Kala-duwanaansho: ${f2(c.variance)}</h3><p style="margin:6px 0 0">Lacagta la tiriyay (${f2(c.la_tiriyay)}) waa ka ${c.variance<0?"yar":"badan"} tahay baaqiga (${f2(c.baaqi)}).${c.sharaxaad?` <b>Sharaxaad:</b> ${esc(c.sharaxaad)}`:""}</p></div>`}
  <div class="dcard"><div class="dhead"><h3>Xisaab-xidhka · ${bilName(c.bil)}<small>${esc(c.lambar)} · Afarta usbuuc ee bisha</small></h3>${vPill(c.variance)}</div>
  <div style="overflow-x:auto"><table class="dsec"><thead><tr><th>Qodobka</th>${wd.map((d,i)=>`<th>Usbuuca ${i+1}<span style="display:block;font-weight:500;font-size:11.5px;opacity:.8">${d}</span></th>`).join("")}<th>Wadarta bisha</th></tr></thead><tbody>
  ${H("A. Hadhaaga hore")}${R4("Hadhaa hore oo soo xarooday",wk(c,"hore"))}
  ${H("B. Fee-ga soo xarooday")}${R4("Fee dhammaystiran bixiyay",wk(c,"fee_full"))}${R4("Fee qayb ah bixiyay",wk(c,"fee_qayb"))}${R4("Wadarta fee-ga (gross)",ws.map(w=>w.gross),"t")}${R4("Dhimista la bixiyay (discount)",ws.map(w=>w.disc))}${R4("Soo xarootay saafi",ws.map(w=>w.net),"t")}
  ${H("C. Lacagaha aan la bixin (dhammaadka bisha)")}${R1("Lacagaha la filayay (targeted fee)",f2(c.la_filayay))}${R1("Lacagaha aan weli la bixin (un-paid)",f2(c.aan_bixin))}
  ${H("D. Baajinta")}${R4("Qaan sheegta la masaxay",wk(c,"baajin_inv"))}${R4("Lacag bixinta la masaxay",wk(c,"baajin_pay"))}${R4("Wadarta baajinta",ws.map(w=>w.canc),"t")}
  ${H("E. Discounts")}${R4("Full discount",wk(c,"disc_full"))}${R4("Partial discount",wk(c,"disc_qayb"))}
  ${H("F. Kharashyada")}${R4("Mushahar qaddimis",wk(c,"mushahar"))}${R4("Kharash hawleed",wk(c,"kharash"))}${R4("Wadarta kharashyada",ws.map(w=>w.exp),"t")}
  ${H("G–I. Lacagaha kale")}${R4("Lacag bas",wk(c,"bas"))}${R4("Lacag beddel",wk(c,"beddel"))}${R4("Lacag shahaado",wk(c,"shahaado"))}
  ${H("J. Deebaaji")}${R4("Deebaajiga la qabtay",wk(c,"deebaaji"))}${R1("Deebaaji lagu bixiyay faaturaha (qasnadda kuma jiro)",f2(c.via_deebaaji||0))}
  ${H("K. Wadarta lacagta")}${R1("Soo xarootay (hadhaa hore + fee saafi + kale + deebaaji)",f2(c.inc),"big")}${R1("Ka baxday qasnadda (baajin + kharash)",f2(c.out),"big")}${R1("Baaqi (soo xarootay − ka baxday)",f2(c.baaqi),"big")}
  ${H("L–M. Bangiga iyo xaqiijinta")}${R1("Lacagta bangiga lagu shubay",f2(c.bangi))}${R1("Lacagta la tiriyay",f2(c.la_tiriyay))}${R1("Kala-duwanaansho (la tiriyay − baaqi)",f2(c.variance),"t")}${c.sharaxaad?`<tr><td class="l">Sharaxaad</td><td colspan="5" class="l" style="white-space:normal">${esc(c.sharaxaad)}</td></tr>`:""}
  </tbody></table></div>
  <div class="dbtns noprint"><a class="btn" style="background:#1f8f4e;border-color:#1f8f4e" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(closeText(c,M))}">Ku dir WhatsApp</a></div></div>
  <div class="grid2" style="margin-top:20px">
   <div class="card"><h3>Isku-xidhka biilasha fasallada</h3><p class="cap">Xisaab-xidhka qasnadda iyo warbixinta biilasha fasallada ee isla bishaas. Farqiga waxaa keeni kara lacag bil kale loo bixiyay, deebaaji ama arday aan fasal lahayn.</p>
    <div class="tablewrap"><table><thead><tr><th>Qodobka</th><th>Xisaab-xidh</th><th>Biilasha</th><th>Farqi</th></tr></thead><tbody>${rec.map(([l,a,b])=>{const[x,y]=l.split(" / ");return`<tr><td class="l" style="white-space:normal"><b>${x}</b><span class="so" style="display:block;font-size:12.5px;color:var(--mute)">vs ${y}</span></td><td class="num">${f2(a)}</td><td class="num">${f2(b)}</td><td class="num" style="font-weight:800">${a-b>=0?"+":""}${f2(a-b)}</td></tr>`}).join("")}</tbody></table></div></div>
   <div class="card"><h3>Usbuuc kasta</h3><p class="cap">Fee saafi ah oo qasnadda soo galay usbuuc kasta.</p><div id="wkChart"></div></div>
  </div>
  <div class="tablewrap" style="margin-top:20px"><table><thead><tr><th>Bisha</th><th>Fee saafi</th><th>Deebaaji</th><th>Soo xarootay</th><th>Ka baxday</th><th>Bangiga</th><th>La tiriyay</th><th>Kala-duwanaansho</th></tr></thead><tbody>${CLOSES.map(x=>`<tr${x===c?' style="outline:2px solid var(--gold);outline-offset:-2px"':""}><td class="l"><b>${bilName(x.bil)}</b></td><td class="num">${f2(x.net)}</td><td class="num">${f2(x.T("deebaaji"))}</td><td class="num">${f2(x.inc)}</td><td class="num">${f2(x.out)}</td><td class="num">${f2(x.bangi)}</td><td class="num">${f2(x.la_tiriyay)}</td><td>${vPill(x.variance)}</td></tr>`).join("")}</tbody>${CLOSES.length>1?`<tfoot><tr><td class="l">Wadarta ${CLOSES.length} bilood</td><td class="num">${f2(CLOSES.reduce((a,x)=>a+x.net,0))}</td><td class="num">${f2(CLOSES.reduce((a,x)=>a+x.T("deebaaji"),0))}</td><td class="num">${f2(CLOSES.reduce((a,x)=>a+x.inc,0))}</td><td class="num">${f2(CLOSES.reduce((a,x)=>a+x.out,0))}</td><td class="num">${f2(CLOSES.reduce((a,x)=>a+x.bangi,0))}</td><td class="num">${f2(CLOSES.reduce((a,x)=>a+x.la_tiriyay,0))}</td><td class="num"><b>${f2(CLOSES.reduce((a,x)=>a+x.variance,0))}</b></td></tr></tfoot>`:""}</table></div>`;
  const wrows=c.weeks.map((w,i)=>({ar:`Usbuuca ${i+1}`,so:wd[i],net:w.net,id:"w"+i}));
  hbars(document.getElementById("wkChart"),wrows,r=>r.net,{v:f2,ax:v=>f0(Math.round(v))},Math.ceil(Math.max(...wrows.map(r=>r.net),1)/500)*500,r=>`<b>${r.ar}</b> · ${r.so}<br>Fee saafi: ${f2(r.net)}`);
}
function buildCloseMenu(){
  document.getElementById("ddClose").innerHTML=CLOSES.length?CLOSES.slice().reverse().map(c=>`<button class="di${c.bil===MONTHS[cur].bil?" on":""}" data-b="${c.bil}"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16v13H4z"/><path d="M8 3v4M16 3v4M4 11h16M9 15l2 2 4-4"/></svg></span><span><b>${bilName(c.bil)}</b><small>Soo xarootay ${f2(c.inc)} · Bangi ${f2(c.bangi)}</small></span>${vPill(c.variance)}</button>`).join(""):`<p class="cap" style="margin:4px 10px">Xisaab-xidh lama gelin.</p>`;
  document.querySelectorAll("#ddClose .di").forEach(b=>b.onclick=()=>{const i=MONTHS.findIndex(m=>m.bil===b.dataset.b);if(i>=0){cur=i;sel.value=cur;history.replaceState(null,"","#"+MONTHS[cur].bil);muuji()}done();document.getElementById("xisaabxidh").scrollIntoView({behavior:"smooth"})});
}
const muuji=()=>{renderMonth();buildMenus();renderClose();buildCloseMenu()};
muuji();
}

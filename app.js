{
/* ---- Seller settings: paste your Stripe Payment Links here ---- */
const PAY={month:"",year:"",setup:""};
/* Pro codes are signed with a private key that never leaves the owner's computer; this page only holds the public half,
   so codes can't be forged. Each code works only for the phone number it was made for. */
const PUB={"kty":"EC","crv":"P-256","x":"LugTzEoxk0xLW_ufBqsZxVZOOVw39gbd5a4w4FEtwdM","y":"um25RSei6oPF9QMm86XnfiwSJjkwrUf3XzD_EhlEvwY"};
/* Refunded or charged-back customers: add their phone digits here to switch their Pro off, e.g. ["12025550199"]. */
const REVOKED=[];
const CONTACT="random.horros@gmail.com";
/* Takedown list: add the phone number (digits only, with country code) of any booking link
   reported for scams or impersonation, e.g. ["12025550199"]. That page then stops working. */
const BLOCKED=[];

/* Refuse to run inside someone else's frame (stops clickjacking). */
if(window.top!==window.self){document.documentElement.innerHTML='<p style="font:16px sans-serif;padding:24px">Open this page in its own tab: <a target="_top" rel="noopener" href="'+location.href.replace(/[<>"']/g,"")+'">Slotline</a></p>';throw new Error("framed")}

const $=s=>document.querySelector(s);
const reduce=matchMedia("(prefers-reduced-motion:reduce)").matches,G=window.gsap;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const DAYS=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

const sample={n:"Sample Cuts Barbershop",k:"Barbershop",c:"$",a:"12 Main Street",p:"+12025550100",w:true,e:"",
 s:[["Haircut",30,30],["Skin fade",45,38],["Beard trim",15,15]],
 h:[null,["09:00","19:00"],["09:00","19:00"],["09:00","19:00"],["09:00","20:00"],["09:00","20:00"],["08:00","16:00"]],
 i:30,d:14,m:"Please arrive 5 minutes early.",col:"#101418",lic:""};

const enc=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const dec0=s=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,"+").replace(/_/g,"/")))));

/* Booking links can be made by anyone, so treat every field as untrusted. */
const str=(v,max)=>String(v??"").replace(/[\u0000-\u001f\u007f\u2028\u2029]/g," ").slice(0,max);
const num=(v,lo,hi,def)=>{const n=Number(v);return v!==""&&v!=null&&Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):def};
const TIME=/^([01]\d|2[0-3]):[0-5]\d$/;
function clean(o){
 if(!o||typeof o!=="object"||Array.isArray(o))return null;
 const s=(Array.isArray(o.s)?o.s:[]).filter(Array.isArray).slice(0,40).map(x=>[str(x[0],60),Math.round(num(x[1],5,600,30)),num(x[2],0,1e6,"")===""?"":Math.round(num(x[2],0,1e6,0)*100)/100]);
 const h=[0,1,2,3,4,5,6].map(d=>{const x=Array.isArray(o.h)?o.h[d]:null;return Array.isArray(x)&&TIME.test(x[0])&&TIME.test(x[1])?[x[0],x[1]]:null});
 const e=str(o.e,100).trim();
 return {n:str(o.n,80),k:str(o.k,40),c:str(o.c,4),a:str(o.a,120),p:str(o.p,30).replace(/[^\d+\s().-]/g,""),w:!!o.w,
  e:/^[^\s@<>"'?&#,;:/\\]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(e)?e:"",s,h,
  i:Math.round(num(o.i,5,240,30)),d:Math.round(num(o.d,1,90,14)),m:str(o.m,300),
  col:/^#[0-9a-f]{6}$/i.test(o.col)?o.col:"",lic:str(o.lic,100)}}
const dec=s=>{if(s.length>12000)throw new Error("too long");const o=clean(dec0(s));if(!o)throw new Error("bad");return o};

let cfg;
const fromHash=(()=>{const m=/^#b=(.+)$/.exec(location.hash);if(!m)return null;try{return dec(m[1])}catch(e){return null}})();
if(fromHash){cfg=fromHash;document.body.classList.add("booking-only")}
else{try{cfg=clean(JSON.parse(localStorage.getItem("slotline-cfg")))}catch(e){}cfg=cfg||structuredClone(sample)}
const blocked=!!fromHash&&BLOCKED.includes((cfg.p||"").replace(/\D/g,""));

let proOK=false,proFor=null;
const isPro=()=>proOK;
const b64u=t=>Uint8Array.from(atob(t.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
let pubKey=null;
async function checkLic(){
 const lic=(cfg.lic||"").trim(),dig=(cfg.p||"").replace(/\D/g,""),key=lic+"|"+dig;if(key===proFor)return;proFor=key;
 let ok=false;const m=/^SL2-([A-Za-z0-9_-]{86})$/.exec(lic);
 if(m&&dig.length>=7&&!REVOKED.includes(dig)&&window.crypto&&crypto.subtle){try{
  pubKey=pubKey||await crypto.subtle.importKey("jwk",PUB,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
  ok=await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},pubKey,b64u(m[1]),new TextEncoder().encode("slotline-pro|"+dig))}catch(e){}}
 if(proFor!==key||ok===proOK)return;proOK=ok;
 if(fromHash)renderBk();else{renderSvcs();renderOut();renderBk()}
}
const sel={svc:null,day:null,time:null};
let shown=new Set(),grids=new Set();

/* ---------- booking page ---------- */
const money=v=>v===""||v==null?"":(cfg.c||"")+v;
const toMin=t=>{const[a,b]=t.split(":").map(Number);return a*60+b};
const fmtT=m=>{const h=Math.floor(m/60),mm=m%60,ap=h>=12?"PM":"AM";return((h+11)%12+1)+":"+String(mm).padStart(2,"0")+" "+ap};
const dayList=()=>{const out=[],t=new Date();t.setHours(0,0,0,0);for(let i=0,n=Math.min(90,Math.max(1,+cfg.d||14));i<n;i++){const d=new Date(t);d.setDate(t.getDate()+i);if(cfg.h[d.getDay()])out.push(d)}return out};
const slots=d=>{const h=cfg.h[d.getDay()];if(!h||sel.svc==null)return[];const dur=Math.max(5,+cfg.s[sel.svc][1]||30),st=Math.max(5,+cfg.i||30);let o=toMin(h[0]),c=toMin(h[1]);const now=new Date(),isToday=d.toDateString()===now.toDateString(),nm=now.getHours()*60+now.getMinutes()+30;const out=[];for(let m=o;m+dur<=c;m+=st){if(isToday&&m<nm)continue;out.push(m)}return out};
const services=()=>isPro()?cfg.s:cfg.s.slice(0,3);

function msg(name,phone,note){const s=cfg.s[sel.svc],d=sel.day;return `Hi ${cfg.n}, I'd like to book: ${s[0]} on ${d.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"})} at ${fmtT(sel.time)}.\nName: ${name}\nPhone: ${phone}`+(note?`\nNote: ${note}`:"")}

const icsT=v=>String(v??"").replace(/[\r\n]+/g," ").replace(/[\\;,]/g,"\\$&").slice(0,200);
function ics(){const s=cfg.s[sel.svc],d=new Date(sel.day);d.setMinutes(sel.time);const e=new Date(d.getTime()+(+s[1]||30)*60000);const f=x=>`${x.getFullYear()}${String(x.getMonth()+1).padStart(2,"0")}${String(x.getDate()).padStart(2,"0")}T${String(x.getHours()).padStart(2,"0")}${String(x.getMinutes()).padStart(2,"0")}00`;
 return URL.createObjectURL(new Blob([`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Slotline//EN\r\nBEGIN:VEVENT\r\nUID:${Date.now()}@slotline\r\nDTSTAMP:${f(new Date())}\r\nDTSTART:${f(d)}\r\nDTEND:${f(e)}\r\nSUMMARY:${icsT(s[0]+" at "+cfg.n)}\r\nLOCATION:${icsT(cfg.a)}\r\nDESCRIPTION:Requested booking - wait for confirmation\r\nEND:VEVENT\r\nEND:VCALENDAR`],{type:"text/calendar"}))}

function renderBk(){
 if(blocked){$("#bk").innerHTML=`<div class="top"><h2>This booking page has been disabled</h2><p>It was reported and removed for breaking the Slotline terms. Please contact the business directly.</p></div>`;return}
 const acc=isPro()&&cfg.col?cfg.col:"#101418";document.documentElement.style.setProperty("--acc",acc);if(isPro()&&cfg.col)document.documentElement.style.setProperty("--sel",acc);else document.documentElement.style.removeProperty("--sel");
 const sv=services();if(sel.svc!=null&&sel.svc>=sv.length)sel.svc=null;
 const days=dayList();
 let h=`<div class="top"><h2>${esc(cfg.n||"Your business")}</h2><p>${esc(cfg.k)}${cfg.a?", "+esc(cfg.a):""}</p></div>`;
 h+=`<div class="st" data-k="svc"><div class="step">1. Choose a service</div><div class="opts">`+sv.map((s,i)=>`<button class="opt" data-s="${i}" aria-pressed="${sel.svc===i}"><span>${esc(s[0])}<br><small class="small">${esc(s[1])} min</small></span><span>${esc(money(s[2]))}</span></button>`).join("")+`</div></div>`;
 if(sel.svc!=null){
  h+=`<div class="st" data-k="day"><div class="step">2. Pick a day</div><div class="days" data-g="d${sel.svc}">`+days.map((d,i)=>`<button style="--i:${i}" data-d="${i}" aria-pressed="${sel.day&&d.toDateString()===sel.day.toDateString()}"><small>${DAYS[d.getDay()]}</small>${d.getDate()}<small>${d.toLocaleDateString(undefined,{month:"short"})}</small></button>`).join("")+`</div>`+(days.length?"":`<p class="small">No open days set.</p>`)+`</div>`;
 }
 if(sel.day){const sl=slots(sel.day);h+=`<div class="st" data-k="time"><div class="step">3. Pick a time</div>`+(sl.length?`<div class="times" data-g="t${sel.svc}-${sel.day.toDateString()}">`+sl.map((m,i)=>`<button style="--i:${i}" data-t="${m}" aria-pressed="${sel.time===m}">${fmtT(m)}</button>`).join("")+`</div>`:`<p class="small">No times left on this day. Try another.</p>`)+`</div>`}
 if(sel.time!=null){
  h+=`<div class="st" data-k="det"><div class="step">4. Your details</div><label for="c-n">Your name</label><input id="c-n" autocomplete="name"><label for="c-p">Your phone</label><input id="c-p" inputmode="tel" autocomplete="tel"><label for="c-o">Anything we should know? (optional)</label><input id="c-o">${/Dental|Massage/.test(cfg.k)?`<p class="small" style="margin:4px 0 0">Please don\'t include medical or health details here.</p>`:""}<div class="send" id="send"></div></div>`;
 }
 if(cfg.m)h+=`<p class="small" style="margin-top:14px">${esc(cfg.m)}</p>`;
 if(!isPro())h+=`<div class="badge">Made with <a href="${esc(location.origin+location.pathname)}">Slotline</a>: free booking links</div>`;
 if(fromHash)h+=`<p class="small" style="margin-top:10px">Slotline never asks for card details or passwords. <a href="mailto:${CONTACT}?subject=${encodeURIComponent("Report a Slotline booking page")}&body=${encodeURIComponent("This page looks fake or unsafe:\n"+location.href+"\n\nWhy:\n")}">Report this page</a></p>`;
 $("#bk").innerHTML=h;
 for(const el of $("#bk").querySelectorAll(".st")){if(!shown.has(el.dataset.k))el.classList.add("new")}
 shown=new Set([...$("#bk").querySelectorAll(".st")].map(e=>e.dataset.k));
 for(const g of $("#bk").querySelectorAll("[data-g]")){if(!grids.has(g.dataset.g))g.classList.add("new")}
 grids=new Set([...$("#bk").querySelectorAll("[data-g]")].map(e=>e.dataset.g));
 if(sel.time!=null){["#c-n","#c-p","#c-o"].forEach(id=>$(id).addEventListener("input",renderSend));renderSend()}
}
function renderSend(){
 const n=$("#c-n").value.trim(),p=$("#c-p").value.trim(),o=$("#c-o").value.trim(),box=$("#send");
 if(!n||!p){box.innerHTML=`<p class="small">Add your name and phone to send the request.</p>`;return}
 const t=msg(n,p,o),dig=(cfg.p||"").replace(/[^\d]/g,"");let h="";
 if(cfg.w&&dig)h+=`<a href="https://wa.me/${dig}?text=${encodeURIComponent(t)}" target="_blank" rel="noopener">Send on WhatsApp</a>`;
 if(dig)h+=`<a class="${cfg.w?"alt":""}" href="sms:+${dig}?&body=${encodeURIComponent(t)}">Send by text</a>`;
 if(cfg.e)h+=`<a class="alt" href="mailto:${esc(cfg.e)}?subject=${encodeURIComponent("Booking request")}&body=${encodeURIComponent(t)}">Send by email</a>`;
 h+=`<a class="alt" href="${ics()}" download="appointment.ics">Add to my calendar</a>`;
 h+=`<p class="small">Your details go straight from your phone to ${esc(cfg.n)}. Slotline doesn't receive or store them. Your booking is confirmed once ${esc(cfg.n)} replies.${dig?" Number: "+esc(cfg.p):""}</p>`;
 box.innerHTML=h;box.classList.remove("done-flash");void box.offsetWidth;box.classList.add("done-flash");
}
$("#bk").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
 if(b.dataset.s!=null){sel.svc=+b.dataset.s;sel.time=null}
 else if(b.dataset.d!=null){sel.day=dayList()[+b.dataset.d];sel.time=null}
 else if(b.dataset.t!=null){sel.time=+b.dataset.t}
 else return;renderBk();const nws=$("#bk").querySelectorAll(".st.new"),nw=nws[nws.length-1];if(nw&&document.body.classList.contains("booking-only"))nw.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth",block:"nearest"})});

/* ---------- builder ---------- */
const link=()=>location.origin+location.pathname+"#b="+enc(cfg);
let qr=null;
const qrSvg=(t,alt)=>{if(typeof qrcode!=="function")return"";try{const q=qrcode(0,"L");q.addData(t);q.make();return q.createSvgTag({cellSize:4,margin:2,scalable:true,alt})}catch(e){return'<p class="small">This link is too long for a QR code. Shorten your service names or note.</p>'}};
function save(){try{localStorage.setItem("slotline-cfg",JSON.stringify(cfg))}catch(e){}}
function renderSvcs(){
 $("#svcs").innerHTML=cfg.s.map((s,i)=>`<div class="svc"><input data-i="${i}" data-f="0" value="${esc(s[0])}" aria-label="Service name"><input data-i="${i}" data-f="1" type="number" min="5" step="5" value="${esc(s[1])}" aria-label="Minutes"><input data-i="${i}" data-f="2" type="number" min="0" value="${esc(s[2])}" aria-label="Price"><button class="ghost" data-del="${i}" aria-label="Remove ${esc(s[0])}">✕</button></div>`).join("");
 $("#svc-note").textContent=!isPro()&&cfg.s.length>3?"The Free plan shows your first 3 services. Pro shows them all.":"";
}
function renderHours(){
 $("#hours").innerHTML=[1,2,3,4,5,6,0].map(d=>{const h=cfg.h[d];return `<div class="hours"><b>${DAYS[d]}</b><label style="margin:0;font-weight:400"><input type="checkbox" data-o="${d}" ${h?"checked":""} aria-label="Open ${DAYS[d]}"> Open</label><input type="time" data-h="${d}" data-x="0" value="${h?h[0]:"09:00"}" ${h?"":"disabled"} aria-label="${DAYS[d]} opens"><input type="time" data-h="${d}" data-x="1" value="${h?h[1]:"17:00"}" ${h?"":"disabled"} aria-label="${DAYS[d]} closes"></div>`}).join("");
}
function renderOut(){
 const L=link();$("#link").value=L;
 $("#qr").innerHTML=qrSvg(L,"QR code linking to your booking page");
 const pro=isPro();
 $("#lic-msg").innerHTML=cfg.lic?(pro?"Pro is switched on for this booking link.":"That code isn't valid for this phone number. Each Pro code works with one phone number."):`Don't have a code? <a href="#pricing">Get Pro</a>.`;
 $("#pro-tag").textContent=pro?"PRO ON":"PRO";
 $("#poster-btn").disabled=!pro;$("#c-rem").disabled=!pro;$("#c-reb").disabled=!pro;
 const s0=(cfg.s[0]||["appointment"])[0];
 $("#t-rem").value=pro?`Hi {name}, a reminder of your ${s0} at ${cfg.n} tomorrow at {time}. Reply YES to confirm or tap here to change it: ${L}`:"Upgrade to Pro to unlock reminder templates.";
 $("#t-reb").value=pro?`Hi {name}, it's been a few weeks since your last visit to ${cfg.n}. Grab your next spot in 30 seconds: ${L}`:"Upgrade to Pro to unlock rebooking templates.";
}
function fill(){
 $("#f-n").value=cfg.n;$("#f-k").value=cfg.k;$("#f-c").value=cfg.c;$("#f-a").value=cfg.a;$("#f-p").value=cfg.p;$("#f-e").value=cfg.e;$("#f-w").checked=!!cfg.w;
 $("#f-i").value=cfg.i;$("#f-d").value=cfg.d;$("#f-m").value=cfg.m;$("#f-col").value=cfg.col||"#101418";$("#f-lic").value=cfg.lic||"";
}
function all(){if(!fromHash)save();renderOut();renderBk();checkLic()}
if(!fromHash){
 fill();renderSvcs();renderHours();
 const map={"#f-n":"n","#f-k":"k","#f-c":"c","#f-a":"a","#f-p":"p","#f-e":"e","#f-i":"i","#f-d":"d","#f-m":"m","#f-col":"col","#f-lic":"lic"};
 for(const[id,k]of Object.entries(map))$(id).addEventListener("input",e=>{cfg[k]=["i","d"].includes(k)?+e.target.value:e.target.value;if(k==="lic")renderSvcs();all()});
 $("#f-w").addEventListener("change",e=>{cfg.w=e.target.checked;all()});
 $("#svcs").addEventListener("input",e=>{const t=e.target;if(t.dataset.i==null)return;cfg.s[+t.dataset.i][+t.dataset.f]=t.dataset.f==="0"?t.value:(t.value===""?"":+t.value);all()});
 $("#svcs").addEventListener("click",e=>{const b=e.target.closest("[data-del]");if(!b)return;cfg.s.splice(+b.dataset.del,1);renderSvcs();all()});
 $("#add-svc").addEventListener("click",()=>{cfg.s.push(["New service",30,""]);renderSvcs();all();const ins=$("#svcs").querySelectorAll('[data-f="0"]');ins[ins.length-1].focus();ins[ins.length-1].select()});
 $("#hours").addEventListener("change",e=>{const t=e.target;if(t.dataset.o!=null){const d=+t.dataset.o;cfg.h[d]=t.checked?["09:00","17:00"]:null;renderHours()}else if(t.dataset.h!=null){cfg.h[+t.dataset.h][+t.dataset.x]=t.value}sel.day=null;sel.time=null;all()});
 const copy=async(txt,btn)=>{try{await navigator.clipboard.writeText(txt);const o=btn.textContent;btn.textContent="Copied";setTimeout(()=>btn.textContent=o,1500)}catch(e){btn.textContent="Select and copy manually"}};
 $("#copy").addEventListener("click",e=>{$("#link").select();copy($("#link").value,e.currentTarget)});
 $("#c-rem").addEventListener("click",e=>copy($("#t-rem").value,e.currentTarget));
 $("#c-reb").addEventListener("click",e=>copy($("#t-reb").value,e.currentTarget));
 $("#open-btn").addEventListener("click",()=>{window.open(link(),"_blank")||(location.href=link())});
 $("#poster-btn").addEventListener("click",()=>{$("#p-n").textContent=cfg.n;$("#p-u").textContent=cfg.n+(cfg.p?", "+cfg.p:"");$("#qr2").innerHTML=qrSvg(link(),"QR code linking to the booking page");try{window.print()}catch(e){}});
 const PLAN={month:"Slotline Pro monthly ($12/month)",year:"Slotline Pro yearly ($99/year)",setup:"Slotline Done-for-you setup ($49)"};
const setPay=a=>{const u=PAY[a.dataset.k];if(u){a.href=u;a.target="_blank";a.rel="noopener"}else{a.href="mailto:"+CONTACT+"?subject="+encodeURIComponent("I'd like "+PLAN[a.dataset.k])+"&body="+encodeURIComponent("Hi Kamran,\n\nI'd like "+PLAN[a.dataset.k]+".\n\nBusiness name:\nPhone:\n")}};
 document.querySelectorAll(".pay").forEach(a=>{setPay(a);if(!PAY[a.dataset.k])a.addEventListener("click",()=>{if(!PAY[a.dataset.k])$("#pay-note").textContent="Your email app should open now. If it doesn't, email "+CONTACT+" and you'll be set up today."})});
 /* monthly / yearly switch */
 const proN=$("#pro-n");
 document.querySelectorAll(".bill button").forEach(b=>b.addEventListener("click",()=>{
  const y=b.dataset.b==="year";
  document.querySelectorAll(".bill button").forEach(x=>{const on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-pressed",on)});
  const to=y?99:12;
  if(G&&!reduce){const o={v:+proN.textContent};G.to(o,{v:to,duration:.6,ease:"power2.out",onUpdate:()=>proN.textContent=Math.round(o.v)});G.fromTo("#pro-u",{yPercent:60,opacity:0},{yPercent:0,opacity:1,duration:.35})}else proN.textContent=to;
  $("#pro-u").textContent=y?"/year":"/month";
  $("#pro-sub").textContent=y?"Works out at $8.25 a month":"Switch to yearly and pay $99, saving $45";
  const pb=$("#pro-btn");pb.dataset.k=y?"year":"month";pb.textContent=y?"Get Pro yearly":"Get Pro monthly";setPay(pb);
 }));
}
/* effects */
const hh=$("#hero-h");if(hh){let i=0;const wrap=n=>{if(n.nodeType===3){const f=document.createDocumentFragment();n.textContent.split(/(\s+)/).forEach(t=>{if(!t)return;if(/^\s+$/.test(t)){f.append(t);return}const w=document.createElement("span");w.className="w";const s=document.createElement("span");s.style.setProperty("--i",i++);s.textContent=t;w.append(s);f.append(w)});n.replaceWith(f)}else[...n.childNodes].forEach(wrap)};[...hh.childNodes].forEach(wrap)}

const ph=$(".phone"),fine=matchMedia("(pointer:fine)").matches&&!matchMedia("(prefers-reduced-motion:reduce)").matches;
if(ph&&fine&&!fromHash){document.addEventListener("pointermove",e=>{if(demoOn)return;const r=ph.getBoundingClientRect(),x=(e.clientX-(r.left+r.width/2))/innerWidth,y=(e.clientY-(r.top+r.height/2))/innerHeight;ph.style.setProperty("--ry",(x*10).toFixed(2)+"deg");ph.style.setProperty("--rx",(-y*8).toFixed(2)+"deg")})}

/* ---- GSAP: chat plays out when it scrolls into view ---- */
if(G&&window.ScrollTrigger&&!reduce&&$(".chat")){
 G.registerPlugin(ScrollTrigger);
 const inB=$(".chat .bub.in:not(.typing)"),outB=$(".chat .bub.out"),typ=$(".chat .typing"),st=$("#chat-st"),num=st.textContent,tick=$(".tick");
 G.set([inB,outB],{autoAlpha:0,scale:.85});G.set(inB,{transformOrigin:"0% 100%"});G.set(outB,{transformOrigin:"100% 100%"});
 const tl=G.timeline({paused:true});
 tl.call(()=>{typ.style.display="block";st.textContent="typing\u2026"})
   .fromTo(typ,{autoAlpha:0,y:8},{autoAlpha:1,y:0,duration:.25})
   .to({}, {duration:1.3})
   .call(()=>{typ.style.display="none";st.textContent=num})
   .to(inB,{autoAlpha:1,scale:1,duration:.45,ease:"back.out(1.7)"})
   .to({}, {duration:.9})
   .to(outB,{autoAlpha:1,scale:1,duration:.45,ease:"back.out(1.7)"})
   .call(()=>tick.classList.add("read"),null,"+=.6");
 ScrollTrigger.create({trigger:".chat",start:"top 80%",once:true,onEnter:()=>tl.play()});
}

/* ---- GSAP: the phone plays a sample booking until the visitor touches anything ---- */
var demoOn=false;
if(G&&window.TextPlugin&&!reduce&&!fromHash&&ph){
 G.registerPlugin(TextPlugin);
 const tap=document.createElement("div");tap.className="tap";ph.append(tap);
 const cap=$("#pv-cap"),capTxt=cap.textContent;
 const wait=t=>new Promise(r=>G.delayedCall(t,r));
 const tween=(t,v)=>new Promise(r=>G.to(t,{...v,onComplete:r}));
 const stop=e=>{if(!e.isTrusted||!demoOn)return;demoOn=false;G.killTweensOf(tap);G.to(tap,{autoAlpha:0,duration:.2});cap.textContent=capTxt;
  ["pointerdown","keydown"].forEach(t=>removeEventListener(t,stop,true))};
 const go=async(q,click=true)=>{
  if(!demoOn)throw 0;const el=$(q);if(!el)throw 0;
  const r=el.getBoundingClientRect(),pr=ph.getBoundingClientRect();
  await tween(tap,{x:r.left-pr.left+Math.min(r.width/2,60),y:r.top-pr.top+r.height/2,autoAlpha:1,duration:.6,ease:"power2.inOut"});
  if(!demoOn)throw 0;
  await tween(tap,{scale:.7,duration:.12,yoyo:true,repeat:1});
  if(!demoOn)throw 0;
  if(click)el.click();
 };
 const type=async(q,txt)=>{
  await go(q,false);const el=$(q);el.focus({preventScroll:true});
  const o={n:0};await tween(o,{n:txt.length,duration:txt.length*.07,ease:"none",onUpdate:()=>{if(!demoOn)return;el.value=txt.slice(0,Math.round(o.n));el.dispatchEvent(new Event("input"))}});
  if(!demoOn)throw 0;el.blur();
 };
 const reset=()=>{sel.svc=null;sel.day=null;sel.time=null;shown=new Set();grids=new Set();renderBk()};
 const loop=async()=>{
  try{
   while(demoOn){
    await wait(1.2);
    await go('#bk [data-s="1"]');await wait(.5);
    await go('#bk [data-d="1"]');await wait(.6);
    await go('#bk .times button:nth-child(4)');await wait(.5);
    await type("#c-n","Alex Rivera");
    await type("#c-p","202 555 0147");await wait(.4);
    await go("#send a",false);
    await tween(tap,{autoAlpha:0,duration:.3});
    await wait(2.6);if(!demoOn)break;
    reset();
   }
  }catch(e){}
 };
 const start=()=>{if(demoOn)return;demoOn=true;cap.innerHTML='Playing a sample booking. <button type="button" class="ghost" id="demo-stop" style="min-height:32px;padding:4px 12px;font-size:13px">Stop demo</button>';
  ["pointerdown","keydown"].forEach(t=>addEventListener(t,stop,true));loop()};
 new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){o.disconnect();start()}},{threshold:.5}).observe(ph);
}
all();
window.addEventListener("hashchange",()=>{if(/^#b=/.test(location.hash)||document.body.classList.contains("booking-only"))location.reload()});
}

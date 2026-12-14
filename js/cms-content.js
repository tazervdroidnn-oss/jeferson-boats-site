import {extraBaseline,applyExtra} from "./cms-extra.js";
export const fields = [
 ["pacotes","#pacotes .head__text","Descrição dos pacotes"],
 ["pescadores","#pescadores .head__text","Descrição dos pescadores"],
 ["recordes","#recordes .rec__lead","Descrição dos recordes"],
 ["pescaria","#pescaria .head__text","Descrição da pescaria"],
 ["aguas","#lago-e-rio .head__text","Descrição do lago e rio"],
 ["agua-lago","#lago-e-rio .water:not(.water--top) .water__text","Descrição do Lago do Manso"],
 ["agua-rio","#lago-e-rio .water--top .water__text","Descrição do Rio Manso"],
 ["lago","#lago .head__text","Descrição do lago"],
 ["localizacao","#localizacao .head__text","Descrição da localização"],
 ["depoimentos","#depoimentos .head__text","Descrição dos depoimentos"],
 ["contato","#contato .head__text","Descrição do contato"]
];
export function photo(node) {
 const img=node.querySelector("img"), btn=node.querySelector("button");
 return {src:img.getAttribute("src"), full:btn?.dataset.full || img.getAttribute("src"), alt:img.alt, srcset:img.getAttribute("srcset")||"", sizes:img.getAttribute("sizes")||"", width:img.width||900,height:img.height||1200, cls:node.className||"", caption:node.querySelector("figcaption")?.textContent||""};
}
export function baseline(doc) {
 const stay=doc.querySelector("#hospedagem");
 return {fleet:{title:"Conheça nossa frota.",description:"Embarcações preparadas para a pesca esportiva no Lago do Manso e no Rio Manso.",visible:true,boats:[]},extra:extraBaseline(doc),texts:Object.fromEntries(fields.flatMap(([id,sel])=>{const e=doc.querySelector(sel);return e?[[id,e.textContent.trim()]]:[]})),
 anglers:[...doc.querySelectorAll(".anglers__track figure")].map(photo),
 waters:[...doc.querySelectorAll("#lago-e-rio .water img")].map(img=>({src:img.getAttribute("src"),full:img.getAttribute("src"),alt:img.alt,srcset:img.getAttribute("srcset")||"",sizes:img.getAttribute("sizes")||"",width:img.width||900,height:img.height||1200})),
 stays:[{id:"marion",title:stay.querySelector("h2").innerHTML.replace(/<br\s*\/?\s*>/gi," ").replace(/<[^>]*>/g,"").trim(),description:stay.querySelector(".head__text").textContent.trim(),photos:[...stay.querySelectorAll(".stay__grid figure")].map(photo),facts:[...stay.querySelectorAll(".stay__facts li")].map(e=>({title:e.querySelector("strong").textContent,description:[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join("").trim()}))}]};
}
export function safeImage(value) {
 if(typeof value!=="string") return "";
 if(/^\/?img\/[\w.-]+$/.test(value)) return "/"+value.replace(/^\//,"");
 try { const u=new URL(value); if(u.protocol==="https:" && /^[a-z0-9-]+\.supabase\.co$/.test(u.hostname) && u.pathname.startsWith("/storage/v1/object/public/jb-media/")) return u.href; } catch {}
 return "";
}
function imageAttrs(img,p) {
 const src=safeImage(p.src); if(!src) return false;
 img.src=src; img.alt=String(p.alt||""); img.removeAttribute("srcset");img.removeAttribute("sizes");
 if(p.srcset && /^img\/[\w.-]+ \d+w(?:, img\/[\w.-]+ \d+w)*$/.test(p.srcset)){img.srcset=p.srcset.split(", ").map(s=>"/"+s).join(", "); if(p.sizes)img.sizes=p.sizes;}
 img.width=Math.max(1,Math.min(5000,Number(p.width)||900));img.height=Math.max(1,Math.min(5000,Number(p.height)||1200));img.loading="lazy";img.decoding="async"; return true;
}
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function figure(p,kind){
 const f=el("figure",kind==="angler"?(p.cls==="shot shot--wide"?"shot shot--wide":"shot"):"ph");
 const btn=el("button","shot__open");btn.type="button"; const im=el("img");if(!imageAttrs(im,p))return null;btn.dataset.full=safeImage(p.full)||im.src;btn.append(im);f.append(btn);if(p.caption)f.append(el("figcaption","",p.caption));return f;
}
export function applyContent(data){
 if(!data||!Array.isArray(data.anglers)||!Array.isArray(data.stays)||!Array.isArray(data.waters))return;
 for(const [id,sel] of fields){const e=document.querySelector(sel);if(e&&typeof data.texts?.[id]==="string"&&e.textContent.trim()!==data.texts[id])e.textContent=data.texts[id];}
 applyExtra(data.extra);
 applyFleet(data.fleet);
 const track=document.querySelector(".anglers__track");
 const shots=data.anglers.map(p=>figure(p,"angler")).filter(Boolean);
 const end=track.querySelector(".shot--end");track.replaceChildren(...shots,...(end?[end]:[]));
 const section=document.querySelector("#hospedagem"),wrap=section.querySelector(".wrap");
 const originalHead=wrap.querySelector(".head").cloneNode(true);
 const originalClasses=[...wrap.querySelectorAll(".stay__grid figure")].map(e=>e.className);
 const originalName=originalHead.querySelector("h2").innerHTML.replace(/<br\s*\/?\s*>/gi," ").replace(/<[^>]*>/g,"").trim();
 wrap.replaceChildren();
 if(!data.stays.length)section.hidden=true;
 for(const s of data.stays){
 const head=s.id==="marion"?originalHead:el("div","head");
 if(s.id==="marion"){if(s.title!==originalName)head.querySelector("h2").textContent=s.title;head.querySelector(".head__text").textContent=s.description;}else{const h=el("h2","title",s.title);h.dataset.split="";head.append(h,el("p","head__text",s.description));}wrap.append(head);
 const preserve=s.id==="marion"&&s.photos.length===originalClasses.length;
 const grid=el("div",preserve?"stay__grid":"stay__grid cms-stay-grid");grid.append(...s.photos.map((p,i)=>{const f=figure(p,"stay");if(f&&preserve)f.className=originalClasses[i];return f;}).filter(Boolean));wrap.append(grid);
 if(s.facts?.length){const facts=el("ul","stay__facts");for(const fact of s.facts){const li=el("li");li.append(el("strong","",fact.title),document.createTextNode(fact.description));facts.append(li);}wrap.append(facts);}
 }
 document.querySelectorAll("#lago-e-rio .water img").forEach((img,i)=>{if(data.waters[i])imageAttrs(img,data.waters[i]);});
}

function applyFleet(fleet){
 const section=document.querySelector("#embarcacoes"),nav=document.querySelector("#fleet-nav");
 if(!section||!nav||!fleet||fleet.visible===false||!Array.isArray(fleet.boats))return;
 const grid=section.querySelector(".fleet__cards");
 const cards=[];
 for(const boat of fleet.boats){
  if(!boat||boat.visible===false||!Array.isArray(boat.photos))continue;
  const photos=boat.photos.filter(p=>p&&safeImage(p.src));if(!photos.length)continue;
  const card=el("article","fleet__card"),gallery=el("div","fleet__gallery");
  for(const [i,p] of photos.entries()){
   const fig=figure({...p,alt:p.alt||boat.name||"Embarcação Jeferson Boats"},"stay");if(!fig)continue;
   fig.className=i===0?"fleet__photo fleet__photo--cover":"fleet__photo";gallery.append(fig);
  }
  if(!gallery.children.length)continue;
  const info=el("div","fleet__info");
  info.append(el("h3","fleet__name",boat.name||"Embarcação"));
  if(boat.description)info.append(el("p","fleet__description",boat.description));
  const specs=el("dl","fleet__specs");
  for(const [label,value] of [["Modelo",boat.model],["Motor",boat.motor],["Capacidade",boat.capacity]]){
   if(!value)continue;const item=el("div");item.append(el("dt","",label),el("dd","",value));specs.append(item);
  }
  if(specs.children.length)info.append(specs);
  const link=el("a","btn btn--sun","Consultar disponibilidade");
  link.href="https://wa.me/5565993224897?text="+encodeURIComponent("Olá! Gostaria de informações sobre a embarcação "+(boat.name||"Jeferson Boats")+".");link.target="_blank";link.rel="noopener";info.append(link);
  card.append(gallery,info);cards.push(card);
 }
 if(!cards.length)return;
 section.querySelector(".title").textContent=fleet.title||"Conheça nossa frota.";
 section.querySelector(".head__text").textContent=fleet.description||"";
 grid.replaceChildren(...cards);section.hidden=false;nav.hidden=false;
}

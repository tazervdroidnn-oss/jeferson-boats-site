// Fixed section selectors preserve existing markup and animation hooks.
const t=(e)=>e?.textContent.trim()||"";
const lines=e=>e?.innerHTML.replace(/<br\s*\/?\s*>/gi,"\n").replace(/<[^>]*>/g,"").trim()||"";
const textOnly=(e)=>[...(e?.childNodes||[])].filter(n=>n.nodeType===3).map(n=>n.textContent).join("").trim();
const titles=[["packs","#pacotes .title","Pacotes"],["anglers","#pescadores .title","Pescadores"],["records","#recordes .title","Recordes"],["fishing","#pescaria .title","Pescaria"],["waters","#lago-e-rio .title","Lago e rio"],["aerial","#lago .title","Vista aérea"],["place","#localizacao .title","Localização"],["quotes","#depoimentos .title","Depoimentos"],["contact","#contato .title","Contato"]];
export {titles};
export function extraBaseline(doc){
 const q=s=>doc.querySelector(s), all=s=>[...doc.querySelectorAll(s)];
 return {
 titles:Object.fromEntries(titles.map(([k,s])=>[k,lines(q(s))])),
 hero:{line1:t(q(".hero__title .line:nth-child(1)>span")),line2:t(q(".hero__title .line:nth-child(2)>span")),lead:t(q(".hero__lead"))},
 packs:all(".pack").map(p=>({name:lines(p.querySelector(".pack__name")),stay:t(p.querySelector(".pack__stay")),price:textOnly(p.querySelector(".pack__price")),per:t(p.querySelector(".pack__per")),benefits:[...p.querySelectorAll(".pack__list li")].map(t),button:t(p.querySelector(".btn"))})),
 records:all(".rec__card").map(p=>({category:textOnly(p.querySelector(".rec__cat")),size:t(p.querySelector(".rec__size strong")),fish:t(p.querySelector(".rec__fish")),name:textOnly(p.querySelector(".rec__name")),age:t(p.querySelector(".rec__meta div:nth-child(1) dd")),guide:t(p.querySelector(".rec__meta div:nth-child(2) dd"))})),
 quotes:all(".quotes__main,.quotes__list li").map(p=>({text:t(p.querySelector("blockquote p")),author:textOnly(p.querySelector("a")),url:p.querySelector("a")?.getAttribute("href")||""})),
 schedule:all(".day li").map(p=>({time:t(p.querySelector("time")),title:t(p.querySelector("h3")),description:t(p.querySelector("p"))})),
 gear:all(".gear li").map(p=>({title:t(p.querySelector("b")),description:t(p.querySelector("span"))})),
 address:lines(q(".place__text address"))
 };
}
export function upgradeContent(saved,original){
 if(!saved)return original;
 return {...original,...saved,texts:{...original.texts,...saved.texts},extra:{...original.extra,...saved.extra,titles:{...original.extra.titles,...saved.extra?.titles},hero:{...original.extra.hero,...saved.extra?.hero}}};
}
const set=(e,v)=>{if(e&&typeof v==="string"&&t(e)!==v)e.textContent=v;};
function multiline(e,v){if(!e||typeof v!=="string"||lines(e)===v)return;e.replaceChildren();v.split("\n").forEach((line,i)=>{if(i)e.append(document.createElement("br"));e.append(document.createTextNode(line));});}
function keepIcon(e,v){if(!e||typeof v!=="string"||textOnly(e)===v)return;[...e.childNodes].filter(n=>n.nodeType===3).forEach(n=>n.remove());e.append(document.createTextNode(v));}
function quoteLink(e,p){if(!e)return;keepIcon(e,p.author);try{const url=new URL(p.url);if(url.protocol==="https:"&&["instagram.com","www.instagram.com"].includes(url.hostname))e.href=url.href;else e.removeAttribute("href");}catch{e.removeAttribute("href");}}
export function applyExtra(extra){
 if(!extra)return;
 const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 for(const [k,s] of titles)multiline(q(s),extra.titles?.[k]);
 set(q(".hero__title .line:nth-child(1)>span"),extra.hero?.line1);set(q(".hero__title .line:nth-child(2)>span"),extra.hero?.line2);set(q(".hero__lead"),extra.hero?.lead);
 if(Array.isArray(extra.packs)){
  const options=q('#reserva select[name="pacote"]');
  all(".pack").forEach((e,i)=>{const p=extra.packs[i];if(!p)return;multiline(e.querySelector(".pack__name"),p.name);set(e.querySelector(".pack__stay"),p.stay);keepIcon(e.querySelector(".pack__price"),p.price);set(e.querySelector(".pack__per"),p.per);set(e.querySelector(".btn"),p.button);
   if(Array.isArray(p.benefits)){const ul=e.querySelector(".pack__list");ul.replaceChildren(...p.benefits.map(v=>{const li=document.createElement("li");li.textContent=v;return li;}));}
   const option=options?.options[i];if(option)option.textContent=p.name.replace(/\n/g," ")+" (R$ "+p.price+")";
   const btn=e.querySelector(".btn");if(btn){const u=new URL(btn.href);u.searchParams.set("text","Olá! Tenho interesse no pacote "+p.name.replace(/\n/g," ")+" (R$ "+p.price+").");btn.href=u.href;}
  });
 }
 if(Array.isArray(extra.records))all(".rec__card").forEach((e,i)=>{const p=extra.records[i];if(!p)return;keepIcon(e.querySelector(".rec__cat"),p.category);set(e.querySelector(".rec__size strong"),p.size);set(e.querySelector(".rec__fish"),p.fish);keepIcon(e.querySelector(".rec__name"),p.name);set(e.querySelector(".rec__meta div:nth-child(1) dd"),p.age);set(e.querySelector(".rec__meta div:nth-child(2) dd"),p.guide);});
 if(Array.isArray(extra.quotes)&&extra.quotes.length){
  const first=q(".quotes__main"),p=extra.quotes[0];set(first.querySelector("blockquote p"),p.text);quoteLink(first.querySelector("a"),p);
  const list=q(".quotes__list"),template=list.querySelector("li").cloneNode(true);
  list.replaceChildren(...extra.quotes.slice(1).map(p=>{const e=template.cloneNode(true);set(e.querySelector("blockquote p"),p.text);quoteLink(e.querySelector("a"),p);return e;}));
 }
 if(Array.isArray(extra.schedule))all(".day li").forEach((e,i)=>{const p=extra.schedule[i];if(p){set(e.querySelector("time"),p.time);set(e.querySelector("h3"),p.title);set(e.querySelector("p"),p.description);}});
 if(Array.isArray(extra.gear))all(".gear li").forEach((e,i)=>{const p=extra.gear[i];if(p){set(e.querySelector("b"),p.title);set(e.querySelector("span"),p.description);const hero=q(".hero__feats li:nth-child("+(i+1)+")");if(hero){set(hero.querySelector("b"),p.title);if(p.description!==t(e.querySelector("span"))||p.description!==t(hero.querySelector("span")))set(hero.querySelector("span"),p.description);}}});
 multiline(q(".place__text address"),extra.address);
}

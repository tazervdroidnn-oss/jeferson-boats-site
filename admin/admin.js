import {config,configured} from "/js/cms-config.js";
import {baseline,fields,safeImage} from "/js/cms-content.js?v=3";
import {upgradeContent,titles} from "/js/cms-extra.js";
const $=s=>document.querySelector(s), status=$("#status");
const say=s=>status.textContent=s;
const node=(tag,cls,t)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(t!=null)e.textContent=t;return e;};
let client,data,revision,tab="overview",dirty=false,busy=false;
const tabs={overview:["Visão geral","Gerencie o conteúdo do seu site."],hero:["Início","Edite os textos de abertura."],packs:["Pacotes e valores","Atualize preços, benefícios e botões de reserva."],fleet:["Barcos e frota","Cadastre embarcações, fotos e características."],anglers:["Pescadores","Adicione, troque, remova ou reorganize as fotografias."],stays:["Hospedagens","Cadastre hotéis e personalize suas galerias."],waters:["Lago e rio","Troque as duas imagens de destaque separadamente."],records:["Recordes","Atualize os dados dos recordes oficiais."],quotes:["Depoimentos","Gerencie comentários reais e seus links de origem."],experience:["Experiência","Edite roteiro, horários e estrutura da operação."],texts:["Textos e títulos","Edite textos e títulos das seções."],location:["Localização","Atualize o endereço exibido e as instruções de acesso."]};
function mark(){dirty=true;$("#publish").disabled=false;$("#dirty").textContent="Alterações pendentes";say("Alterações não publicadas.");}
function button(t,fn,cls="secondary"){const e=node("button",cls,t);e.type="button";e.onclick=()=>{if(!busy)fn();};return e;}
function field(parent,t,value,fn,multi=false){const l=node("label","",t),i=node(multi?"textarea":"input");i.value=value||"";i.oninput=()=>{fn(i.value);mark();};l.append(i);parent.append(l);}
function panel(title){const p=node("section","panel");if(title)p.append(node("h2","",title));return p;}
function fileInput(parent,label,fn,multiple=false){
 const l=node("label","upload",label),i=node("input");i.type="file";i.accept="image/jpeg,image/png,image/webp";i.multiple=multiple;i.onchange=async()=>{if(busy)return;busy=true;$("#publish").disabled=true;say("Enviando imagens…");try{for(const f of i.files){fn(await upload(f));mark();}render();}catch(e){say(e.message||"Falha no envio.");}finally{busy=false;$("#publish").disabled=false;i.value="";}};l.append(i);parent.append(l);
}
async function upload(file){
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>8*1024*1024)throw Error("Use JPG, PNG ou WebP de até 8 MB.");
 const bitmap=await createImageBitmap(file);let canvas=document.createElement("canvas");const factor=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*factor));canvas.height=Math.max(1,Math.round(bitmap.height*factor));canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 const blob=await new Promise(ok=>canvas.toBlob(ok,"image/webp",.84));if(!blob||blob.type!=="image/webp")throw Error("Não foi possível converter a foto.");
 const path=crypto.randomUUID()+".webp";const {error}=await client.storage.from("jb-media").upload(path,blob,{contentType:"image/webp",upsert:false});if(error)throw error;
 const src=client.storage.from("jb-media").getPublicUrl(path).data.publicUrl;
 return {src,full:src,width:canvas.width,height:canvas.height,alt:"",caption:"",srcset:"",sizes:"",cls:""};
}
function gallery(parent,photos,{fixed=false}={}){
 if(!fixed)fileInput(parent,"Adicionar fotos",p=>photos.push(p),true);
 const grid=node("div","gallery");
 if(!fixed){const count=node("p","muted",photos.length+" fotos na galeria");parent.append(count);}
 photos.forEach((p,i)=>{const card=node("div","photo"),im=node("img");im.src=safeImage(p.src);im.alt=p.alt||"";im.loading="lazy";card.append(im);if(fixed)card.append(node("strong","",i===0?"Lago do Manso":"Rio Manso"));
 field(card,"Descrição da imagem",p.alt,v=>p.alt=v);
 fileInput(card,"Substituir foto",next=>{photos[i]={...next,alt:p.alt,caption:p.caption,cls:p.cls};});
 if(!fixed){const actions=node("div","actions");if(i>0)actions.append(button("↑ Subir",()=>{[photos[i-1],photos[i]]=[photos[i],photos[i-1]];mark();render();}));if(i<photos.length-1)actions.append(button("↓ Descer",()=>{[photos[i+1],photos[i]]=[photos[i],photos[i+1]];mark();render();}));actions.append(button("Remover",()=>{if(confirm("Remover esta imagem do site?")){photos.splice(i,1);mark();render();}},"danger"));card.append(actions);}
 grid.append(card);});parent.append(grid);
}
function render(){
 const nav=$("#nav");nav.replaceChildren();for(const [group,keys] of [["Painel",["overview"]],["Conteúdo do site",["hero","packs","records","quotes","experience","texts","location"]],["Galerias",["fleet","anglers","stays","waters"]]]){nav.append(node("span","nav-label",group));for(const key of keys){const item=button(tabs[key][0],()=>{tab=key;render();if(matchMedia("(max-width: 850px)").matches){$("#nav").hidden=true;$("#menu-toggle").setAttribute("aria-expanded","false");}window.scrollTo({top:0});},key===tab?"active":"");if(key===tab)item.setAttribute("aria-current","page");nav.append(item);}}
 $("#heading").textContent=tabs[tab][0];$("#hint").textContent=tabs[tab][1];const out=$("#content");out.replaceChildren();
 if(tab==="overview"){const m=node("div","metrics");for(const [label,count] of [["Fotos de pescadores",data.anglers.length],["Hospedagens",data.stays.length],["Fotos de lago e rio",data.waters.length],["Embarcações",data.fleet.boats.length]]){const p=panel();p.classList.add("metric");p.append(node("strong","",count),node("span","",label));m.append(p);}out.append(m);const p=panel("Como funciona");p.append(node("p","","Edite as seções pelo menu e clique em Publicar alterações. As mudanças aparecem no site quando a página for carregada novamente."));out.append(p);}
 const extra=data.extra;
 if(tab==="fleet"){
  const fleet=data.fleet, settings=panel("Seção de embarcações");
  field(settings,"Título da seção",fleet.title,v=>fleet.title=v);
  field(settings,"Descrição da seção",fleet.description,v=>fleet.description=v,true);
  const visibility=node("label","fleet-toggle"),check=node("input");check.type="checkbox";check.checked=fleet.visible!==false;check.onchange=()=>{fleet.visible=check.checked;mark();};visibility.append(check,node("span","","Exibir seção no site quando houver fotos"));settings.append(visibility);
  settings.append(node("p","muted","A seção fica oculta até existir uma embarcação visível com pelo menos uma foto. A primeira imagem de cada galeria será a capa."));
  settings.append(button("+ Cadastrar embarcação",()=>{fleet.boats.push({id:crypto.randomUUID(),name:"",description:"",model:"",motor:"",capacity:"",visible:true,photos:[]});mark();render();},""));out.append(settings);
  if(!fleet.boats.length){const p=panel("Nenhuma embarcação cadastrada");p.append(node("p","muted","Quando receber as fotos dos barcos, use o botão acima para montar a frota."));out.append(p);}
  fleet.boats.forEach((boat,i)=>{const p=panel(boat.name||"Embarcação "+(i+1));
   field(p,"Nome da embarcação",boat.name,v=>boat.name=v);
   field(p,"Modelo",boat.model,v=>boat.model=v);
   field(p,"Motorização",boat.motor,v=>boat.motor=v);
   field(p,"Capacidade de passageiros",boat.capacity,v=>boat.capacity=v);
   field(p,"Descrição",boat.description,v=>boat.description=v,true);
   const label=node("label","fleet-toggle"),active=node("input");active.type="checkbox";active.checked=boat.visible!==false;active.onchange=()=>{boat.visible=active.checked;mark();};label.append(active,node("span","","Exibir esta embarcação"));p.append(label);
   p.append(node("h3","","Fotos da embarcação"));gallery(p,boat.photos);
   const actions=node("div","actions");
   if(i>0)actions.append(button("↑ Subir barco",()=>{[fleet.boats[i-1],fleet.boats[i]]=[fleet.boats[i],fleet.boats[i-1]];mark();render();}));
   if(i<fleet.boats.length-1)actions.append(button("↓ Descer barco",()=>{[fleet.boats[i+1],fleet.boats[i]]=[fleet.boats[i],fleet.boats[i+1]];mark();render();}));
   actions.append(button("Remover embarcação",()=>{if(confirm("Remover esta embarcação do site?")){fleet.boats.splice(i,1);mark();render();}},"danger"));p.append(actions);out.append(p);
  });
 }
 if(tab==="hero"){const p=panel("Abertura do site");field(p,"Primeira linha do título",extra.hero.line1,v=>extra.hero.line1=v);field(p,"Segunda linha do título",extra.hero.line2,v=>extra.hero.line2=v);field(p,"Descrição principal",extra.hero.lead,v=>extra.hero.lead=v,true);out.append(p);}
 if(tab==="packs"){const wrap=node("div","editor-grid");extra.packs.forEach((p,i)=>{const card=panel("Pacote "+(i+1));field(card,"Nome (uma linha por parte do título)",p.name,v=>p.name=v,true);field(card,"Duração",p.stay,v=>p.stay=v);field(card,"Preço em reais (ex.: 4.500,00)",p.price,v=>p.price=v);field(card,"Condições do preço",p.per,v=>p.per=v);field(card,"Itens inclusos — um por linha",p.benefits.join("\n"),v=>p.benefits=v.split("\n").map(x=>x.trim()).filter(Boolean),true);field(card,"Texto do botão",p.button,v=>p.button=v);wrap.append(card);});out.append(wrap);}
 if(tab==="records"){const wrap=node("div","editor-grid");extra.records.forEach((p,i)=>{const card=panel("Recorde "+(i+1));for(const [key,label] of [["category","Categoria"],["size","Comprimento em cm"],["fish","Espécie"],["name","Nome do pescador"],["age","Idade"],["guide","Guia"]])field(card,label,p[key],v=>p[key]=v);wrap.append(card);});out.append(wrap);}
 if(tab==="quotes"){const intro=panel();intro.append(node("p","","Use apenas depoimentos reais, com autorização e link de origem."),button("+ Adicionar depoimento",()=>{extra.quotes.push({text:"",author:"",url:""});mark();render();}));out.append(intro);extra.quotes.forEach((p,i)=>{const card=panel(i===0?"Depoimento em destaque":"Depoimento "+(i+1));field(card,"Nome ou perfil",p.author,v=>p.author=v);field(card,"Comentário",p.text,v=>p.text=v,true);field(card,"Link original do Instagram",p.url,v=>p.url=v);if(i>0)card.append(button("Remover",()=>{if(confirm("Remover este depoimento?")){extra.quotes.splice(i,1);mark();render();}},"danger"));out.append(card);});}
 if(tab==="experience"){const grid=node("div","editor-grid");extra.schedule.forEach((p,i)=>{const card=panel("Roteiro "+(i+1));field(card,"Horário",p.time,v=>p.time=v);field(card,"Título",p.title,v=>p.title=v);field(card,"Descrição",p.description,v=>p.description=v,true);grid.append(card);});out.append(grid);const p=panel("Estrutura e diferenciais");extra.gear.forEach((item,i)=>{field(p,"Título "+(i+1),item.title,v=>item.title=v);field(p,"Descrição "+(i+1),item.description,v=>item.description=v);});out.append(p);}
 if(tab==="location"){const p=panel("Endereço e acesso");field(p,"Endereço exibido",extra.address,v=>extra.address=v,true);field(p,"Instruções de chegada",data.texts.localizacao,v=>data.texts.localizacao=v,true);p.append(node("p","muted","O mapa e o destino da rota permanecem vinculados ao Hotel Marion nesta versão."));out.append(p);}
 if(tab==="anglers"){const p=panel("Galeria de pescadores");gallery(p,data.anglers);out.append(p);}
 if(tab==="waters"){const p=panel("Imagens de destaque");gallery(p,data.waters,{fixed:true});out.append(p);}
 if(tab==="texts"){const p=panel("Textos das seções");for(const [key,,label] of titles)field(p,"Título — "+label,data.extra.titles[key],v=>data.extra.titles[key]=v,true);for(const [id,,label] of fields){if(id in data.texts)field(p,label,data.texts[id],v=>data.texts[id]=v,true);}out.append(p);}
 if(tab==="stays"){out.append(button("+ Nova hospedagem",()=>{data.stays.push({id:crypto.randomUUID(),title:"Nova hospedagem",description:"",photos:[],facts:[]});mark();render();}));data.stays.forEach((s,i)=>{const p=panel("Hospedagem "+(i+1));field(p,"Nome da hospedagem",s.title,v=>s.title=v);field(p,"Descrição",s.description,v=>s.description=v,true);p.append(node("h3","","Galeria"));gallery(p,s.photos);p.append(node("h3","","Comodidades"));s.facts.forEach((fact,j)=>{field(p,"Título",fact.title,v=>fact.title=v);field(p,"Detalhes",fact.description,v=>fact.description=v);p.append(button("Remover comodidade",()=>{s.facts.splice(j,1);mark();render();}));});p.append(button("+ Comodidade",()=>{s.facts.push({title:"",description:""});mark();render();}));p.append(button("Remover hospedagem",()=>{if(confirm("Remover esta hospedagem do site?")){data.stays.splice(i,1);mark();render();}},"danger"));out.append(p);});}
}
async function enter(){
 const {data:{user},error}=await client.auth.getUser();if(error||!user)return;
 const access=await client.from("jb_admins").select("user_id").eq("user_id",user.id).maybeSingle();
 if(access.error||!access.data){await client.auth.signOut();say("Este usuário não tem permissão de administrador.");return;}
 const result=await client.from("jb_content").select("payload,revision").eq("id",1).single();if(result.error)throw result.error;
 revision=result.data.revision;
 const response=await fetch("/index.html",{cache:"no-store"});if(!response.ok)throw Error("Não foi possível carregar conteúdo original.");const original=baseline(new DOMParser().parseFromString(await response.text(),"text/html"));data=upgradeContent(result.data.payload,original);data.fleet={...original.fleet,...data.fleet,boats:Array.isArray(data.fleet?.boats)?data.fleet.boats:[]};
 $("#login").hidden=true;$("#workspace").hidden=false;$("#publish").disabled=true;render();say("");
}
$("#login-form").onsubmit=async e=>{e.preventDefault();const submit=e.target.querySelector("button");submit.disabled=true;try{if(!client)throw Error("Banco de dados ainda não configurado.");const f=new FormData(e.target);const {error}=await client.auth.signInWithPassword({email:f.get("email"),password:f.get("password")});if(error)throw Error("E-mail ou senha inválidos.");e.target.reset();await enter();}catch(e){say(e.message||"Falha no acesso.");}finally{submit.disabled=false;}};
$("#publish").onclick=async()=>{if(busy||!dirty)return;if(!confirm("Publicar todas as alterações no site?"))return;if(data.fleet.boats.some(boat=>boat.visible!==false&&boat.photos.length&&!boat.name.trim())){say("Informe o nome de cada embarcação que possui fotos e está visível.");return;}if(data.extra.packs.some(p=>!p.name.trim()||!/^\d{1,3}(?:\.\d{3})*(?:,\d{2})?$|^\d+(?:,\d{2})?$/.test(p.price.trim()))){say("Confira os nomes e preços dos pacotes (ex.: 4.500 ou 1.299,90).");return;}if(data.extra.records.some(p=>!p.name.trim()||!/^\d+(?:[,.]\d+)?$/.test(p.size.trim()))){say("Confira o nome e comprimento dos recordes.");return;}if(data.extra.quotes.some(p=>!p.text.trim()||!p.author.trim()||!/^https:\/\/(www\.)?instagram\.com\//.test(p.url))){say("Preencha o nome, comentário e link original de cada depoimento.");return;}if(data.stays.some(s=>!s.title.trim())){say("Preencha o nome de todas as hospedagens.");return;}busy=true;$("#publish").disabled=true;try{const result=await client.from("jb_content").update({payload:data,revision:revision+1,updated_at:new Date().toISOString()}).eq("id",1).eq("revision",revision).select("revision").maybeSingle();if(result.error)throw result.error;if(!result.data)throw Error("Outra edição foi publicada. Recarregue a página antes de tentar novamente.");revision=result.data.revision;dirty=false;$("#dirty").textContent="Tudo publicado";say("Alterações publicadas com sucesso.");}catch(e){say(e.message||"Falha na publicação.");}finally{busy=false;$("#publish").disabled=!dirty;}};
$("#logout").onclick=async()=>{if(busy)return;if(dirty&&!confirm("Descartar alterações não publicadas?"))return;const {error}=await client.auth.signOut();if(error){say(error.message);return;}dirty=false;location.reload();};
$("#menu-toggle").onclick=()=>{const nav=$("#nav");nav.hidden=!nav.hidden;$("#menu-toggle").setAttribute("aria-expanded",String(!nav.hidden));};matchMedia("(max-width: 850px)").addEventListener("change",e=>{$("#nav").hidden=e.matches;$("#menu-toggle").setAttribute("aria-expanded",String(!e.matches));});if(matchMedia("(max-width: 850px)").matches)$("#nav").hidden=true;
addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue="";}});
try{if(!configured)throw Error("Configuração pendente: informe a URL e chave publicável em js/cms-config.js.");const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm");client=createClient(config.url,config.key);await enter();}catch(e){say(e.message||"Não foi possível conectar.");}

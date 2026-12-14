import {config,configured} from "/js/cms-config.js";
import {baseline,fields,safeImage} from "/js/cms-content.js";
const $=s=>document.querySelector(s), status=$("#status");
const say=s=>status.textContent=s;
const node=(tag,cls,t)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(t!=null)e.textContent=t;return e;};
let client,data,revision,tab="overview",dirty=false,busy=false;
const tabs={overview:["Visão geral","Gerencie o conteúdo do seu site."],anglers:["Pescadores","Adicione, troque, remova ou reorganize as fotografias."],stays:["Hospedagens","Cadastre hotéis e personalize suas galerias."],waters:["Lago e rio","Troque as duas imagens de destaque separadamente."],texts:["Descrições","Edite os textos do site sem alterar o layout."]};
function mark(){dirty=true;say("Alterações não publicadas.");}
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
 photos.forEach((p,i)=>{const card=node("div","photo"),im=node("img");im.src=safeImage(p.src);im.alt=p.alt||"";im.loading="lazy";card.append(im);if(fixed)card.append(node("strong","",i===0?"Lago do Manso":"Rio Manso"));
 field(card,"Descrição da imagem",p.alt,v=>p.alt=v);
 fileInput(card,"Substituir foto",next=>{photos[i]={...next,alt:p.alt,caption:p.caption,cls:p.cls};});
 if(!fixed){const actions=node("div","actions");if(i>0)actions.append(button("↑ Subir",()=>{[photos[i-1],photos[i]]=[photos[i],photos[i-1]];mark();render();}));if(i<photos.length-1)actions.append(button("↓ Descer",()=>{[photos[i+1],photos[i]]=[photos[i],photos[i+1]];mark();render();}));actions.append(button("Remover",()=>{if(confirm("Remover esta imagem do site?")){photos.splice(i,1);mark();render();}},"danger"));card.append(actions);}
 grid.append(card);});parent.append(grid);
}
function render(){
 const nav=$("#nav");nav.replaceChildren();for(const [key,[label]] of Object.entries(tabs)){nav.append(button(label,()=>{tab=key;render();},key===tab?"active":""));}
 $("#heading").textContent=tabs[tab][0];$("#hint").textContent=tabs[tab][1];const out=$("#content");out.replaceChildren();
 if(tab==="overview"){const m=node("div","metrics");for(const [label,count] of [["Fotos de pescadores",data.anglers.length],["Hospedagens",data.stays.length],["Fotos de lago e rio",data.waters.length]]){const p=panel();p.classList.add("metric");p.append(node("strong","",count),node("span","",label));m.append(p);}out.append(m);const p=panel("Como funciona");p.append(node("p","","Edite as seções pelo menu e clique em Publicar alterações. As mudanças aparecem no site quando a página for carregada novamente."));out.append(p);}
 if(tab==="anglers"){const p=panel("Galeria de pescadores");gallery(p,data.anglers);out.append(p);}
 if(tab==="waters"){const p=panel("Imagens de destaque");gallery(p,data.waters,{fixed:true});out.append(p);}
 if(tab==="texts"){const p=panel("Textos das seções");for(const [id,,label] of fields){if(id in data.texts)field(p,label,data.texts[id],v=>data.texts[id]=v,true);}out.append(p);}
 if(tab==="stays"){out.append(button("+ Nova hospedagem",()=>{data.stays.push({id:crypto.randomUUID(),title:"Nova hospedagem",description:"",photos:[],facts:[]});mark();render();}));data.stays.forEach((s,i)=>{const p=panel("Hospedagem "+(i+1));field(p,"Nome da hospedagem",s.title,v=>s.title=v);field(p,"Descrição",s.description,v=>s.description=v,true);p.append(node("h3","","Galeria"));gallery(p,s.photos);p.append(node("h3","","Comodidades"));s.facts.forEach((fact,j)=>{field(p,"Título",fact.title,v=>fact.title=v);field(p,"Detalhes",fact.description,v=>fact.description=v);p.append(button("Remover comodidade",()=>{s.facts.splice(j,1);mark();render();}));});p.append(button("+ Comodidade",()=>{s.facts.push({title:"",description:""});mark();render();}));p.append(button("Remover hospedagem",()=>{if(confirm("Remover esta hospedagem do site?")){data.stays.splice(i,1);mark();render();}},"danger"));out.append(p);});}
}
async function enter(){
 const {data:{user},error}=await client.auth.getUser();if(error||!user)return;
 const access=await client.from("jb_admins").select("user_id").eq("user_id",user.id).maybeSingle();
 if(access.error||!access.data){await client.auth.signOut();say("Este usuário não tem permissão de administrador.");return;}
 const result=await client.from("jb_content").select("payload,revision").eq("id",1).single();if(result.error)throw result.error;
 revision=result.data.revision;
 if(result.data.payload)data=result.data.payload;else{const response=await fetch("/index.html",{cache:"no-store"});if(!response.ok)throw Error("Não foi possível carregar conteúdo original.");data=baseline(new DOMParser().parseFromString(await response.text(),"text/html"));}
 $("#login").hidden=true;$("#workspace").hidden=false;render();say("");
}
$("#login-form").onsubmit=async e=>{e.preventDefault();const submit=e.target.querySelector("button");submit.disabled=true;try{if(!client)throw Error("Banco de dados ainda não configurado.");const f=new FormData(e.target);const {error}=await client.auth.signInWithPassword({email:f.get("email"),password:f.get("password")});if(error)throw Error("E-mail ou senha inválidos.");e.target.reset();await enter();}catch(e){say(e.message||"Falha no acesso.");}finally{submit.disabled=false;}};
$("#publish").onclick=async()=>{if(busy||!dirty)return;if(!confirm("Publicar todas as alterações no site?"))return;if(data.stays.some(s=>!s.title.trim())){say("Preencha o nome de todas as hospedagens.");return;}busy=true;$("#publish").disabled=true;try{const result=await client.from("jb_content").update({payload:data,revision:revision+1,updated_at:new Date().toISOString()}).eq("id",1).eq("revision",revision).select("revision").maybeSingle();if(result.error)throw result.error;if(!result.data)throw Error("Outra edição foi publicada. Recarregue a página antes de tentar novamente.");revision=result.data.revision;dirty=false;say("Alterações publicadas com sucesso.");}catch(e){say(e.message||"Falha na publicação.");}finally{busy=false;$("#publish").disabled=false;}};
$("#logout").onclick=async()=>{if(busy)return;if(dirty&&!confirm("Descartar alterações não publicadas?"))return;const {error}=await client.auth.signOut();if(error){say(error.message);return;}dirty=false;location.reload();};
addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue="";}});
try{if(!configured)throw Error("Configuração pendente: informe a URL e chave publicável em js/cms-config.js.");const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm");client=createClient(config.url,config.key);await enter();}catch(e){say(e.message||"Não foi possível conectar.");}

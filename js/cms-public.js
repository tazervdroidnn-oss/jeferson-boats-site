import {config,configured} from "./cms-config.js";
import {applyContent} from "./cms-content.js?v=3";
try {
 if(configured){
 // o pedido já saiu no <head> (window.__cms); sem ele, busca aqui
 const rows=await (window.__cms||fetch(config.url+"/rest/v1/jb_content?id=eq.1&select=payload",{headers:{apikey:config.key},signal:AbortSignal.timeout(1800),cache:"no-store"}).then(r=>r.ok?r.json():null));
 if(rows?.[0]?.payload)applyContent(rows[0].payload);
 }
} catch(e){console.warn("Conteúdo remoto indisponível; usando conteúdo original.",e);}
finally { await import("./main.js?v=19"); }

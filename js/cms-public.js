import {config,configured} from "./cms-config.js";
import {applyContent} from "./cms-content.js?v=3";
try {
 if(configured){
 const res=await fetch(config.url+"/rest/v1/jb_content?id=eq.1&select=payload",{headers:{apikey:config.key},signal:AbortSignal.timeout(1800),cache:"no-store"});
 if(res.ok){const rows=await res.json();if(rows[0]?.payload)applyContent(rows[0].payload);}
 }
} catch(e){console.warn("Conteúdo remoto indisponível; usando conteúdo original.",e);}
finally { await import("./main.js?v=17"); }

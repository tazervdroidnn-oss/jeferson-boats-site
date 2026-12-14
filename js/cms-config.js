// Preencher somente com a URL e a chave PUBLICÁVEL do projeto Jeferson Boats.
export const config = { url: "", key: "" };
export const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(config.url) && !!config.key;

// Configuração pública do cliente Supabase; as permissões são controladas por RLS.
export const config = { url: "https://uufqssvolrtklstcdvgp.supabase.co", key: "sb_publishable_zFXZfZt9toP3Y5RHF4KZag_4tOcItMs" };
export const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(config.url) && !!config.key;

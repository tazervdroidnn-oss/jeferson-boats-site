# Painel Jeferson Boats

Branch de desenvolvimento. Não publicar antes dos testes.

1. Criar um projeto Supabase exclusivo para Jeferson Boats (verificar limites do plano). Não utilizar os bancos de outros clientes.
2. Executar admin/setup.sql uma vez no SQL Editor. Desabilitar cadastro público em Authentication; criar o usuário do cliente em Authentication > Users e inserir seu UUID em jb_admins conforme o comentário do SQL. Não versionar senhas.
3. Preencher js/cms-config.js com URL e chave publishable (ou anon legada), nunca service_role/secret.
4. Testar /admin/ em preview Vercel: login, negar usuário não autorizado, upload, substituição, exclusão lógica, cadastro de segunda hospedagem, edição, publicação e visualização em janela anônima. Testar galeria e zoom, mobile e falha de rede. Verificar que anônimo não consegue escrever no banco/storage.
5. Só após aprovação, integrar a branch main.

O conteúdo estático é o fallback. As fotos originais são importadas automaticamente no primeiro acesso, sem cópia para o Storage. Novas fotos são convertidas para WebP e enviadas ao bucket público. Remover uma foto do site não exclui seu objeto físico; limpeza posterior deve verificar referências e backups. Publicação é explícita e usa revisão para evitar sobrescrever outro editor. Não há histórico de versões nem edição de preços nesta primeira entrega. Imagens publicadas são públicas: use apenas fotos autorizadas, especialmente de crianças.

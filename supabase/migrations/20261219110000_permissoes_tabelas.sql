-- Permissões das tabelas para usuários logados (a segurança por linha continua valendo).
-- Projetos Supabase novos não dão essas permissões sozinhos; aplicada no banco de TESTE em 19/12/2026.
-- No banco oficial já existiam (padrão antigo), então lá não muda nada.
grant select, insert, update, delete on public.registros, public.contas, public.contas_remap, public.base to authenticated;
grant select on public.registros_historico, public.equipe to authenticated;

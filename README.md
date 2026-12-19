# Liner SAG — Sistema ADM de Gestão

App web da Liner Brasil: Financeiro e Compras, com banco de dados no Supabase.

- `telas-originais/` — as telas atuais (Financeiro e Compras), guardadas como ponto de partida. O sistema novo usa estas mesmas telas.
- `supabase/migrations/` — estrutura do banco de dados.

Dados da empresa (notas, extratos, lançamentos) não ficam neste repositório: ficam no banco.

## Telas ligadas ao Supabase (pasta `app/`)

- `telas-originais/` fica sem mudanças. `python3 scripts/montar_telas.py` gera `app/financeiro` e `app/compras`.
- `app/supa-db.js` faz login (Supabase Auth) e oferece às telas a mesma interface do banco antigo (`window.claude.use('db')`), gravando na tabela `registros`, com atualização ao vivo.
- `data.json`, `fiscal.json` e `cadastro.json` não ficam publicados: vêm da tabela `base`, só depois do login.
- No Compras, a coleção `pend` vira `compras_pend`, para não misturar com a do Financeiro.
- Para usar: publicar a pasta `app/` num site estático (ainda a definir).

## Sistema de teste

- **Oficial:** https://liner-sag.pages.dev usa o banco oficial (projeto Supabase `liner-sag`, `kqbtvyvjusrzckovdtrs`, São Paulo).
- **Teste:** https://teste.liner-sag.pages.dev, e qualquer prévia de mudança (`<branch>.liner-sag.pages.dev`), usa o banco de teste (projeto Supabase `rrcdjuosqzvflfklsclb`, EUA, plano grátis), com cópia dos dados de 18/12/2026.
- A escolha é feita em `app/supa-db.js` pelo endereço: só `liner-sag.pages.dev` fala com o banco oficial. No teste aparece uma faixa laranja "SISTEMA DE TESTE".
- O login do teste é separado do oficial (mesmo e-mail, senha própria).
- Para recopiar os dados oficiais no teste, pedir ao Claude (cópia feita com função temporária, apagada depois).

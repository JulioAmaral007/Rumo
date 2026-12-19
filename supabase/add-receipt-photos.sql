-- Rumo: as notas fiscais passam a ser lidas da foto, pela IA, e a chave de acesso fica opcional (numa nota rasgada ou
-- apagada ela pode não dar para ler). Cole no SQL Editor e execute uma vez, ANTES de usar "Escanear nota" na versão
-- nova: sem isso, uma nota sem chave é recusada pelo banco. Pode rodar de novo sem problema.
-- Num projeto novo, não precisa: o `schema.sql` já cria a coluna opcional.
--
-- O `check` continua valendo para quem tem chave (44 dígitos). O `unique (user_id, access_key)` também: no Postgres,
-- valores nulos não se repetem entre si, então várias notas sem chave convivem e a trava contra nota repetida segue
-- para as que têm. O `replace_data` não muda: `item ->> 'accessKey'` de um `null` no backup já é nulo.

alter table public.house_receipts alter column access_key drop not null;

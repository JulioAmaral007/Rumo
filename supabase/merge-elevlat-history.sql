-- Rumo: junta o histórico da elevação lateral da segunda ("cp-elevlat") ao da quarta ("pu-elevlat").
-- É o mesmo exercício nos dois dias, e o app agora lê e grava tudo sob "pu-elevlat". Cole no SQL Editor e execute uma
-- vez; pode rodar de novo sem problema. Antes de rodar, os registros antigos da segunda só ficam fora da tela (não somem).
-- Se o mesmo dia tem registro nos dois, vale o de "pu-elevlat". Não mexe em mais nada.

begin;

insert into public.workout_logs (user_id, exercise, day, kg, reps)
select user_id, 'pu-elevlat', day, kg, reps
from public.workout_logs
where exercise = 'cp-elevlat'
on conflict (user_id, exercise, day) do nothing;

delete from public.workout_logs where exercise = 'cp-elevlat';

commit;

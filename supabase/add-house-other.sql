-- Aceita a categoria "Outros" nas compras da casa. Rode uma vez no SQL Editor, antes de usar a nova versão.
alter table public.house_purchases drop constraint if exists house_purchases_category_check;
alter table public.house_purchases
  add constraint house_purchases_category_check check (category in ('market', 'meat', 'fuel', 'installment', 'other'));

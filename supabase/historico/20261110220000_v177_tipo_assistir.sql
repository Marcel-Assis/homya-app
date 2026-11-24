-- v177: o tipo do que a casa vai assistir (Gus, 10/11): filme, série, novela, anime, desenho, teatro, show ou outro.
-- Coluna nova e opcional em movies; sem tipo (null) o app mostra como filme. Não mexe em nenhuma linha que já existe.
alter table public.movies
  add column if not exists kind text
  check (kind is null or kind in ('filme', 'serie', 'novela', 'anime', 'desenho', 'teatro', 'show', 'outro'));

with inserted as (
  insert into public.categories (name, slug, description, image_url, sort_order)
  values
    ('Casa inteligente', 'casa-inteligente', 'Automação, segurança e conforto para rotina.', 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=900&q=80', 1),
    ('Eletrônicos', 'eletronicos', 'Fones, acessórios, gadgets e produtividade.', 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80', 2),
    ('Beleza', 'beleza', 'Cuidados pessoais e rotina prática.', 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=900&q=80', 3),
    ('Fitness', 'fitness', 'Acessórios para treino em casa e na academia.', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80', 4)
  on conflict (slug) do update
    set description = excluded.description,
        image_url = excluded.image_url,
        sort_order = excluded.sort_order
  returning id, slug
)
insert into public.categories (parent_id, name, slug, description, image_url, sort_order)
values
  ((select id from public.categories where slug = 'casa-inteligente'), 'Iluminação', 'iluminacao', 'Luzes inteligentes, cenas e automação residencial.', 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=900&q=80', 1),
  ((select id from public.categories where slug = 'eletronicos'), 'Computadores', 'computadores', 'Notebooks, desktops e acessórios de produtividade.', 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80', 1),
  ((select id from public.categories where slug = 'eletronicos'), 'Áudio', 'audio', 'Fones, caixas e acessórios de som.', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80', 2),
  ((select id from public.categories where slug = 'beleza'), 'Cabelo', 'cabelo', 'Produtos e aparelhos para cuidado capilar.', 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=900&q=80', 1),
  ((select id from public.categories where slug = 'fitness'), 'Treino em casa', 'treino-em-casa', 'Equipamentos compactos para rotina doméstica.', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80', 1)
on conflict (slug) do update
  set parent_id = excluded.parent_id,
      description = excluded.description,
      image_url = excluded.image_url,
      sort_order = excluded.sort_order;

insert into public.categories (parent_id, name, slug, description, image_url, sort_order)
values
  ((select id from public.categories where slug = 'iluminacao'), 'Lâmpadas Wi-Fi', 'lampadas-wi-fi', 'Lâmpadas conectadas para controlar pelo app.', 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=900&q=80', 1),
  ((select id from public.categories where slug = 'computadores'), 'Notebook gamer', 'notebook-gamer', 'Máquinas para jogos, trabalho pesado e criação.', 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=900&q=80', 1),
  ((select id from public.categories where slug = 'audio'), 'Fones bluetooth', 'fones-bluetooth', 'Fones sem fio para chamadas, estudo e música.', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80', 1),
  ((select id from public.categories where slug = 'cabelo'), 'Escovas secadoras', 'escovas-secadoras', 'Escovas para secar, modelar e finalizar.', 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=900&q=80', 1),
  ((select id from public.categories where slug = 'treino-em-casa'), 'Elásticos de resistência', 'elasticos-de-resistencia', 'Faixas e kits para progressão de carga.', 'https://images.unsplash.com/photo-1598289431512-b97b0917affc?auto=format&fit=crop&w=900&q=80', 1)
on conflict (slug) do update
  set parent_id = excluded.parent_id,
      description = excluded.description,
      image_url = excluded.image_url,
      sort_order = excluded.sort_order;

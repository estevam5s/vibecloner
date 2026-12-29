-- VibeCloner. O servidor entra com o papel vibecloner_app, que só alcança as tabelas vc_*.
-- Pode rodar de novo sem perder dados.
begin;
do $$ begin if not exists (select 1 from pg_roles where rolname='vibecloner_app') then create role vibecloner_app nologin noinherit; end if; end $$;
grant vibecloner_app to authenticator;
grant usage on schema public to vibecloner_app;

create table if not exists vc_usuarios(
  id uuid primary key default gen_random_uuid(), nome text not null check (char_length(nome) between 2 and 60), email text not null unique, senha text not null, codigo text not null,
  pedido jsonb not null default '{}', admin boolean not null default false, bloqueado boolean not null default false, limite_dia smallint not null default 8 check (limite_dia between 0 and 100),
  aceite_em timestamptz not null default now(), aceite_versao text not null, criado_em timestamptz not null default now(), visto_em timestamptz not null default now());
create table if not exists vc_sessoes(hash text primary key, usuario_id uuid not null references vc_usuarios on delete cascade, aparelho text, criado_em timestamptz not null default now(), expira_em timestamptz not null);
create table if not exists vc_limites(chave text primary key, ate timestamptz not null, n int not null);
create table if not exists vc_mensagens(id uuid primary key default gen_random_uuid(), nome text not null, email text not null, assunto text not null, texto text not null check (char_length(texto) between 10 and 3000), lida boolean not null default false, criado_em timestamptz not null default now());
create table if not exists vc_avisos(id uuid primary key default gen_random_uuid(), titulo text not null check (char_length(titulo) between 3 and 80), texto text not null check (char_length(texto) between 3 and 600), ativo boolean not null default true, criado_em timestamptz not null default now());
create table if not exists vc_registro(id bigint generated always as identity primary key, quem text not null, acao text not null, alvo text, criado_em timestamptz not null default now());
create table if not exists vc_pastas(id uuid primary key default gen_random_uuid(), usuario_id uuid not null references vc_usuarios on delete cascade, nome text not null check (char_length(nome) between 1 and 40), criado_em timestamptz not null default now(), unique(usuario_id,nome));
create table if not exists vc_capturas(
  id uuid primary key default gen_random_uuid(), usuario_id uuid not null references vc_usuarios on delete cascade, pasta_id uuid references vc_pastas on delete set null, url text not null check (char_length(url)<=2000), host text not null,
  opcoes jsonb not null, pedido jsonb not null default '{}', origem text not null default 'painel' check (origem in ('painel','api')), estado text not null default 'andando' check (estado in ('andando','pronta','falhou','cancelada')), etapa text not null default 'Na fila', pct smallint not null default 0, erro text,
  titulo text not null default '', resumo jsonb, arquivo text, imagens int not null default 0, bytes bigint not null default 0, segundos int, favorita boolean not null default false, nota text not null default '' check (char_length(nota)<=2000),
  criado_em timestamptz not null default now(), mudado_em timestamptz not null default now(), fim_em timestamptz, expira_em timestamptz);
create table if not exists vc_chaves(id uuid primary key default gen_random_uuid(), usuario_id uuid not null references vc_usuarios on delete cascade, nome text not null check (char_length(nome) between 2 and 40), hash text not null unique, fim text not null, criado_em timestamptz not null default now(), usado_em timestamptz);
create table if not exists vc_bloqueios(dominio text primary key check (dominio ~ '^[a-z0-9.-]{3,190}$'), motivo text not null default '', criado_em timestamptz not null default now());
create index if not exists vc_i1 on vc_capturas(usuario_id,criado_em desc); create index if not exists vc_i2 on vc_capturas(estado) where estado='andando'; create index if not exists vc_i3 on vc_capturas(expira_em) where arquivo is not null; create index if not exists vc_i4 on vc_sessoes(usuario_id); create index if not exists vc_i5 on vc_chaves(usuario_id); create index if not exists vc_i6 on vc_capturas(criado_em);

create or replace function vc_hoje() returns date language sql stable as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;
create or replace function vc_dia(t timestamptz) returns date language sql immutable as $$ select (t at time zone 'America/Sao_Paulo')::date $$;
create or replace function vc_limite(p_chave text, p_max int, p_seg int) returns boolean language plpgsql as $$
  declare r boolean; begin
  delete from vc_limites where ate<now(); delete from vc_sessoes where expira_em<now();
  insert into vc_limites as l values(p_chave, now()+make_interval(secs=>p_seg), 1) on conflict(chave) do update set n=l.n+1 returning l.n<=p_max into r;
  return r; end $$;
create or replace function vc_sessao(p_hash text) returns json language plpgsql as $$
  declare r json; begin
  update vc_usuarios u set visto_em=now() from vc_sessoes s where s.hash=p_hash and s.usuario_id=u.id and u.visto_em<now()-interval '10 minutes';
  select (to_jsonb(u)-'senha'-'codigo')::json into r from vc_sessoes s join vc_usuarios u on u.id=s.usuario_id where s.hash=p_hash and s.expira_em>now() and not u.bloqueado;
  return r; end $$;
-- Reserva a vaga numa transação só: sem isso, dois cliques juntos passariam do limite.
create or replace function vc_inicia(eu uuid, p_url text, p_host text, p_opcoes jsonb, p_pedido jsonb, p_origem text, p_teto bigint, p_vagas int) returns json language plpgsql as $$
  declare u vc_usuarios; r uuid; n int; begin
  perform pg_advisory_xact_lock(724411);
  update vc_capturas set estado='falhou', erro='A captura parou no meio. Tente de novo.', fim_em=now() where estado='andando' and mudado_em<now()-interval '6 minutes';
  select * into u from vc_usuarios where id=eu and not bloqueado; if u.id is null then return json_build_object('erro','conta'); end if;
  if exists(select 1 from vc_bloqueios b where p_host=b.dominio or p_host like '%.'||b.dominio) then return json_build_object('erro','bloqueado'); end if;
  if exists(select 1 from vc_capturas where usuario_id=eu and estado='andando') then return json_build_object('erro','andando'); end if;
  select count(*) into n from vc_capturas where usuario_id=eu and vc_dia(criado_em)=vc_hoje() and estado<>'falhou'; if n>=u.limite_dia then return json_build_object('erro','dia','limite',u.limite_dia); end if;
  if (select count(*) from vc_capturas where usuario_id=eu and criado_em>now()-interval '1 day')>=u.limite_dia*3 then return json_build_object('erro','dia','limite',u.limite_dia); end if;
  if (select count(*) from vc_capturas where estado='andando')>=p_vagas then return json_build_object('erro','cheio'); end if;
  if (select coalesce(sum(bytes),0) from vc_capturas where arquivo is not null)>=p_teto then return json_build_object('erro','espaco'); end if;
  insert into vc_capturas(usuario_id,url,host,opcoes,pedido,origem) values(eu,p_url,p_host,p_opcoes,p_pedido,p_origem) returning id into r; return json_build_object('id',r); end $$;
create or replace function vc_lista(eu uuid) returns json language sql stable as $$
  select coalesce(json_agg(x),'[]') from (select id,url,host,pasta_id,estado,etapa,pct,erro,titulo,bytes,imagens,segundos,favorita,arquivo is not null as pacote,criado_em,fim_em,expira_em,origem,
    resumo->>'base' base,resumo->>'estilo' estilo,(resumo->>'fidelidade')::int fidelidade,(select json_agg(c->>'color') from (select c from jsonb_array_elements(resumo->'cores') c limit 6) z) cores,resumo->'fontes' fontes,opcoes->>'largura' largura
    from vc_capturas where usuario_id=eu order by criado_em desc limit 500) x $$;
create or replace function vc_painel(eu uuid) returns json language sql stable as $$
  select json_build_object('hoje',vc_hoje(),'usadas',(select count(*) from vc_capturas where usuario_id=eu and vc_dia(criado_em)=vc_hoje() and estado<>'falhou'),
   'total',(select count(*) from vc_capturas where usuario_id=eu and estado='pronta'),'falhas',(select count(*) from vc_capturas where usuario_id=eu and estado='falhou'),'bytes',(select coalesce(sum(bytes),0) from vc_capturas where usuario_id=eu and arquivo is not null),
   'andando',(select id from vc_capturas where usuario_id=eu and estado='andando' order by criado_em desc limit 1),
   'fidelidade',(select round(avg((resumo->>'fidelidade')::int)) from vc_capturas where usuario_id=eu and estado='pronta'),'segundos',(select round(avg(segundos)) from vc_capturas where usuario_id=eu and estado='pronta'),
   'dias',coalesce((select json_agg(x order by x.d) from (select vc_dia(criado_em) d,count(*)::int n,count(*) filter (where estado='pronta')::int c from vc_capturas where usuario_id=eu and criado_em>now()-interval '100 days' group by 1) x),'[]'),
   'bases',coalesce((select json_agg(x) from (select resumo->>'base' nome,count(*)::int valor from vc_capturas where usuario_id=eu and estado='pronta' group by 1 order by 2 desc) x),'[]'),
   'avisos',coalesce((select json_agg(x) from (select id,titulo,texto,criado_em from vc_avisos where ativo order by criado_em desc limit 3) x),'[]')) $$;
create or replace function vc_biblioteca(eu uuid) returns json language sql stable as $$
  select coalesce(json_agg(json_build_object('id',id,'host',host,'titulo',titulo,'criado_em',criado_em,'cores',resumo->'cores','tipos',resumo->'tipos','fontes',resumo->'fontes','fundo',resumo->'fundo','container',resumo->'container','pontos',resumo->'pontos') order by criado_em desc),'[]') from (select * from vc_capturas where usuario_id=eu and estado='pronta' order by criado_em desc limit 60) c $$;
create or replace function vc_exporta(eu uuid) returns json language sql stable as $$
  select json_build_object('gerado_em',now(),'conta',(select to_jsonb(u)-'senha'-'codigo' from vc_usuarios u where id=eu),
   'capturas',coalesce((select json_agg(to_jsonb(r)-'usuario_id' order by criado_em) from vc_capturas r where usuario_id=eu),'[]'),'pastas',coalesce((select json_agg(to_jsonb(r)-'usuario_id') from vc_pastas r where usuario_id=eu),'[]'),
   'chaves',coalesce((select json_agg(json_build_object('nome',nome,'fim',fim,'criado_em',criado_em,'usado_em',usado_em)) from vc_chaves where usuario_id=eu),'[]'),'sessoes',coalesce((select json_agg(json_build_object('aparelho',aparelho,'criado_em',criado_em)) from vc_sessoes where usuario_id=eu),'[]')) $$;
create or replace function vc_vencidas() returns json language sql stable as $$
  select coalesce(json_agg(json_build_object('id',id,'usuario_id',usuario_id,'arquivo',arquivo,'imagens',(select json_agg(t->>'nome') from jsonb_array_elements(resumo->'telas') t))),'[]') from (select * from vc_capturas where arquivo is not null and expira_em<now() limit 60) c $$;
create or replace function vc_admin() returns json language sql stable as $$
  select json_build_object('hoje',vc_hoje(),'pessoas',(select count(*) from vc_usuarios),'ativos',(select count(distinct usuario_id) from vc_capturas where criado_em>now()-interval '7 days'),'capturas',(select count(*) from vc_capturas),'prontas',(select count(*) from vc_capturas where estado='pronta'),'falhas',(select count(*) from vc_capturas where estado='falhou'),
   'andando',(select count(*) from vc_capturas where estado='andando'),'bytes',(select coalesce(sum(bytes),0) from vc_capturas where arquivo is not null),'pacotes',(select count(*) from vc_capturas where arquivo is not null),'segundos',(select round(avg(segundos)) from vc_capturas where estado='pronta'),'fidelidade',(select round(avg((resumo->>'fidelidade')::int)) from vc_capturas where estado='pronta'),
   'mensagens',(select count(*) from vc_mensagens where not lida),
   'dias',coalesce((select json_agg(x order by x.d) from (select vc_dia(criado_em) d,count(*)::int n,count(*) filter (where estado='pronta')::int c from vc_capturas where criado_em>now()-interval '90 days' group by 1) x),'[]'),
   'novos',coalesce((select json_agg(x order by x.d) from (select vc_dia(criado_em) d,count(*)::int n from vc_usuarios where criado_em>now()-interval '90 days' group by 1) x),'[]'),
   'erros',coalesce((select json_agg(x) from (select erro,count(*)::int n from vc_capturas where estado='falhou' and criado_em>now()-interval '30 days' group by 1 order by 2 desc limit 8) x),'[]'),
   'hosts',coalesce((select json_agg(x) from (select host,count(*)::int n,count(*) filter (where estado='pronta')::int c from vc_capturas group by 1 order by 2 desc limit 8) x),'[]'),
   'registro',coalesce((select json_agg(x) from (select * from vc_registro order by id desc limit 60) x),'[]')) $$;
create or replace function vc_pessoas(p_busca text default null) returns json language sql stable as $$
  select coalesce(json_agg(x),'[]') from (select u.id,u.nome,u.email,u.admin,u.bloqueado,u.limite_dia,u.criado_em,u.visto_em,(select count(*) from vc_capturas where usuario_id=u.id)::int n,(select coalesce(sum(bytes),0) from vc_capturas where usuario_id=u.id and arquivo is not null) bytes
   from vc_usuarios u where p_busca is null or u.nome ilike '%'||p_busca||'%' or u.email ilike '%'||p_busca||'%' order by u.criado_em desc limit 200) x $$;
create or replace function vc_todas(p_estado text default null, p_busca text default null) returns json language sql stable as $$
  select coalesce(json_agg(x),'[]') from (select c.id,c.url,c.host,c.estado,c.etapa,c.erro,c.bytes,c.segundos,c.origem,c.criado_em,c.arquivo is not null pacote,u.nome pessoa,u.email from vc_capturas c join vc_usuarios u on u.id=c.usuario_id
   where (p_estado is null or c.estado=p_estado) and (p_busca is null or c.host ilike '%'||p_busca||'%' or u.nome ilike '%'||p_busca||'%') order by c.criado_em desc limit 200) x $$;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname='public' and tablename like 'vc\_%' loop
    execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from anon, authenticated',t);
    execute format('grant select,insert,update,delete on public.%I to vibecloner_app',t); execute format('drop policy if exists do_vc on public.%I',t);
    execute format('create policy do_vc on public.%I for all to vibecloner_app using (true) with check (true)',t); end loop;
  for t in select sequencename from pg_sequences where schemaname='public' and sequencename like 'vc\_%' loop execute format('grant usage on sequence public.%I to vibecloner_app',t); execute format('revoke all on sequence public.%I from anon, authenticated',t); end loop;
  for t in select oid::regprocedure::text from pg_proc where pronamespace='public'::regnamespace and proname like 'vc\_%' loop execute format('revoke all on function %s from public, anon, authenticated',t); execute format('grant execute on function %s to vibecloner_app',t); end loop;
end $$;
commit;
notify pgrst, 'reload schema';

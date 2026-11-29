 Objets Trouvés : schéma Supabase
-- Exécuter dans Supabase > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);
create or replace function public.create_profile()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id, display_name) values(new.id, coalesce(new.raw_user_meta_data->>'display_name',''));
  return new;
end; $$;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users
for each row execute procedure public.create_profile();

create table if not exists public.listings (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(length(title) between 5 and 90),
 status text not null check(status in ('found','lost')),
 category text not null,
 country text not null,
 city text not null,
 event_date date not null,
 description text not null check(length(description) between 10 and 1200),
 image_url text,
 is_active boolean not null default true,
 created_at timestamptz not null default now()
);
create index if not exists listings_created_idx on public.listings(created_at desc);
create index if not exists listings_place_idx on public.listings(country,city);

create table if not exists public.conversations (
 id uuid primary key default gen_random_uuid(),
 listing_id uuid not null references public.listings(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 visitor_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 unique(listing_id, visitor_id),
 check(owner_id <> visitor_id)
);
create table if not exists public.messages (
 id uuid primary key default gen_random_uuid(),
 conversation_id uuid not null references public.conversations(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(length(body) between 1 and 2000),
 created_at timestamptz not null default now()
);
create index if not exists messages_conversation_idx on public.messages(conversation_id,created_at);

alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own" on public.profiles for select to authenticated using(id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
drop policy if exists "profiles update own name" on public.profiles;
create policy "profiles update own name" on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid() and role='user');

drop policy if exists "public read active listings" on public.listings;
create policy "public read active listings" on public.listings for select to anon,authenticated using(is_active=true or user_id=auth.uid());
drop policy if exists "owner creates listing" on public.listings;
create policy "owner creates listing" on public.listings for insert to authenticated with check(user_id=auth.uid());
drop policy if exists "owner updates listing" on public.listings;
create policy "owner updates listing" on public.listings for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists "owner deletes listing" on public.listings;
create policy "owner deletes listing" on public.listings for delete to authenticated using(user_id=auth.uid());

drop policy if exists "participants read conversations" on public.conversations;
create policy "participants read conversations" on public.conversations for select to authenticated using(auth.uid() in (owner_id,visitor_id));
drop policy if exists "visitor creates conversation" on public.conversations;
create policy "visitor creates conversation" on public.conversations for insert to authenticated with check(visitor_id=auth.uid() and owner_id<>auth.uid() and exists(select 1 from public.listings l where l.id=listing_id and l.user_id=owner_id and l.is_active=true));
drop policy if exists "participants read messages" on public.messages;
create policy "participants read messages" on public.messages for select to authenticated using(exists(select 1 from public.conversations c where c.id=conversation_id and auth.uid() in(c.owner_id,c.visitor_id)));
drop policy if exists "participants send messages" on public.messages;
create policy "participants send messages" on public.messages for insert to authenticated with check(sender_id=auth.uid() and exists(select 1 from public.conversations c where c.id=conversation_id and auth.uid() in(c.owner_id,c.visitor_id)));

create or replace function public.get_or_create_conversation(p_listing_id uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare l public.listings; c_id uuid;
begin
 if auth.uid() is null then raise exception 'Connexion requise'; end if;
 select * into l from public.listings where id=p_listing_id and is_active=true;
 if not found then raise exception 'Annonce introuvable'; end if;
 if l.user_id=auth.uid() then raise exception 'Vous ne pouvez pas vous contacter vous-même'; end if;
 insert into public.conversations(listing_id,owner_id,visitor_id)
 values(l.id,l.user_id,auth.uid())
 on conflict(listing_id,visitor_id) do update set listing_id=excluded.listing_id
 returning id into c_id;
 return c_id;
end; $$;
revoke all on function public.get_or_create_conversation(uuid) from public;
grant execute on function public.get_or_create_conversation(uuid) to authenticated;

-- Storage : bucket public pour les photos d'annonces, écriture réservée au propriétaire du dossier.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('listing-photos','listing-photos',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;
drop policy if exists "public view listing photos" on storage.objects;
create policy "public view listing photos" on storage.objects for select to anon,authenticated using(bucket_id='listing-photos');
drop policy if exists "user uploads own listing photos" on storage.objects;
create policy "user uploads own listing photos" on storage.objects for insert to authenticated with check(bucket_id='listing-photos' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "user deletes own listing photos" on storage.objects;
create policy "user deletes own listing photos" on storage.objects for delete to authenticated using(bucket_id='listing-photos' and (storage.foldername(name))[1]=auth.uid()::text);

-- Pour donner le rôle administrateur à un compte précis, exécuter manuellement :
-- update public.profiles set role='admin' where id='UUID_DU_COMPTE';
-- Ne jamais mettre la clé service_role dans le navigateur.
'''
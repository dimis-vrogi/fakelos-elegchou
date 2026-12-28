-- ~ stands for the schema name. Safe to run again: it only adds what is missing.
create schema if not exists ~~;

create table if not exists ~users (
  id bigint generated always as identity primary key,
  email text not null unique,
  pass text not null,
  lang text not null default 'el' check (lang in ('el', 'en')),
  remind boolean not null default true,
  verified_at timestamptz,
  cal text not null unique,
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);

create table if not exists ~sessions (
  hash text primary key,
  user_id bigint not null references ~users on delete cascade,
  expires_at timestamptz not null
);
create index if not exists sessions_user on ~sessions (user_id);

create table if not exists ~links (
  hash text primary key,
  user_id bigint not null references ~users on delete cascade,
  kind text not null check (kind in ('verify', 'reset')),
  expires_at timestamptz not null
);

create table if not exists ~properties (
  id text primary key,
  user_id bigint not null references ~users on delete cascade,
  data jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists properties_user on ~properties (user_id);

create table if not exists ~files (
  id text primary key,
  property_id text not null references ~properties on delete cascade,
  item text not null,
  name text not null,
  mime text not null,
  size integer not null,
  pages integer not null default 1,
  body bytea not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists files_property on ~files (property_id);
alter table ~files add column if not exists verdict jsonb; -- what the check of the file found

-- One row for each reminder that went out, so that none goes out twice.
create table if not exists ~sent (
  key text primary key,
  user_id bigint not null references ~users on delete cascade,
  sent_at timestamptz not null default now()
);

-- How often each feature is used, without anything about who used it.
create table if not exists ~counts (
  day date not null,
  name text not null,
  n integer not null default 0,
  primary key (day, name)
);

create table if not exists ~meta (key text primary key, value text not null);

-- The site connects as the owner of these tables. Nobody else gets in, also
-- where other roles share the database.
alter table ~users enable row level security;
alter table ~sessions enable row level security;
alter table ~links enable row level security;
alter table ~properties enable row level security;
alter table ~files enable row level security;
alter table ~sent enable row level security;
alter table ~counts enable row level security;
alter table ~meta enable row level security;

create table "user"(id text primary key, name text not null, email text unique not null, "emailVerified" boolean not null default false, image text, "createdAt" timestamptz default now(), "updatedAt" timestamptz default now());
create table session(id text primary key, token text unique not null,"userId" text not null references "user" on delete cascade, "expiresAt" timestamptz not null, "ipAddress" text,"userAgent" text,"createdAt" timestamptz default now(), "updatedAt" timestamptz default now());
create index sessions_by_owner on session("userId");
create table account(id text primary key,"userId" text not null references "user" on delete cascade,"accountId" text not null,"providerId" text not null,"accessToken" text,"refreshToken" text,"idToken" text,"accessTokenExpiresAt" timestamptz,"refreshTokenExpiresAt" timestamptz,scope text,password text,"createdAt" timestamptz default now(),"updatedAt" timestamptz default now(), unique("providerId","accountId"));
create table verification(id text primary key,identifier text not null,value text not null,"expiresAt" timestamptz not null,"createdAt" timestamptz default now(),"updatedAt" timestamptz default now());
create index verification_lookup on verification(identifier);
create table "rateLimit"(id text primary key,key text unique not null,count integer not null,"lastRequest" bigint not null);
create table records(
 owner text not null references "user" on delete cascade,
 id uuid default gen_random_uuid(),kind text not null,body jsonb not null,batch uuid,ref text,
 created timestamptz not null default clock_timestamp(), primary key(owner,id),unique(owner,kind,ref),
 check (jsonb_typeof(body)='object')
);
alter table records enable row level security;
alter table records force row level security;
create policy isolated on records using(owner=current_setting('app.owner',true)) with check(owner=current_setting('app.owner',true));

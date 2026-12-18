create table approvals(scope text primary key,operator text,reviewed date,expires date,evidence text,approved boolean not null default false);
create table decision_inputs(id uuid primary key default gen_random_uuid(),version text not null,as_of timestamptz not null,source jsonb not null);
create table publications(id uuid primary key default gen_random_uuid(),inputs uuid references decision_inputs,scope text references approvals,conflicts text not null,reviewer text not null,created timestamptz default now(),payload jsonb not null);

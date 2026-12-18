create table exchange_sessions(exchange text not null,session_date date not null,publication timestamptz not null,ends_week boolean not null,primary key(exchange,session_date));
create table actions(isin text references instruments,effective date,known_at timestamptz,factor numeric not null check(factor>0), source_id text not null, primary key(isin,source_id));
create table marks(isin text references instruments,session_date date,price numeric not null check(price>0),previous numeric,provider text not null,revision text not null,primary key(isin,session_date));
create table due_alerts(issuer text,session_date date,price numeric not null,previous numeric not null,primary key(issuer,session_date));
alter table notifications add column details jsonb;
create index on stories(issuer,published desc);
create index on records(owner,created);
create index on interests(issuer);
create table quote_budget(day date primary key,used integer not null);

create table instruments(isin text primary key, issuer text not null, name text not null, aliases text[] not null default '{}');
create table listings(exchange text,symbol text,isin text references instruments,meta jsonb not null,primary key(exchange,symbol));
create table market_cache(feed text,security text,session_date date,revision text,provider text,known_at timestamptz,received_at timestamptz default now(),payload jsonb not null,primary key(feed,security,session_date,revision,provider));

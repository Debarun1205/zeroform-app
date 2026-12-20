-- ZeroForm AI schema (idempotent). Publications are IMMUTABLE versions; derived tables make them queryable.
create table if not exists users(
 username text primary key, pw_hash text not null,
 role text not null check (role in ('admin','teacher','student')),
 name text not null, roll text, team_roll text, prof text,
 active boolean not null default true, created_at timestamptz not null default now());
create table if not exists publications(
 id bigserial primary key,
 module text not null check (module in ('cbcs','teams','exam','tch')),
 version int not null, label text, summary text, data jsonb not null,
 created_by text references users(username), created_at timestamptz not null default now(),
 unique(module,version));
create table if not exists plans(
 id bigserial primary key, username text not null references users(username),
 version int not null, data jsonb not null, created_at timestamptz not null default now(),
 unique(username,version));
create table if not exists seat_assignments(pub_id bigint not null references publications(id) on delete cascade, roll text not null, branch text, room int not null, row_no int not null, seat_no int not null);
create index if not exists seat_roll on seat_assignments(pub_id,roll);
create index if not exists seat_room on seat_assignments(pub_id,room);
create table if not exists team_members(pub_id bigint not null references publications(id) on delete cascade, roll text not null, name text, gender text, skill text, team_no int not null);
create index if not exists team_roll on team_members(pub_id,roll);
create table if not exists lectures(pub_id bigint not null references publications(id) on delete cascade, prof text not null, subject text, room int, day int not null, hour int not null);
create index if not exists lec_prof on lectures(pub_id,prof);
create table if not exists change_requests(
 id bigserial primary key, requested_by text not null references users(username), body text not null,
 status text not null default 'pending' check (status in ('pending','approved','dismissed')),
 decided_by text, created_at timestamptz not null default now(), decided_at timestamptz);
create table if not exists audit_log(id bigserial primary key, created_at timestamptz not null default now(), actor text, action text not null, detail text);
create table if not exists settings(key text primary key, value text not null);

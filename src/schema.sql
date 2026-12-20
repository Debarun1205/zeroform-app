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

-- Campus Companion tables (additive & idempotent — safe for live Neon Postgres)
create table if not exists attendance(
 id bigserial primary key,
 student_username text not null references users(username),
 roll text, subject text not null, session_date text not null,
 status text not null check (status in ('present','absent','late')),
 marked_by text references users(username),
 created_at timestamptz not null default now(),
 unique(student_username, subject, session_date));
create index if not exists att_student on attendance(student_username);

create table if not exists feedback(
 id bigserial primary key,
 student_username text not null references users(username),
 prof text not null, subject text not null,
 rating int not null check (rating between 1 and 5),
 comment text not null default '',
 created_at timestamptz not null default now());
create index if not exists fb_prof on feedback(prof);

create table if not exists notices(
 id bigserial primary key,
 title text not null, body text not null,
 category text not null default 'academic',
 created_by text references users(username),
 created_at timestamptz not null default now());

create table if not exists fees(
 id bigserial primary key,
 student_username text not null references users(username),
 title text not null, amount_inr int not null,
 due_date text not null,
 status text not null default 'due' check (status in ('paid','due','overdue')),
 created_at timestamptz not null default now());

create table if not exists library_books(
 id bigserial primary key,
 title text not null, author text not null,
 status text not null default 'available' check (status in ('available','issued','reserved')),
 issued_to text references users(username),
 due_date text,
 created_at timestamptz not null default now());

create table if not exists campus_events(
 id bigserial primary key,
 title text not null, event_date text not null,
 venue text not null, category text not null default 'event',
 votes int not null default 0,
 created_at timestamptz not null default now());

create table if not exists placements(
 id bigserial primary key,
 company text not null, role_title text not null,
 drive_date text not null, eligibility text not null default 'All eligible',
 status text not null default 'open',
 created_at timestamptz not null default now());

-- Web3 & tamper-evident proof tables/columns (additive & idempotent — safe for live Neon Postgres)
alter table users add column if not exists wallet_address text;
alter table publications add column if not exists content_hash text;
alter table publications add column if not exists anchor_tx text;
alter table publications add column if not exists anchor_chain text;
alter table publications add column if not exists anchored_by text;

create table if not exists web3_nonces(
 nonce text primary key,
 purpose text not null default 'link',
 username text references users(username),
 created_at timestamptz not null default now());

create table if not exists web3_badges(
 id bigserial primary key,
 username text not null references users(username),
 badge_key text not null,
 title text not null,
 description text not null default '',
 proof_hash text not null,
 wallet_address text,
 tx_hash text,
 issued_by text references users(username),
 created_at timestamptz not null default now(),
 unique(username, badge_key));
create index if not exists badge_user on web3_badges(username);

create table if not exists event_votes(
 id bigserial primary key,
 event_id bigint not null references campus_events(id) on delete cascade,
 username text not null references users(username),
 wallet_address text,
 signature text,
 receipt_hash text not null,
 created_at timestamptz not null default now(),
 unique(event_id, username));

-- Multiple saved workspaces (CP-15, CP-33) — additive & idempotent
create table if not exists workspaces(
 id bigserial primary key,
 owner text not null references users(username),
 title text not null,
 module text not null check (module in ('cbcs','teams','exam','tch')),
 lifecycle text not null default 'DRAFT' check (lifecycle in ('DRAFT','GENERATED','VALIDATED','NEEDS_REVIEW','PUBLISHED')),
 data_state text not null default 'Saved',
 version int not null default 1,
 data jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now());
create index if not exists ws_owner on workspaces(owner);

-- Student achievements & public monthly magazine (additive & idempotent)
create table if not exists achievements(
 id bigserial primary key,
 username text not null references users(username),
 category text not null check (category in ('research','certificate','cgpa','award','other')),
 title text not null,
 description text not null default '',
 metric text not null default '',
 link_url text not null default '',
 file_name text not null default '',
 file_mime text not null default '',
 file_data text not null default '',
 month_key text not null,
 status text not null default 'pending' check (status in ('pending','approved','featured','rejected')),
 reviewed_by text references users(username),
 created_at timestamptz not null default now());
create index if not exists ach_user on achievements(username);
create index if not exists ach_month on achievements(month_key);

create table if not exists magazines(
 id bigserial primary key,
 month_key text not null,
 title text not null,
 editorial text not null default '',
 featured_ids jsonb not null default '[]'::jsonb,
 snapshot jsonb not null default '[]'::jsonb,
 published_by text not null references users(username),
 created_at timestamptz not null default now());
create index if not exists mag_month on magazines(month_key);

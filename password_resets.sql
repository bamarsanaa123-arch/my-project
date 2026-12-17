create table if not exists password_resets (
  username text primary key,
  code text not null,
  expires_at timestamptz not null,
  tries int not null default 0
);

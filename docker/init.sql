-- 1. A schema (like a folder) to hold our tables
create schema api;

-- 2. A users table
create table api.users (
  id    serial primary key,
  name  text not null,
  email text unique not null,
  role  text not null default 'viewer'
);

-- 3. Two known test users
insert into api.users (name, email, role) values
  ('Ada Admin',  'ada@test.example.com', 'admin'),
  ('Vic Viewer', 'vic@test.example.com', 'viewer');

-- 4. Database roles the API will use to read and write data
create role web_anon nologin;
grant usage on schema api to web_anon;
grant select, insert on api.users to web_anon;
grant usage, select on sequence api.users_id_seq to web_anon;

create role authenticator noinherit login password 'testpass';
grant web_anon to authenticator;
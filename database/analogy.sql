
set search_path to kofistack;

create table if not exists analogy
(
    id_analogy   bigint generated always as identity primary key,
    concept      varchar(255) not null,
    text         text         not null,
    score        int          not null default 0 check (score between 0 and 100),
    author       varchar(100) not null default 'Anonym',
    date_created timestamp    not null default current_timestamp,
    id_user      bigint       references users (id_user) on delete cascade
);

alter table analogy add column if not exists id_user bigint references users (id_user) on delete cascade;

create index if not exists analogy_concept_idx on analogy (lower(concept));
create unique index if not exists analogy_user_concept_uq
    on analogy (id_user, lower(concept))
    where id_user is not null;

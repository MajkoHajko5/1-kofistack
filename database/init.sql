drop table if exists Users;
create table Users
(
    id_user         bigint generated always as identity primary key,
    name            varchar(255) not null,
    surname         varchar(255) not null,
    email           varchar(255) not null unique,
    password        varchar(512) not null,
    date_registered timestamp default current_timestamp,
    CHECK (email ~* '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$')
);

drop type if exists request_status;
create type request_status as ENUM
    (
        'REQUESTED',
        'PENDING',
        'DONE',
        'FAILED'
        );


drop table if exists Summary;
create table Summary
(
    id_summary        bigint generated always as identity primary key,
    description       text,
    state             request_status                                      not null default 'REQUESTED',
    id_user           bigint references Users (id_user) on delete cascade not null,
    id_study_material bigint                                              references StudyMaterial (id_study_material) on delete set null not null
);

drop table if exists StudyMaterial;
create table StudyMaterial
(
    id_study_material bigint generated always as identity primary key,
    filename          text      not null,
    file_path         text      not null unique,
    date_uploaded     timestamp not null default current_timestamp
);
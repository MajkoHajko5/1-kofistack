drop table if exists Users cascade;
create table Users
(
    id_user         bigint generated always as identity primary key,
    name            varchar(255) not null,
    surname         varchar(255) not null,
    email           varchar(255) not null unique,
    password        varchar(60) not null,
    date_registered timestamp default current_timestamp,
    CHECK (email ~* '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$')
);

drop table if exists RequestStatus cascade;
create table RequestStatus
(
    id_request_status int primary key,
    name              varchar(32) not null
);

insert into RequestStatus(id_request_status, name)
values (0, 'REQUESTED');
insert into RequestStatus(id_request_status, name)
values (1, 'PENDING');
insert into RequestStatus(id_request_status, name)
values (2, 'DONE');
insert into RequestStatus(id_request_status, name)
values (3, 'FAILED');


drop table if exists Summary;
create table Summary
(
    id_summary        bigint generated always as identity primary key,
    description       text,
    id_request_status int                                                 references RequestStatus (id_request_status) on delete cascade not null default 0,
    id_user           bigint references Users (id_user) on delete cascade not null,
    id_study_material bigint                                              references StudyMaterial (id_study_material) on delete set null
);

drop table if exists StudyMaterial cascade;

-- Comparison table
drop table if exists Comparison cascade;
create table Comparison
(
    id_comparison bigint generated always as identity primary key,
    is_comparison boolean,
    text text unique,
    created_at timestamp default current_timestamp
);

-- ComparisonAnswer table
drop table if exists ComparisonAnswer cascade;
create table ComparisonAnswer
(
    id_comparison_answer bigint generated always as identity primary key,
    id_user bigint not null references Users (id_user) on delete cascade,
    text text not null,
    id_comparison bigint not null references Comparison (id_comparison) on delete cascade,
    score int not null
);

-- ComparisonLike table
drop table if exists ComparisonLike cascade;
create table ComparisonLike
(
    id_user bigint not null references Users (id_user) on delete cascade,
    id_comparison_answer bigint not null references ComparisonAnswer (id_comparison_answer) on delete cascade,
    primary key (id_user, id_comparison_answer)
);

create table StudyMaterial
(
    id_study_material bigint generated always as identity primary key,
    filename          text      not null,
    file_path         text      not null unique,
    date_uploaded     timestamp not null default current_timestamp
);
-- Course publishing state for teacher drafts and student visibility.
alter table public.courses
  add column if not exists is_published boolean not null default false;

create index if not exists courses_published_idx on public.courses(is_published);

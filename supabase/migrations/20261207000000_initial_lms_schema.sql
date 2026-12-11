-- Initial LMS schema. This migration is the source of truth for a fresh local database.
-- Existing deployments should review the compatibility ALTER statements before applying.

create extension if not exists pgcrypto;

do $$ begin create type public.app_role as enum ('student', 'teacher', 'superuser'); exception when duplicate_object then null; end $$;
do $$ begin create type public.course_stage as enum ('elementary', 'junior', 'senior'); exception when duplicate_object then null; end $$;
do $$ begin create type public.course_subject as enum ('math', 'english', 'science', 'indonesian', 'physics', 'chemistry', 'biology', 'others'); exception when duplicate_object then null; end $$;
do $$ begin create type public.question_type as enum ('single', 'multiple', 'short', 'long'); exception when duplicate_object then null; end $$;
do $$ begin create type public.reply_visibility as enum ('public', 'private'); exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role public.app_role not null default 'student',
  can_manage_students boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  teacher_id uuid references public.profiles(id) on delete set null,
  teacher_name text not null default '',
  stage public.course_stage,
  grade smallint check (grade is null or grade between 1 and 12),
  subject public.course_subject,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.course_teachers (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (course_id, teacher_id)
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (course_id, student_id)
);

create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  title text not null,
  content text not null default '',
  video_url text,
  pdf_url text,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  max_attempts integer not null default 1 check (max_attempts > 0),
  time_limit_minutes integer check (time_limit_minutes is null or time_limit_minutes > 0),
  available_from timestamptz,
  available_until timestamptz,
  show_score_to_student boolean not null default true,
  show_correct_answers_to_student boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (available_until is null or available_from is null or available_until >= available_from)
);

create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  question_text text not null,
  question_type public.question_type not null default 'single',
  choices jsonb not null default '[]'::jsonb,
  correct_index integer,
  correct_indices jsonb not null default '[]'::jsonb,
  expected_answer text,
  explanation text,
  correct_points numeric not null default 1 check (correct_points >= 0),
  wrong_points numeric not null default 0,
  skip_points numeric not null default 0,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quiz_submissions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  earned numeric not null default 0,
  possible numeric not null default 0,
  attempt_number integer not null default 1 check (attempt_number > 0),
  submitted_at timestamptz not null default now(),
  unique (quiz_id, student_id, attempt_number)
);

create table if not exists public.quiz_submission_responses (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.quiz_submissions(id) on delete cascade,
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  question_text text not null default '',
  question_type public.question_type not null default 'single',
  selected_index integer,
  selected_indices jsonb not null default '[]'::jsonb,
  answer_text text,
  is_correct boolean,
  correct_index integer,
  correct_indices jsonb not null default '[]'::jsonb,
  choices jsonb not null default '[]'::jsonb,
  unique (submission_id, question_id)
);

create table if not exists public.student_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  started_at timestamptz,
  updated_at timestamptz not null default now(),
  completed_lessons integer not null default 0 check (completed_lessons >= 0),
  total_lessons integer not null default 0 check (total_lessons >= 0),
  last_lesson_id text,
  last_quiz_id text,
  percent_complete numeric not null default 0 check (percent_complete between 0 and 100),
  unique (student_id, course_id)
);

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  teacher_name text not null default '',
  message text not null,
  read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.course_questions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  student_name text not null default '',
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.course_question_replies (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.course_questions(id) on delete cascade unique,
  message text not null,
  visibility public.reply_visibility not null default 'public',
  teacher_name text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null default '',
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.announcement_comments (
  id uuid primary key default gen_random_uuid(),
  announcement_id uuid not null references public.announcements(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null default '',
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  excerpt text not null default '',
  image text,
  href text,
  tag text,
  date date not null default current_date,
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles(role);
create index if not exists courses_teacher_idx on public.courses(teacher_id);
create index if not exists courses_stage_subject_idx on public.courses(stage, subject);
create index if not exists course_teachers_teacher_idx on public.course_teachers(teacher_id);
create index if not exists enrollments_student_idx on public.enrollments(student_id);
create index if not exists enrollments_course_idx on public.enrollments(course_id);
create index if not exists modules_course_order_idx on public.modules(course_id, sort_order);
create index if not exists lessons_module_order_idx on public.lessons(module_id, sort_order);
create index if not exists quizzes_course_idx on public.quizzes(course_id);
create index if not exists quiz_questions_quiz_order_idx on public.quiz_questions(quiz_id, sort_order);
create index if not exists submissions_student_quiz_idx on public.quiz_submissions(student_id, quiz_id);
create index if not exists progress_student_course_idx on public.student_progress(student_id, course_id);
create index if not exists feedback_student_course_idx on public.feedback(student_id, course_id);
create index if not exists questions_student_course_idx on public.course_questions(student_id, course_id);
create index if not exists announcements_course_idx on public.announcements(course_id);
create index if not exists comments_announcement_idx on public.announcement_comments(announcement_id);
create index if not exists news_date_idx on public.news(date desc);

create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin foreach t in array array['profiles','courses','modules','lessons','quizzes','quiz_questions','student_progress','news'] loop execute format('drop trigger if exists set_updated_at on public.%I', t); execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t); end loop; end $$;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, role)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'name', ''), split_part(coalesce(new.email, ''), '@', 1), ''),
    case when new.raw_user_meta_data->>'role' = 'teacher' then 'teacher'::public.app_role else 'student'::public.app_role end)
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.protect_profile_privileges() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_superuser() and (new.role is distinct from old.role or new.can_manage_students is distinct from old.can_manage_students) then
    raise exception 'profile privilege fields may only be changed by a superuser';
  end if;
  return new;
end; $$;
drop trigger if exists protect_profile_privileges on public.profiles;
create trigger protect_profile_privileges before update on public.profiles for each row execute function public.protect_profile_privileges();

create or replace function public.current_profile_role() returns public.app_role language sql stable security definer set search_path = public as $$ select role from public.profiles where id = auth.uid() $$;
create or replace function public.is_superuser() returns boolean language sql stable security definer set search_path = public as $$ select coalesce(public.current_profile_role() = 'superuser', false) $$;
create or replace function public.is_teacher() returns boolean language sql stable security definer set search_path = public as $$ select coalesce(public.current_profile_role() in ('teacher','superuser'), false) $$;
create or replace function public.is_course_teacher(course uuid) returns boolean language sql stable security definer set search_path = public as $$ select public.is_superuser() or exists (select 1 from public.courses c where c.id = course and c.teacher_id = auth.uid()) or exists (select 1 from public.course_teachers ct where ct.course_id = course and ct.teacher_id = auth.uid()) $$;
create or replace function public.is_enrolled(course uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.enrollments e where e.course_id = course and e.student_id = auth.uid()) $$;
create or replace function public.can_access_course(course uuid) returns boolean language sql stable security definer set search_path = public as $$ select public.is_superuser() or public.is_course_teacher(course) or public.is_enrolled(course) $$;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.course_teachers enable row level security;
alter table public.enrollments enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_submissions enable row level security;
alter table public.quiz_submission_responses enable row level security;
alter table public.student_progress enable row level security;
alter table public.feedback enable row level security;
alter table public.course_questions enable row level security;
alter table public.course_question_replies enable row level security;
alter table public.announcements enable row level security;
alter table public.announcement_comments enable row level security;
alter table public.news enable row level security;

do $$ declare t text; begin foreach t in array array['profiles','courses','course_teachers','enrollments','modules','lessons','quizzes','quiz_questions','quiz_submissions','quiz_submission_responses','student_progress','feedback','course_questions','course_question_replies','announcements','announcement_comments','news'] loop execute format('drop policy if exists authenticated_select on public.%I', t); execute format('drop policy if exists authenticated_insert on public.%I', t); execute format('drop policy if exists authenticated_update on public.%I', t); execute format('drop policy if exists authenticated_delete on public.%I', t); end loop; end $$;

create policy authenticated_select on public.profiles for select to authenticated using (id = auth.uid() or public.is_superuser());
create policy authenticated_update on public.profiles for update to authenticated using (id = auth.uid() or public.is_superuser()) with check (id = auth.uid() or public.is_superuser());
create policy authenticated_select on public.courses for select to authenticated using (public.can_access_course(id));
create policy authenticated_insert on public.courses for insert to authenticated with check (public.is_superuser() or (public.current_profile_role() = 'teacher' and teacher_id = auth.uid()));
create policy authenticated_update on public.courses for update to authenticated using (public.is_superuser() or public.is_course_teacher(id)) with check (public.is_superuser() or public.is_course_teacher(id));
create policy authenticated_delete on public.courses for delete to authenticated using (public.is_superuser() or public.is_course_teacher(id));

create policy authenticated_select on public.course_teachers for select to authenticated using (public.is_superuser() or teacher_id = auth.uid() or public.is_course_teacher(course_id));
create policy authenticated_insert on public.course_teachers for insert to authenticated with check (public.is_superuser() or public.is_course_teacher(course_id));
create policy authenticated_delete on public.course_teachers for delete to authenticated using (public.is_superuser() or public.is_course_teacher(course_id));
create policy authenticated_select on public.enrollments for select to authenticated using (public.is_superuser() or student_id = auth.uid() or public.is_course_teacher(course_id));
create policy authenticated_insert on public.enrollments for insert to authenticated with check (public.is_superuser() or public.is_course_teacher(course_id));
create policy authenticated_delete on public.enrollments for delete to authenticated using (public.is_superuser() or public.is_course_teacher(course_id));

create policy authenticated_select on public.modules for select to authenticated using (public.can_access_course(course_id));
create policy authenticated_insert on public.modules for insert to authenticated with check (public.is_course_teacher(course_id));
create policy authenticated_update on public.modules for update to authenticated using (public.is_course_teacher(course_id)) with check (public.is_course_teacher(course_id));
create policy authenticated_delete on public.modules for delete to authenticated using (public.is_course_teacher(course_id));
create policy authenticated_select on public.lessons for select to authenticated using (exists (select 1 from public.modules m where m.id = module_id and public.can_access_course(m.course_id)));
create policy authenticated_insert on public.lessons for insert to authenticated with check (exists (select 1 from public.modules m where m.id = module_id and public.is_course_teacher(m.course_id)));
create policy authenticated_update on public.lessons for update to authenticated using (exists (select 1 from public.modules m where m.id = module_id and public.is_course_teacher(m.course_id))) with check (exists (select 1 from public.modules m where m.id = module_id and public.is_course_teacher(m.course_id)));
create policy authenticated_delete on public.lessons for delete to authenticated using (exists (select 1 from public.modules m where m.id = module_id and public.is_course_teacher(m.course_id)));

create policy authenticated_select on public.quizzes for select to authenticated using (public.can_access_course(course_id));
create policy authenticated_insert on public.quizzes for insert to authenticated with check (public.is_course_teacher(course_id));
create policy authenticated_update on public.quizzes for update to authenticated using (public.is_course_teacher(course_id)) with check (public.is_course_teacher(course_id));
create policy authenticated_delete on public.quizzes for delete to authenticated using (public.is_course_teacher(course_id));
create policy authenticated_select on public.quiz_questions for select to authenticated using (exists (select 1 from public.quizzes q where q.id = quiz_id and public.can_access_course(q.course_id)));
create policy authenticated_insert on public.quiz_questions for insert to authenticated with check (exists (select 1 from public.quizzes q where q.id = quiz_id and public.is_course_teacher(q.course_id)));
create policy authenticated_update on public.quiz_questions for update to authenticated using (exists (select 1 from public.quizzes q where q.id = quiz_id and public.is_course_teacher(q.course_id))) with check (exists (select 1 from public.quizzes q where q.id = quiz_id and public.is_course_teacher(q.course_id)));
create policy authenticated_delete on public.quiz_questions for delete to authenticated using (exists (select 1 from public.quizzes q where q.id = quiz_id and public.is_course_teacher(q.course_id)));

create policy authenticated_select on public.quiz_submissions for select to authenticated using (student_id = auth.uid() or public.is_course_teacher(course_id));
create policy authenticated_insert on public.quiz_submissions for insert to authenticated with check (student_id = auth.uid() and public.is_enrolled(course_id));
create policy authenticated_update on public.quiz_submissions for update to authenticated using (student_id = auth.uid() or public.is_course_teacher(course_id)) with check (student_id = auth.uid() or public.is_course_teacher(course_id));
create policy authenticated_select on public.quiz_submission_responses for select to authenticated using (exists (select 1 from public.quiz_submissions s where s.id = submission_id and (s.student_id = auth.uid() or public.is_course_teacher(s.course_id))));
create policy authenticated_insert on public.quiz_submission_responses for insert to authenticated with check (exists (select 1 from public.quiz_submissions s where s.id = submission_id and s.student_id = auth.uid()));
create policy authenticated_update on public.quiz_submission_responses for update to authenticated using (exists (select 1 from public.quiz_submissions s where s.id = submission_id and s.student_id = auth.uid()));

create policy authenticated_select on public.student_progress for select to authenticated using (student_id = auth.uid() or public.is_course_teacher(course_id));
create policy authenticated_insert on public.student_progress for insert to authenticated with check (student_id = auth.uid() and public.is_enrolled(course_id));
create policy authenticated_update on public.student_progress for update to authenticated using (student_id = auth.uid() or public.is_course_teacher(course_id)) with check (student_id = auth.uid() or public.is_course_teacher(course_id));
create policy authenticated_select on public.feedback for select to authenticated using (student_id = auth.uid() or public.is_course_teacher(course_id));
create policy authenticated_insert on public.feedback for insert to authenticated with check ((student_id = auth.uid() and public.is_enrolled(course_id)) or public.is_course_teacher(course_id));
create policy authenticated_update on public.feedback for update to authenticated using (student_id = auth.uid() or public.is_course_teacher(course_id)) with check (student_id = auth.uid() or public.is_course_teacher(course_id));
create policy authenticated_select on public.course_questions for select to authenticated using (student_id = auth.uid() or public.is_course_teacher(course_id));
create policy authenticated_insert on public.course_questions for insert to authenticated with check (student_id = auth.uid() and public.is_enrolled(course_id));
create policy authenticated_update on public.course_questions for update to authenticated using (student_id = auth.uid() or public.is_course_teacher(course_id)) with check (student_id = auth.uid() or public.is_course_teacher(course_id));
create policy authenticated_select on public.course_question_replies for select to authenticated using (visibility = 'public' or exists (select 1 from public.course_questions q where q.id = question_id and (q.student_id = auth.uid() or public.is_course_teacher(q.course_id))));
create policy authenticated_insert on public.course_question_replies for insert to authenticated with check (exists (select 1 from public.course_questions q where q.id = question_id and public.is_course_teacher(q.course_id)));
create policy authenticated_update on public.course_question_replies for update to authenticated using (exists (select 1 from public.course_questions q where q.id = question_id and public.is_course_teacher(q.course_id)));
create policy authenticated_select on public.announcements for select to authenticated using (public.can_access_course(course_id));
create policy authenticated_insert on public.announcements for insert to authenticated with check (public.is_course_teacher(course_id) and author_id = auth.uid());
create policy authenticated_update on public.announcements for update to authenticated using (public.is_course_teacher(course_id)) with check (public.is_course_teacher(course_id));
create policy authenticated_delete on public.announcements for delete to authenticated using (public.is_course_teacher(course_id));
create policy authenticated_select on public.announcement_comments for select to authenticated using (exists (select 1 from public.announcements a where a.id = announcement_id and public.can_access_course(a.course_id)));
create policy authenticated_insert on public.announcement_comments for insert to authenticated with check (author_id = auth.uid() and exists (select 1 from public.announcements a where a.id = announcement_id and public.can_access_course(a.course_id)));
create policy authenticated_update on public.announcement_comments for update to authenticated using (author_id = auth.uid() or public.is_superuser()) with check (author_id = auth.uid() or public.is_superuser());
create policy authenticated_delete on public.announcement_comments for delete to authenticated using (author_id = auth.uid() or public.is_superuser());
create policy authenticated_select on public.news for select to anon, authenticated using (true);
create policy authenticated_insert on public.news for insert to authenticated with check (public.is_superuser());
create policy authenticated_update on public.news for update to authenticated using (public.is_superuser()) with check (public.is_superuser());
create policy authenticated_delete on public.news for delete to authenticated using (public.is_superuser());

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  expires_at timestamptz,
  submitted_at timestamptz
);

create unique index if not exists quiz_attempts_active_idx
  on public.quiz_attempts(quiz_id, student_id) where submitted_at is null;
create index if not exists quiz_attempts_student_quiz_idx
  on public.quiz_attempts(student_id, quiz_id);

alter table public.quiz_attempts enable row level security;
drop policy if exists quiz_attempts_student_access on public.quiz_attempts;
create policy quiz_attempts_student_access on public.quiz_attempts
  for select to authenticated
  using (student_id = auth.uid() or public.is_course_teacher((select course_id from public.quizzes where id = quiz_id)));

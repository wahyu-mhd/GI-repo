-- Local-only synthetic data. Do not use these credentials outside development.
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@example.test', crypt('DevOnly-ChangeMe-123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"name":"Local Admin"}', now(), now()),
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teacher@example.test', crypt('DevOnly-ChangeMe-123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"name":"Ada Teacher","role":"teacher"}', now(), now()),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'student@example.test', crypt('DevOnly-ChangeMe-123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"name":"Sam Student"}', now(), now())
on conflict (id) do nothing;

insert into public.profiles (id, display_name, role, can_manage_students) values
  ('00000000-0000-0000-0000-000000000001', 'Local Admin', 'superuser', true),
  ('00000000-0000-0000-0000-000000000002', 'Ada Teacher', 'teacher', false),
  ('00000000-0000-0000-0000-000000000003', 'Sam Student', 'student', false)
on conflict (id) do update set display_name = excluded.display_name, role = excluded.role, can_manage_students = excluded.can_manage_students;

insert into public.courses (id, title, description, teacher_id, teacher_name, stage, grade, subject) values
  ('10000000-0000-0000-0000-000000000001', 'Foundations of Mathematics', 'Synthetic local course for development.', '00000000-0000-0000-0000-000000000002', 'Ada Teacher', 'junior', 7, 'math')
on conflict (id) do nothing;
update public.courses set is_published = true where id = '10000000-0000-0000-0000-000000000001';
insert into public.course_teachers (course_id, teacher_id) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002') on conflict do nothing;
insert into public.enrollments (course_id, student_id) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003') on conflict do nothing;

insert into public.modules (id, course_id, title, sort_order) values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Number Sense', 0) on conflict (id) do nothing;
insert into public.lessons (id, module_id, title, content, sort_order) values ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Working with Fractions', 'Synthetic lesson content.', 0) on conflict (id) do nothing;
insert into public.quizzes (id, course_id, title, description) values ('40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Fractions Checkpoint', 'Synthetic quiz for local testing.') on conflict (id) do nothing;
insert into public.quiz_questions (id, quiz_id, question_text, question_type, choices, correct_index, sort_order) values ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 'Which is equivalent to 1/2?', 'single', '["2/4","1/3","3/5"]', 0, 0) on conflict (id) do nothing;
insert into public.student_progress (student_id, course_id, started_at, completed_lessons, total_lessons, last_lesson_id, percent_complete) values ('00000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', now(), 0, 1, '30000000-0000-0000-0000-000000000001', 0) on conflict (student_id, course_id) do nothing;
insert into public.announcements (id, course_id, author_id, author_name, message) values ('60000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'Ada Teacher', 'Welcome to the local development course.') on conflict (id) do nothing;
insert into public.news (id, title, excerpt, tag, content) values ('70000000-0000-0000-0000-000000000001', 'Local development environment', 'Synthetic news item.', 'Development', 'This record exists only in the local seed.') on conflict (id) do nothing;

-- =====================================================================================
-- CalNet · 0009 · Flexibility exercises (FR-49)
-- Run in Supabase → SQL Editor after 0005. Safe to re-run.
-- Lets the exercise library hold stretching and mobility work, and adds three to start.
-- =====================================================================================

alter table public.catalog_exercises drop constraint if exists catalog_exercises_muscle_group_check;
alter table public.catalog_exercises add constraint catalog_exercises_muscle_group_check
  check (muscle_group in ('chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio', 'flexibility'));

insert into public.catalog_exercises (slug, name, muscle_group, equipment, measure, level, met_value, instructions, is_published)
values
  ('hamstring-stretch', 'Seated hamstring stretch', 'flexibility', 'none', 'time', 'beginner', 2.3,
    array['Sit with one leg straight and the other bent.', 'Reach towards the toes of the straight leg.', 'Hold without bouncing, then switch legs.'], true),
  ('cat-cow', 'Cat-cow', 'flexibility', 'none', 'time', 'beginner', 2.3,
    array['Start on hands and knees.', 'Round your back up, then let it dip slowly.', 'Move with your breath.'], true),
  ('hip-flexor-stretch', 'Kneeling hip flexor stretch', 'flexibility', 'none', 'time', 'beginner', 2.3,
    array['Kneel on one knee, the other foot in front.', 'Push your hips gently forward.', 'Hold, then switch sides.'], true)
on conflict (slug) do nothing;

notify pgrst, 'reload schema';

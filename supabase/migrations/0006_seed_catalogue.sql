-- =====================================================================================
-- CalNet · 0006 · Starter food and exercise catalogue
-- Run in Supabase → SQL Editor after 0005. Safe to re-run: rows that already exist (same
-- slug) are left exactly as your admins edited them.
-- Values match the app's built-in starter data (per 100 g for foods).
-- Generated from apps/mobile/src/features/{nutrition,fitness}/data.
-- =====================================================================================

insert into public.catalog_foods
  (slug, name, alternate_name, category, calories_100g, protein_100g, carbs_100g, fat_100g, servings)
values
  ('roti', 'Roti', 'Chapati, whole wheat', 'breads', 300, 9, 52, 6, '[{"label":"1 medium roti","grams":40},{"label":"100 g","grams":100}]'::jsonb),
  ('paratha', 'Plain paratha', null, 'breads', 330, 7, 45, 14, '[{"label":"1 paratha","grams":80},{"label":"100 g","grams":100}]'::jsonb),
  ('naan', 'Naan', 'Tandoori', 'breads', 290, 9, 50, 6, '[{"label":"1 naan","grams":90},{"label":"100 g","grams":100}]'::jsonb),
  ('puri', 'Puri', null, 'breads', 380, 7, 45, 19, '[{"label":"1 puri","grams":25},{"label":"100 g","grams":100}]'::jsonb),
  ('boiled-rice', 'Boiled rice', 'Basmati', 'rice', 130, 2.7, 28, 0.3, '[{"label":"1 cup","grams":160},{"label":"1 plate","grams":250},{"label":"100 g","grams":100}]'::jsonb),
  ('chicken-biryani', 'Chicken biryani', null, 'rice', 190, 9, 23, 7, '[{"label":"1 plate","grams":300},{"label":"1 cup","grams":180},{"label":"100 g","grams":100}]'::jsonb),
  ('vegetable-pulao', 'Vegetable pulao', null, 'rice', 165, 3.5, 26, 5.5, '[{"label":"1 plate","grams":250},{"label":"100 g","grams":100}]'::jsonb),
  ('chicken-karahi', 'Chicken karahi', null, 'curries', 180, 16, 4, 11, '[{"label":"1 plate","grams":250},{"label":"1 bowl","grams":200},{"label":"100 g","grams":100}]'::jsonb),
  ('chicken-korma', 'Chicken korma', null, 'curries', 200, 14, 6, 13.5, '[{"label":"1 bowl","grams":200},{"label":"100 g","grams":100}]'::jsonb),
  ('beef-nihari', 'Beef nihari', null, 'curries', 170, 13, 5, 11, '[{"label":"1 bowl","grams":250},{"label":"100 g","grams":100}]'::jsonb),
  ('aloo-gosht', 'Aloo gosht', null, 'curries', 140, 10, 7, 8, '[{"label":"1 bowl","grams":250},{"label":"100 g","grams":100}]'::jsonb),
  ('palak-paneer', 'Palak paneer', null, 'curries', 150, 7, 6, 11, '[{"label":"1 bowl","grams":200},{"label":"100 g","grams":100}]'::jsonb),
  ('daal-chana', 'Daal chana', null, 'lentils', 140, 7, 18, 4.5, '[{"label":"1 bowl","grams":200},{"label":"100 g","grams":100}]'::jsonb),
  ('daal-masoor', 'Daal masoor', 'Red lentils', 'lentils', 115, 7, 16, 2.8, '[{"label":"1 bowl","grams":200},{"label":"100 g","grams":100}]'::jsonb),
  ('chana-masala', 'Cholay', 'Chickpea curry', 'lentils', 160, 7, 22, 5, '[{"label":"1 bowl","grams":200},{"label":"100 g","grams":100}]'::jsonb),
  ('chicken-tikka', 'Chicken tikka', null, 'grills', 165, 25, 3, 6, '[{"label":"1 leg piece","grams":150},{"label":"1 breast piece","grams":180},{"label":"100 g","grams":100}]'::jsonb),
  ('seekh-kabab', 'Seekh kabab', null, 'grills', 250, 18, 4, 18, '[{"label":"1 kabab","grams":50},{"label":"100 g","grams":100}]'::jsonb),
  ('chapli-kabab', 'Chapli kabab', null, 'grills', 280, 17, 8, 20, '[{"label":"1 kabab","grams":100},{"label":"100 g","grams":100}]'::jsonb),
  ('boiled-egg', 'Boiled egg', 'Anda', 'breakfast', 155, 13, 1.1, 11, '[{"label":"1 egg","grams":50},{"label":"100 g","grams":100}]'::jsonb),
  ('omelette', 'Desi omelette', null, 'breakfast', 190, 11, 2, 15, '[{"label":"2-egg omelette","grams":120},{"label":"100 g","grams":100}]'::jsonb),
  ('halwa', 'Suji halwa', null, 'breakfast', 380, 4, 50, 18, '[{"label":"1 bowl","grams":100},{"label":"100 g","grams":100}]'::jsonb),
  ('samosa', 'Aloo samosa', null, 'snacks', 260, 5, 30, 13.5, '[{"label":"1 samosa","grams":70},{"label":"100 g","grams":100}]'::jsonb),
  ('pakora', 'Pakoras', null, 'snacks', 300, 7, 28, 18, '[{"label":"1 plate (6 pieces)","grams":120},{"label":"100 g","grams":100}]'::jsonb),
  ('fruit-chaat', 'Fruit chaat', null, 'snacks', 70, 0.8, 17, 0.3, '[{"label":"1 bowl","grams":200},{"label":"100 g","grams":100}]'::jsonb),
  ('banana', 'Banana', 'Kela', 'fruits', 89, 1.1, 23, 0.3, '[{"label":"1 medium","grams":118},{"label":"100 g","grams":100}]'::jsonb),
  ('mango', 'Mango', 'Aam', 'fruits', 60, 0.8, 15, 0.4, '[{"label":"1 cup sliced","grams":165},{"label":"1 whole","grams":300},{"label":"100 g","grams":100}]'::jsonb),
  ('apple', 'Apple', 'Saib', 'fruits', 52, 0.3, 14, 0.2, '[{"label":"1 medium","grams":180},{"label":"100 g","grams":100}]'::jsonb),
  ('dahi', 'Plain yogurt', 'Dahi', 'dairy', 61, 3.5, 4.7, 3.3, '[{"label":"1 cup","grams":245},{"label":"1 small bowl","grams":120},{"label":"100 g","grams":100}]'::jsonb),
  ('whole-milk', 'Whole milk', 'Doodh', 'dairy', 61, 3.2, 4.8, 3.3, '[{"label":"1 glass","grams":250},{"label":"100 g","grams":100}]'::jsonb),
  ('chai', 'Doodh patti chai', 'With sugar', 'drinks', 60, 2, 8, 2.2, '[{"label":"1 cup","grams":200},{"label":"100 g","grams":100}]'::jsonb),
  ('sweet-lassi', 'Sweet lassi', null, 'drinks', 90, 3, 14, 2.5, '[{"label":"1 glass","grams":300},{"label":"100 g","grams":100}]'::jsonb),
  ('gulab-jamun', 'Gulab jamun', null, 'desserts', 330, 5, 50, 13, '[{"label":"1 piece","grams":40},{"label":"100 g","grams":100}]'::jsonb),
  ('kheer', 'Kheer', 'Rice pudding', 'desserts', 140, 4, 22, 4, '[{"label":"1 bowl","grams":150},{"label":"100 g","grams":100}]'::jsonb)
on conflict (slug) do nothing;

update public.catalog_foods set is_published = true
where created_by is null and not is_published
  and slug in ('roti', 'paratha', 'naan', 'puri', 'boiled-rice', 'chicken-biryani', 'vegetable-pulao', 'chicken-karahi', 'chicken-korma', 'beef-nihari', 'aloo-gosht', 'palak-paneer', 'daal-chana', 'daal-masoor', 'chana-masala', 'chicken-tikka', 'seekh-kabab', 'chapli-kabab', 'boiled-egg', 'omelette', 'halwa', 'samosa', 'pakora', 'fruit-chaat', 'banana', 'mango', 'apple', 'dahi', 'whole-milk', 'chai', 'sweet-lassi', 'gulab-jamun', 'kheer');

insert into public.catalog_exercises
  (slug, name, muscle_group, equipment, measure, level, met_value, instructions)
values
  ('push-up', 'Push-up', 'chest', 'none', 'reps', 'beginner', 3.8, array['Hands slightly wider than shoulders, body in one straight line.', 'Lower until your chest is just above the floor.', 'Push back up without letting your hips sag.']::text[]),
  ('dumbbell-bench-press', 'Dumbbell bench press', 'chest', 'dumbbells', 'reps', 'intermediate', 5, array['Lie on a bench with a dumbbell in each hand above your chest.', 'Lower the weights to the sides of your chest, elbows at about 45°.', 'Press up until your arms are straight.']::text[]),
  ('bent-over-row', 'Bent-over dumbbell row', 'back', 'dumbbells', 'reps', 'beginner', 5, array['Hinge at the hips with a flat back, weights hanging under your shoulders.', 'Pull the dumbbells to your lower ribs, squeezing your shoulder blades.', 'Lower slowly.']::text[]),
  ('lat-pulldown', 'Lat pulldown', 'back', 'machine', 'reps', 'beginner', 5, array['Grip the bar wider than your shoulders.', 'Pull it to your upper chest.', 'Return with control.']::text[]),
  ('superman', 'Superman hold', 'back', 'none', 'time', 'beginner', 3, array['Lie face down, arms overhead.', 'Lift arms, chest and legs off the floor.', 'Hold, breathing steadily.']::text[]),
  ('bodyweight-squat', 'Bodyweight squat', 'legs', 'none', 'reps', 'beginner', 5, array['Feet shoulder-width apart, toes slightly out.', 'Sit back and down until thighs are parallel to the floor.', 'Drive through your heels to stand.']::text[]),
  ('goblet-squat', 'Goblet squat', 'legs', 'dumbbells', 'reps', 'intermediate', 6, array['Hold one dumbbell at your chest.', 'Squat down keeping your chest up.', 'Stand back up.']::text[]),
  ('walking-lunge', 'Walking lunge', 'legs', 'none', 'reps', 'beginner', 4, array['Step forward and lower your back knee towards the floor.', 'Push off and step through with the other leg.']::text[]),
  ('glute-bridge', 'Glute bridge', 'legs', 'none', 'reps', 'beginner', 3.5, array['Lie on your back, knees bent.', 'Lift your hips until knees, hips and shoulders line up.', 'Lower slowly.']::text[]),
  ('shoulder-press', 'Dumbbell shoulder press', 'shoulders', 'dumbbells', 'reps', 'beginner', 5, array['Hold dumbbells at shoulder height.', 'Press overhead until arms are straight.', 'Lower to shoulders.']::text[]),
  ('lateral-raise', 'Lateral raise', 'shoulders', 'dumbbells', 'reps', 'beginner', 4, array['Arms by your sides, slight bend in the elbows.', 'Raise to shoulder height.', 'Lower slowly.']::text[]),
  ('bicep-curl', 'Bicep curl', 'arms', 'dumbbells', 'reps', 'beginner', 4, array['Elbows close to your sides.', 'Curl the weights to your shoulders.', 'Lower all the way down.']::text[]),
  ('tricep-dip', 'Chair dip', 'arms', 'none', 'reps', 'beginner', 4, array['Hands on the edge of a sturdy chair behind you.', 'Bend your elbows to lower.', 'Press back up.']::text[]),
  ('plank', 'Plank', 'core', 'none', 'time', 'beginner', 3.8, array['Forearms under shoulders, body straight.', 'Brace your stomach and squeeze your glutes.', 'Hold without letting hips drop.']::text[]),
  ('bicycle-crunch', 'Bicycle crunch', 'core', 'none', 'reps', 'beginner', 3.8, array['Lie on your back, hands by your head.', 'Bring opposite elbow to opposite knee.', 'Alternate sides with control.']::text[]),
  ('brisk-walk', 'Brisk walk', 'cardio', 'none', 'time', 'beginner', 4.3, array['Walk at a pace where you can talk but not sing.', 'Swing your arms and keep a steady rhythm.']::text[]),
  ('jumping-jacks', 'Jumping jacks', 'cardio', 'none', 'time', 'beginner', 8, array['Jump your feet out while raising your arms overhead.', 'Jump back in. Keep a steady pace.']::text[]),
  ('skipping', 'Skipping rope', 'cardio', 'none', 'time', 'intermediate', 11, array['Small jumps on the balls of your feet.', 'Turn the rope with your wrists, not your arms.']::text[])
on conflict (slug) do nothing;

update public.catalog_exercises set is_published = true
where created_by is null and not is_published
  and slug in ('push-up', 'dumbbell-bench-press', 'bent-over-row', 'lat-pulldown', 'superman', 'bodyweight-squat', 'goblet-squat', 'walking-lunge', 'glute-bridge', 'shoulder-press', 'lateral-raise', 'bicep-curl', 'tricep-dip', 'plank', 'bicycle-crunch', 'brisk-walk', 'jumping-jacks', 'skipping');

select
  (select count(*) from public.catalog_foods) as foods,
  (select count(*) from public.catalog_exercises) as exercises;

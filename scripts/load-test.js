import http from 'k6/http';
import { check, sleep } from 'k6';

const SUPABASE_URL = __ENV.SUPABASE_URL || 'https://yxysockhuzimcjqnwzlh.supabase.co';
const SUPABASE_ANON_KEY = __ENV.SUPABASE_ANON_KEY;

if (!SUPABASE_ANON_KEY) {
  throw new Error('SUPABASE_ANON_KEY env var is required');
}

export const options = {
  stages: [
    { duration: '20s', target: 10 },
    { duration: '30s', target: 25 },
    { duration: '30s', target: 50 },
    { duration: '20s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<800'],
  },
};

const headers = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  Accept: 'application/json',
};

export default function () {
  const foodsRes = http.get(
    `${SUPABASE_URL}/rest/v1/catalog_foods?select=id,slug,name,category,calories_100g&is_published=eq.true&limit=50`,
    { headers },
  );
  check(foodsRes, {
    'catalog_foods 200': (r) => r.status === 200,
    'catalog_foods non-empty': (r) => r.body && r.body.length > 2,
  });

  const exRes = http.get(
    `${SUPABASE_URL}/rest/v1/catalog_exercises?select=id,slug,name,muscle_group,equipment&is_published=eq.true&limit=50`,
    { headers },
  );
  check(exRes, {
    'catalog_exercises 200': (r) => r.status === 200,
    'catalog_exercises non-empty': (r) => r.body && r.body.length > 2,
  });

  const relRes = http.get(
    `${SUPABASE_URL}/rest/v1/app_releases?select=id,version,is_published&is_published=eq.true&limit=5`,
    { headers },
  );
  check(relRes, {
    'app_releases 200': (r) => r.status === 200,
  });

  sleep(1);
}
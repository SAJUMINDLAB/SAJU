import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// 클라이언트 사이드 용 Supabase 인스턴스 (접근 권한 제한됨)
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// 서버 사이드 용 Supabase 인스턴스 (Service Role Key 필요)
// 보안을 위해 오직 서버(API Routes, Server Actions 등)에서만 사용해야 합니다.
export const getServiceSupabase = () => {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not defined in environment variables.');
  }
  return createClient(supabaseUrl, serviceRoleKey);
};

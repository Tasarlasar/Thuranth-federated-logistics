import { createClient } from '@supabase/supabase-js';
import { Database } from './types';

// Supabase configuration
const SUPABASE_URL = 'https://rrhyprstuvudbwwxzfxx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJyaHlwcnN0dXZ1ZGJ3d3h6Znh4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAyMTUxOTksImV4cCI6MjA4NTc5MTE5OX0.U3o9XTXT1U3ALfKClj33sQh8EgocFLVbYBFEAPb61iQ';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJyaHlwcnN0dXZ1ZGJ3d3h6Znh4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDIxNTE5OSwiZXhwIjoyMDg1NzkxMTk5fQ.TucIS5Qd5SIw8OACGeoclf3xdm2yCx7_8J8VL9fKL5A';

// Client for frontend applications (with RLS)
export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  },
  realtime: {
    params: {
      eventsPerSecond: 10
    }
  }
});

// Admin client for backend services (bypasses RLS)
export const supabaseAdmin = createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Connection test function
export async function testConnection(): Promise<boolean> {
  try {
    const { data, error } = await supabase.from('dispatchers').select('count').limit(1);
    return !error;
  } catch (error) {
    console.error('Supabase connection test failed:', error);
    return false;
  }
}
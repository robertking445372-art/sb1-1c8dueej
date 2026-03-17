import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface PDF {
  id: string;
  user_id: string;
  title: string;
  file_path: string;
  file_size: number;
  page_count: number;
  created_at: string;
  updated_at: string;
}

export interface Annotation {
  id: string;
  pdf_id: string;
  user_id: string;
  page_number: number;
  type: 'highlight' | 'text' | 'drawing';
  content: {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    text?: string;
    color?: string;
    path?: string;
  };
  created_at: string;
  updated_at: string;
}

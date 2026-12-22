import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpmnqigsklsojplbehwn.supabase.co';
const supabaseAnonKey = 'sb_publishable_uImPQZX-_WoEzSYgzlIbGg_TwoEmBsi';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
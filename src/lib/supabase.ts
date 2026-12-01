import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://wazfbbwdfqqvuiowaosz.supabase.co';
const supabaseAnonKey = 'sb_publishable_-o6RKsnVot7fYCU9nftW5g_V8vdwwsM';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
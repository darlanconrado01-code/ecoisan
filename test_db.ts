import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

async function run() {
    console.log('URL:', process.env.SUPABASE_URL);
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
    console.log('KEY Length:', key.length);

    const supabase = createClient(process.env.SUPABASE_URL || '', key);
    const { data, error } = await supabase.from('leads').select('id').limit(1);

    if (error) {
        console.error('Erro na query:', error);
    } else {
        console.log('Sucesso! Leads encontrados:', data.length);
    }
}

run();

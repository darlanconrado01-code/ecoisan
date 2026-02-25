import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

async function checkAll() {
    const url = process.env.SUPABASE_URL || '';
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
    const supabase = createClient(url, key);

    const tables = ['leads', 'field_definitions', 'campaigns', 'system_settings'];

    for (const t of tables) {
        const { data, error } = await supabase.from(t).select('*').limit(1);
        if (error) {
            console.log(`ERR_${t}: ${error.message}`);
        } else {
            const cols = data && data.length > 0 ? Object.keys(data[0]).join(',') : 'EMPTY';
            console.log(`OK_${t}: ${cols}`);
        }
    }
}

checkAll();

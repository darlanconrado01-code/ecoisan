import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function run() {
    const { data: fields, error: fieldError } = await supabase.from('field_definitions').select('*');
    if (fieldError) {
        console.error('Error fetching fields:', fieldError);
        return;
    }
    console.log('Current Field Keys:', fields.map(f => f.key));

    const { data: leads, error: leadError } = await supabase.from('leads').select('*').limit(1);
    if (leadError) {
        console.error('Error fetching leads:', leadError);
        return;
    }
    console.log('Sample Lead Data:');
    console.log(JSON.stringify(leads, null, 2));
}

run();

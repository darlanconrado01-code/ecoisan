import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

async function check() {
    const url = process.env.SUPABASE_URL || '';
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
    console.log('Testando conexão com:', url);

    const supabase = createClient(url, key);

    // Teste de autenticação/acesso
    const { data: leads, error: leadsError } = await supabase.from('leads').select('*').limit(1);

    if (leadsError) {
        console.log('❌ Erro ao acessar leads:', leadsError.message);
    } else {
        console.log('✅ Acesso aos leads OK!');
        if (leads && leads.length > 0) {
            console.log('Colunas encontradas:', Object.keys(leads[0]));
        } else {
            console.log('A tabela leads está vazia.');
        }
    }

    const { data: set, error: setError } = await supabase.from('system_settings').select('*').limit(1);
    if (setError) {
        console.log('❌ Erro ao acessar settings:', setError.message);
    } else {
        console.log('✅ Acesso aos settings OK!');
    }
}

check();

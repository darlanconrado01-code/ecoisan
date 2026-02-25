import pg from 'pg';
import 'dotenv/config';

async function bruteForce() {
    const users = ['supabase', 'postgres', 'supabase.supabase', 'postgres.supabase', 'supabase.default', 'postgres.default'];
    const dbs = ['supabase', 'postgres'];

    for (const user of users) {
        for (const db of dbs) {
            console.log(`Trying User: ${user}, DB: ${db}...`);
            const client = new pg.Client({
                host: 'supabaseisan.ecossistemad3.com.br',
                port: 5432,
                user: user,
                password: 'Is@n2026',
                database: db,
                ssl: false
            });

            try {
                await client.connect();
                console.log(`✅ SUCCESS! User: ${user}, DB: ${db}`);
                await client.end();
                return;
            } catch (e: any) {
                console.log(`❌ Fail: ${e.message}`);
            }
        }
    }
}

bruteForce();

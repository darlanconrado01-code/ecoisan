import pg from 'pg';
import 'dotenv/config';

async function testPort6543() {
    console.log('Testing Port 6543 (Direct Connection)...');
    const client = new pg.Pool({
        user: 'postgres',
        host: 'supabaseisan.ecossistemad3.com.br',
        database: 'postgres',
        password: 'Is@n2026',
        port: 6543,
    });
    try {
        const res = await client.query('SELECT NOW()');
        console.log('✅ Port 6543 SUCCESS:', res.rows[0]);
    } catch (err: any) {
        console.log('❌ Port 6543 Failed:', err.message);
    } finally {
        await client.end();
    }
}
testPort6543();

import pg from 'pg';
import 'dotenv/config';

async function testProjectRef() {
    const host = 'supabaseisan.ecossistemad3.com.br';
    const ref = host.split('.')[0]; // supabaseisan
    console.log(`Testing Ref: ${ref}`);
    const user = `postgres.${ref}`;
    console.log(`User: ${user}`);

    const client = new pg.Pool({
        user: user,
        host: host,
        database: 'postgres',
        password: 'Is@n2026',
        port: 5432,
    });
    try {
        const res = await client.query('SELECT NOW()');
        console.log('✅ SUCCESS!', res.rows[0]);
    } catch (err: any) {
        console.log('❌ Failed:', err.message);
    } finally {
        await client.end();
    }
}
testProjectRef();

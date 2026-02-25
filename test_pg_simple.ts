import pg from 'pg';
import 'dotenv/config';

async function test() {
    console.log('Testing connection to:', process.env.PG_CONNECTION_STRING?.replace(/:[^:@]+@/, ':****@'));
    const client = new pg.Pool({
        user: 'postgres',
        host: 'localhost',
        database: 'postgres',
        password: 'Is@n2026',
        port: 5432,
    });
    try {
        const res = await client.query('SELECT NOW()');
        console.log('Success:', res.rows[0]);
    } catch (err) {
        console.error('Failed:', err);
    } finally {
        await client.end();
    }
}
test();

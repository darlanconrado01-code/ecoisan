import pg from 'pg';
import 'dotenv/config';

async function testConnection() {
    const connectionString = process.env.PG_CONNECTION_STRING;
    console.log('Using connection string:', connectionString?.replace(/:[^:@]+@/, ':****@'));

    // Test 1: Direct with connection string
    console.log('\n--- Test 1: Direct ---');
    const client1 = new pg.Client({ connectionString });
    try {
        await client1.connect();
        console.log('✅ Connected with Test 1');
        await client1.end();
    } catch (e: any) {
        console.log('❌ Failed Test 1:', e.message);
    }

    // Test 2: With SSL rejected (common for Supabase)
    console.log('\n--- Test 2: SSL Reject Unauthorized ---');
    const client2 = new pg.Client({
        connectionString,
        ssl: { rejectUnauthorized: false }
    });
    try {
        await client2.connect();
        console.log('✅ Connected with Test 2');
        await client2.end();
    } catch (e: any) {
        console.log('❌ Failed Test 2:', e.message);
    }

    // Test 3: Parsed parameters
    console.log('\n--- Test 3: Parsed Params ---');
    // postgresql://supabase:Is%40n2026@supabaseisan.ecossistemad3.com.br:5432/supabase
    const client3 = new pg.Client({
        user: 'supabase',
        host: 'supabaseisan.ecossistemad3.com.br',
        database: 'supabase',
        password: 'Is@n2026',
        port: 5432,
    });
    try {
        await client3.connect();
        console.log('✅ Connected with Test 3');
        await client3.end();
    } catch (e: any) {
        console.log('❌ Failed Test 3:', e.message);
    }
}

testConnection();

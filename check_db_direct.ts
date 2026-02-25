import pg from 'pg';
import 'dotenv/config';

async function run() {
    const client = new pg.Client({
        connectionString: process.env.PG_CONNECTION_STRING,
    });

    try {
        await client.connect();
        console.log('Conectado ao PostgreSQL!');

        const res = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'leads'
    `);

        console.log('Colunas na tabela leads:');
        res.rows.forEach(row => {
            console.log(`- ${row.column_name} (${row.data_type})`);
        });

        const leadCount = await client.query('SELECT count(*) FROM leads');
        console.log('Total de leads:', leadCount.rows[0].count);

    } catch (err) {
        console.error('Erro de conexão/query:', err);
    } finally {
        await client.end();
    }
}

run();

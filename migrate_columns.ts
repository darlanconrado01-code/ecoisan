import pg from 'pg';
import 'dotenv/config';

async function runMigration() {
    const client = new pg.Client({
        connectionString: process.env.PG_CONNECTION_STRING,
    });

    try {
        await client.connect();
        console.log('Migrando colunas para snake_case...');

        const queries = [
            // Leads
            'ALTER TABLE leads RENAME COLUMN "createdAt" TO created_at;',
            'ALTER TABLE leads RENAME COLUMN "updatedAt" TO updated_at;',
            // Field Definitions
            'ALTER TABLE field_definitions RENAME COLUMN "createdAt" TO created_at;',
            // Campaigns
            'ALTER TABLE campaigns RENAME COLUMN "createdAt" TO created_at;',
            // Campaign Results
            'ALTER TABLE campaign_results RENAME COLUMN "createdAt" TO created_at;',
            // Settings
            'ALTER TABLE system_settings RENAME COLUMN "updatedAt" TO updated_at;'
        ];

        for (const q of queries) {
            try {
                await client.query(q);
                console.log(`✅ Sucesso: ${q}`);
            } catch (e: any) {
                console.log(`⚠️ Ignorado (talvez já migrado): ${q} - ${e.message}`);
            }
        }

        console.log('Migração concluída!');
    } catch (err) {
        console.error('Erro de conexão:', err);
    } finally {
        await client.end();
    }
}

runMigration();

import pg from 'pg';
import 'dotenv/config';
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function migrate() {
    const client = new pg.Client({
        connectionString: process.env.PG_CONNECTION_STRING,
    });

    try {
        await client.connect();
        console.log('Conectado ao PostgreSQL para migração.');

        // 1. Get all field definitions
        const { data: fields, error: fieldError } = await supabase.from('field_definitions').select('*');
        if (fieldError) throw fieldError;

        console.log(`Encontrados ${fields?.length} campos para converter em colunas.`);

        for (const field of fields || []) {
            const columnName = field.key;
            console.log(`Processando campo: ${columnName}`);

            // 2. Add column to leads table if it doesn't exist
            // Using TEXT for simplicity as most custom fields are text/selections
            await client.query(`
                ALTER TABLE leads ADD COLUMN IF NOT EXISTS "${columnName}" TEXT;
            `);
            console.log(`Coluna "${columnName}" garantida na tabela leads.`);
        }

        // 3. Migrate existing data from custom_fields JSONB to new columns
        console.log('Migrando dados existentes do JSONB para colunas...');
        const { data: leads, error: leadsError } = await supabase.from('leads').select('*');
        if (leadsError) throw leadsError;

        for (const lead of leads || []) {
            const customFields = lead.custom_fields || {};
            const updates: string[] = [];
            const values: any[] = [];
            let paramIdx = 1;

            for (const [key, value] of Object.entries(customFields)) {
                updates.push(`"${key}" = $${paramIdx++}`);
                values.push(value);
            }

            if (updates.length > 0) {
                values.push(lead.id);
                await client.query(`
                    UPDATE leads 
                    SET ${updates.join(', ')} 
                    WHERE id = $${paramIdx}
                `, values);
            }
        }

        console.log('Migração concluída com sucesso!');

    } catch (err) {
        console.error('Erro durante a migração:', err);
    } finally {
        await client.end();
    }
}

migrate();

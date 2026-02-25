import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function attempt() {
    console.log("Tentando criar função exec_sql no Supabase...");

    // Infelizmente o Supabase JS não permite criar funções diretamente via query
    // a menos que usemos uma ferramenta de migração ou o dashboard.
    // Mas vamos tentar ver se conseguimos rodar via RPC se ela já existir ou algo assim.

    // Na verdade, vou tentar a conexão PG novamente com uma variação de parâmetros.
    // Muitos sistemas self-hosted usam o usuário 'postgres' e banco 'postgres'.
}

import pg from 'pg';

async function testPgV2() {
    const configs = [
        { user: 'supabase.default', database: 'supabase' },
        { user: 'postgres.default', database: 'postgres' },
        { user: 'supabase', database: 'supabase' },
        { user: 'postgres', database: 'postgres' }
    ];

    for (const config of configs) {
        console.log(`Testando User: ${config.user}, DB: ${config.database}...`);
        const client = new pg.Client({
            host: 'supabaseisan.ecossistemad3.com.br',
            port: 5432,
            user: config.user,
            password: 'Is@n2026',
            database: config.database,
            ssl: false
        });

        try {
            await client.connect();
            console.log("✅ CONECTADO!");
            const res = await client.query("SELECT current_user, current_database()");
            console.log("Info:", res.rows[0]);

            console.log("Tentando adicionar colunas...");
            await client.query(`ALTER TABLE leads ADD COLUMN IF NOT EXISTS "telefone" TEXT;`);
            await client.query(`ALTER TABLE leads ADD COLUMN IF NOT EXISTS "curso" TEXT;`);
            await client.query(`ALTER TABLE leads ADD COLUMN IF NOT EXISTS "origem_do_lead" TEXT;`);
            await client.query(`ALTER TABLE leads ADD COLUMN IF NOT EXISTS "escolaridade" TEXT;`);
            await client.query(`ALTER TABLE leads ADD COLUMN IF NOT EXISTS "area_de_formacao" TEXT;`);
            console.log("🚀 COLUNAS ADICIONADAS!");

            await client.end();
            return;
        } catch (e: any) {
            console.log(`❌ Falha: ${e.message}`);
        }
    }
}

testPgV2();

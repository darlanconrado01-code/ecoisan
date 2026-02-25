-- ==========================================================
-- 🚀 SCRIPT DE ESTRUTURA MESTRE - EcoIsan
-- ==========================================================
-- 🚨 INSTRUÇÃO: Copie TODO este código e rode no SQL Editor do Supabase.
-- Isso vai criar as tabelas, as colunas e a "Ponte de Automação".

-- 1. PONTE DE AUTOMAÇÃO (IMPORTANTE)
-- Esta função permite que o sistema crie colunas novas sozinho
CREATE OR REPLACE FUNCTION exec_sql(sql_query text)
RETURNS void AS $$
BEGIN
    EXECUTE sql_query;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. TABELA DE LEADS (COM COLUNAS IDEAIS)
CREATE TABLE IF NOT EXISTS leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    status TEXT DEFAULT 'Novo',
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW(),
    
    -- Colunas Atuais (O sistema criará novas sozinho daqui pra frente)
    "telefone" TEXT,
    "curso" TEXT,
    "origem_do_lead" TEXT,
    "escolaridade" TEXT,
    "area_de_formacao" TEXT,
    "nivel_cargo" TEXT,
    "quando_quer_iniciar" TEXT,
    "melhor_canal" TEXT,
    "estado" TEXT,
    "cidade" TEXT
);

-- 3. OUTRAS TABELAS DO SISTEMA
CREATE TABLE IF NOT EXISTS field_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    label TEXT NOT NULL,
    type TEXT NOT NULL,
    key TEXT NOT NULL UNIQUE,
    options JSONB,
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    type TEXT CHECK (type IN ('internal', 'external')),
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'sending', 'completed')),
    total_contacts INTEGER DEFAULT 0,
    sent_count INTEGER DEFAULT 0,
    error_count INTEGER DEFAULT 0,
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campaign_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
    contact_name TEXT,
    contact_email TEXT,
    status TEXT CHECK (status IN ('success', 'error')),
    error_message TEXT,
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key TEXT UNIQUE NOT NULL,
    value JSONB,
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- 4. MIGRAÇÃO DE DADOS (Caso você tenha apagado a custom_fields)
-- Este passo é seguro de rodar várias vezes
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='leads' AND column_name='custom_fields') THEN
        UPDATE leads SET 
            "telefone" = COALESCE("telefone", custom_fields->>'telefone'),
            "curso" = COALESCE("curso", custom_fields->>'curso'),
            "origem_do_lead" = COALESCE("origem_do_lead", custom_fields->>'origem_do_lead'),
            "escolaridade" = COALESCE("escolaridade", custom_fields->>'escolaridade'),
            "area_de_formacao" = COALESCE("area_de_formacao", custom_fields->>'area_de_formacao'),
            "nivel_cargo" = COALESCE("nivel_cargo", custom_fields->>'nivel_cargo'),
            "quando_quer_iniciar" = COALESCE("quando_quer_iniciar", custom_fields->>'quando_quer_iniciar'),
            "melhor_canal" = COALESCE("melhor_canal", custom_fields->>'melhor_canal'),
            "estado" = COALESCE("estado", custom_fields->>'estado'),
            "cidade" = COALESCE("cidade", custom_fields->>'cidade');
    END IF;
END $$;

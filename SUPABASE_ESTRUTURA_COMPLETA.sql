-- ==========================================================
-- SCRIPT DE ESTRUTURA COMPLETA - EcoIsan
-- Recomendação: Execute este bloco ÚNICO no SQL Editor
-- Nomes sugeridos para salvar no Supabase: 
-- 1. [ESTRUTURA] Criar Tabelas
-- 2. [MIGRACAO] Colunas dos Leads
-- ==========================================================

-- 1. Criar Tabelas Base (Caso não existam)
CREATE TABLE IF NOT EXISTS field_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    label TEXT NOT NULL,
    type TEXT NOT NULL,
    key TEXT NOT NULL UNIQUE,
    options JSONB,
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    status TEXT DEFAULT 'Novo',
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW(),
    
    -- Aqui estão as suas colunas de campos personalizados
    "telefone" TEXT,
    "curso" TEXT,
    "origem_do_lead" TEXT,
    "escolaridade" TEXT,
    "area_de_formacao" TEXT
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

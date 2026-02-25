-- Tabelas do sistema EcoIsan

-- 1. Definições de Campos Personalizados
CREATE TABLE IF NOT EXISTS field_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    label TEXT NOT NULL,
    type TEXT NOT NULL,
    key TEXT NOT NULL UNIQUE,
    options JSONB,
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Leads
CREATE TABLE IF NOT EXISTS leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    status TEXT DEFAULT 'Novo',
    telefone TEXT,
    curso TEXT,
    origem_do_lead TEXT,
    escolaridade TEXT,
    area_de_formacao TEXT,
    custom_fields JSONB DEFAULT '{}',
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Campanhas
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

-- 4. Resultados das Campanhas
CREATE TABLE IF NOT EXISTS campaign_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
    contact_name TEXT,
    contact_email TEXT,
    status TEXT CHECK (status IN ('success', 'error')),
    error_message TEXT,
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Habilitar RLS (opcional, dependendo da necessidade de segurança direta pelo frontend)
-- ALTER TABLE field_definitions ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE campaign_results ENABLE ROW LEVEL SECURITY;

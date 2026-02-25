-- Tabela de Configurações do Sistema
CREATE TABLE IF NOT EXISTS system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key TEXT NOT NULL UNIQUE,
    value JSONB NOT NULL,
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Inserir valores padrão caso não existam
INSERT INTO system_settings (key, value)
VALUES 
    ('auth_bearer', '""'),
    ('n8n_webhooks', '[]')
ON CONFLICT (key) DO NOTHING;

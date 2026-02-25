-- Execute este SQL no seu editor do Supabase para criar as colunas necessárias e migrar os dados

-- 1. Adicionar as colunas para os campos atuais
ALTER TABLE leads ADD COLUMN IF NOT EXISTS "telefone" TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS "curso" TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS "origem_do_lead" TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS "escolaridade" TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS "area_de_formacao" TEXT;

-- 2. Migrar os dados do campo JSONB 'custom_fields' para as novas colunas
UPDATE leads SET 
  "telefone" = custom_fields->>'telefone',
  "curso" = custom_fields->>'curso',
  "origem_do_lead" = custom_fields->>'origem_do_lead',
  "escolaridade" = custom_fields->>'escolaridade',
  "area_de_formacao" = custom_fields->>'area_de_formacao';

-- 3. (Opcional) Se quiser que futuros campos também sejam criados automaticamente, 
-- o backend já foi atualizado para tentar salvar nessas colunas.

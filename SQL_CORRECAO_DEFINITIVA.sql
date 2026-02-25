-- ==========================================================
-- SCRIPT DE CORREÇÃO DEFINITIVA - EcoIsan
-- EXECUTE ESTE BLOCO NO SQL EDITOR DO SUPABASE
-- ==========================================================

-- 1. Cria as colunas individuais para cada campo (Cópia exata conforme solicitado)
ALTER TABLE leads ADD COLUMN IF NOT EXISTS "telefone" TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS "curso" TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS "origem_do_lead" TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS "escolaridade" TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS "area_de_formacao" TEXT;

-- 2. Transfere os dados que estavam "presos" no JSONB para as colunas individuais
UPDATE leads SET 
  "telefone" = custom_fields->>'telefone',
  "curso" = custom_fields->>'curso',
  "origem_do_lead" = custom_fields->>'origem_do_lead',
  "escolaridade" = custom_fields->>'escolaridade',
  "area_de_formacao" = custom_fields->>'area_de_formacao'
WHERE custom_fields IS NOT NULL;

-- 3. (OPCIONAL) Limpa o campo custom_fields para não gerar confusão visual no dashboard
-- Se quiser manter como backup, comente a linha abaixo colocando -- no início
-- UPDATE leads SET custom_fields = '{}';

-- ==========================================================
-- PRONTO! Agora cada campo aparecerá como uma coluna separada 
-- no seu Dashboard do Supabase.
-- ==========================================================

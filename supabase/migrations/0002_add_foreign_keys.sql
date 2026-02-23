-- ============================================================================
-- 0002_add_foreign_keys.sql
-- Referential Integrity Hardening
-- ============================================================================

-- Garante que um Insight do LLM nunca exista se o Asset original for removido.
ALTER TABLE public.fact_creative_insights 
DROP CONSTRAINT IF EXISTS fk_creative_assets;

ALTER TABLE public.fact_creative_insights 
ADD CONSTRAINT fk_creative_assets 
FOREIGN KEY (ad_id) 
REFERENCES public.fact_creative_assets(ad_id) 
ON DELETE CASCADE;

-- Future: Add FK to fact_ads_performance_daily if we maintain the table in Supabase.

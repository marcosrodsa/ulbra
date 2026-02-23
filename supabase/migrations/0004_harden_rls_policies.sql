-- ============================================================================
-- 0004_harden_rls_policies.sql
-- Security Baseline tightening
-- ============================================================================

-- Remover defaults perigosos
DROP POLICY IF EXISTS "Enable read for authenticated users" ON public.fact_creative_assets;
DROP POLICY IF EXISTS "Enable read for authenticated users" ON public.fact_creative_insights;

-- Read Only Genérico com Tenant (Prepara UI)
CREATE POLICY "Admins can manage creative assets" 
    ON public.fact_creative_assets
    USING (
      EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
      )
    );

CREATE POLICY "Viewers can read creative assets" 
    ON public.fact_creative_assets
    FOR SELECT
    USING (auth.role() = 'authenticated');
    
CREATE POLICY "Admins can manage creative insights" 
    ON public.fact_creative_insights
    USING (
      EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
      )
    );

CREATE POLICY "Viewers can read creative insights" 
    ON public.fact_creative_insights
    FOR SELECT
    USING (auth.role() = 'authenticated');

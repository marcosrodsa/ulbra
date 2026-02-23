-- ============================================================================
-- 0003_materialize_creative_view.sql
-- Performance Optimization
-- ============================================================================
-- DROP da view antiga pesada
DROP VIEW IF EXISTS public.vw_creative_analysis_complete;

-- CRIA a View Materializada Nova
CREATE MATERIALIZED VIEW public.mv_creative_analysis_complete AS
SELECT 
    p.entity_id as ad_id,
    p.entity_name as ad_name,
    p.campaign_id,
    p.campaign_name,
    p.date as data_referencia,
    p.platform,
    
    COALESCE(m.unidade_nome, 'Outros / Não Identificado') as unidade,
    COALESCE(m.curso_nome, 'Geral') as curso,
    
    SUM(p.spend) as investimento,
    SUM(p.impressions) as impressoes,
    SUM(p.clicks) as cliques,
    SUM(p.conversions) as conversoes,
    
    CASE 
        WHEN SUM(p.impressions) > 0 
        THEN ROUND((SUM(p.clicks)::DECIMAL / SUM(p.impressions)) * 100, 2)
        ELSE 0 
    END as ctr,
    
    CASE 
        WHEN SUM(p.conversions) > 0 
        THEN ROUND(SUM(p.spend) / SUM(p.conversions), 2)
        ELSE NULL 
    END as cpl,
    
    CASE 
        WHEN p.entity_name ILIKE '%video%' OR p.entity_name ILIKE '%vídeo%' THEN 'Vídeo'
        WHEN p.entity_name ILIKE '%carrossel%' OR p.entity_name ILIKE '%carousel%' THEN 'Carrossel'
        WHEN p.entity_name ILIKE '%alcance%' THEN 'Alcance'
        ELSE 'Imagem'
    END as creative_type,
    
    a.title,
    a.body,
    a.image_url,
    (a.ad_id IS NOT NULL) as has_assets,
    (i.id IS NOT NULL) as has_insights

FROM public.fact_ads_performance_daily p
LEFT JOIN public.vw_campaign_mapping_readable m 
    ON p.platform = m.platform AND p.campaign_id = m.campaign_id
LEFT JOIN public.fact_creative_assets a
    ON p.entity_id = a.ad_id
LEFT JOIN LATERAL (
    SELECT id FROM public.fact_creative_insights 
    WHERE ad_id = p.entity_id 
    ORDER BY analyzed_at DESC 
    LIMIT 1
) i ON TRUE

WHERE p.platform = 'META'
  AND p.entity_id IS NOT NULL
  AND p.campaign_name NOT ILIKE '%Ultec%'
  AND (m.is_ignored IS NULL OR m.is_ignored = false)

GROUP BY 
    p.entity_id, p.entity_name, p.campaign_id, p.campaign_name, p.date, p.platform, 
    m.unidade_nome, m.curso_nome, a.title, a.body, a.image_url, a.ad_id, i.id;

-- Índices B-Tree Massivos para Performance da View
CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_creative_ad_date 
    ON public.mv_creative_analysis_complete(ad_id, data_referencia);
CREATE INDEX IF NOT EXISTS idx_mv_creative_campaign 
    ON public.mv_creative_analysis_complete(campaign_id);

-- Função de Refresh Autônomo
CREATE OR REPLACE FUNCTION public.refresh_mv_creative_analysis_complete()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_creative_analysis_complete;
END;
$$ LANGUAGE plpgsql;

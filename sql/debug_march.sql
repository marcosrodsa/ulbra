-- Diagnóstico de Março
SELECT 
    business_unit, 
    month, 
    week, 
    date_trunc('week', month::date)::date as inicio_calculado,
    budget_planned 
FROM fact_ads_budget 
WHERE week ILIKE '%mar%' OR month::text ILIKE '%2026-03%'
LIMIT 15;

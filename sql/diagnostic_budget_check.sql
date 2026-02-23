-- 0. CONFIRM SCHEMA (Run this first if unsure)
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'fact_ads_budget';

-- 1. Check RAW Data in fact_ads_budget
SELECT 
    'fact_ads_budget' as source,
    business_unit, -- Confirmado: business_unit
    week as semana_label,
    SUM(budget_planned) as orcamento
FROM fact_ads_budget
WHERE week = '23 fev a 01 mar'
GROUP BY business_unit, week;

-- 2. Check VIEW Data
SELECT 
    'vw_dashboard_semanal_detalhado2' as source,
    unidade,
    semana_label,
    SUM(orcamento_semanal) as orcamento
FROM vw_dashboard_semanal_detalhado2
WHERE semana_label = '23 fev a 01 mar'
GROUP BY unidade, semana_label;

-- 3. Identify Missing Rows
SELECT 
    b.business_unit,
    b.week,
    b.budget_planned
FROM fact_ads_budget b
LEFT JOIN vw_dashboard_semanal_detalhado2 v 
    ON b.business_unit = v.unidade AND b.week = v.semana_label
WHERE b.week = '23 fev a 01 mar'
  AND v.unidade IS NULL;

-- 4. Check if missing rows have no spend
SELECT 
    b.business_unit,
    b.week,
    SUM(b.budget_planned) as budget,
    (SELECT SUM(investimento) FROM vw_performance_diaria2 p WHERE p.unidade = b.business_unit AND p.data_referencia >= '2026-02-23' AND p.data_referencia <= '2026-03-01') as spend
FROM fact_ads_budget b
WHERE b.week = '23 fev a 01 mar'
GROUP BY b.business_unit, b.week;

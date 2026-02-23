-- ============================================================================
-- FIX: vw_dashboard_semanal_detalhado2 - Anti-Cartesian Refactoring
-- ============================================================================
-- 1. Aggregates data by normalized unit BEFORE joining to prevent doubling.
-- 2. Uses a robust Scaffold (all_keys) to ensure 1:1 row matching.

DROP VIEW IF EXISTS public.vw_dashboard_semanal_detalhado2 CASCADE;

CREATE OR REPLACE VIEW vw_dashboard_semanal_detalhado2 AS
WITH budget_agg AS (
    -- Group strictly by week-start (month) and normalized unit
    SELECT 
        month as data_inicio_semana,
        TRIM(REPLACE(business_unit, 'Ulbra ', '')) as unidade_norm,
        MAX(week) as semana_label,
        MAX(business_unit) as unidade_display,
        SUM(budget_planned) as orcamento_semanal
    FROM fact_ads_budget
    GROUP BY 1, 2
),
perf_agg AS (
    -- Group strictly by week-start and normalized unit
    SELECT 
        date_trunc('week', data_referencia)::date as data_inicio_semana,
        TRIM(REPLACE(unidade, 'Ulbra ', '')) as unidade_norm,
        MAX(unidade) as unidade_display,
        SUM(investimento) as gasto_real,
        SUM(leads) as leads
    FROM vw_performance_diaria2
    GROUP BY 1, 2
),
all_keys AS (
    -- Scaffolding unique combinations
    SELECT data_inicio_semana, unidade_norm FROM budget_agg
    UNION
    SELECT data_inicio_semana, unidade_norm FROM perf_agg
),
week_labels AS (
    -- Map dates to labels from budget source
    SELECT DISTINCT ON (data_inicio_semana) 
        data_inicio_semana, 
        semana_label 
    FROM budget_agg 
    WHERE semana_label IS NOT NULL
    ORDER BY data_inicio_semana, semana_label
)
SELECT 
    COALESCE(b.semana_label, l.semana_label, TO_CHAR(k.data_inicio_semana, 'DD Mon')) as semana_label,
    k.data_inicio_semana,
    CASE 
        WHEN k.unidade_norm = 'Branding' THEN 'Ulbra Branding'
        WHEN k.unidade_norm = 'EAD' THEN 'Ulbra EAD'
        ELSE COALESCE(b.unidade_display, p.unidade_display, 'Ulbra ' || k.unidade_norm)
    END as unidade,
    COALESCE(b.orcamento_semanal, 0) as orcamento_semanal,
    COALESCE(p.gasto_real, 0) as gasto_real,
    COALESCE(p.leads, 0) as leads,
    CASE 
        WHEN COALESCE(b.orcamento_semanal, 0) > 0 
        THEN ROUND((COALESCE(p.gasto_real, 0) / NULLIF(b.orcamento_semanal, 0)) * 100, 2)
        ELSE 0 
    END as percentual_consumido
FROM all_keys k
LEFT JOIN budget_agg b ON k.data_inicio_semana = b.data_inicio_semana AND k.unidade_norm = b.unidade_norm
LEFT JOIN perf_agg p ON k.data_inicio_semana = p.data_inicio_semana AND k.unidade_norm = p.unidade_norm
LEFT JOIN week_labels l ON k.data_inicio_semana = l.data_inicio_semana;

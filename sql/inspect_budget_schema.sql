-- ============================================================================
-- SCHEMA INSPECTION: fact_ads_budget
-- ============================================================================
-- Execute this to see the exact column names available in the budget table.

SELECT 
    column_name, 
    data_type, 
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'fact_ads_budget'
ORDER BY ordinal_position;

-- Also check a few rows to see the content
SELECT * FROM fact_ads_budget LIMIT 5;

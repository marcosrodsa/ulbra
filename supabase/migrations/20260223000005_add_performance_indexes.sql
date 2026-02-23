-- ==============================================================================
-- Migration: 0005_add_performance_indexes
-- Description: Adds essential B-Tree indexes to fact_ads_performance_daily 
--              to heavily optimize campaign and date range filtering mapping.
-- ==============================================================================

-- 1. Index date for time-series range queries (very common in dashboards)
CREATE INDEX IF NOT EXISTS idx_fact_ads_perf_date 
    ON public.fact_ads_performance_daily (date DESC);

-- 2. Index campaign_id to quickly filter daily performance by campaign
CREATE INDEX IF NOT EXISTS idx_fact_ads_perf_campaign 
    ON public.fact_ads_performance_daily (campaign_id);

-- 3. Composite index mapping: campaign, date (Perfect for the Creatives table history)
CREATE INDEX IF NOT EXISTS idx_campaign_mapped 
    ON public.fact_ads_performance_daily (campaign_id, date DESC);

-- 4. Index ad_id to quickly join with fact_creative_assets
CREATE INDEX IF NOT EXISTS idx_fact_ads_perf_ad_id 
    ON public.fact_ads_performance_daily (ad_id);

-- Optional: Comments for Data Dictionary
COMMENT ON INDEX idx_fact_ads_perf_date IS 'Optimizes time-series filtering on performance data';
COMMENT ON INDEX idx_campaign_mapped IS 'Primary composite index for rendering daily charts per campaign';

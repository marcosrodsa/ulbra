-- ============================================================================
-- 0001_initial_schema.sql
-- Baseline Supabase Migration derived from root `sql/` folder.
-- Combines Profiles & Creative Analysis Schema defaults.
-- ============================================================================

-- ==========================================
-- PROFILES & AUTH TRIGGERS
-- ==========================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email text,
  full_name text,
  role text DEFAULT 'viewer' CHECK (role IN ('admin', 'viewer')),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    new.id, 
    new.email, 
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    'viewer'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ==========================================
-- CREATIVE ASSETS & INSIGHTS
-- ==========================================
CREATE TABLE IF NOT EXISTS public.fact_creative_assets (
    ad_id VARCHAR PRIMARY KEY,
    title TEXT,
    body TEXT,
    cta_type VARCHAR,
    image_url TEXT,
    video_id VARCHAR,
    video_thumbnail_url TEXT,
    creative_type VARCHAR,
    fetched_at TIMESTAMP DEFAULT NOW(),
    last_updated TIMESTAMP,
    is_stale BOOLEAN DEFAULT FALSE,
    fetch_error TEXT,
    fetch_attempts INTEGER DEFAULT 0,
    hook_rate DECIMAL(10,2),
    hold_rate DECIMAL(10,2),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_creative_assets_fetched_at 
    ON public.fact_creative_assets(fetched_at);

CREATE TABLE IF NOT EXISTS public.fact_creative_insights (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ad_id VARCHAR NOT NULL,
    copy_tone VARCHAR,
    mental_triggers TEXT[],
    copy_score INTEGER CHECK (copy_score BETWEEN 1 AND 10),
    copy_suggestions TEXT,
    visual_elements TEXT[],
    dominant_colors TEXT[],
    visual_emotion VARCHAR,
    visual_score INTEGER CHECK (visual_score BETWEEN 1 AND 10),
    visual_suggestions TEXT,
    pattern_insights TEXT,
    diagnostico TEXT,
    ab_test_suggestions TEXT[],
    analyzed_at TIMESTAMP DEFAULT NOW(),
    llm_model VARCHAR DEFAULT 'gemini-2.5-flash',
    processing_time_ms INTEGER,
    conversions_at_analysis INTEGER,
    cpl_at_analysis DECIMAL(10,2),
    ctr_at_analysis DECIMAL(5,2),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_creative_insights_ad_id 
    ON public.fact_creative_insights(ad_id);
CREATE INDEX IF NOT EXISTS idx_creative_insights_analyzed_at 
    ON public.fact_creative_insights(analyzed_at DESC);

ALTER TABLE public.fact_creative_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fact_creative_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read for authenticated users" 
    ON public.fact_creative_assets
    FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "Enable read for authenticated users" 
    ON public.fact_creative_insights
    FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "Enable insert for service role" 
    ON public.fact_creative_assets
    FOR INSERT
    WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "Enable update for service role" 
    ON public.fact_creative_assets
    FOR UPDATE
    USING (auth.role() = 'service_role');

CREATE POLICY "Enable insert for service role" 
    ON public.fact_creative_insights
    FOR INSERT
    WITH CHECK (auth.role() = 'service_role');

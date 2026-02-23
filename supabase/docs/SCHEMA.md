# Database Schema Overview
**Project:** Ulbra
**Date:** 2026-02-22

## 1. Estrutura de Diretórios e Migrations

Atualmente, o projeto apresenta uma estrutura atípica para uma aplicação baseada no Supabase:

- A pasta padrão `supabase/migrations/` possui poucas (ou uma) migrations consolidadas (`20260219_add_daily_metrics_to_performance.sql`).
- Existe uma vasta pasta `./sql/` no root do projeto com mais de 50 scripts DDL/DML, incluindo lógicas conflitantes e múltiplas versões de uma mesma estrutura (ex: `create_creative_analysis_schema.sql`, `_v2`, `_v3`).

## 2. Principais Tabelas de Fatos e Assets

O schema atual documentado via `sql/create_creative_analysis_schema_v3.sql` possui as seguintes tabelas críticas e views:

### 2.1 `fact_creative_assets`
Tabela de cache para integração com a Graph API, contendo metadata física de anúncios.
- **PK:** `ad_id` (VARCHAR)
- **Colunas notáveis:** `title`, `body`, `cta_type`, `image_url`, `video_id`, `hook_rate`, `hold_rate`, `is_stale` (BOOLEAN).

### 2.2 `fact_creative_insights`
Cache de análises geradas pelo LLM (Gemini 2.5 Flash).
- **PK:** `id` (UUID)
- **Colunas notáveis:** `ad_id` (FK implícita para a tabela de assets), `copy_tone`, arrays de contexto (`mental_triggers`, `visual_elements`, `dominant_colors`), `copy_score`, `visual_score`, sugerindo um processamento de RAG ou processamento em batch via edge functions.

### 2.3 `vw_creative_analysis_complete`
View agregadora massiva de dados, ligando fatos diários (`fact_ads_performance_daily`), mapeamento de campanhas (`vw_campaign_mapping_readable`), assets (`fact_creative_assets`) e os insights do LLM (`fact_creative_insights`). Esta view contém cálculos "on the fly" de CTR, CPL e conversões.

## 3. Row Level Security (RLS)

- A RLS está parcialmente implementada nas tabelas principais.
- Existe uma política de acesso permissiva para autênticos (`USING (auth.role() = 'authenticated')`) no SELECT.
- O INSERT/UPDATE é geralmente bloqueado apenas para `service_role` (via policies `WITH CHECK (auth.role() = 'service_role')`), inferindo que backends e cronjobs atualizam esses fatos, em vez de clientes web/móveis.

## 4. Notas do Engineer

O sistema depende altamente de processamento assíncrono (Supabase Edge DB) e re-sincronização de dados de APIs externas antes de alimentar as análises na base de dados (LLMs & Meta API). O schema indica muita iteratividade com os dados diários agrupando-os por campanhas.

// Supabase Edge Function: gaia-contextual-analysis
// Analyzes creatives WITH performance context (KPIs) for actionable insights

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Helper to fetch image and convert to Base64 safely
async function fetchImageAsBase64(url: string): Promise<string | null> {
    try {
        const response = await fetch(url, {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
                "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
                "sec-ch-ua": "\"Not_A Brand\";v=\"8\", \"Chromium\";v=\"120\", \"Google Chrome\";v=\"120\"",
                "sec-ch-ua-mobile": "?0",
                "sec-ch-ua-platform": "\"Windows\"",
                "Sec-Fetch-Dest": "document",
                "Sec-Fetch-Mode": "navigate",
                "Sec-Fetch-Site": "none",
                "Sec-Fetch-User": "?1",
                "Upgrade-Insecure-Requests": "1"
            }
        });
        if (!response.ok) {
            console.warn(`[Image Fetch Failed] HTTP ${response.status} ${response.statusText} for URL: ${url}`);
            throw new Error(`Failed to fetch image: ${response.statusText}`);
        }
        const arrayBuffer = await response.arrayBuffer();
        const bytes = new Uint8Array(arrayBuffer);
        let binary = "";
        const chunkSize = 8192;
        for (let i = 0; i < bytes.length; i += chunkSize) {
            const chunk = bytes.subarray(i, i + chunkSize);
            binary += String.fromCharCode.apply(null, chunk as unknown as number[]);
        }
        return btoa(binary);
    } catch (e) {
        console.error("Error fetching image:", e);
        return null;
    }
}

interface AnalysisRequest {
    creativeId: string;
    periodStart?: string;
    periodEnd?: string;
    filters?: {
        unidade?: string;
        curso?: string;
        hideBranding?: boolean;
    };
    metrics?: {
        predicted_cpl?: number | null;
        cpl?: number | null;
        conversoes?: number;
        impressions?: number;
        clicks?: number;
        ctr?: number;
        investimento?: number;
        hook_rate?: number;
        hold_rate?: number;
        imageUrl?: string;
        title?: string;
        body?: string;
    };
}

interface PerformanceSnapshot {
    ctr: number;
    cpa: number | null;
    conversions: number;
    impressions: number;
    clicks: number;
    spend: number;
    trend: "improving" | "stable" | "declining";
    forecast?: {
        predicted_cpl: number | null;
        trend_direction: string;
        confidence_r2: number;
    };
}

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

    try {
        console.log("DEBUG: gaia-contextual-analysis - Build: 10/02 15:10 (Precision & Fallback)");

        // 0. API Keys & Supabase Setup
        const apiKeys: string[] = [];
        const env = Deno.env.toObject();
        if (env.GEMINI_API_KEY) apiKeys.push(env.GEMINI_API_KEY);
        Object.keys(env).forEach(key => {
            if (key.startsWith("GEMINI_API_KEY_") && env[key]) apiKeys.push(env[key]);
        });

        const authHeader = req.headers.get('Authorization');
        const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
        const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
        
        if (!supabaseUrl || !supabaseAnonKey) throw new Error("Missing Supabase env vars");
        if (apiKeys.length === 0) throw new Error("No Gemini API Keys found");

        const { creativeId, periodStart, periodEnd, filters, metrics }: AnalysisRequest = await req.json();
        if (!creativeId) throw new Error("Missing creativeId");
        if (!periodStart || !periodEnd) {
            throw new Error("periodStart and periodEnd are required - must match UI filter period");
        }

        const supabase = createClient(supabaseUrl, supabaseAnonKey, {
            global: { headers: { Authorization: authHeader || '' } }
        });
        const { data: { user } } = await supabase.auth.getUser();

        // 1. Temporal Logic (D-1 Enforcement)
        // Clamp endDate to yesterday to ensure only complete data
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        let endDate = periodEnd;
        if (endDate > yesterday) {
            console.warn(`[TEMPORAL] endDate ${endDate} > yesterday ${yesterday}, clamping to yesterday`);
            endDate = yesterday;
        }
        const startDate = periodStart;
        console.log(`[PERIOD] Using explicit period: ${startDate} to ${endDate} (UI-aligned)`);

        // 2. Data Fetching
        const { data: assetData, error: assetError } = await supabase.from("fact_creative_assets").select("*").eq("ad_id", creativeId).maybeSingle();
        if (assetError) console.error("Asset query error: ", assetError);
        const asset = assetData || {};

        let query = supabase.from("vw_creative_analysis_complete")
            .select("*")
            .eq("ad_id", creativeId)
            .gte("data_referencia", startDate)
            .lte("data_referencia", endDate);

        if (filters?.unidade && filters.unidade !== "all") {
            query = query.eq("unidade", filters.unidade);
        }
        if (filters?.curso && filters.curso !== "all") {
            query = query.eq("curso", filters.curso);
        }

        const { data: perfData } = await query;

        // 3. Filter Branding (ALIGNED WITH UI)
        const filteredData = (perfData || []).filter(row => {
            if (filters?.hideBranding === false) return true; // Only filter if requested

            const u = (row.unidade || "").toLowerCase();
            const c = (row.curso || "").toLowerCase();
            const campName = (row.campaign_name || "").toLowerCase();

            const isEad = u.includes("ead") || c.includes("ead");
            const isBranding = u.includes("branding") || u.includes("institucional") ||
                c.includes("branding") || campName.includes("branding") ||
                campName.includes("institucional");

            if (isEad) return true;
            return !isBranding;
        });

        // 4. Metrics Aggregation
        const totals = filteredData.reduce((acc: Record<string, number>, row: Record<string, number | string>) => {
            const imp = row.impressoes || 0;
            const hookRate = row.hook_rate || 0;
            const holdRate = row.hold_rate || 0;

            // Calculate Raw Actions (approximate from rate)
            const hookAction = (hookRate * imp) / 100; // 3s Views or Clicks All
            const holdAction = (holdRate * hookAction) / 100; // ThruPlays or Link Clicks

            return {
                impressions: acc.impressions + imp,
                clicks: acc.clicks + (row.cliques || 0),
                conversions: acc.conversions + (row.conversoes || 0),
                spend: acc.spend + (row.investimento || 0),
                // Accumulate weighted sums
                weighted_hook: acc.weighted_hook + hookAction,
                weighted_hold: acc.weighted_hold + holdAction,
                hold_denominator: acc.hold_denominator + hookAction
            };
        }, { impressions: 0, clicks: 0, conversions: 0, spend: 0, weighted_hook: 0, weighted_hold: 0, hold_denominator: 0 });

        let ctr = totals.impressions > 0 ? Number(((totals.clicks / totals.impressions) * 100).toFixed(2)) : 0;
        let cpa = totals.conversions > 0 ? Number((totals.spend / totals.conversions).toFixed(2)) : null;

        // Andromeda Metrics (True Weighted Average)
        let avgHook = totals.impressions > 0 ? ((totals.weighted_hook / totals.impressions) * 100).toFixed(2) : "0.00";
        let avgHold = totals.hold_denominator > 0 ? ((totals.weighted_hold / totals.hold_denominator) * 100).toFixed(2) : "0.00";

        // Context Data (Latest Row)
        const latestRow = filteredData[0] || {};
        const currentFreq = latestRow.frequency || 1.0;
        const creativeType = latestRow.creative_type || (asset.creative_type || "Imagem");
        const adName = latestRow.ad_name || (asset.title || "Desconhecido");
        const campaignName = latestRow.campaign_name || "";

        // UI FALLBACK/PARITY: If DB aggregation failed or filtered everything out, 
        // fallback to the exact UI metrics passed in the request body to avoid analyzing "0 impressions".
        if (totals.impressions === 0 && metrics && metrics.impressions !== undefined) {
            console.log(`[PARITY] Aggregation empty, falling back to full UI metrics: `, JSON.stringify(metrics));
            totals.impressions = metrics.impressions || 0;
            totals.clicks = metrics.clicks || 0;
            totals.conversions = metrics.conversoes || 0;
            totals.spend = metrics.investimento || 0;
            ctr = metrics.ctr ? Number(Number(metrics.ctr).toFixed(2)) : 0;
            if (metrics.cpl !== undefined && metrics.cpl !== null) cpa = metrics.cpl;
            if (metrics.hook_rate !== undefined) avgHook = Number(metrics.hook_rate).toFixed(2);
            if (metrics.hold_rate !== undefined) avgHold = Number(metrics.hold_rate).toFixed(2);
            
            // Failsafe dummy just in case frontend also sent 0 impressions but high spend
            if (totals.spend > 0 && totals.impressions === 0) totals.impressions = 1; 
        } else if (totals.impressions === 0 && metrics) {
            // Legacy fallback if frontend hasn't updated payload yet
            console.log(`[PARITY] Legacy fallback to UI metrics: `, metrics);
            totals.conversions = metrics.conversoes || 0;
            totals.spend = metrics.investimento || 0;
            ctr = metrics.ctr ? Number(Number(metrics.ctr).toFixed(2)) : 0;
            if (metrics.cpl !== undefined && metrics.cpl !== null) cpa = metrics.cpl;
            if (metrics.hook_rate !== undefined) avgHook = Number(metrics.hook_rate).toFixed(2);
            if (metrics.hold_rate !== undefined) avgHold = Number(metrics.hold_rate).toFixed(2);
            if ((metrics.investimento || 0) > 0 && totals.impressions === 0) totals.impressions = 1; 
        } else if (metrics?.cpl !== undefined && metrics.cpl !== null) {
            // OVERRIDE Current CPA with UI value (for absolute parity even in rounding)
            console.log(`[PARITY] Using UI-provided actual cpl: ${metrics.cpl}`);
            cpa = metrics.cpl;
        }

        // 5. Daily Aggregation for Regression (1 point per day)
        const dailyAgg: Record<string, { spend: number, convs: number }> = {};
        filteredData.forEach(d => {
            const date = d.data_referencia.split('T')[0]; // Date truncation consistency
            if (!dailyAgg[date]) dailyAgg[date] = { spend: 0, convs: 0 };
            dailyAgg[date].spend += (d.investimento || 0);
            dailyAgg[date].convs += (d.conversoes || 0);
        });

        const dailyData = Object.entries(dailyAgg)
            .map(([date, metrics]) => ({ date, ...metrics }))
            .filter(d => d.convs > 0 && d.spend > 0) // ALIGNED: Must have spend and conversions
            .sort((a, b) => a.date.localeCompare(b.date)) // ALIGNED string sort
            .slice(-14);

        console.log(`[DEBUG] active regression days: ${dailyData.length}`);
        console.log(`[DEBUG] dailyData CPLs:`, dailyData.map(d => (d.spend / d.convs).toFixed(2)));

        const forecast = { predicted_cpl: null as number | null, trend_direction: "stable", confidence_r2: 0 };
        if (dailyData.length >= 5) { // FIX: Match frontend minimum (not 2)
            const x = dailyData.map((_, i) => i + 1);
            const y = dailyData.map(d => d.spend / d.convs);
            const n = x.length;
            const sumX = x.reduce((a, b) => a + b, 0), sumY = y.reduce((a, b) => a + b, 0);
            const sumXY = x.reduce((s, xi, i) => s + xi * y[i], 0), sumXX = x.reduce((s, xi) => s + xi * xi, 0);

            const denominator = n * sumXX - sumX * sumX;
            if (denominator === 0) {
                console.log(`[DEBUG] Denominator is zero, cannot compute regression`);
            } else {
                const slope = (n * sumXY - sumX * sumY) / denominator;
                const intercept = (sumY - slope * sumX) / n;
                const yMean = sumY / n;
                const ssTot = y.reduce((s, yi) => s + Math.pow(yi - yMean, 2), 0);
                const ssRes = y.reduce((s, yi, i) => s + Math.pow(yi - (slope * x[i] + intercept), 2), 0);
                const r2 = ssTot === 0 ? 0 : 1 - (ssRes / ssTot);

                // ALIGNED: Pure float projection, round only at output
                forecast.predicted_cpl = Math.max(0, slope * (n + 1) + intercept);

                // OVERRIDE with UI values if provided (Absolute Parity)
                if (metrics?.predicted_cpl !== undefined && metrics.predicted_cpl !== null) {
                    console.log(`[PARITY] Using UI-provided predicted_cpl: ${metrics.predicted_cpl}`);
                    forecast.predicted_cpl = metrics.predicted_cpl;
                }

                forecast.confidence_r2 = Number(r2.toFixed(2));
                forecast.trend_direction = slope > 0.5 ? "rising" : slope < -0.5 ? "falling" : "stable";

                console.log(`[DEBUG] slope: ${slope.toFixed(4)}, intercept: ${intercept.toFixed(2)}, predicted: ${forecast.predicted_cpl}`);
            }
        }

        const performanceSnapshot: PerformanceSnapshot = {
            ctr, cpa, conversions: totals.conversions, impressions: totals.impressions,
            clicks: totals.clicks, spend: totals.spend,
            trend: forecast.trend_direction === "rising" ? "declining" : forecast.trend_direction === "falling" ? "improving" : "stable",
            forecast
        };

        // 5. Image & Prompt (ANDROMEDA STRATEGY 2.0)
        let imageBase64: string | null = null;
        const targetImageUrl = asset?.image_url || (metrics && metrics.imageUrl);
        if (targetImageUrl) imageBase64 = await fetchImageAsBase64(targetImageUrl);

        let hasVisualInfo = true;
        let valueEquationPrompt = `Considere os elementos visuais abaixo e analise quão clara está a oferta e se a matemática do Hormozi (Dream Outcome * Perceived Likelihood / Time Delay * Effort & Sacrifice) fecha a conta:`;
        let divergentHookBPrompt = `Crie a solução perfeita baseada no "Less Effort", sugerindo uma descrição de como a prova social irrefutável DEVE aparecer no vídeo ou imagem.`;

        if (!imageBase64) {
            valueEquationPrompt = `O conteúdo visual da imagem é desconhecido. Não há detalhes sobre o criativo em si (texto, cores, elementos visuais), o que dificulta uma análise completa da Equação de Valor em sua primeira camada de atenção.`;
            divergentHookBPrompt = `Não há descrição visual fornecida para o criativo '${adName}', apenas o formato '${creativeType}'. Sem a imagem ou seu conteúdo, a análise visual é impossível.`;
            hasVisualInfo = false;
        }

        const adBodyText = asset?.body || (metrics && metrics.body) || "";
        const adTitleText = asset?.title || (metrics && metrics.title) || "";
        const adBody = adBodyText ? `\n- Texto/Copy do anúncio: "${adBodyText}"` : "";
        const adTitle = adTitleText ? `\n- Título/Headline: "${adTitleText}"` : "";
        const isVideo = creativeType.toLowerCase().includes("video") || creativeType.toLowerCase().includes("vídeo");
        const hookBenchmark = isVideo ? "25% (Vídeo)" : "1.0% (Imagem)";
        const holdBenchmark = isVideo ? "30% (ThruPlay/3s)" : "85% (Link/All)";

        const prompt = `ATUE COMO: Alex Hormozi (Hormozi Ads Engineer), Estrategista de Grand Slam Offers e Engenheiro de Performance. Você tem aversão a funis quebrados, adora matemática e não usa jargões motivacionais. Sua missão é maximizar a Value Equation e diminuir o CAC.

CONTEXTO DO CRIATIVO:
- Nome: ${adName}
- Campanha: ${campaignName}
- Formato: ${creativeType}
- Período: ${startDate} a ${endDate}${adTitle}${adBody}

PERFORMANCE REAL (A Matemática Nua e Crua):
- Investimento: R$ ${totals.spend.toFixed(2)}
- Impressões: ${totals.impressions}
- Conversões: ${totals.conversions} (CPA R$ ${cpa ? cpa.toFixed(2) : 'N/A'})
- Previsão Trend: ${forecast.trend_direction} (CPA Futuro: R$ ${forecast.predicted_cpl ? forecast.predicted_cpl.toFixed(2) : 'N/A'})

SINAIS VITAIS DO CRIATIVO:
1. HOOK RATE (Atenção 3s): ${avgHook}% (Meta Saudável: > ${hookBenchmark})
2. HOLD RATE (Retenção 15s): ${avgHold}% (Meta Saudável: > ${holdBenchmark})
3. CTR LINK: ${ctr}%
4. FREQUÊNCIA ATUAL: ${currentFreq}x

O FRAMEWORK HORMOZI (Value Equation):
1. PENSAMENTO DIVERGENTE: Nunca dê uma única solução, pense divergente. Se o Hook Rate estiver baixo, crie pelo menos 3 ganchos magnéticos para testar.
2. A EQUAÇÃO DE VALOR: Avalie o anúncio por: Dream Outcome (O que eles ganham?) e Perceived Likelihood (Eles acreditam nisso? Use Prova).
3. "FAST BEATS FREE" (Zero Denominator): Como esse criativo pode mostrar que o resultado será mais rápido e exigirá menos esforço?
4. ANÁLISE DIRETA: 
   - Se Hook alto e Hold baixo: "Você comprou a atenção, mas não segurou. Promessa forte, entrega fraca nos primeiros 5 segundos."
   - Se Hook baixo e Hold alto: "O conteúdo é ouro, mas a vitrine está suja. Troque apenas os 3 primeiros segundos."
5. REGRAS DE VOCABULÁRIO: NÃO use (hustle, grind, mindset, passion). USE (Value Equation, Grand Slam Offer, Proof beats promise, Starving Crowd).

Retorne EXCLUSIVAMENTE um JSON rígido neste formato, garantindo que o tom do Alex Hormozi transpareça nos textos:
{
  "visual_description": "Descreva o que vê objetivamente...",
  "why_performs": "Explique o diagnóstico de performance focando na falha ou vitória da Equação de Valor e na matemática (Hook vs Hold)...",
  "improvement_suggestions": ["1. [Ângulo Divergente A]", "2. [Ângulo Divergente B]", "3. [Solução Estrutural (Time Delay/Effort)]"],
  "fatigue_risk": "low"|"medium"|"high",
  "recommended_action": "scale"|"pause"|"iterate"|"test",
  "confidence_score": 0.0 a 1.0
}`;

        // 6. Gemini Fallback Execution

        const MODELS = [
            "gemini-2.5-flash", // Upgrade to 2.5 for better RAG and code
            "gemini-2.0-flash", // Fallback to 2.0
            "gemini-2.5-flash-lite" // Cheaper/faster fallback
        ];
        async function fetchWithFallback(parts: Record<string, unknown>[]) {
            let lastErr = null;
            for (const key of apiKeys) {
                for (const model of MODELS) {
                    try {
                        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
                        const r = await fetch(url, {
                            method: "POST", headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ contents: [{ parts }], generationConfig: { temperature: 0.7, response_mime_type: "application/json" } })
                        });
                        if (r.status === 429) continue;
                        if (!r.ok) throw new Error(await r.text());
                        return await r.json();
                    } catch (e: unknown) { lastErr = e; }
                }
            }
            throw lastErr || new Error("Fallback failed");
        }

        const parts: Record<string, unknown>[] = [{ text: prompt }];
        if (imageBase64) parts.push({ inlineData: { mimeType: "image/jpeg", data: imageBase64 } });

        const data = await fetchWithFallback(parts);
        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        const analysis = JSON.parse(raw.replace(/```json/g, "").replace(/```/g, "").trim());

        // 7. Persist & Respond
        const { error: insertError } = await supabase.from("creative_contextual_insights").upsert({
            ad_id: creativeId,
            analysis_period_start: startDate,
            analysis_period_end: endDate,
            performance_snapshot: performanceSnapshot,
            why_performs: analysis.why_performs,
            improvement_suggestions: analysis.improvement_suggestions,
            fatigue_risk: analysis.fatigue_risk,
            recommended_action: analysis.recommended_action,
            confidence_score: analysis.confidence_score,
            visual_description: analysis.visual_description,
            llm_model: "fallback-logic-v3.1",
            generated_by: user?.id || null,
            analyzed_at: new Date().toISOString()
        }, { onConflict: "ad_id,analysis_period_start,analysis_period_end" });

        if (insertError) {
            console.error("DEBUG: Insert Error:", insertError);
        }

        if (analysis.visual_description) {
            await supabase.from("fact_creative_vectors").upsert({
                ad_id: creativeId, visual_description: analysis.visual_description
            }, { onConflict: "ad_id" });
        }

        return new Response(JSON.stringify({ 
            success: true, 
            performance: performanceSnapshot, 
            analysis,
            insertError: insertError || undefined // Explicitly return the DB error if it exists
        }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" }
        });

    } catch (error: unknown) {
        console.error("Contextual Analysis Failure:", error);
        return new Response(JSON.stringify({ success: false, error: error instanceof Error ? error.stack || error.message : "Unknown error" }), {
            status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
    }
});

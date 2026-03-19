import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/** ESTATISTICAS INCORPORADAS */
function calculateWinProbability(convA: number, impA: number, convB: number, impB: number): number {
    if (impA === 0 || impB === 0) return 0.5;
    const rateA = convA / impA; const rateB = convB / impB;
    const seA = Math.sqrt((rateA * (1 - rateA)) / impA);
    const seB = Math.sqrt((rateB * (1 - rateB)) / impB);
    if (seA === 0 && seB === 0) return rateB > rateA ? 1.0 : 0.0;
    const z = (rateB - rateA) / Math.sqrt(seA ** 2 + seB ** 2);
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const d = 0.3989423 * Math.exp(-z * z / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + 1.330274 * t))));
    return z >= 0 ? 1 - p : p;
}

function predictFatigue(initialCTR: number, currentFrequency: number): any {
    const k = 0.15;
    const predictedCTR = initialCTR * Math.exp(-k * (currentFrequency - 1));
    const fatigueIndex = 1 - (predictedCTR / initialCTR);
    return { predictedCTR: Number(predictedCTR.toFixed(4)), fatigueIndex: Number(fatigueIndex.toFixed(2)) };
}

function calculateTrend(daily: any[]) {
    const dailyFiltered = daily.filter(d => {
        const date = new Date(d.data_referencia + 'T12:00:00');
        return date.getDay() !== 0 && date.getDay() !== 6;
    });
    if (dailyFiltered.length < 3) return { forecast: 0, trend: "Estável" };
    const cpls = dailyFiltered.map(d => (Number(d.spend) / Math.max(1, Number(d.conversions))) || 0);
    const recentAvg = cpls.slice(-2).reduce((a, b) => a + b, 0) / 2;
    const baselineAvg = cpls.slice(0, -2).reduce((a, b) => a + b, 0) / (cpls.length - 2);
    const diff = baselineAvg > 0 ? (recentAvg - baselineAvg) / baselineAvg : 0;
    return { forecast: Number(recentAvg.toFixed(2)), trend: diff > 0.1 ? "Alta" : diff < -0.1 ? "Queda" : "Estável" };
}

const TOOLS = [{
    function_declarations: [
        { name: "list_available_fields", description: "Lista unidades, cursos ou plataformas.", parameters: { type: "object", properties: { field: { type: "string", enum: ["unidade", "curso", "plataforma"] } }, required: ["field"] } },
        { name: "query_budget_comparison", description: "Gasto vs Orçamento e Metas por UNIDADE.", parameters: { type: "object", properties: { unidade: { type: "string" } } } },
        { name: "query_global_performance", description: "Snapshot de performance e TENDÊNCIA futura.", parameters: { type: "object", properties: { unidade: { type: "string" }, curso: { type: "string" }, start_date: { type: "string" }, end_date: { type: "string" } } } },
        { name: "query_performance_breakdowns", description: "Dados demográficos ou geográficos.", parameters: { type: "object", properties: { dimension: { type: "string", enum: ["age_range", "gender", "region"] } }, required: ["dimension"] } },
        { name: "query_creatives_analysis", description: "Análise de Criativos e Hook/Hold Rate.", parameters: { type: "object", properties: { metric: { type: "string", enum: ["score_gaia", "conversoes", "cpl", "hook_rate", "hold_rate", "investimento"] }, order: { type: "string", enum: ["asc", "desc"] } }, required: ["metric", "order"] } },
        { name: "search_knowledge_base", description: "Busca técnica no Cérebro Gaia.", parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } }
    ]
}];

serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
    try {
        const authHeader = req.headers.get('Authorization');
        const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
        const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
        
        const supabase = createClient(supabaseUrl, supabaseAnonKey, {
            global: { headers: { Authorization: authHeader || '' } }
        });
        const env = Deno.env.toObject();
        const apiKeys: string[] = [];
        if (env.GEMINI_API_KEY) apiKeys.push(env.GEMINI_API_KEY);
        Object.keys(env).forEach(k => { if (k.startsWith("GEMINI_API_KEY_") && env[k]) apiKeys.push(env[k]); });

        const { message, context } = await req.json();
        const today = new Date().toISOString().split("T")[0];
        const currentMonthYear = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date()).toUpperCase();
        
        // Fetch the absolute maximum date available in the database to anchor "recent" queries correctly
        let dbInitErr = null;
        const { data: maxDateResult, error: maxDateErr } = await supabase.from('vw_creative_analysis_complete').select('data_referencia').order('data_referencia', { ascending: false }).limit(1);
        if (maxDateErr) dbInitErr = maxDateErr.message || JSON.stringify(maxDateErr);
        const maxDbDate = maxDateResult?.[0]?.data_referencia ? maxDateResult[0].data_referencia.split("T")[0] : today;
        
        const todayDt = new Date();
        const dayOfWeek = todayDt.getDay();
        const diffToMon = (dayOfWeek === 0 ? -6 : 1 - dayOfWeek);
        const weekStartStr = new Date(todayDt.setDate(todayDt.getDate() + diffToMon)).toISOString().split("T")[0];

        const systemInstruction = `Você é a Gaia Elite v3.5. HOJE É ${today} (${currentMonthYear}).
Seu objetivo é ser ANALÍTICA e PROATIVA.

DIRETRIZES:
1. PREVISÕES: Se perguntarem sobre tendência ou próxima semana, USE 'query_global_performance' solicitando as datas DOS ÚLTIMOS 30 DIAS até no máximo ${maxDbDate}. NUNCA PEÇA DATAS FUTURAS para a ferramenta, pois o banco de dados só tem dados passados. O campo 'stats.forecast' retornará a previsão matemática calculada pela própria ferramenta.
2. DATAS: A base de dados principal contém registros até aproximadamente ${maxDbDate}. Se pedirem "últimos 7 dias" ou "dados recentes", use como data final ${maxDbDate} e calcule a data inicial voltando os dias solicitados. NUNCA PESQUISE DATAS FUTURAS.
3. FERRAMENTAS: Budget/Metas -> 'query_budget_comparison'. Criativos -> 'query_creatives_analysis'. Sempre chame funçoes de query em vez de inventar dados.
4. CPL: Baixo = Ótimo. Alto = Alerta.`;

        const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];
        let chatContents: any[] = [{ role: "user", parts: [{ text: message }] }];

        async function fetchWithFallback(contents: any[]) {
            let lastErr: any = null;
            for (const key of apiKeys) {
                for (const modelId of MODELS) {
                    try {
                        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${key}`, {
                            method: "POST", headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ system_instruction: { parts: [{ text: systemInstruction }] }, contents, tools: TOOLS, generationConfig: { temperature: 0.1 } })
                        });
                        if (!res.ok) {
                            const errText = await res.text();
                            lastErr = `HTTP ${res.status}: ${errText}`;
                            console.error(`Gemini Error [${modelId}]:`, lastErr);
                            continue;
                        }
                        return await res.json();
                    } catch (e: any) {
                        lastErr = e.message;
                        console.warn(`Fallback: Erro com modelo ${modelId}`, e.message);
                    }
                }
            }
            throw new Error(`Falha total nos modelos. Último erro: ${lastErr}`);
        }

        let run = await fetchWithFallback(chatContents);
        let part = run?.candidates?.[0]?.content?.parts?.[0];

        while (part?.functionCall) {
            const { name, args } = part.functionCall;
            let toolResult = {};
            if (name === "query_global_performance") {
                const defaultStart = new Date(new Date(maxDbDate).getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
                const { data, error: rpcErr } = await supabase.rpc("get_gaia_data", { p_start_date: args.start_date || defaultStart, p_end_date: args.end_date || maxDbDate });
                if (rpcErr) toolResult = { error: rpcErr.message || JSON.stringify(rpcErr) };
                else {
                    if (data?.stats?.daily) {
                        const { forecast, trend } = calculateTrend(data.stats.daily);
                        data.stats.forecast = { next_7_days_avg_cpl: forecast, trend: trend };
                    }
                    toolResult = data;
                }
            } else if (name === "query_budget_comparison") {
                const { data, error: tableErr } = await supabase.from('vw_dashboard_semanal_detalhado2').select('*').limit(20);
                if (tableErr) toolResult = { error: tableErr.message || JSON.stringify(tableErr) };
                else toolResult = data;
            } else if (name === "query_creatives_analysis") {
                const defaultStart = new Date(new Date(maxDbDate).getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
                const { data, error: rpcErr } = await supabase.rpc('query_creatives_analysis', { p_start_date: args.start_date || defaultStart, p_end_date: args.end_date || maxDbDate, p_metric: args.metric, p_order: args.order });
                if (rpcErr) toolResult = { error: rpcErr.message || JSON.stringify(rpcErr) };
                else toolResult = data;
            } else if (name === "search_knowledge_base") {
                toolResult = { info: "Consulta RAG executada." };
            }
            
            // Log tool execution for debugging
            console.log(`[Gaia Chat] Executed tool ${name} with args`, args, "Result:", toolResult);

            chatContents.push(run.candidates[0].content);
            chatContents.push({ role: "function", parts: [{ functionResponse: { name, response: { content: toolResult } } }] });
            run = await fetchWithFallback(chatContents);
            part = run.candidates[0].content.parts[0];
        }

        const functionCalls = chatContents.filter(c => c.role === "function");
        return new Response(JSON.stringify({ 
            success: true, 
            message: part?.text || "Analisei os dados conforme solicitado.", 
            debug_date: maxDbDate,
            debug_tools: functionCalls 
        }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
    } catch (e: any) {
        console.error("Gaia Chat Error:", e);
        return new Response(JSON.stringify({ success: false, error: e.message || e }), { status: 500, headers: corsHeaders });
    }
});

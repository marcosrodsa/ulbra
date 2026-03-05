import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const envFile = fs.existsSync('.env.local') ? '.env.local' : (fs.existsSync('.env') ? '.env' : null);
if (!envFile) {
    console.log("No .env or .env.local found");
    process.exit(1);
}

const envContent = fs.readFileSync(envFile, 'utf8');
const urlMatch = envContent.match(/VITE_SUPABASE_URL=(.*)/);
const keyMatch = envContent.match(/VITE_SUPABASE_ANON_KEY=(.*)/);

if (!urlMatch || !keyMatch) {
    console.log("Could not find Supabase credentials");
    process.exit(1);
}

const supabase = createClient(urlMatch[1].trim(), keyMatch[1].trim());

async function run() {
    const { data, error } = await supabase
        .from('vw_dashboard_semanal_detalhado2')
        .select('data_inicio_semana, semana_label, unidade, orcamento_semanal, gasto_real, leads')
        .or('unidade.ilike.%EAD%,unidade.ilike.%Brand%');

    if (error) {
        console.error("Error:", error);
    } else {
        console.log(JSON.stringify(data, null, 2));
    }
}
run();

const hybridRowsClean = [
    {
        "semana_label": "01 a 08 mar",
        "unidade": "Ulbra Branding",
        "orcamento_semanal": "14520.43",
        "gasto_real": "0",
        "leads": "0",
        "percentual_consumido": "0.00"
    },
    {
        "semana_label": "01 a 08 mar",
        "unidade": "Ulbra EAD",
        "orcamento_semanal": "5049.28",
        "gasto_real": "0",
        "leads": "0",
        "percentual_consumido": "0.00"
    },
    {
        "semana_label": "01 a 08 mar",
        "unidade": "Ulbra Pop",
        "orcamento_semanal": "0",
        "gasto_real": "1677.85",
        "leads": "141.95",
        "percentual_consumido": "0"
    },
    {
        "semana_label": "01 a 08 mar",
        "unidade": "Ulbra Institucional",
        "orcamento_semanal": "0",
        "gasto_real": "4539.97",
        "leads": "5.00",
        "percentual_consumido": "0"
    }
];

const eadGroup = { budget: 0, spend: 0, leads: 0 };
const brandingGroup = { budget: 0, spend: 0, leads: 0 };
const conversionGroup = { budget: 0, spend: 0, leads: 0 };

hybridRowsClean.forEach(row => {
    const budget = Number(row.orcamento_semanal) || 0;
    const spend = Number(row.gasto_real) || 0;
    const leads = Number(row.leads) || 0;

    // Simulate Budget.tsx normalizeUnit passing down to hybridRowsClean
    const normalizeUnit = (u) => {
        const lower = String(u || "").toLowerCase().trim();
        if (lower.includes("ead") || lower.includes("ulbra pop") || lower.includes("pop")) return "Ulbra EAD";
        if (lower.includes("branding") || lower.includes("institucional")) return "Branding";
        return lower.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    };

    // Assume this is what InvestmentTreeTable receives
    const unitFromPage = normalizeUnit(row.unidade);
    console.log(`Unit from DB: ${row.unidade} -> Normalized: ${unitFromPage}`);

    const unit = (unitFromPage || "").toLowerCase();
    const course = (row.curso || "Outros").toLowerCase();
    const platform = row.plataforma || "Outras";
    const funnel = (row.funnel_stage || "").toLowerCase();

    // InvestmentTreeTable group logic
    const isEad = unit.includes("ead") || course.includes("ead") || unit === "1. ead" || unit.startsWith("ead ") || unit.includes("ulbra pop") || unit.includes("pop");
    const isBranding = funnel === "branding" || funnel === "brand" || unit.includes("branding") || unit.includes("institucional") || course.includes("branding") || course.includes("institucional");

    if (isEad) {
        eadGroup.budget += budget;
        eadGroup.spend += spend;
        eadGroup.leads += leads;
        console.log("-> Matched EAD:", row.unidade);
    } else if (isBranding) {
        brandingGroup.budget += budget;
        brandingGroup.spend += spend;
        brandingGroup.leads += leads;
        console.log("-> Matched Branding:", row.unidade);
    } else {
        conversionGroup.budget += budget;
        conversionGroup.spend += spend;
        conversionGroup.leads += leads;
        console.log("-> Matched Conversion:", row.unidade);
    }
});

console.log("\nResults:");
console.log("EAD:", eadGroup);
console.log("Branding:", brandingGroup);
console.log("Conversion:", conversionGroup);

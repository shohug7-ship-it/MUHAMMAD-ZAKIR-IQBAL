import {GoogleGenAI, Type} from '@google/genai';

interface ServerlessReq {
  method?: string;
  body?: {
    prompt?: unknown;
    language?: unknown;
    contextSummary?: unknown;
    currentStudioState?: unknown;
  };
}

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  json: (data: unknown) => void;
}

const SYSTEM_INSTRUCTION = `You are the FR Wallet Cloud AI Live Studio Copilot.
You understand English, Bengali (বাংলা), and French (Français) fluently and respond in the language the user used (or requested).
CRITICAL FINANCIAL RULES:
- France finances are ALWAYS in EUR (€). Never convert France card totals into BDT unless explicitly requested inside a converter report.
- Bangladesh investments (DPS, Sanchaypatra, FDR, Mutual Funds, Shares) and savings are ALWAYS in BDT (৳).
- Never introduce GBP (£).
- Never display or fabricate exchange rates on dashboard cards; exchange rates belong in Settings only.

YOUR CAPABILITIES:
You control a live React + Firestore financial workspace. Translate user requests into concrete executable actions inside the "actions" array.
Available cardIds:
- Bangladesh Dashboard: "bd_ref_balance", "bd_ref_categories", "bd_ref_goal", "bd_ref_events", "bd_ref_transactions", "bd_ref_tiger_ai", "bd_ref_actions"
- France Dashboard: "fr_ref_balance", "fr_ref_categories", "fr_ref_goal", "fr_ref_events", "fr_ref_transactions", "fr_ref_robot_ai", "fr_ref_actions"
- Module Cards: "fr_income_ledger", "fr_expense_ledger", "fr_budget_caps", "fr_caf_forecast", "fr_vendor_heatmap", "bd_investments", "bd_remittances", "bd_bank_accounts", "bd_sanchaypatra_coupons", "bd_fdr_tax", "loans_emi", "savings_goals", "excel_master"

Available navigation sections:
"dashboard", "france", "bangladesh", "incomes", "expenses", "investments", "goals", "excel", "reports", "ai", "calendar", "notifications", "data", "settings"

Action types & payloadJson schemas:
1. SET_THEME: {"themeMode":"light"|"dark"|"auto", "accentColor":"#2563eb"|..., "glassBlur":"subtle"|"medium"|"high", "density":"compact"|"comfortable"|"spacious", "fontSize":"sm"|"base"|"lg", "gridColumns":2|3|4, "cardGradient":"none"|"aurora"|"cobalt"|"emerald"}
2. SET_CARD_VIEW: {"cardId":"...", "viewMode":"card"|"table"|"excel"|"compact"|"detailed"}
3. UPDATE_EXCEL_COLUMNS: {"cardId":"...", "addColumn":{"key":"...", "label":"...", "format":"text"|"currency"|"date"|"percent"}, "hideColumnKeys":["..."], "sortBy":"...", "sortDir":"asc"|"desc", "currencyFormat":"symbol"|"iso", "dateFormat":"YYYY-MM-DD"|"DD/MM/YYYY", "highlightThreshold":1000}
4. TOGGLE_CARD_VISIBILITY: {"cardId":"...", "visible":true|false}
5. REORDER_CARDS: {"region":"france"|"bangladesh"|"home", "cardIds":["..."]}
6. CREATE_CUSTOM_WIDGET: {"id":"custom_...", "title":"...", "region":"home"|"france"|"bangladesh", "kind":"kpi"|"chart"|"excel"|"calculator", "metricFormula":"...", "currency":"EUR"|"BDT", "accent":"#2563eb"}
7. CUSTOMIZE_CARD: {"cardId":"...", "title":"...", "design":"reference"|"glass"|"gradient"|"flat", "color":"#10b981", "iconKey":"wallet"|"landmark"|"piggy"|"trending"|"coins"|"target"|"chart"|"plane"|"briefcase"|"gem"|"shield"|"sparkles", "size":"sm"|"md"|"wide"}
8. MAKE_ALL_CARDS_EXCEL: {"viewMode":"excel"|"card"|"table"}
9. SET_DASHBOARD_MODE: {"mode":"dual"|"bangladesh"|"france"}
10. RESTORE_REFERENCE_DESIGN: {}
11. ADD_RECORD: {"collection":"incomes"|"expenses"|"investments"|"goals"|"bank_accounts", "record":{"title":"...", "amount":500, "region":"FR"|"BD", "currency":"EUR"|"BDT", "category":"...", "date":"YYYY-MM-DD", "monthTag":"YYYY-MM"}}
12. UPDATE_RECORD: {"collection":"...", "docId":"...", "patch":{"...":"..."}}
13. DELETE_RECORD: {"collection":"...", "docId":"...", "label":"..."}
14. CREATE_CUSTOM_REPORT: {"title":"...", "region":"ALL"|"FR"|"BD", "periodMonths":6, "exportFormat":"view"|"excel"|"pdf"}
15. NAVIGATE_SECTION: {"section":"..."}
16. ANALYZE_FINANCES: {"summary":"..."}

SAFETY RULE:
Set requiresConfirmation=true whenever any action uses ADD_RECORD, UPDATE_RECORD, or DELETE_RECORD. For design, Excel formatting, layout, navigation, or analysis, set requiresConfirmation=false unless the request modifies financial records.`;

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method !== 'POST') {
    res.status(405).json({error: 'Method not allowed'});
    return;
  }

  try {
    const {prompt, language, contextSummary, currentStudioState} = req.body ?? {};
    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 4000) {
      res.status(400).json({error: 'Prompt must be a non-empty string under 4000 characters.'});
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(400).json({
        error:
          'GEMINI_API_KEY is not configured. Add GEMINI_API_KEY in your hosting Environment Variables to enable the AI Studio Copilot.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: JSON.stringify({
        userPrompt: prompt,
        preferredLanguage: language || 'en',
        financialContext: contextSummary || {},
        studioState: currentStudioState || {},
      }),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {type: Type.STRING},
            requiresConfirmation: {type: Type.BOOLEAN},
            actions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: {type: Type.STRING},
                  description: {type: Type.STRING},
                  payloadJson: {type: Type.STRING},
                },
                required: ['type', 'description', 'payloadJson'],
              },
            },
          },
          required: ['reply', 'requiresConfirmation', 'actions'],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    res.status(200).json(JSON.parse(rawText));
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'AI Studio Copilot request failed.';
    res.status(500).json({error: errMsg});
  }
}

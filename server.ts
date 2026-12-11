import 'dotenv/config';
import express from 'express';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI, Type} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.use(express.json({limit: '1mb'}));

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.get('/api/health', (_req, res) => {
  res.json({status: 'ok', service: 'fr-wallet-cloud'});
});

app.post('/api/ai/copilot', async (req, res) => {
  try {
    const {prompt, language, contextSummary, currentStudioState} = req.body ?? {};
    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 4000) {
      res.status(400).json({error: 'Prompt must be a non-empty string under 4000 characters.'});
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(400).json({
        error:
          'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to use the AI Studio Copilot.',
      });
      return;
    }

    const systemInstruction = `You are the FR Wallet Cloud AI Live Studio Copilot.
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

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: JSON.stringify({
        userPrompt: prompt,
        preferredLanguage: language || 'en',
        financialContext: contextSummary || {},
        studioState: currentStudioState || {},
      }),
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description: 'Concise response explaining the changes or financial answer in the user language.',
            },
            requiresConfirmation: {
              type: Type.BOOLEAN,
              description: 'True if actions mutate financial database records.',
            },
            actions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: {
                    type: Type.STRING,
                    description:
                      'One of SET_THEME, SET_CARD_VIEW, UPDATE_EXCEL_COLUMNS, TOGGLE_CARD_VISIBILITY, REORDER_CARDS, CREATE_CUSTOM_WIDGET, CUSTOMIZE_CARD, MAKE_ALL_CARDS_EXCEL, SET_DASHBOARD_MODE, RESTORE_REFERENCE_DESIGN, ADD_RECORD, UPDATE_RECORD, DELETE_RECORD, CREATE_CUSTOM_REPORT, NAVIGATE_SECTION, ANALYZE_FINANCES',
                  },
                  description: {
                    type: Type.STRING,
                    description: 'Short plain-language description of this change.',
                  },
                  payloadJson: {
                    type: Type.STRING,
                    description: 'Valid JSON string matching the action payload schema.',
                  },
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
    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'AI Studio Copilot request failed.';
    const status =
      errMsg.includes('API_KEY_INVALID') || errMsg.includes('400')
        ? 400
        : errMsg.includes('PERMISSION_DENIED') || errMsg.includes('403')
          ? 403
          : errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('429')
            ? 429
            : 500;
    res.status(status).json({error: errMsg});
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FR Wallet Cloud server listening on port ${PORT}`);
  });
}

startServer();

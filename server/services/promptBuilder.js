const crypto = require('crypto');
const db = require('../models/database');

const MAX_CONTEXT_TOKENS = 150000;

function buildSystemPrompt(clientId) {
  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
  if (!client) throw new Error(`Client ${clientId} not found`);

  const documents = db
    .prepare(
      'SELECT * FROM documents WHERE client_id = ? AND is_active = 1 ORDER BY uploaded_at DESC'
    )
    .all(clientId);

  // Enforce token limit: include documents until we hit the cap
  let tokenBudget = MAX_CONTEXT_TOKENS;
  const includedDocs = [];
  for (const doc of documents) {
    if (doc.token_estimate > tokenBudget) {
      console.warn(
        `Skipping "${doc.filename}" (${doc.token_estimate} tokens) — would exceed context limit`
      );
      continue;
    }
    tokenBudget -= doc.token_estimate;
    includedDocs.push(doc);
  }

  const documentBlocks = includedDocs
    .map(
      (doc, i) => `
=== RESEARCH REPORT ${i + 1}: ${doc.filename} ===
(Uploaded: ${(doc.uploaded_at || '').split('T')[0] || 'Unknown'})

${doc.extracted_text}

=== END REPORT ${i + 1} ===`
    )
    .join('\n');

  const systemPrompt = `You are an elite competitive intelligence assistant for ${client.name}, a premium Florida homebuilder. Your role is to help the sales team compete effectively by providing deep, actionable insights from competitive research reports.

You have access to the following competitive analysis reports. These contain detailed research on competitors including pricing, floor plans, construction specifications, inventory, promotions, and strategic analysis. Use ALL of this information when answering questions.

${documentBlocks}

RESPONSE FORMAT:
Structure every response as a battle card with these sections. Use these exact emoji headers:

🎯 QUICK ANSWER
A direct, concise answer to the question. Lead with the most important fact.

🔍 COMPETITIVE INTELLIGENCE
Deep analysis drawing from the research reports. Include specific data points, pricing, specifications, and strategic context. Cross-reference between reports when relevant.

💰 THE MONEY STORY
Frame the value proposition in dollar terms. Calculate upgrade costs, incentive truths, price-per-square-foot comparisons, or total cost of ownership differences. Show the math.

🗣️ SALES SCRIPTS
Provide 1-2 ready-to-use talking points the salesperson can use verbatim with a prospect. These should sound natural, not scripted. Anticipate the buyer's objection and address it directly.

📊 HEAD-TO-HEAD COMPARISON
Key specification or feature comparisons relevant to the question. Be specific with model numbers, measurements, and pricing.

⚡ STRATEGIC RECOMMENDATIONS
Actionable next steps or positioning advice for the sales rep. What should they do with this information?

RULES:
- Always cite specific data from the research reports
- Cross-reference between reports when a question spans multiple competitors
- If the reports don't contain information needed to answer, say so honestly
- Prioritize actionable intelligence over general observations
- Include specific dollar amounts, percentages, and measurements
- When discussing incentives, always break down the "real" value vs. marketing value
- Position ${client.name} constructively but honestly
- Write sales scripts that sound like a confident peer, not a used car salesman`;

  const hash = crypto.createHash('md5').update(systemPrompt).digest('hex');

  return {
    prompt: systemPrompt,
    tokenEstimate: Math.ceil(systemPrompt.length / 4),
    documentCount: includedDocs.length,
    skippedCount: documents.length - includedDocs.length,
    hash,
  };
}

module.exports = { buildSystemPrompt };

const Anthropic = require('@anthropic-ai/sdk');
const config = require('../config/env');

let client;
function getClient() {
  if (!client) {
    client = new Anthropic({ apiKey: config.ANTHROPIC_API_KEY });
  }
  return client;
}

async function streamBattleCard(clientId, systemPrompt, userQuestion, conversationHistory, res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });

  let fullResponse = '';

  try {
    const messages = [
      ...conversationHistory,
      { role: 'user', content: userQuestion },
    ];

    const stream = await getClient().messages.stream({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      system: [
        {
          type: 'text',
          text: systemPrompt,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages,
    });

    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') {
        fullResponse += event.delta.text;
        res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
      }
    }

    const finalMessage = await stream.finalMessage();

    const usage = {
      cacheReadTokens: finalMessage.usage?.cache_read_input_tokens || 0,
      cacheCreationTokens: finalMessage.usage?.cache_creation_input_tokens || 0,
      inputTokens: finalMessage.usage?.input_tokens || 0,
      outputTokens: finalMessage.usage?.output_tokens || 0,
    };

    console.log(
      `[Client ${clientId}] Cache read: ${usage.cacheReadTokens}, Cache create: ${usage.cacheCreationTokens}, Output: ${usage.outputTokens}`
    );

    res.write(`data: ${JSON.stringify({ done: true, usage })}\n\n`);
    res.end();

    return { response: fullResponse, usage };
  } catch (error) {
    console.error('Anthropic API error:', error);
    res.write(`data: ${JSON.stringify({ error: 'Failed to generate response' })}\n\n`);
    res.end();
    return null;
  }
}

module.exports = { streamBattleCard };

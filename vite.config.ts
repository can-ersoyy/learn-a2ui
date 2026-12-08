/// <reference types="vitest/config" />
import {defineConfig, loadEnv, type Plugin} from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Optional dev-server middleware serving `POST /api/a2ui`.
 * When `GEMINI_API_KEY` or `OPENAI_API_KEY` is configured in `.env.local`,
 * forwards the A2UI v1.0 prompt to the LLM and parses the returned JSONL envelopes.
 * When unconfigured, returns 503 so the client falls back cleanly to the Local A2UI Agent.
 */
function a2uiLiveApiPlugin(): Plugin {
  return {
    name: 'learn-a2ui-live-api',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');

      server.middlewares.use('/api/a2ui', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({error: 'Method not allowed'}));
          return;
        }

        const geminiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY;
        const openaiKey = env.OPENAI_API_KEY || process.env.OPENAI_API_KEY;

        if (!geminiKey && !openaiKey) {
          res.statusCode = 503;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: 'No GEMINI_API_KEY or OPENAI_API_KEY configured in .env.local',
            }),
          );
          return;
        }

        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
            systemPrompt: string;
            userPrompt: string;
          };

          let rawText = '';

          if (geminiKey) {
            const model = env.GEMINI_MODEL || process.env.GEMINI_MODEL || 'gemini-2.5-flash';
            const apiRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
              {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({
                  systemInstruction: {parts: [{text: body.systemPrompt}]},
                  contents: [{role: 'user', parts: [{text: body.userPrompt}]}],
                  generationConfig: {temperature: 0.2},
                }),
              },
            );
            if (!apiRes.ok) {
              throw new Error(`Gemini API returned ${apiRes.status}`);
            }
            const json = (await apiRes.json()) as {
              candidates?: Array<{content?: {parts?: Array<{text?: string}>}}>;
            };
            rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
          } else if (openaiKey) {
            const model = env.OPENAI_MODEL || process.env.OPENAI_MODEL || 'gpt-4.1-mini';
            const apiRes = await fetch('https://api.openai.com/v1/chat/completions', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${openaiKey}`,
              },
              body: JSON.stringify({
                model,
                temperature: 0.2,
                messages: [
                  {role: 'system', content: body.systemPrompt},
                  {role: 'user', content: body.userPrompt},
                ],
              }),
            });
            if (!apiRes.ok) {
              throw new Error(`OpenAI API returned ${apiRes.status}`);
            }
            const json = (await apiRes.json()) as {
              choices?: Array<{message?: {content?: string}}>;
            };
            rawText = json.choices?.[0]?.message?.content ?? '';
          }

          // Parse JSONL lines (stripping any accidental markdown fences)
          const messages = rawText
            .replace(/```[a-z]*\n?/gi, '')
            .replace(/```/g, '')
            .split('\n')
            .map(line => line.trim())
            .filter(line => line.startsWith('{') && line.endsWith('}'))
            .map(line => JSON.parse(line));

          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({messages}));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({error: err instanceof Error ? err.message : String(err)}));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), a2uiLiveApiPlugin()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
});

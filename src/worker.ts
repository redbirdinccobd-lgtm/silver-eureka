export interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
  GEMINI_API_KEY?: string;
  RESEND_API_KEY?: string;
  SMTP_FROM?: string;
  BACKEND_ORIGIN?: string;
}

function escapeHtml(text: unknown): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function corsHeaders(request: Request): Headers {
  const headers = new Headers();
  headers.set('Access-Control-Allow-Origin', request.headers.get('Origin') || '*');
  headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  return headers;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Handle OPTIONS CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(request)
      });
    }

    // Health probes (Cloud Run / Cloudflare health check compatibility)
    if (url.pathname === '/healthz' || url.pathname === '/_ah/health') {
      const headers = corsHeaders(request);
      headers.set('Content-Type', 'application/json');
      return new Response(JSON.stringify({ ok: true, runtime: 'cloudflare-worker' }), {
        status: 200,
        headers
      });
    }

    // API: Health status & diagnostics
    if (url.pathname === '/api/health') {
      const headers = corsHeaders(request);
      headers.set('Content-Type', 'application/json');
      return new Response(
        JSON.stringify({
          ok: true,
          service: 'Redbird International B2B Export Platform',
          runtime: 'Cloudflare Worker Edge',
          environment: 'production',
          aiConfigured: Boolean(env.GEMINI_API_KEY),
          emailConfigured: Boolean(env.RESEND_API_KEY),
          emailProvider: env.RESEND_API_KEY ? 'resend' : 'none',
          backendProxy: Boolean(env.BACKEND_ORIGIN),
          endpoints: [
            '/healthz',
            '/api/health',
            '/api/send-document',
            '/api/ai/analyze-inquiry',
            '/api/ai/draft-reply',
            '/api/ai/screen-agent'
          ]
        }),
        { status: 200, headers }
      );
    }

    // Proxy to external backend if BACKEND_ORIGIN is set
    if (env.BACKEND_ORIGIN && url.pathname.startsWith('/api/')) {
      const backendUrl = new URL(url.pathname + url.search, env.BACKEND_ORIGIN);
      const newReq = new Request(backendUrl.toString(), request);
      return fetch(newReq);
    }

    // API: Send Document / Email Dispatch
    if (url.pathname === '/api/send-document' && request.method === 'POST') {
      const headers = corsHeaders(request);
      headers.set('Content-Type', 'application/json');

      try {
        const body: any = await request.json().catch(() => ({}));
        const {
          to,
          subject,
          recipientName,
          recipientCompany,
          documentId,
          documentTitle,
          verificationUrl,
          summaryText,
          bodyText
        } = body;

        if (!to || typeof to !== 'string' || !to.includes('@')) {
          return new Response(
            JSON.stringify({ error: 'Valid recipient email address is required.' }),
            { status: 400, headers }
          );
        }

        const safeSubject =
          typeof subject === 'string' && subject.trim()
            ? subject.trim()
            : `Redbird International · ${documentTitle || 'Official Export Correspondence'} (${documentId || 'Ref'})`;

        const plainBody = [
          `Dear ${recipientName || 'Valued Trade Partner'},`,
          '',
          bodyText ||
            `Please find your official export documentation prepared by Redbird International${recipientCompany ? ` for ${recipientCompany}` : ''}.`,
          '',
          documentId ? `Document Reference ID: ${documentId}` : '',
          documentTitle ? `Paper Classification: ${documentTitle}` : '',
          summaryText ? `Consignment Summary: ${summaryText}` : '',
          verificationUrl ? `Online QR Verification Link: ${verificationUrl}` : '',
          '',
          'Export Operations Directorate',
          'Redbird International · Uttara, Dhaka-1230, Bangladesh'
        ]
          .filter(Boolean)
          .join('\n');

        const htmlBody = `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#071426; color:#f1f5f9; padding:28px;">
            <div style="max-width:620px; margin:0 auto; background:#102647; border:1px solid rgba(255,255,255,0.12); border-radius:14px; padding:28px;">
              <p style="margin:0 0 8px; font-size:11px; letter-spacing:2px; text-transform:uppercase; color:#E4A0A5; font-weight:700;">Redbird International · Export Operations</p>
              <h2 style="margin:0 0 16px; color:#ffffff; font-size:20px;">${escapeHtml(documentTitle || safeSubject)}</h2>
              <p style="margin:0 0 14px; color:#e2e8f0; font-size:14px; line-height:1.6;">Dear ${escapeHtml(recipientName || 'Valued Partner')},</p>
              <p style="margin:0 0 18px; color:#cbd5e1; font-size:14px; line-height:1.65; white-space:pre-line;">${escapeHtml(
                bodyText ||
                  `Please find below your official export communication${recipientCompany ? ` for ${recipientCompany}` : ''}.`
              )}</p>
              ${
                documentId || summaryText
                  ? `<div style="background:#071426; border:1px solid rgba(18,169,201,0.3); border-radius:10px; padding:14px 16px; margin-bottom:18px; font-size:12px;">
                      ${documentId ? `<p style="margin:0 0 6px; color:#12A9C9; font-family:monospace;"><strong>SERIAL:</strong> ${escapeHtml(documentId)}</p>` : ''}
                      ${summaryText ? `<p style="margin:0; color:#cbd5e1;">${escapeHtml(summaryText)}</p>` : ''}
                    </div>`
                  : ''
              }
              ${
                verificationUrl
                  ? `<p style="margin:0 0 20px;"><a href="${escapeHtml(verificationUrl)}" style="display:inline-block; background:#C86D78; color:#ffffff; text-decoration:none; padding:10px 18px; border-radius:8px; font-size:12px; font-weight:700;">Verify Document Online ↗</a></p>`
                  : ''
              }
              <p style="margin:0; font-size:12px; color:#94a3b8; border-top:1px solid rgba(255,255,255,0.08); padding-top:14px;">
                Export Operations Directorate · Redbird International · Dhaka, Bangladesh
              </p>
            </div>
          </div>
        `;

        const fromAddress = env.SMTP_FROM || 'Redbird International <export@redbird-international.com>';

        if (env.RESEND_API_KEY) {
          const resendRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${env.RESEND_API_KEY}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              from: fromAddress,
              to: [to.trim()],
              subject: safeSubject,
              text: plainBody,
              html: htmlBody
            })
          });

          const resendData: any = await resendRes.json().catch(() => ({}));
          if (!resendRes.ok) {
            return new Response(
              JSON.stringify({
                sent: false,
                configured: true,
                error: resendData?.message || 'Resend dispatch failed.'
              }),
              { status: 502, headers }
            );
          }

          return new Response(
            JSON.stringify({
              sent: true,
              configured: true,
              provider: 'resend',
              messageId: resendData?.id || null
            }),
            { status: 200, headers }
          );
        }

        // Resend key not set in Worker secrets: return structured draft for 1-click .eml download
        return new Response(
          JSON.stringify({
            sent: false,
            configured: false,
            provider: 'none',
            message:
              'RESEND_API_KEY is not configured in Cloudflare Worker secrets yet. Add RESEND_API_KEY via `wrangler secret put RESEND_API_KEY` for 1-click edge email dispatch.',
            emlDraft: `To: ${to.trim()}\nSubject: ${safeSubject}\nContent-Type: text/plain; charset=utf-8\n\n${plainBody}`
          }),
          { status: 200, headers }
        );
      } catch (err: any) {
        return new Response(
          JSON.stringify({ sent: false, error: err?.message || 'Internal edge error dispatching email' }),
          { status: 500, headers }
        );
      }
    }

    // API: AI Inquiry Analysis
    if (url.pathname === '/api/ai/analyze-inquiry' && request.method === 'POST') {
      const headers = corsHeaders(request);
      headers.set('Content-Type', 'application/json');

      if (!env.GEMINI_API_KEY) {
        return new Response(
          JSON.stringify({ error: 'GEMINI_API_KEY is not configured in Cloudflare Worker secrets.' }),
          { status: 503, headers }
        );
      }

      try {
        const { inquiry, availableProducts } = (await request.json().catch(() => ({}))) as any;
        const catalogSummary = Array.isArray(availableProducts)
          ? availableProducts
              .map(
                (p: any) =>
                  `ID ${p.id}: ${p.brand} ${p.name} ($${p.price}, Available: ${p.availableQty} pcs, MOQ: ${p.moq})`
              )
              .join('\n')
          : '';

        const prompt = `You are the chief export business intelligence officer at Redbird International, a premier global garments export & manufacturing hub in Dhaka, Bangladesh.
Analyze this international buyer inquiry and output ONLY valid JSON without markdown fences.

Buyer Information:
- Company: ${inquiry?.company || 'Not specified'} (${inquiry?.country || 'International'})
- Inquiry Type: ${inquiry?.inquiryType || 'General'}
- Category: ${inquiry?.category || 'Garments'}
- Approximate Volume: ${inquiry?.orderQuantity || 'Not specified'}
- Message: "${inquiry?.message || ''}"

Available Redbird Inventory:
${catalogSummary}

Respond strictly with JSON matching this structure:
{
  "intent": "Concise 1-sentence buyer intent summary",
  "priority": "Urgent" | "High" | "Normal",
  "estimatedVolumeUSD": "$X,XXX - $XX,XXX",
  "recommendedStockMatches": ["Brand/Product 1", "Brand/Product 2"],
  "suggestedNextStep": "Specific concrete action for Redbird export director"
}`;

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }]
            })
          }
        );

        const geminiData: any = await geminiRes.json();
        const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanJson);
        return new Response(JSON.stringify(parsed), { status: 200, headers });
      } catch (err: any) {
        return new Response(
          JSON.stringify({ error: err?.message || 'Failed to analyze inquiry' }),
          { status: 500, headers }
        );
      }
    }

    // API: AI Draft Reply
    if (url.pathname === '/api/ai/draft-reply' && request.method === 'POST') {
      const headers = corsHeaders(request);
      headers.set('Content-Type', 'application/json');

      if (!env.GEMINI_API_KEY) {
        return new Response(
          JSON.stringify({ error: 'GEMINI_API_KEY is not configured in Cloudflare Worker secrets.' }),
          { status: 503, headers }
        );
      }

      try {
        const { inquiry, matchedProduct } = (await request.json().catch(() => ({}))) as any;
        const prompt = `Write a formal international B2B export correspondence from Redbird International (Dhaka, Bangladesh) to a prospective international garments buyer.

Buyer Details:
- Name: ${inquiry?.name || 'Valued Buyer'}
- Company: ${inquiry?.company || 'Your Firm'}
- Country: ${inquiry?.country || 'Overseas'}
- Inquiry Type: ${inquiry?.inquiryType || 'Trade Inquiry'}
- Request: "${inquiry?.message || ''}"
${matchedProduct ? `- Matched Lot: ${matchedProduct.brand} ${matchedProduct.name} ($${matchedProduct.price}/pc, MOQ: ${matchedProduct.moq})` : ''}

Style: Prestigious, authoritative, trustworthy, British-international business English. Emphasize fabric specification authenticity, AQL 1.5 inspection, FOB Chittagong or CIF delivery, private-label readiness, and full packing list availability. Keep it under 250 words. Sign off as 'Export Operations Directorate, Redbird International'.`;

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }]
            })
          }
        );

        const geminiData: any = await geminiRes.json();
        const reply = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
        return new Response(JSON.stringify({ reply }), { status: 200, headers });
      } catch (err: any) {
        return new Response(
          JSON.stringify({ error: err?.message || 'Failed to draft reply' }),
          { status: 500, headers }
        );
      }
    }

    // API: AI Screen Agent
    if (url.pathname === '/api/ai/screen-agent' && request.method === 'POST') {
      const headers = corsHeaders(request);
      headers.set('Content-Type', 'application/json');

      if (!env.GEMINI_API_KEY) {
        return new Response(
          JSON.stringify({ error: 'GEMINI_API_KEY is not configured in Cloudflare Worker secrets.' }),
          { status: 503, headers }
        );
      }

      try {
        const { instruction, rolePersona, imageBase64, mimeType, opsContext } =
          (await request.json().catch(() => ({}))) as any;

        const systemDirective = `You are Redbird International's Live Operations AI Agent acting in the role of: ${rolePersona || 'Export Operations Director'}.
You are observing the administrator's shared screen in real time alongside live company operational telemetry:
${JSON.stringify(opsContext || {}, null, 2)}

Analyze what is visible on screen (if an image frame is provided) and respond concisely, directly, and practically.
Output ONLY valid JSON (no markdown fences) with this schema:
{
  "observation": "1-2 sentences describing what you see on screen or in current ops state",
  "answer": "Clear, actionable executive response to the user's command or proactive guidance",
  "recommendedTab": "documents" | "finance" | "hr" | "suppliers" | "inquiries" | "ai_agent" | "registry" | "none",
  "recommendedActionLabel": "Short button label if an action applies, else empty string"
}`;

        const parts: any[] = [
          { text: `${systemDirective}\n\nAdmin Instruction: ${instruction || 'Inspect current shared screen and advise next operational step.'}` }
        ];

        if (imageBase64 && typeof imageBase64 === 'string') {
          const cleaned = imageBase64.replace(/^data:image\/[a-zA-Z]+;base64,/, '');
          parts.push({
            inlineData: {
              mimeType: mimeType || 'image/jpeg',
              data: cleaned
            }
          });
        }

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts }]
            })
          }
        );

        const geminiData: any = await geminiRes.json();
        const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
        try {
          const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
          const parsed = JSON.parse(cleaned);
          return new Response(JSON.stringify(parsed), { status: 200, headers });
        } catch {
          return new Response(
            JSON.stringify({
              observation: 'Live screen frame processed.',
              answer: rawText || 'Analysis completed.',
              recommendedTab: 'none',
              recommendedActionLabel: ''
            }),
            { status: 200, headers }
          );
        }
      } catch (err: any) {
        return new Response(
          JSON.stringify({ error: err?.message || 'AI Screen Agent error' }),
          { status: 500, headers }
        );
      }
    }

    // Default: Serve frontend static SPA assets via env.ASSETS
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Asset binding not configured.', { status: 500 });
  }
};

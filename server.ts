import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '15mb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// CORS headers so Cloudflare Pages or custom domains can seamlessly connect to Cloud Run APIs
app.use('/api', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  return next();
});

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

// Health check & API Discovery (including Cloud Run / App Hosting probe aliases)
app.get(['/healthz', '/_ah/health'], (_req, res) => {
  res.status(200).json({ ok: true });
});

app.get('/api/health', (req, res) => {
  const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  const hasResend = Boolean(process.env.RESEND_API_KEY);
  res.json({
    ok: true,
    cloudRunReady: true,
    service: 'Redbird International B2B Export Platform',
    customDomain: 'redbird-international.com',
    activeHost: req.get('host') || 'localhost',
    port: PORT,
    environment: process.env.NODE_ENV || 'development',
    nodeVersion: process.version,
    uptimeSeconds: Math.round(process.uptime()),
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    emailConfigured: hasSmtp || hasResend,
    emailProvider: hasResend ? 'resend' : hasSmtp ? 'smtp' : 'none',
    endpoints: [
      '/healthz',
      '/api/health',
      '/api/send-document',
      '/api/ai/analyze-inquiry',
      '/api/ai/draft-reply',
      '/api/ai/screen-agent'
    ]
  });
});

function escapeHtml(text: unknown): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Server-side Transactional Email Dispatch (Supports Resend API or SMTP via Nodemailer)
app.post('/api/send-document', async (req, res) => {
  try {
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
    } = req.body || {};

    if (!to || typeof to !== 'string' || !to.includes('@')) {
      return res.status(400).json({ error: 'Valid recipient email address is required.' });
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

    const fromAddress = process.env.SMTP_FROM || 'Redbird International <export@redbird-international.com>';

    // Provider 1: Resend HTTPS API
    if (process.env.RESEND_API_KEY) {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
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
      const resendData = await resendRes.json().catch(() => ({}));
      if (!resendRes.ok) {
        return res.status(502).json({
          sent: false,
          configured: true,
          error: (resendData as any)?.message || 'Resend dispatch failed.'
        });
      }
      return res.json({ sent: true, configured: true, provider: 'resend', messageId: (resendData as any)?.id || null });
    }

    // Provider 2: Standard Business SMTP via Nodemailer
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      const portNum = Number(process.env.SMTP_PORT || 587);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: portNum,
        secure: portNum === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });

      const info = await transporter.sendMail({
        from: fromAddress,
        to: to.trim(),
        subject: safeSubject,
        text: plainBody,
        html: htmlBody
      });

      return res.json({ sent: true, configured: true, provider: 'smtp', messageId: info.messageId });
    }

    // Not configured yet: return structured readiness message + downloadable EML draft content
    return res.status(200).json({
      sent: false,
      configured: false,
      provider: 'none',
      message:
        'SMTP / Resend credentials are not set on the server yet. Add SMTP_HOST, SMTP_USER, SMTP_PASS or RESEND_API_KEY in Cloud Run environment variables for 1-click auto dispatch.',
      emlDraft: `To: ${to.trim()}\nSubject: ${safeSubject}\nContent-Type: text/plain; charset=utf-8\n\n${plainBody}`
    });
  } catch (err: any) {
    console.error('Server send-document error:', err);
    return res.status(500).json({ sent: false, error: err?.message || 'Failed to dispatch email.' });
  }
});

// Server-side Inquiry Analysis
app.post('/api/ai/analyze-inquiry', async (req, res) => {
  const client = getGeminiClient();
  if (!client) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server environment.'
    });
  }

  try {
    const { inquiry, availableProducts } = req.body;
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

    const response = await client.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt
    });

    const text = (response.text || '').trim();
    const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    return res.json(parsed);
  } catch (err: any) {
    console.error('Server analyze-inquiry error:', err);
    return res.status(500).json({ error: err?.message || 'Failed to analyze buyer inquiry' });
  }
});

// Server-side Correspondence Drafter
app.post('/api/ai/draft-reply', async (req, res) => {
  const client = getGeminiClient();
  if (!client) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server environment.'
    });
  }

  try {
    const { inquiry, matchedProduct } = req.body;
    const prompt = `Write a formal international B2B export correspondence from Redbird International (Dhaka, Bangladesh) to a prospective international garments buyer.

Buyer Details:
- Name: ${inquiry?.name || 'Valued Buyer'}
- Company: ${inquiry?.company || 'Your Firm'}
- Country: ${inquiry?.country || 'Overseas'}
- Inquiry Type: ${inquiry?.inquiryType || 'Trade Inquiry'}
- Request: "${inquiry?.message || ''}"
${matchedProduct ? `- Matched Lot: ${matchedProduct.brand} ${matchedProduct.name} ($${matchedProduct.price}/pc, MOQ: ${matchedProduct.moq})` : ''}

Style: Prestigious, authoritative, trustworthy, British-international business English. Emphasize fabric specification authenticity, AQL 1.5 inspection, FOB Chittagong or CIF delivery, private-label readiness, and full packing list availability. Keep it under 250 words. Sign off as 'Export Operations Directorate, Redbird International'.`;

    const response = await client.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt
    });

    return res.json({ reply: (response.text || '').trim() });
  } catch (err: any) {
    console.error('Server draft-reply error:', err);
    return res.status(500).json({ error: err?.message || 'Failed to draft inquiry reply' });
  }
});

// Live Multimodal Screen-Share AI Agent Endpoint
app.post('/api/ai/screen-agent', async (req, res) => {
  const client = getGeminiClient();
  if (!client) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in server secrets. Configure GEMINI_API_KEY in Settings > Secrets to activate live AI vision.'
    });
  }

  try {
    const { instruction, rolePersona, imageBase64, mimeType, opsContext } = req.body;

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

    const parts: any[] = [{ text: `${systemDirective}\n\nAdmin Instruction: ${instruction || 'Inspect current shared screen and advise next operational step.'}` }];

    if (imageBase64 && typeof imageBase64 === 'string') {
      const cleanedBase64 = imageBase64.replace(/^data:image\/[a-zA-Z]+;base64,/, '');
      parts.push({
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: cleanedBase64
        }
      });
    }

    const response = await client.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [{ role: 'user', parts }]
    });

    const rawText = (response.text || '').trim();
    try {
      const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      return res.json(parsed);
    } catch {
      return res.json({
        observation: 'Live screen frame processed.',
        answer: rawText || 'Analysis completed.',
        recommendedTab: 'none',
        recommendedActionLabel: ''
      });
    }
  } catch (err: any) {
    console.error('Server screen-agent error:', err);
    return res.status(500).json({ error: err?.message || 'AI Screen Agent execution error' });
  }
});

async function startServer() {
  const distPath = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distPath, 'index.html');
  let viteMounted = false;

  if (process.env.NODE_ENV !== 'production') {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa'
      });
      app.use(vite.middlewares);
      viteMounted = true;
    } catch (err) {
      console.warn('Vite dev middleware unavailable, falling back to static dist build:', err);
    }
  }

  if (!viteMounted) {
    if (fs.existsSync(distPath)) {
      app.use(
        '/assets',
        express.static(path.join(distPath, 'assets'), {
          maxAge: '1y',
          immutable: true
        })
      );
      app.use(
        express.static(distPath, {
          index: false,
          setHeaders: (res, filePath) => {
            if (filePath.endsWith('.html')) {
              res.setHeader('Cache-Control', 'no-cache');
            }
          }
        })
      );
    }
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api')) {
        if (req.path.startsWith('/admin')) {
          res.setHeader('X-Robots-Tag', 'noindex, nofollow');
          res.setHeader('Cache-Control', 'no-store');
        } else {
          res.setHeader('Cache-Control', 'no-cache');
        }
        if (fs.existsSync(distIndex)) {
          return res.sendFile(distIndex);
        }
        return res.status(503).send('Production bundle not found. Run npm run build first.');
      }
      return next();
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Redbird International server running on http://0.0.0.0:${PORT}`);
  });

  const gracefulShutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down Cloud Run HTTP server gracefully...`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 8000).unref();
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

startServer();

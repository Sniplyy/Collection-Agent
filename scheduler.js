/* eslint-env node */
/**
 * AI Fundraising Machine — Node.js Autonomous Scheduler
 * ======================================================
 * Drop-in replacement for the Python script.
 * Runs without a browser — perfect for VPS / cron / PM2.
 *
 * Setup:
 *   npm install node-fetch nodemailer dotenv node-cron
 *   cp .env.example .env   (fill in values)
 *   node scheduler.js      (run once)
 *   node scheduler.js --schedule   (run on cron schedule)
 */

import "dotenv/config";
import fetch from "node-fetch";
import nodemailer from "nodemailer";
import cron from "node-cron";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Config ─────────────────────────────────────────────────────────────────
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const CLAUDE_API_KEY = process.env.CLAUDE_API_KEY;
const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = parseInt(process.env.SMTP_PORT || "587");
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASSWORD = process.env.SMTP_PASSWORD;
const NGO_FROM_EMAIL = process.env.NGO_FROM_EMAIL || SMTP_USER;
const NGO_DESCRIPTION = process.env.NGO_DESCRIPTION ||
  "We are an NGO focused on grassroots sports development, providing coaching and opportunities to underprivileged athletes.";

// Cron schedule: default = every Monday at 9:00 AM
// See https://crontab.guru for schedule syntax
const CRON_SCHEDULE = process.env.CRON_SCHEDULE || "0 9 * * 1";

const REGION = process.argv.includes("--region")
  ? process.argv[process.argv.indexOf("--region") + 1]
  : (process.env.DEFAULT_REGION || "Global");

const SECTOR = process.argv.includes("--sector")
  ? process.argv[process.argv.indexOf("--sector") + 1]
  : (process.env.DEFAULT_SECTOR || "sports education");

// ─── Logging ─────────────────────────────────────────────────────────────────
const logFile = fs.createWriteStream(path.join(__dirname, "fundraise_ai.log"), { flags: "a" });
function log(level, msg) {
  const line = `${new Date().toISOString()} [${level}] ${msg}`;
  console.log(line);
  logFile.write(line + "\n");
}
const info = (m) => log("INFO", m);
const warn = (m) => log("WARN", m);
const error = (m) => log("ERROR", m);

// ─── Retry helper ─────────────────────────────────────────────────────────────
async function withRetry(fn, retries = 3, delayMs = 2000) {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt < retries - 1) {
        warn(`Attempt ${attempt + 1} failed: ${e.message}. Retrying in ${delayMs}ms...`);
        await new Promise((r) => setTimeout(r, delayMs));
      } else {
        throw e;
      }
    }
  }
}

// ─── Gemini ───────────────────────────────────────────────────────────────────
const COLUMNS = [
  "Company Name", "Industry Sector", "HQ Country",
  "Estimated Donation (USD)", "NGO Supported", "Donation Type",
  "Contact Email", "Contact Name", "Website", "CSR Page URL", "Verification Status",
];

async function callGemini(region, sector) {
  const colHeader = COLUMNS.join(" | ");
  const prompt = `You are a corporate CSR research assistant helping an Indian NGO find donor companies.

Target company criteria:
- Net Worth: Rs 500 crore or more
- Annual Turnover: Rs 1,000 crore or more
- Net Profit: Rs 5 crore or more
- CSR/donation history: any amount from Rs 20,000 upward
- Sector interest: ${sector || "sports, education, youth development"}
- Region: ${region || "India"}

NGO context: ${NGO_DESCRIPTION}

Find 8-12 REAL companies (Indian or India-operating) that match the above criteria and have donated to NGOs.

Output ONLY the markdown table with NO intro text, NO explanation, NO conclusion:
| ${colHeader} |

Rules:
- Convert INR to USD at 1 USD = 83 INR for Estimated Donation
- Use "csr@company.com" format if exact contact email unknown
- Verification Status must be exactly: Verified, Estimated, or Public Record
- Include both large donors (Rs 1 crore+) and small donors (Rs 20,000 to Rs 5 lakh)
- Output ONLY the raw table, nothing before or after`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

  info(`Calling Gemini API for region=${region}, sector=${sector}`);
  return withRetry(async () => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err?.error?.message || `Gemini HTTP ${res.status}`);
    }
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  });
}

// ─── Markdown parser ──────────────────────────────────────────────────────────
function parseMarkdownTable(md) {
  const allLines = md.split("\n").map((l) => l.trim());
  const tableLines = allLines.filter((l) => l.includes("|") && l.length > 2);

  if (tableLines.length < 3) {
    warn("Gemini response did not contain a valid markdown table.");
    // Log first 200 chars to help debug
    warn(`Raw response preview: ${md.slice(0, 200).replace(/\n/g, "|")}`); 
    return [];
  }

  // Find header row — first row with 3+ pipe-separated cells
  const headerIdx = tableLines.findIndex(
    (l) => l.split("|").filter((c) => c.trim()).length >= 3
  );
  if (headerIdx === -1) return [];

  const headers = tableLines[headerIdx].split("|").map((h) => h.trim()).filter(Boolean);

  return tableLines
    .slice(headerIdx + 1)
    .filter((l) => !/^[|\-:\s]+$/.test(l))  // skip separator rows (---|---)
    .map((line) => {
      const cols = line.split("|").map((c) => c.trim()).filter(Boolean);
      const row = {};
      headers.forEach((h, i) => { row[h] = cols[i] || ""; });
      return row;
    })
    .filter((r) => Object.values(r).some((v) => v && v !== "-" && v !== "—"));
}

// ─── Claude ───────────────────────────────────────────────────────────────────
async function callClaude(company) {
  const prompt = `Write a short, personalized NGO fundraising outreach email.

Company: ${company["Company Name"] || "Unknown"}
Industry: ${company["Industry Sector"] || "Unknown"}
Contact: ${company["Contact Name"] || "CSR Team"}
Their known donation: ${company["Estimated Donation (USD)"] || "N/A"}
NGO they supported: ${company["NGO Supported"] || "Various NGOs"}
Our NGO: ${NGO_DESCRIPTION}

Rules:
- Keep under 200 words
- Warm, professional tone
- Reference their industry or previous giving
- Clear single call-to-action

Return ONLY valid JSON (no markdown fences):
{"subject":"...","body":"..."}`;

  const fallback = () => ({
    subject: `Partnership Opportunity — ${company["Company Name"]}`,
    body: `Dear ${company["Contact Name"] || "CSR Team"},\n\nI'm reaching out on behalf of our NGO. Given your company's work in ${company["Industry Sector"] || "your sector"}, we believe there is strong alignment with our mission.\n\n${NGO_DESCRIPTION}\n\nWould you be open to a brief call this week?\n\nWarm regards,\n[Your Name]`,
  });

  try {
    return await withRetry(async () => {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": CLAUDE_API_KEY,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 600,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.error?.message || `Claude HTTP ${res.status}`);
      }
      const data = await res.json();
      const text = data.content?.[0]?.text || "";
      const clean = text.replace(/```json|```/g, "").trim();
      return JSON.parse(clean);
    });
  } catch (e) {
    warn(`Claude failed for ${company["Company Name"]}: ${e.message}. Using fallback template.`);
    return fallback();
  }
}

// ─── SMTP Email ───────────────────────────────────────────────────────────────
const mailer = SMTP_USER && SMTP_PASSWORD
  ? nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: false,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
  })
  : null;

async function sendEmail(to, subject, body) {
  if (!mailer) {
    warn("SMTP not configured — skipping email send");
    return false;
  }
  try {
    await mailer.sendMail({
      from: NGO_FROM_EMAIL,
      to,
      subject,
      text: body,
    });
    info(`✉️  Sent to ${to}: ${subject}`);
    return true;
  } catch (e) {
    error(`Failed to send to ${to}: ${e.message}`);
    return false;
  }
}

// ─── CSV saver ────────────────────────────────────────────────────────────────
function saveToCSV(companies, emailLog) {
  const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);

  if (companies.length) {
    const headers = Object.keys(companies[0]).join(",");
    const rows = companies.map((r) =>
      Object.values(r).map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
    );
    const fname = `donors_${ts}.csv`;
    fs.writeFileSync(fname, [headers, ...rows].join("\n"), "utf8");
    info(`Saved ${companies.length} donors to ${fname}`);
  }

  if (emailLog.length) {
    const headers = Object.keys(emailLog[0]).join(",");
    const rows = emailLog.map((r) =>
      Object.values(r).map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
    );
    const fname = `email_log_${ts}.csv`;
    fs.writeFileSync(fname, [headers, ...rows].join("\n"), "utf8");
    info(`Saved email log to ${fname}`);
  }
}

// ─── Main workflow ────────────────────────────────────────────────────────────
async function runOnce(region = REGION, sector = SECTOR) {
  info(`=== AI Fundraising Run START | region=${region} sector=${sector} ===`);

  // 1. Collect via Gemini
  const md = await callGemini(region, sector);
  const companies = parseMarkdownTable(md);

  if (!companies.length) {
    error("No companies collected — check Gemini response.");
    return;
  }

  info(`Collected ${companies.length} companies. Starting outreach...`);

  const emailLog = [];

  for (const company of companies) {
    const name = company["Company Name"] || "Unknown";
    const email = (company["Contact Email"] || "").trim();

    info(`Processing: ${name}`);

    // 2. Generate email with Claude
    const emailData = await callClaude(company);

    // 3. Send if valid email
    let sent = false;
    if (email && email.includes("@")) {
      sent = await sendEmail(email, emailData.subject, emailData.body);
    } else {
      warn(`No valid email for ${name} — skipping send`);
    }

    emailLog.push({
      company_name: name,
      contact_email: email,
      subject: emailData.subject,
      timestamp_utc: new Date().toISOString(),
      status: sent ? "Sent" : "Skipped",
    });

    // Rate limit delay
    await new Promise((r) => setTimeout(r, 1000));
  }

  // 4. Save results to CSV
  saveToCSV(companies, emailLog);

  info(`=== Run COMPLETE. Processed ${companies.length} companies. ===`);
}

// ─── Entry point ──────────────────────────────────────────────────────────────
if (process.argv.includes("--schedule")) {
  info(`Scheduling run with cron pattern: "${CRON_SCHEDULE}"`);
  cron.schedule(CRON_SCHEDULE, () => runOnce().catch(error));
  info("Scheduler running. Press Ctrl+C to stop.");
} else {
  // Run immediately once
  runOnce().catch((e) => { error(e.message); process.exit(1); });
}

"""
AI Fundraising Machine — Fixed Python Script
============================================
Fixes from original:
 - Replaced Gmail service-account send (needs domain delegation) with SMTP
 - Gemini prompt now specifies exact column names so parsing always works
 - Added per-company error handling so one failure doesn't crash the run
 - Added .env support via python-dotenv
 - Switched to gemini-2.5-flash (faster + cheaper)
 - Added retry logic for API calls
 - Added full structured logging
"""

import os
import time
import datetime as dt
import json
import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import List, Optional
import requests
from dotenv import load_dotenv
import csv
import io

# Load .env file if present
load_dotenv()

# ─── Logging ──────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler("fundraise_ai.log"),
    ]
)
log = logging.getLogger(__name__)

# ─── Config (from .env or environment) ───────────────────────────────────────
GEMINI_API_KEY  = os.getenv("GEMINI_API_KEY")
CLAUDE_API_KEY  = os.getenv("CLAUDE_API_KEY")

# SMTP config (use Gmail App Password, Mailgun SMTP, etc.)
SMTP_HOST       = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT       = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER       = os.getenv("SMTP_USER")          # your Gmail address
SMTP_PASSWORD   = os.getenv("SMTP_PASSWORD")       # Gmail App Password (NOT your login password)
NGO_FROM_EMAIL  = os.getenv("NGO_FROM_EMAIL", SMTP_USER)

# Google Sheets (optional — leave blank to skip)
SPREADSHEET_ID  = os.getenv("SPREADSHEET_ID", "")
GOOGLE_SERVICE_ACCOUNT_FILE = os.getenv("GOOGLE_SERVICE_ACCOUNT_FILE", "service_account.json")

# NGO profile used in emails
NGO_DESCRIPTION = os.getenv("NGO_DESCRIPTION", """
We are an NGO focused on grassroots sports development,
providing coaching and opportunities to underprivileged athletes.
""").strip()

# ─── COLUMN SCHEMA — keep in sync with Gemini prompt ─────────────────────────
COLUMNS = [
    "Company Name",
    "CIN Number",
    "Industry Sector",
    "Sub-Sector",
    "HQ State",
    "HQ City",
    "Company Tier",
    "Donation Amount (₹)",
    "Donation Year",
    "NGO Name",
    "NGO 80G Status (Y/N)",
    "NGO Sector",
    "Donation Type (CSR/Voluntary/Both)",
    "Frequency (One-time/Annual/Multi-year)",
    "Primary Contact Name",
    "Contact Email",
    "Contact Phone",
    "Source URL 1",
    "Source URL 2",
    "Verified Status (Y/N/Pending)",
    "Data Collector",
    "Collection Date",
    "Last Updated"
]


# ─── Retry helper ─────────────────────────────────────────────────────────────
def with_retry(fn, retries=3, delay=15):
    for attempt in range(retries):
        try:
            return fn()
        except Exception as e:
            if attempt < retries - 1:
                log.warning(f"Attempt {attempt + 1} failed: {e}. Retrying in {delay}s...")
                time.sleep(delay)
            else:
                raise


# ─── Gemini ───────────────────────────────────────────────────────────────────
def call_gemini_collect(region: str, sector: Optional[str]) -> str:
    """Call Gemini to find donor companies. Returns raw CSV text."""
    prompt = f"""You are a senior research analyst specializing in corporate CSR and philanthropy in India.

Your task is to identify companies that have donated or invested money into NGOs in India (Donations from ₹20,000 to ₹100 Crores).

Only include companies that meet ALL of the following financial criteria:
• Net Worth ≥ ₹500 Crore
• Turnover ≥ ₹1,000 Crore
• Net Profit ≥ ₹5 Crore

Focus on verifiable corporate donations to NGOs, including:
• CSR donations
• Corporate foundation grants
• Philanthropic contributions
• Partnerships with NGOs
• Annual CSR commitments

Data Requirements
Collect information and structure it into exactly 23 columns matching the following schema:
{','.join(COLUMNS)}

Important Rules
- Only include companies with verifiable NGO donations.
- If donation amount is mentioned as a range or project budget, estimate conservatively and mark Verified Status as Pending.
- If contact details are not available publicly, leave the field blank. Do NOT fabricate data.
- Company Tier definitions: Large (>₹5000Cr), Mid (₹1000–5000Cr), SME (₹100–1000Cr), Startup (<₹100Cr)
- Verified Status: Y (confirmed), N (disproved), Pending (found but not fully confirmed)

Output Format
Return the results as Google Sheets–ready table rows using CSV format. Ensure proper quoting if a field contains a comma.
Do NOT include explanations. Return only structured data rows in raw CSV format (no markdown code blocks, just the raw text!).

Output Requirements
- Generate at least 20 companies per run
- Avoid duplicate companies
- Prefer companies across different sectors

Metadata Fields (Fill automatically):
Data Collector: AI Agent
Collection Date: Today's date
Last Updated: Today's date"""

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={GEMINI_API_KEY}"
    payload = {"contents": [{"parts": [{"text": prompt}]}]}

    def _call():
        r = requests.post(url, json=payload, timeout=60)
        r.raise_for_status()
        data = r.json()
        return data["candidates"][0]["content"]["parts"][0]["text"]

    log.info(f"Calling Gemini for region={region}, sector={sector}")
    return with_retry(_call)


# ─── Markdown parser ──────────────────────────────────────────────────────────
def parse_csv_table(csv_str: str) -> List[dict]:
    """Parse a CSV format string into a list of dicts. Handles markdown code fences if LLM adds them."""
    # Clean markdown fences and empty lines
    lines = [l for l in csv_str.strip().split("\n") if not l.strip().startswith("```") and l.strip()]
    
    if len(lines) < 2:
        log.warning("Gemini response did not contain valid CSV data.")
        log.warning(f"Raw response preview: {csv_str[:300]}")
        return []

    # Parse headers from the first line and normalize them
    raw_headers = next(csv.reader([lines[0]]))
    
    # Process rows mapped to our exact expected COLUMNS
    rows = []
    reader = csv.reader(lines[1:])
    for row_cols in reader:
        row = {}
        # Ensure we don't index out of bounds if a row is malformed
        for i, h in enumerate(COLUMNS):
            row[h] = row_cols[i].strip() if i < len(row_cols) else ""
        if any(row.values()):
            rows.append(row)

    log.info(f"Parsed {len(rows)} company rows from Gemini response")
    return rows


# ─── Claude ───────────────────────────────────────────────────────────────────
def call_claude_email(company: dict) -> dict:
    """Generate a personalized outreach email using Claude."""
    prompt = f"""Write a short, personalized NGO fundraising outreach email.

Company: {company.get("Company Name", "Unknown")}
Industry: {company.get("Industry Sector", "Unknown")}
Contact: {company.get("Primary Contact Name", "CSR Team")}
Their known donation: {company.get("Donation Amount (₹)", "N/A")}
NGO they supported: {company.get("NGO Name", "Various NGOs")}
Our NGO: {NGO_DESCRIPTION}

Rules:
- Keep under 200 words
- Warm, professional tone
- Reference their industry or previous giving
- Clear single call-to-action

Return ONLY valid JSON (no markdown fences):
{{"subject":"...","body":"..."}}"""

    headers = {
        "x-api-key": CLAUDE_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
    }
    payload = {
        "model": "claude-haiku-4-5-20251001",
        "max_tokens": 600,
        "messages": [{"role": "user", "content": prompt}],
    }

    def _call():
        r = requests.post(
            "https://api.anthropic.com/v1/messages",
            headers=headers,
            json=payload,
            timeout=30,
        )
        r.raise_for_status()
        text = r.json()["content"][0]["text"]
        # Strip markdown fences if Claude added them
        clean = text.replace("```json", "").replace("```", "").strip()
        return json.loads(clean)

    try:
        return with_retry(_call)
    except Exception as e:
        log.warning(f"Claude email generation failed: {e}. Using fallback template.")
        return {
            "subject": f"Partnership Opportunity — {company.get('Company Name', 'Your Company')}",
            "body": (
                f"Dear {company.get('Contact Name', 'CSR Team')},\n\n"
                f"I'm reaching out on behalf of our NGO regarding a potential partnership.\n\n"
                f"Given your company's work in {company.get('Industry Sector', 'your sector')} "
                f"and your support of {company.get('NGO Supported', 'community causes')}, "
                f"we believe there is strong alignment with our mission.\n\n"
                f"{NGO_DESCRIPTION}\n\n"
                f"Would you be open to a brief call this week?\n\n"
                f"Warm regards,\n[Your Name]"
            ),
        }


# ─── SMTP Email ───────────────────────────────────────────────────────────────
def send_email_smtp(to_email: str, subject: str, body: str) -> bool:
    """
    Send email via SMTP. Works with:
    - Gmail App Passwords (SMTP_HOST=smtp.gmail.com, PORT=587)
    - Mailgun SMTP
    - Amazon SES SMTP
    - Any standard SMTP relay
    """
    if not all([SMTP_USER, SMTP_PASSWORD]):
        log.warning("SMTP credentials not set — skipping email send")
        return False

    try:
        msg = MIMEMultipart("alternative")
        msg["From"]    = NGO_FROM_EMAIL
        msg["To"]      = to_email
        msg["Subject"] = subject
        msg.attach(MIMEText(body, "plain"))

        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.starttls()
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.send_message(msg)

        log.info(f"✉️  Email sent to {to_email}: {subject}")
        return True

    except Exception as e:
        log.error(f"Failed to send email to {to_email}: {e}")
        return False


# ─── Google Sheets (optional) ─────────────────────────────────────────────────
def get_sheets_service():
    """Build Google Sheets service from service account. Returns None if not configured."""
    if not SPREADSHEET_ID or not os.path.exists(GOOGLE_SERVICE_ACCOUNT_FILE):
        return None
    try:
        from google.oauth2 import service_account
        from googleapiclient.discovery import build
        creds = service_account.Credentials.from_service_account_file(
            GOOGLE_SERVICE_ACCOUNT_FILE,
            scopes=["https://www.googleapis.com/auth/spreadsheets"],
        )
        return build("sheets", "v4", credentials=creds)
    except ImportError:
        log.warning("google-api-python-client not installed. Skipping Sheets integration.")
        return None
    except Exception as e:
        log.warning(f"Could not build Sheets service: {e}")
        return None


def append_to_sheet(service, sheet_name: str, rows: List[list]):
    """Append rows to a Google Sheet."""
    if not service or not rows:
        return
    try:
        service.spreadsheets().values().append(
            spreadsheetId=SPREADSHEET_ID,
            range=f"{sheet_name}!A1",
            valueInputOption="RAW",
            body={"values": rows},
        ).execute()
        log.info(f"Appended {len(rows)} rows to sheet '{sheet_name}'")
    except Exception as e:
        log.error(f"Failed to append to sheet: {e}")


# ─── CSV fallback ─────────────────────────────────────────────────────────────
def save_to_csv(companies: List[dict], email_log: List[dict]):
    """Save results to CSV if Sheets is not configured."""
    import csv

    timestamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%d_%H%M%S")

    # Companies CSV
    if companies:
        fname = f"donors_{timestamp}.csv"
        with open(fname, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=companies[0].keys())
            writer.writeheader()
            writer.writerows(companies)
        log.info(f"Saved {len(companies)} companies to {fname}")

    # Email log CSV
    if email_log:
        fname = f"email_log_{timestamp}.csv"
        with open(fname, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=email_log[0].keys())
            writer.writeheader()
            writer.writerows(email_log)
        log.info(f"Saved email log to {fname}")


# ─── Main workflow ────────────────────────────────────────────────────────────
def run_once(region: str = "Global", sector: str = "sports education"):
    log.info(f"=== Starting AI Fundraising Run | region={region} sector={sector} ===")

    # 1. Collect companies via Gemini
    csv_str = call_gemini_collect(region, sector)
    companies = parse_csv_table(csv_str)

    if not companies:
        log.error("No companies collected. Exiting.")
        return

    # 2. Set up Sheets (optional)
    sheets = get_sheets_service()
    donor_rows  = []
    email_rows  = []

    for company in companies:
        name  = company.get("Company Name", "Unknown")
        email = company.get("Contact Email", "").strip()

        log.info(f"Processing: {name}")

        # 3. Generate email with Claude
        email_data = call_claude_email(company)

        # 4. Send email if we have an address
        sent = False
        if email and "@" in email:
            sent = send_email_smtp(email, email_data["subject"], email_data["body"])
        else:
            log.warning(f"No valid email for {name} — skipping send")

        # 5. Build row data
        donor_rows.append(list(company.values()))
        email_rows.append({
            "company_name":   name,
            "contact_email":  email,
            "subject":        email_data["subject"],
            "timestamp_utc":  dt.datetime.now(dt.timezone.utc).isoformat(),
            "status":         "Sent" if sent else "Skipped",
        })

        # Small delay to respect rate limits
        time.sleep(1)

    # 6. Save results
    if sheets:
        append_to_sheet(sheets, "DonorData",    donor_rows)
        append_to_sheet(sheets, "EmailStatus",  [[v for v in r.values()] for r in email_rows])
    else:
        log.info("Google Sheets not configured — saving to local CSV files instead")
        save_to_csv(companies, email_rows)

    log.info(f"=== Run complete. Processed {len(companies)} companies. ===")


# ─── Entry point ──────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="AI Fundraising Machine")
    parser.add_argument("--region", default="Global",           help="Region to search (e.g. USA, India, Europe)")
    parser.add_argument("--sector", default="sports education", help="NGO focus sector (e.g. education, healthcare)")
    args = parser.parse_args()

    run_once(region=args.region, sector=args.sector)

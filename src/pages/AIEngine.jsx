import { useState, useCallback } from 'react'
import { Zap, Play, Download, Mail, Copy, CheckCircle, XCircle, Clock, AlertCircle, ChevronDown, ChevronUp, RefreshCw, Settings as SettingsIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

// ─── helpers ───────────────────────────────────────────────────────────────
const fmt = (n) => {
  if (!n) return 'N/A'
  const num = parseFloat(String(n).replace(/[^0-9.]/g, ''))
  return isNaN(num) ? n : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(num)
}

function parseMarkdownTable(md) {
  const allLines = md.split('\n').map(l => l.trim())
  const tableLines = allLines.filter(l => l.includes('|') && l.length > 2)
  if (tableLines.length < 3) return []

  // Find header row — first row with 3+ pipe-separated non-empty cells
  const headerIdx = tableLines.findIndex(l =>
    l.split('|').filter(c => c.trim()).length >= 3
  )
  if (headerIdx === -1) return []

  const headers = tableLines[headerIdx].split('|').map(h => h.trim()).filter(Boolean)

  return tableLines
    .slice(headerIdx + 1)
    .filter(l => !/^[|\-:\s]+$/.test(l))   // skip separator rows (---|---|---)
    .map(line => {
      const cols = line.split('|').map(c => c.trim()).filter(Boolean)
      const row = {}
      headers.forEach((h, i) => { row[h] = cols[i] || '' })
      return row
    })
    .filter(r => Object.values(r).some(v => v && v !== '—' && v !== '-'))
}

// ─── API calls ────────────────────────────────────────────────────────────
async function callGemini(apiKey, region, sector, ngoDesc) {
  const prompt = `You are a corporate CSR research assistant helping an Indian NGO find donor companies.

Target company criteria:
- Net Worth: Rs 500 crore or more
- Annual Turnover: Rs 1,000 crore or more
- Net Profit: Rs 5 crore or more
- CSR/donation history: any amount from Rs 20,000 upward
- Sector interest: ${sector || 'sports, education, youth development'}
- Region: ${region || 'India'}

NGO context: ${ngoDesc || 'Indian NGO seeking corporate CSR donors'}

Find 8-12 REAL companies (Indian or India-operating) that match the above criteria and have donated to NGOs.

Output ONLY the markdown table below with NO intro text, NO explanation, NO conclusion - just the raw table:
| Company Name | Industry Sector | HQ Country | Estimated Donation (USD) | NGO Supported | Donation Type | Contact Email | Contact Name | Website | CSR Page URL | Verification Status |

Rules:
- Convert INR to USD at 1 USD = 83 INR for the Estimated Donation column
- Use "csr@company.com" format if exact contact email unknown
- Verification Status must be exactly: Verified, Estimated, or Public Record
- Include a mix: large donors (Rs 1 crore+) and small donors (Rs 20,000 to Rs 5 lakh)`

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err?.error?.message || `Gemini error ${res.status}`)
  }
  const data = await res.json()
  return data.candidates?.[0]?.content?.parts?.[0]?.text || ''
}

async function callClaude(apiKey, company, ngoDesc) {
  const prompt = `Write a short, personalized NGO fundraising outreach email to ${company['Company Name'] || company['Contact Name'] || 'the CSR team'}.

Company: ${company['Company Name']}
Industry: ${company['Industry Sector']}
Their known donation: ${company['Estimated Donation (USD)'] || company['Donation Amount'] || 'N/A'}
NGO supported before: ${company['NGO Supported'] || 'various NGOs'}
Our NGO: ${ngoDesc || 'We are an NGO seeking partnership'}

Rules:
- Keep it under 200 words
- Warm, professional tone
- Reference their industry/previous giving
- Clear single ask

Return ONLY valid JSON (no markdown):
{"subject":"...","body":"..."}`

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 600,
      messages: [{ role: 'user', content: prompt }]
    })
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err?.error?.message || `Claude error ${res.status}`)
  }
  const data = await res.json()
  const text = data.content?.[0]?.text || ''
  try {
    // strip markdown fences if present
    const clean = text.replace(/```json|```/g, '').trim()
    return JSON.parse(clean)
  } catch {
    return { subject: `Partnership Opportunity — ${company['Company Name']}`, body: text }
  }
}

// ─── Sub-components ────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    pending: { cls: 'badge-gray', icon: <Clock size={11} />, label: 'Pending' },
    generating: { cls: 'badge-purple', icon: <RefreshCw size={11} style={{ animation: 'spin 1s linear infinite' }} />, label: 'Generating...' },
    ready: { cls: 'badge-teal', icon: <CheckCircle size={11} />, label: 'Email Ready' },
    sent: { cls: 'badge-green', icon: <CheckCircle size={11} />, label: 'Sent' },
    error: { cls: 'badge-rose', icon: <XCircle size={11} />, label: 'Error' },
  }
  const s = map[status] || map.pending
  return <span className={`badge ${s.cls}`} style={{ gap: 5 }}>{s.icon} {s.label}</span>
}

function CompanyRow({ row, index, onGenerateEmail, onMarkSent, emailData, emailStatus, ngoFromEmail }) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    if (!emailData) return
    navigator.clipboard.writeText(`Subject: ${emailData.subject}\n\n${emailData.body}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleMailto = () => {
    const email = row['Contact Email'] || ''
    if (!email) return
    const url = `mailto:${email}?subject=${encodeURIComponent(emailData?.subject || '')}&body=${encodeURIComponent(emailData?.body || '')}`
    window.open(url)
    onMarkSent(index)
  }

  return (
    <>
      <tr>
        <td className="td-primary">{row['Company Name']}</td>
        <td><span className="badge badge-gray">{row['Industry Sector']}</span></td>
        <td>{row['HQ Country'] || row['Country']}</td>
        <td style={{ color: 'var(--gold)', fontWeight: 600 }}>{fmt(row['Estimated Donation (USD)'] || row['Donation Amount'])}</td>
        <td style={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis' }}>{row['NGO Supported']}</td>
        <td style={{ color: 'var(--accent-bright)', fontSize: 12 }}>{row['Contact Email']}</td>
        <td>
          {row['Verification Status'] === 'Verified'
            ? <span className="badge badge-green">✔ Verified</span>
            : row['Verification Status'] === 'Public Record'
              ? <span className="badge badge-teal">📋 Public</span>
              : <span className="badge badge-gold">~ Estimated</span>}
        </td>
        <td><StatusBadge status={emailStatus} /></td>
        <td>
          <div style={{ display: 'flex', gap: 6 }}>
            {!emailData ? (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => onGenerateEmail(index)}
                disabled={emailStatus === 'generating'}
              >
                {emailStatus === 'generating' ? '...' : <><Zap size={12} /> Gen Email</>}
              </button>
            ) : (
              <>
                <button className="btn btn-secondary btn-sm" onClick={() => setExpanded(e => !e)}>
                  {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />} View
                </button>
                <button className="btn btn-ghost btn-sm" onClick={handleCopy}>
                  <Copy size={12} /> {copied ? '✓' : 'Copy'}
                </button>
                {row['Contact Email'] && (
                  <button className="btn btn-gold btn-sm" onClick={handleMailto}>
                    <Mail size={12} /> Send
                  </button>
                )}
              </>
            )}
          </div>
        </td>
      </tr>
      {expanded && emailData && (
        <tr>
          <td colSpan={9} style={{ padding: 0, background: 'var(--bg-base)' }}>
            <div style={{ padding: '16px 20px', borderLeft: '3px solid var(--accent)', margin: '0 14px 8px', borderRadius: '0 8px 8px 0', background: 'var(--bg-surface)' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-bright)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Subject: {emailData.subject}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                {emailData.body}
              </div>
              {ngoFromEmail && (
                <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)' }}>
                  Will send from: {ngoFromEmail}
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

// ─── Main page ─────────────────────────────────────────────────────────────
export default function AIEngine() {
  const navigate = useNavigate()

  const [region, setRegion] = useState('Global')
  const [sector, setSector] = useState('sports education')
  const [collecting, setCollecting] = useState(false)
  const [collectLog, setCollectLog] = useState([])
  const [companies, setCompanies] = useState([])
  const [emailDataMap, setEmailDataMap] = useState({})
  const [emailStatusMap, setEmailStatusMap] = useState({})
  const [error, setError] = useState('')

  const geminiKey = localStorage.getItem('geminiApiKey') || ''
  const claudeKey = localStorage.getItem('claudeApiKey') || ''
  const ngoFromEmail = localStorage.getItem('ngoFromEmail') || ''
  const ngoDesc = localStorage.getItem('ngoDescription') || ''
  const keysOk = geminiKey.length > 10

  const log = (msg, type = 'info') => {
    setCollectLog(l => [...l, { msg, type, time: new Date().toLocaleTimeString() }])
  }

  const handleCollect = useCallback(async () => {
    if (!keysOk) { setError('Please add your Gemini API key in Settings first.'); return }
    setError('')
    setCollecting(true)
    setCollectLog([])
    setCompanies([])
    setEmailDataMap({})
    setEmailStatusMap({})
    try {
      log('🚀 Calling Gemini API...')
      const md = await callGemini(geminiKey, region, sector, ngoDesc)
      const rows = parseMarkdownTable(md)
      log(`✅ Gemini returned ${rows.length} companies`, 'success')
      setCompanies(rows)
      const initStatus = {}
      rows.forEach((_, i) => { initStatus[i] = 'pending' })
      setEmailStatusMap(initStatus)
      log('📊 Data ready — click "Gen Email" on any row to generate outreach with Claude', 'info')
    } catch (e) {
      log(`❌ Error: ${e.message}`, 'error')
      setError(e.message)
    } finally {
      setCollecting(false)
    }
  }, [geminiKey, region, sector, ngoDesc, keysOk])

  const handleGenerateEmail = useCallback(async (index) => {
    if (!claudeKey) {
      setError('Claude API key not set. Add it in Settings, or emails will use template fallback.')
    }
    setEmailStatusMap(m => ({ ...m, [index]: 'generating' }))
    const company = companies[index]
    try {
      let result
      if (claudeKey) {
        log(`📧 Calling Claude for ${company['Company Name']}...`)
        result = await callClaude(claudeKey, company, ngoDesc)
        log(`✅ Email generated for ${company['Company Name']}`, 'success')
      } else {
        // Fallback template
        result = {
          subject: `Partnership Opportunity — ${company['Company Name']}`,
          body: `Dear ${company['Contact Name'] || 'CSR Team'},\n\nI'm reaching out on behalf of our NGO regarding a potential partnership.\n\nGiven ${company['Company Name']}'s commitment to ${company['Industry Sector']} and your support of ${company['NGO Supported'] || 'community causes'}, we believe there is a strong alignment with our mission.\n\n${ngoDesc || 'We would love to explore how we can work together to create meaningful impact.'}\n\nWould you be open to a brief call this week?\n\nWarm regards,\n[Your Name]\n[NGO Name]`
        }
        log(`📧 Template email built for ${company['Company Name']} (add Claude key for AI-personalized emails)`, 'info')
      }
      setEmailDataMap(m => ({ ...m, [index]: result }))
      setEmailStatusMap(m => ({ ...m, [index]: 'ready' }))
    } catch (e) {
      log(`❌ Claude error for ${company['Company Name']}: ${e.message}`, 'error')
      setEmailStatusMap(m => ({ ...m, [index]: 'error' }))
    }
  }, [companies, claudeKey, ngoDesc])

  const handleGenerateAll = async () => {
    for (let i = 0; i < companies.length; i++) {
      if (!emailDataMap[i]) await handleGenerateEmail(i)
    }
  }

  const handleMarkSent = (index) => {
    setEmailStatusMap(m => ({ ...m, [index]: 'sent' }))
    log(`✉️ Marked ${companies[index]?.['Company Name']} email as Sent`, 'success')
  }

  const exportCSV = () => {
    if (!companies.length) return
    const cols = Object.keys(companies[0])
    const extras = ['Email Subject', 'Email Status']
    const allCols = [...cols, ...extras]
    const rows = [
      allCols.join(','),
      ...companies.map((r, i) => [
        ...cols.map(c => `"${(r[c] || '').replace(/"/g, '""')}"`),
        `"${emailDataMap[i]?.subject || ''}"`,
        `"${emailStatusMap[i] || 'pending'}"`,
      ].join(','))
    ]
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = `ai_collected_donors_${Date.now()}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  const sentCount = Object.values(emailStatusMap).filter(s => s === 'sent').length
  const readyCount = Object.values(emailStatusMap).filter(s => s === 'ready').length
  const pendingCount = Object.values(emailStatusMap).filter(s => s === 'pending').length

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>🤖 AI Engine</h1>
          <p>Automated donor collection (Gemini) + personalized outreach (Claude)</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/settings')}>
          <SettingsIcon size={16} /> Settings
        </button>
      </div>

      {/* Status check banner */}
      {!keysOk && (
        <div className="card section-gap" style={{ borderColor: 'rgba(244,63,94,0.3)', background: 'rgba(244,63,94,0.05)' }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <AlertCircle size={20} style={{ color: 'var(--rose)', flexShrink: 0 }} />
            <div className="text-sm">
              <strong style={{ color: 'var(--rose)' }}>Gemini API key required.</strong>{' '}
              <span className="text-secondary">Go to <button className="btn btn-ghost btn-sm" style={{ padding: '0 4px', display: 'inline' }} onClick={() => navigate('/settings')}>Settings →</button> and add your key to start collecting donors.</span>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="card section-gap" style={{ borderColor: 'rgba(244,63,94,0.3)', background: 'rgba(244,63,94,0.05)' }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <XCircle size={16} style={{ color: 'var(--rose)', flexShrink: 0, marginTop: 2 }} />
            <span className="text-sm" style={{ color: 'var(--rose)' }}>{error}</span>
          </div>
        </div>
      )}

      {/* Config + Run */}
      <div className="card section-gap">
        <div className="card-header" style={{ marginBottom: 16 }}>
          <div className="card-title">⚙️ Scan Configuration</div>
        </div>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="email-control-group" style={{ flex: '1 1 200px' }}>
            <label>Region / Geography</label>
            <input className="filter-input" style={{ width: '100%' }} value={region} onChange={e => setRegion(e.target.value)} placeholder="e.g. USA, India, Global, Europe" />
          </div>
          <div className="email-control-group" style={{ flex: '1 1 220px' }}>
            <label>Sector / Focus Area</label>
            <input className="filter-input" style={{ width: '100%' }} value={sector} onChange={e => setSector(e.target.value)} placeholder="e.g. sports, education, healthcare" />
          </div>
          <button className="btn btn-primary" onClick={handleCollect} disabled={collecting || !keysOk} style={{ height: 42, flexShrink: 0 }}>
            {collecting
              ? <span className="ai-pulse"><span className="ai-pulse-dot" />Collecting...</span>
              : <><Play size={16} /> Run AI Scan</>}
          </button>
        </div>
      </div>

      {/* two-col layout: Log + Stats */}
      {collectLog.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 16, marginBottom: 20 }}>
          {/* Log */}
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>📋 Run Log</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
              {collectLog.map((entry, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, fontSize: 12 }}>
                  <span className="text-muted" style={{ flexShrink: 0 }}>{entry.time}</span>
                  <span style={{ color: entry.type === 'error' ? 'var(--rose)' : entry.type === 'success' ? 'var(--green)' : 'var(--text-secondary)' }}>
                    {entry.msg}
                  </span>
                </div>
              ))}
            </div>
          </div>
          {/* Stats */}
          <div className="card">
            <div className="card-title" style={{ marginBottom: 14 }}>📊 Run Stats</div>
            {[
              { label: 'Companies Found', val: companies.length, color: 'var(--accent-bright)' },
              { label: 'Emails Ready', val: readyCount, color: 'var(--teal)' },
              { label: 'Emails Sent', val: sentCount, color: 'var(--green)' },
              { label: 'Pending', val: pendingCount, color: 'var(--text-muted)' },
            ].map(({ label, val, color }) => (
              <div key={label} className="flex-between" style={{ marginBottom: 10 }}>
                <span className="text-sm text-secondary">{label}</span>
                <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, color, fontSize: 16 }}>{val}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results Table */}
      {companies.length > 0 && (
        <>
          <div className="card-header" style={{ marginBottom: 14 }}>
            <div>
              <div className="card-title">📋 Collected Companies</div>
              <div className="card-subtitle">{companies.length} found by Gemini — generate & send emails below</div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary btn-sm" onClick={handleGenerateAll}>
                <Zap size={14} /> Generate All Emails
              </button>
              <button className="btn btn-secondary btn-sm" onClick={exportCSV}>
                <Download size={14} /> Export CSV
              </button>
            </div>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Industry</th>
                  <th>Country</th>
                  <th>Donation</th>
                  <th>NGO Supported</th>
                  <th>Contact Email</th>
                  <th>Verified</th>
                  <th>Email Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {companies.map((row, i) => (
                  <CompanyRow
                    key={i}
                    index={i}
                    row={row}
                    emailData={emailDataMap[i]}
                    emailStatus={emailStatusMap[i]}
                    onGenerateEmail={handleGenerateEmail}
                    onMarkSent={handleMarkSent}
                    ngoFromEmail={ngoFromEmail}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Email Status Log */}
          {(sentCount > 0 || readyCount > 0) && (
            <div className="card" style={{ marginTop: 20 }}>
              <div className="card-title" style={{ marginBottom: 14 }}>✉️ Email Status Log</div>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Company</th>
                      <th>Contact Email</th>
                      <th>Subject</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {companies.map((row, i) => {
                      if (!emailDataMap[i]) return null
                      return (
                        <tr key={i}>
                          <td className="td-primary">{row['Company Name']}</td>
                          <td style={{ color: 'var(--accent-bright)', fontSize: 12 }}>{row['Contact Email'] || '—'}</td>
                          <td style={{ maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis' }}>{emailDataMap[i].subject}</td>
                          <td><StatusBadge status={emailStatusMap[i]} /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Empty state */}
      {!collecting && companies.length === 0 && collectLog.length === 0 && (
        <div style={{ marginTop: 40 }}>
          <div className="card" style={{ textAlign: 'center', padding: '60px 40px', borderStyle: 'dashed' }}>
            <div style={{ fontSize: 56, marginBottom: 20 }}>🤖</div>
            <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", marginBottom: 10 }}>
              AI Powered Donor Collection
            </h2>
            <p className="text-secondary" style={{ maxWidth: 480, margin: '0 auto 28px', lineHeight: 1.7 }}>
              This engine replicates your Python script — set your region and sector above, then click <strong>Run AI Scan</strong>.
              Gemini finds donors → Claude writes personalized emails → you review and send with one click.
            </p>
            <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap', fontSize: 13, color: 'var(--text-muted)' }}>
              {['🔍 Gemini finds donor companies', '📧 Claude writes emails', '📋 Status log tracks outreach', '📥 Export to CSV'].map(s => (
                <div key={s} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 14px' }}>{s}</div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

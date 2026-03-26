import { useState } from 'react'
import { Zap, Copy, Download, RefreshCw, Mail } from 'lucide-react'
import { donors } from '../data/donors'
import { emailTemplates, templateOptions } from '../data/emailTemplates'

export default function OutreachGenerator() {
  const [selectedDonorId, setSelectedDonorId] = useState(donors[0].id)
  const [templateType, setTemplateType] = useState('intro')
  const [generating, setGenerating] = useState(false)
  const [generated, setGenerated] = useState(false)
  const [copied, setCopied] = useState(false)

  const donor = donors.find(d => d.id === selectedDonorId) || donors[0]
  const emailContent = emailTemplates[templateType]?.(donor) || ''

  const handleGenerate = () => {
    setGenerating(true)
    setGenerated(false)
    setTimeout(() => { setGenerating(false); setGenerated(true) }, 1800)
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(emailContent)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = () => {
    const blob = new Blob([emailContent], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `outreach_${donor.company_name.replace(/\s+/g,'_')}_${templateType}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const credScore = donor.credibility_score
  const credClass = credScore >= 8 ? 'score-high' : credScore >= 6 ? 'score-mid' : 'score-low'

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Outreach AI</h1>
          <p>Generate personalized donor emails in seconds using AI</p>
        </div>
      </div>

      <div className="email-layout">
        {/* Controls */}
        <div className="card email-controls">
          <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: 15, marginBottom: 20, color: 'var(--accent-bright)' }}>
            ⚙️ Configure Email
          </div>

          <div className="email-control-group">
            <label>Select Donor</label>
            <select
              className="filter-input"
              style={{ width: '100%' }}
              value={selectedDonorId}
              onChange={e => { setSelectedDonorId(Number(e.target.value)); setGenerated(false) }}
            >
              {donors.map(d => (
                <option key={d.id} value={d.id}>{d.company_name}</option>
              ))}
            </select>
          </div>

          <div className="email-control-group">
            <label>Email Type</label>
            <select
              className="filter-input"
              style={{ width: '100%' }}
              value={templateType}
              onChange={e => { setTemplateType(e.target.value); setGenerated(false) }}
            >
              {templateOptions.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          {/* Donor Summary Card */}
          <div style={{ background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 10, padding: 14 }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Donor Profile</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14 }}>{donor.company_name}</span>
              <div className={`score-ring ${credClass}`}>{donor.credibility_score}</div>
            </div>
            {[
              ['NGO', donor.ngo_name],
              ['Focus', donor.ngo_focus_area],
              ['Last Gift', new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact'}).format(donor.donation_amount_usd)],
              ['Year', donor.donation_year],
              ['Contact', donor.contact_name],
              ['Status', donor.verification_status],
            ].map(([k, v]) => (
              <div key={k} className="flex-between" style={{ marginBottom: 5 }}>
                <span className="text-xs text-muted">{k}</span>
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{v}</span>
              </div>
            ))}
          </div>

          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleGenerate} disabled={generating}>
            {generating
              ? <span className="ai-pulse"><span className="ai-pulse-dot" /> Generating...</span>
              : <><Zap size={16} /> Generate Email</>}
          </button>
        </div>

        {/* Preview */}
        <div>
          <div className="card" style={{ marginBottom: 12 }}>
            <div className="card-header">
              <div>
                <div className="card-title"><Mail size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 8 }} />Email Preview</div>
                <div className="card-subtitle">
                  {generated
                    ? `Personalized for ${donor.contact_name} at ${donor.company_name}`
                    : 'Click "Generate Email" to produce a personalized outreach'}
                </div>
              </div>
              {generated && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-secondary btn-sm" onClick={handleCopy}>
                    <Copy size={14} /> {copied ? 'Copied!' : 'Copy'}
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={handleDownload}>
                    <Download size={14} /> Download
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={handleGenerate}>
                    <RefreshCw size={14} /> Regenerate
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className={`email-preview ${generating ? 'shimmer' : ''}`} style={{ minHeight: 560 }}>
            {generating ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[200, 180, 220, 160, 190, 170, 210].map((w, i) => (
                  <div key={i} className="shimmer" style={{ height: 14, width: `${w}px`, maxWidth: '100%', borderRadius: 6 }} />
                ))}
              </div>
            ) : generated ? (
              <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.8, fontSize: 13.5, color: 'var(--text-secondary)' }}>
                {emailContent}
              </div>
            ) : (
              <div className="empty-state" style={{ paddingTop: 80 }}>
                <Mail style={{ width: 48, height: 48, margin: '0 auto 16px', opacity: 0.25, display: 'block' }} />
                <h3>Ready to Generate</h3>
                <p>Select a donor and email type, then click Generate Email to create a personalized message.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

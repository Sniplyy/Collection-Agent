import { useState } from 'react'
import { Key, Save, Eye, EyeOff, CheckCircle, AlertCircle, Info } from 'lucide-react'

const KEYS = [
  { id: 'geminiApiKey',    label: 'Gemini API Key',    hint: 'From Google AI Studio → aistudio.google.com',  placeholder: 'AIza...' },
  { id: 'claudeApiKey',   label: 'Claude API Key',    hint: 'From Anthropic Console → console.anthropic.com', placeholder: 'sk-ant-...' },
  { id: 'ngoFromEmail',   label: 'NGO Sender Email',  hint: 'Email address shown as sender in outreach',       placeholder: 'yourname@ngo.org' },
  { id: 'spreadsheetId',  label: 'Google Sheets ID',  hint: 'From the Sheets URL: .../spreadsheets/d/<ID>/...', placeholder: '1BxiMVs0X...' },
  { id: 'ngoDescription', label: 'NGO Description',   hint: 'Describe your NGO — used by Claude in emails',    placeholder: 'We are an NGO focused on...' },
]

export default function Settings() {
  const [values, setValues] = useState(() => {
    const stored = {}
    KEYS.forEach(k => { stored[k.id] = localStorage.getItem(k.id) || '' })
    return stored
  })
  const [show, setShow]   = useState({})
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    KEYS.forEach(k => localStorage.setItem(k.id, values[k.id] || ''))
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const geminiOk = (values.geminiApiKey || '').startsWith('AIza') && values.geminiApiKey?.length > 10
  const claudeOk  = (values.claudeApiKey  || '').startsWith('sk-ant')

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p>Configure API keys and NGO profile used by the AI Engine</p>
        </div>
        <button className="btn btn-primary" onClick={handleSave}>
          {saved ? <><CheckCircle size={16} /> Saved!</> : <><Save size={16} /> Save Settings</>}
        </button>
      </div>

      {/* Status Banner */}
      <div className="card section-gap" style={{ borderColor: geminiOk && claudeOk ? 'rgba(34,197,94,0.3)' : 'var(--border-accent)' }}>
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          {[
            { label: 'Gemini API', ok: geminiOk },
            { label: 'Claude API', ok: claudeOk },
            { label: 'Sender Email', ok: !!(values.ngoFromEmail?.includes('@')) },
            { label: 'NGO Description', ok: (values.ngoDescription?.length || 0) > 20 },
          ].map(({ label, ok }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              {ok
                ? <CheckCircle size={16} style={{ color: 'var(--green)' }} />
                : <AlertCircle size={16} style={{ color: 'var(--rose)' }} />}
              <span style={{ color: ok ? 'var(--green)' : 'var(--text-muted)' }}>{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {KEYS.filter(k => k.id !== 'ngoDescription').map(k => (
          <div key={k.id} className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <div className="kpi-icon" style={{ width: 34, height: 34, background: 'var(--accent-dim)', color: 'var(--accent-bright)', marginBottom: 0 }}>
                <Key size={15} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{k.label}</div>
                <div className="text-xs text-muted">{k.hint}</div>
              </div>
            </div>
            <div style={{ position: 'relative' }}>
              <input
                type={show[k.id] ? 'text' : 'password'}
                className="filter-input"
                style={{ width: '100%', paddingRight: 40 }}
                placeholder={k.placeholder}
                value={values[k.id] || ''}
                onChange={e => setValues(v => ({ ...v, [k.id]: e.target.value }))}
              />
              <button
                onClick={() => setShow(s => ({ ...s, [k.id]: !s[k.id] }))}
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                {show[k.id] ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* NGO Description — full width */}
      <div className="card" style={{ marginTop: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <div className="kpi-icon" style={{ width: 34, height: 34, background: 'var(--gold-dim)', color: 'var(--gold)', marginBottom: 0 }}>
            <Info size={15} />
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>NGO Description</div>
            <div className="text-xs text-muted">Used by Claude to personalize outreach emails</div>
          </div>
        </div>
        <textarea
          rows={4}
          className="filter-input"
          style={{ width: '100%', resize: 'vertical', lineHeight: 1.6 }}
          placeholder="We are an NGO focused on grassroots sports development, providing coaching and opportunities to underprivileged athletes..."
          value={values.ngoDescription || ''}
          onChange={e => setValues(v => ({ ...v, ngoDescription: e.target.value }))}
        />
      </div>

      {/* Info box */}
      <div className="card" style={{ marginTop: 20, borderColor: 'rgba(20,184,166,0.2)', background: 'rgba(20,184,166,0.04)' }}>
        <div style={{ display: 'flex', gap: 12 }}>
          <Info size={18} style={{ color: 'var(--teal)', flexShrink: 0, marginTop: 2 }} />
          <div className="text-sm text-secondary" style={{ lineHeight: 1.7 }}>
            <strong style={{ color: 'var(--teal)' }}>Security note:</strong> API keys are stored in your browser's <code style={{ background: 'var(--bg-base)', padding: '1px 6px', borderRadius: 4 }}>localStorage</code> only — never sent to any server. Gemini calls are made directly to Google's API from your browser. Claude calls use Anthropic's browser-safe endpoint. For production use, move keys to a secure backend.
          </div>
        </div>
      </div>
    </div>
  )
}

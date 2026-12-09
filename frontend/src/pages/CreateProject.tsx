import { useEffect, useState } from 'react'
import api from '../services/api'

interface TemplateItem {
  id: number
  key: string
  name: string
  description: string
  language: string
}

export function CreateProject() {
  const [templates, setTemplates] = useState<TemplateItem[]>([])
  const [selectedTemplate, setSelectedTemplate] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api
      .get<{ status: string; data: TemplateItem[] }>('/templates')
      .then((res) => {
        if (!active) return
        setTemplates(res.data.data)
        if (res.data.data.length > 0) {
          setSelectedTemplate(res.data.data[0].key)
        }
      })
      .catch(() => {
        if (!active) return
        setError('Failed to load templates')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div>
      <div className="page-header">
        <h1>Create Project</h1>
        <p>Select a template to generate a new application repository.</p>
      </div>

      {error && (
        <div className="form-error" role="alert" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {loading ? (
        <p>Loading templates...</p>
      ) : (
        <section className="dashboard-panels" aria-label="Project templates">
          {templates.map((tpl) => {
            const selected = selectedTemplate === tpl.key
            return (
              <button
                type="button"
                key={tpl.key}
                className="panel-card"
                style={{
                  textAlign: 'left',
                  cursor: 'pointer',
                  borderColor: selected ? '#2563eb' : '#e2e8f0',
                  borderWidth: selected ? '2px' : '1px',
                }}
                onClick={() => setSelectedTemplate(tpl.key)}
                aria-pressed={selected}
              >
                <div className="panel-card-header">
                  <h2>{tpl.name}</h2>
                </div>
                <p className="panel-empty">{tpl.description}</p>
                <p style={{ margin: '0.5rem 0 0', fontSize: '0.8rem', color: '#475569' }}>
                  Language: {tpl.language} · Key: <code>{tpl.key}</code>
                </p>
              </button>
            )
          })}
        </section>
      )}
    </div>
  )
}

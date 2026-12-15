import { useEffect, useState } from 'react'
import { apiFetch } from '../../services/api'

type Settings = {
  platformName: string
  supportEmail: string | null
  supportPhone: string | null
  websiteUrl: string | null
  studentRegistrationEnabled: boolean
  tpoRegistrationEnabled: boolean
  hrRegistrationEnabled: boolean
  requireEmailVerification: boolean
  requireStudentApproval: boolean
  requireTpoHrApproval: boolean
  minimumPasswordLength: number
  accessTokenExpiryMinutes: number
  refreshTokenExpiryDays: number
  emailNotificationsEnabled: boolean
  inAppNotificationsEnabled: boolean
  maintenanceMode: boolean
  maintenanceMessage: string | null
}

type BooleanSetting =
  | 'studentRegistrationEnabled'
  | 'tpoRegistrationEnabled'
  | 'hrRegistrationEnabled'
  | 'requireEmailVerification'
  | 'requireStudentApproval'
  | 'requireTpoHrApproval'
  | 'emailNotificationsEnabled'
  | 'inAppNotificationsEnabled'
  | 'maintenanceMode'

const booleanLabels: Array<[BooleanSetting, string]> = [
  ['studentRegistrationEnabled', 'Allow student registration'],
  ['tpoRegistrationEnabled', 'Allow TPO registration'],
  ['hrRegistrationEnabled', 'Allow HR registration'],
  ['requireEmailVerification', 'Require email verification'],
  ['requireStudentApproval', 'Require student approval'],
  ['requireTpoHrApproval', 'Require TPO approval'],
  ['emailNotificationsEnabled', 'Enable email notifications'],
  ['inAppNotificationsEnabled', 'Enable in-app notifications'],
  ['maintenanceMode', 'Maintenance mode (setting only; API enforcement is not implemented)'],
]

export default function AdminSettings() {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    apiFetch<Settings>('/api/admin/settings')
      .then(setSettings)
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Settings could not be loaded.'))
  }, [])

  const update = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setSettings((current) => current ? { ...current, [key]: value } : current)
  }
  const updateNullable = (key: 'supportEmail' | 'supportPhone' | 'websiteUrl', value: string | null) => {
    setSettings((current) => current ? { ...current, [key]: value } : current)
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!settings) return
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const saved = await apiFetch<Settings>('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(settings),
      })
      setSettings(saved)
      setMessage('Platform settings saved.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Settings could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  if (!settings && !error) return <p className="rounded-lg bg-white p-5 text-slate-600">Loading platform settings...</p>

  return (
    <section className="max-w-3xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-slate-800">Platform settings</h1>
        <p className="mt-1 text-slate-600">Change registration, account, notification, and platform display options.</p>
      </header>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
      {settings && (
        <form onSubmit={submit} className="space-y-6 rounded-xl border border-slate-200 bg-white p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Platform name
              <input type="text" required minLength={2} maxLength={150} value={settings.platformName} onChange={(event) => update('platformName', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            {([
              ['supportEmail', 'Support email', 'email'],
              ['supportPhone', 'Support phone', 'tel'],
              ['websiteUrl', 'Website URL', 'url'],
            ] as const).map(([key, label, type]) => (
              <label key={key} className="block text-sm font-medium text-slate-700">
                {label}
                <input
                  type={type}
                  value={settings[key] ?? ''}
                  onChange={(event) => updateNullable(key, event.target.value || null)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>
            ))}
            <label className="block text-sm font-medium text-slate-700">
              Minimum password length
              <input type="number" min={8} max={128} required value={settings.minimumPasswordLength} onChange={(event) => update('minimumPasswordLength', Number(event.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Access token lifetime (minutes)
              <input type="number" min={5} max={1440} required value={settings.accessTokenExpiryMinutes} onChange={(event) => update('accessTokenExpiryMinutes', Number(event.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Refresh token lifetime (days)
              <input type="number" min={1} max={90} required value={settings.refreshTokenExpiryDays} onChange={(event) => update('refreshTokenExpiryDays', Number(event.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
          </div>
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="mb-2 font-semibold text-slate-800">Account and platform options</legend>
            {booleanLabels.map(([key, label]) => (
              <label key={key} className="flex items-start gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={settings[key]}
                  onChange={(event) => update(key, event.target.checked)}
                  className="mt-1"
                />
                {label}
              </label>
            ))}
          </fieldset>
          <label className="block text-sm font-medium text-slate-700">
            Maintenance message
            <textarea rows={3} maxLength={2000} value={settings.maintenanceMessage ?? ''} onChange={(event) => update('maintenanceMessage', event.target.value || null)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          {message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
          <button disabled={saving} className="rounded-lg bg-blue-950 px-5 py-3 font-semibold text-white disabled:opacity-60">{saving ? 'Saving...' : 'Save settings'}</button>
        </form>
      )}
    </section>
  )
}

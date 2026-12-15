
import { useEffect, useState } from 'react'
import {
  User,
  Lock,
  Save,
  ShieldCheck,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Settings,
  Globe,
  Users,
  Bell,
  Wrench,
  Shield,
} from 'lucide-react'

import {
  getAdminProfile,
  updateAdminProfile,
  changeAdminPassword,
  getPlatformSettings,
  updatePlatformSettings,
} from '../../services/adminService'

const defaultSettings = {
  platform_name: 'Training and Placement Platform',
  support_email: '',
  support_phone: '',
  website_url: '',

  student_registration_enabled: true,
  tpo_registration_enabled: true,
  hr_registration_enabled: true,

  require_email_verification: false,
  require_student_approval: false,
  require_tpo_hr_approval: true,

  minimum_password_length: 8,
  access_token_expiry_minutes: 30,
  refresh_token_expiry_days: 7,

  email_notifications_enabled: true,
  in_app_notifications_enabled: true,

  maintenance_mode: false,
  maintenance_message: '',
}

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
        <Icon size={22} />
      </div>
      <div>
        <h3 className="text-lg font-bold text-slate-900">{title}</h3>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
    </div>
  )
}

function TextField({
  label,
  value,
  onChange,
  type = 'text',
  placeholder = '',
  min,
  max,
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-2">
        {label}
      </label>
      <input
        type={type}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        min={min}
        max={max}
        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  )
}

function NumberField({ label, value, onChange, min, max }) {
  return (
    <TextField
      label={label}
      type="number"
      value={value}
      onChange={(value) => onChange(Number(value))}
      min={min}
      max={max}
    />
  )
}

function Toggle({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 border-b border-slate-100 last:border-0">
      <div>
        <p className="font-medium text-slate-800">{label}</p>
        {description && (
          <p className="text-sm text-slate-500 mt-1">{description}</p>
        )}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 w-12 h-6 rounded-full transition ${
          checked ? 'bg-blue-600' : 'bg-slate-300'
        }`}
      >
        <span
          className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition ${
            checked ? 'translate-x-6' : ''
          }`}
        />
      </button>
    </div>
  )
}

function AdminSettings({ user, onPasswordChanged }) {
  const [profile, setProfile] = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  })

  const [password, setPassword] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  })

  const [settings, setSettings] = useState(defaultSettings)

  const [profileLoading, setProfileLoading] = useState(true)
  const [settingsLoading, setSettingsLoading] = useState(true)

  const [profileSaving, setProfileSaving] = useState(false)
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [settingsSaving, setSettingsSaving] = useState(false)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await getAdminProfile()

        setProfile({
          full_name: data.full_name || '',
          email: data.email || '',
          phone: data.phone || '',
        })
      } catch (err) {
        setError(
          err.response?.data?.detail || 'Unable to load admin profile.'
        )
      } finally {
        setProfileLoading(false)
      }
    }

    const loadSettings = async () => {
      try {
        const data = await getPlatformSettings()
        setSettings({ ...defaultSettings, ...data })
      } catch (err) {
        setError(
          err.response?.data?.detail || 'Unable to load platform settings.'
        )
      } finally {
        setSettingsLoading(false)
      }
    }

    loadProfile()
    loadSettings()
  }, [])

  const updateSetting = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleProfileUpdate = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')

    if (profile.full_name.trim().length < 2) {
      setError('Full name must contain at least 2 characters.')
      return
    }

    setProfileSaving(true)

    try {
      const response = await updateAdminProfile({
        full_name: profile.full_name.trim(),
        phone: profile.phone.trim() || null,
      })

      if (response.profile) {
        setProfile((prev) => ({
          ...prev,
          ...response.profile,
        }))
      }

      setMessage(response.message || 'Profile updated successfully.')
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Unable to update admin profile.'
      )
    } finally {
      setProfileSaving(false)
    }
  }

  const handlePasswordUpdate = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')

    if (!password.current_password) {
      setError('Please enter your current password.')
      return
    }

    if (password.new_password.length < 8) {
      setError('New password must contain at least 8 characters.')
      return
    }

    if (password.new_password !== password.confirm_password) {
      setError('New password and confirm password do not match.')
      return
    }

    setPasswordSaving(true)

    try {
      const response = await changeAdminPassword({
        current_password: password.current_password,
        new_password: password.new_password,
      })

      setPassword({
        current_password: '',
        new_password: '',
        confirm_password: '',
      })

      setMessage(
        response.message ||
        'Password changed successfully. Please log in again.'
      )

      if (onPasswordChanged) {
        await onPasswordChanged()
      }
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Unable to change password.'
      )
    } finally {
      setPasswordSaving(false)
    }
  }

  const handleSettingsUpdate = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')

    if (settings.platform_name.trim().length < 2) {
      setError('Platform name must contain at least 2 characters.')
      return
    }

    setSettingsSaving(true)

    try {
      const response = await updatePlatformSettings(settings)

      if (response.settings) {
        setSettings({ ...defaultSettings, ...response.settings })
      }

      setMessage(
        response.message || 'Platform settings saved successfully.'
      )
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Unable to save platform settings.'
      )
    } finally {
      setSettingsSaving(false)
    }
  }

  const cardClass =
    'bg-white rounded-2xl border border-slate-200 shadow-sm p-6'

  return (
    <div className="space-y-6">

      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Admin Settings
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Manage your administrator account and platform configuration.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-3">
          <AlertCircle size={20} />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => setError('')}>
            ×
          </button>
        </div>
      )}

      {message && (
        <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-green-700 flex items-center gap-3">
          <CheckCircle size={20} />
          <span className="flex-1">{message}</span>
          <button type="button" onClick={() => setMessage('')}>
            ×
          </button>
        </div>
      )}

      {/* Administrator Profile */}
      <form onSubmit={handleProfileUpdate} className={cardClass}>
        <SectionHeading
          icon={User}
          title="Profile Information"
          description="Update your administrator details."
        />

        {profileLoading ? (
          <div className="py-8 text-center text-slate-500">
            <RefreshCw className="animate-spin mx-auto mb-3" size={24} />
            Loading profile...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <TextField
                label="Full Name"
                value={profile.full_name}
                onChange={(value) =>
                  setProfile({ ...profile, full_name: value })
                }
              />

              <TextField
                label="Email Address"
                value={profile.email}
                onChange={() => {}}
              />

              <TextField
                label="Phone Number"
                value={profile.phone}
                onChange={(value) =>
                  setProfile({ ...profile, phone: value })
                }
              />

              <TextField
                label="Account Role"
                value="Platform Administrator"
                onChange={() => {}}
              />
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={profileSaving}
                className="flex items-center gap-2 px-5 py-3 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {profileSaving ? (
                  <RefreshCw size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}
                {profileSaving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </>
        )}
      </form>

      {/* Platform-wide Settings */}
      <form onSubmit={handleSettingsUpdate} className="space-y-6">

        {settingsLoading ? (
          <div className={`${cardClass} py-10 text-center text-slate-500`}>
            <RefreshCw className="animate-spin mx-auto mb-3" size={24} />
            Loading platform settings...
          </div>
        ) : (
          <>
            {/* General */}
            <section className={cardClass}>
              <SectionHeading
                icon={Globe}
                title="General Settings"
                description="Configure your platform identity and contact information."
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <TextField
                  label="Platform Name"
                  value={settings.platform_name}
                  onChange={(v) => updateSetting('platform_name', v)}
                />

                <TextField
                  label="Support Email"
                  type="email"
                  value={settings.support_email}
                  onChange={(v) => updateSetting('support_email', v)}
                />

                <TextField
                  label="Support Phone"
                  value={settings.support_phone}
                  onChange={(v) => updateSetting('support_phone', v)}
                />

                <TextField
                  label="Website URL"
                  type="url"
                  value={settings.website_url}
                  onChange={(v) => updateSetting('website_url', v)}
                  placeholder="https://example.com"
                />
              </div>
            </section>

            {/* Registration */}
            <section className={cardClass}>
              <SectionHeading
                icon={Users}
                title="Registration Settings"
                description="Control which account types can register."
              />

              <Toggle
                label="Student Registration"
                description="Allow new students to create accounts."
                checked={settings.student_registration_enabled}
                onChange={(v) => updateSetting('student_registration_enabled', v)}
              />

              <Toggle
                label="TPO Registration"
                description="Allow Training and Placement Officers to register."
                checked={settings.tpo_registration_enabled}
                onChange={(v) => updateSetting('tpo_registration_enabled', v)}
              />

              <Toggle
                label="HR Registration"
                description="Allow company HR users to register."
                checked={settings.hr_registration_enabled}
                onChange={(v) => updateSetting('hr_registration_enabled', v)}
              />
            </section>

            {/* Verification */}
            <section className={cardClass}>
              <SectionHeading
                icon={ShieldCheck}
                title="Verification & Approval"
                description="Configure account verification and approval requirements."
              />

              <Toggle
                label="Require Email Verification"
                description="Require users to verify their email address."
                checked={settings.require_email_verification}
                onChange={(v) => updateSetting('require_email_verification', v)}
              />

              <Toggle
                label="Require Student Approval"
                description="Require administrator approval before student accounts become active."
                checked={settings.require_student_approval}
                onChange={(v) => updateSetting('require_student_approval', v)}
              />

              <Toggle
                label="Require TPO/HR Approval"
                description="Require administrator approval for TPO and HR accounts."
                checked={settings.require_tpo_hr_approval}
                onChange={(v) => updateSetting('require_tpo_hr_approval', v)}
              />
            </section>

            {/* Security */}
            <section className={cardClass}>
              <SectionHeading
                icon={Shield}
                title="Security Settings"
                description="Configure password and authentication token policies."
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <NumberField
                  label="Minimum Password Length"
                  value={settings.minimum_password_length}
                  min={8}
                  max={128}
                  onChange={(v) => updateSetting('minimum_password_length', v)}
                />

                <NumberField
                  label="Access Token Expiry (Minutes)"
                  value={settings.access_token_expiry_minutes}
                  min={5}
                  max={1440}
                  onChange={(v) => updateSetting('access_token_expiry_minutes', v)}
                />

                <NumberField
                  label="Refresh Token Expiry (Days)"
                  value={settings.refresh_token_expiry_days}
                  min={1}
                  max={90}
                  onChange={(v) => updateSetting('refresh_token_expiry_days', v)}
                />
              </div>
            </section>

            {/* Notifications */}
            <section className={cardClass}>
              <SectionHeading
                icon={Bell}
                title="Notification Settings"
                description="Control platform notification channels."
              />

              <Toggle
                label="Email Notifications"
                description="Enable or disable platform email notifications."
                checked={settings.email_notifications_enabled}
                onChange={(v) => updateSetting('email_notifications_enabled', v)}
              />

              <Toggle
                label="In-App Notifications"
                description="Enable or disable in-app notifications."
                checked={settings.in_app_notifications_enabled}
                onChange={(v) => updateSetting('in_app_notifications_enabled', v)}
              />
            </section>

            {/* Maintenance */}
            <section className={cardClass}>
              <SectionHeading
                icon={Wrench}
                title="Maintenance Mode"
                description="Control platform maintenance availability."
              />

              <Toggle
                label="Enable Maintenance Mode"
                description="Mark the platform as under maintenance."
                checked={settings.maintenance_mode}
                onChange={(v) => updateSetting('maintenance_mode', v)}
              />

              <div className="mt-5">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Maintenance Message
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={settings.maintenance_message || ''}
                  onChange={(e) =>
                    updateSetting('maintenance_message', e.target.value)
                  }
                  placeholder="Enter the message displayed during maintenance."
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </section>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={settingsSaving}
                className="flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {settingsSaving ? (
                  <RefreshCw size={17} className="animate-spin" />
                ) : (
                  <Settings size={17} />
                )}
                {settingsSaving ? 'Saving Settings...' : 'Save Platform Settings'}
              </button>
            </div>
          </>
        )}
      </form>

      {/* Change Password */}
      <form onSubmit={handlePasswordUpdate} className={cardClass}>
        <SectionHeading
          icon={Lock}
          title="Change Password"
          description="Update your administrator account password."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Current Password
            </label>
            <input
              type="password"
              autoComplete="current-password"
              value={password.current_password}
              onChange={(e) =>
                setPassword({ ...password, current_password: e.target.value })
              }
              required
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              New Password
            </label>
            <input
              type="password"
              autoComplete="new-password"
              value={password.new_password}
              onChange={(e) =>
                setPassword({ ...password, new_password: e.target.value })
              }
              minLength={8}
              maxLength={128}
              required
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Confirm New Password
            </label>
            <input
              type="password"
              autoComplete="new-password"
              value={password.confirm_password}
              onChange={(e) =>
                setPassword({ ...password, confirm_password: e.target.value })
              }
              minLength={8}
              maxLength={128}
              required
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2 text-sm text-slate-500">
          <ShieldCheck size={18} className="text-green-600 shrink-0" />
          Your existing login sessions will be invalidated after a successful password change.
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="submit"
            disabled={passwordSaving}
            className="flex items-center gap-2 px-5 py-3 rounded-lg bg-purple-600 text-white font-medium hover:bg-purple-700 disabled:opacity-50"
          >
            {passwordSaving ? (
              <RefreshCw size={17} className="animate-spin" />
            ) : (
              <Lock size={17} />
            )}
            {passwordSaving ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default AdminSettings

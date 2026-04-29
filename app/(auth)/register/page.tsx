'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase-browser'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

const supabase = createClient()

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    shopName: '',
    subdomain: '',
    fullName: '',
    email: '',
    password: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState(1)

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setForm(prev => ({
      ...prev,
      [field]: val,
      ...(field === 'shopName' ? { subdomain: val.toLowerCase().replace(/[^a-z0-9]/g, '') } : {})
    }))
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      // 1. Create auth user
      const { data: authData, error: signupErr } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: { data: { full_name: form.fullName } },
      })

      if (signupErr || !authData.user) throw signupErr || new Error('Signup failed')

      // 2. Create tenant via API
      const res = await fetch('/api/v1/onboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopName: form.shopName,
          subdomain: form.subdomain,
          fullName: form.fullName,
          userId: authData.user.id,
          email: form.email,
        }),
      })

      if (!res.ok) {
        const body = await res.json()
        throw new Error(body.error || 'Failed to create shop')
      }

      router.push('/dashboard')
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      setLoading(false)
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '0.75rem 1rem',
    background: 'rgba(255,255,255,0.07)',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: '10px',
    color: 'white',
    fontSize: '0.9375rem',
    outline: 'none',
    transition: 'border-color 0.2s',
    boxSizing: 'border-box' as const,
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #0f1629 0%, #1a2744 50%, #0f2537 100%)', padding: '2rem 1.5rem' }}>
      {/* Background decoration */}
      <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', top: '-20%', right: '-10%', width: '500px', height: '500px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(15,118,110,0.15) 0%, transparent 70%)' }} />
        <div style={{ position: 'absolute', bottom: '-20%', left: '-10%', width: '600px', height: '600px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(20,184,166,0.1) 0%, transparent 70%)' }} />
      </div>

      <div style={{ width: '100%', maxWidth: '460px', position: 'relative', zIndex: 1 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '52px', height: '52px', borderRadius: '14px', background: 'linear-gradient(135deg, #0f766e, #14b8a6)', marginBottom: '0.875rem', boxShadow: '0 8px 32px rgba(15,118,110,0.4)' }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
            </svg>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: 'white', margin: '0 0 0.375rem', letterSpacing: '-0.025em' }}>Create your shop</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>Get FixFlow up and running in minutes</p>
        </div>

        {/* Steps indicator */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', justifyContent: 'center' }}>
          {[1, 2].map(s => (
            <div key={s} style={{ height: '4px', width: '40px', borderRadius: '2px', background: step >= s ? '#0f766e' : 'rgba(255,255,255,0.15)', transition: 'background 0.3s' }} />
          ))}
        </div>

        {/* Card */}
        <div style={{ background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px', padding: '2rem' }}>
          <form onSubmit={handleRegister}>
            {error && (
              <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', padding: '0.875rem 1rem', color: '#f87171', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
                {error}
              </div>
            )}

            {step === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <h2 style={{ color: 'white', fontSize: '1.0625rem', fontWeight: '600', margin: '0 0 0.25rem' }}>Shop details</h2>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#cbd5e1', marginBottom: '0.5rem' }}>Shop name</label>
                  <input id="shopName" type="text" value={form.shopName} onChange={update('shopName')} required placeholder="CityFix Repair Shop" style={inputStyle}
                    onFocus={e => { e.currentTarget.style.borderColor = '#0f766e'; e.currentTarget.style.background = 'rgba(15,118,110,0.1)' }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'; e.currentTarget.style.background = 'rgba(255,255,255,0.07)' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#cbd5e1', marginBottom: '0.5rem' }}>Subdomain</label>
                  <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '10px', overflow: 'hidden' }}>
                    <input id="subdomain" type="text" value={form.subdomain} onChange={update('subdomain')} required placeholder="cityfix"
                      style={{ ...inputStyle, border: 'none', background: 'transparent', flex: 1, borderRadius: 0 }}
                      onFocus={e => e.currentTarget.parentElement!.style.borderColor = '#0f766e'}
                      onBlur={e => e.currentTarget.parentElement!.style.borderColor = 'rgba(255,255,255,0.12)'}
                    />
                    <span style={{ padding: '0.75rem 1rem', color: '#64748b', fontSize: '0.875rem', borderLeft: '1px solid rgba(255,255,255,0.08)', whiteSpace: 'nowrap' }}>.fixflow.app</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  disabled={!form.shopName || !form.subdomain}
                  style={{ width: '100%', padding: '0.875rem', background: !form.shopName || !form.subdomain ? 'rgba(15,118,110,0.3)' : 'linear-gradient(135deg, #0f766e, #14b8a6)', border: 'none', borderRadius: '10px', color: 'white', fontSize: '0.9375rem', fontWeight: '600', cursor: !form.shopName || !form.subdomain ? 'not-allowed' : 'pointer', boxShadow: !form.shopName || !form.subdomain ? 'none' : '0 4px 20px rgba(15,118,110,0.4)' }}
                >
                  Continue →
                </button>
              </div>
            )}

            {step === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                  <button type="button" onClick={() => setStep(1)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontSize: '0.875rem' }}>← Back</button>
                  <h2 style={{ color: 'white', fontSize: '1.0625rem', fontWeight: '600', margin: 0 }}>Your account</h2>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#cbd5e1', marginBottom: '0.5rem' }}>Full name</label>
                  <input id="fullName" type="text" value={form.fullName} onChange={update('fullName')} required placeholder="Jane Smith" style={inputStyle}
                    onFocus={e => { e.currentTarget.style.borderColor = '#0f766e'; e.currentTarget.style.background = 'rgba(15,118,110,0.1)' }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'; e.currentTarget.style.background = 'rgba(255,255,255,0.07)' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#cbd5e1', marginBottom: '0.5rem' }}>Email address</label>
                  <input id="reg-email" type="email" value={form.email} onChange={update('email')} required placeholder="you@repairshop.com" style={inputStyle}
                    onFocus={e => { e.currentTarget.style.borderColor = '#0f766e'; e.currentTarget.style.background = 'rgba(15,118,110,0.1)' }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'; e.currentTarget.style.background = 'rgba(255,255,255,0.07)' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#cbd5e1', marginBottom: '0.5rem' }}>Password</label>
                  <input id="reg-password" type="password" value={form.password} onChange={update('password')} required placeholder="Min. 8 characters" style={inputStyle}
                    onFocus={e => { e.currentTarget.style.borderColor = '#0f766e'; e.currentTarget.style.background = 'rgba(15,118,110,0.1)' }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'; e.currentTarget.style.background = 'rgba(255,255,255,0.07)' }}
                  />
                </div>

                <button
                  id="register-submit"
                  type="submit"
                  disabled={loading}
                  style={{ width: '100%', padding: '0.875rem', background: loading ? 'rgba(15,118,110,0.5)' : 'linear-gradient(135deg, #0f766e, #14b8a6)', border: 'none', borderRadius: '10px', color: 'white', fontSize: '0.9375rem', fontWeight: '600', cursor: loading ? 'not-allowed' : 'pointer', boxShadow: loading ? 'none' : '0 4px 20px rgba(15,118,110,0.4)' }}
                >
                  {loading ? 'Setting up your shop…' : 'Create Shop'}
                </button>
              </div>
            )}
          </form>

          <div style={{ textAlign: 'center', marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>
              Already have an account?{' '}
              <Link href="/login" style={{ color: '#2dd4bf', fontWeight: '500', textDecoration: 'none' }}>Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

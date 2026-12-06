'use client'

import { useState } from 'react'
import { useRouter } from '@/navigation'
import { createClient } from '@/lib/supabase/client'

export default function UpdatePasswordPage() {
  const router = useRouter()
  const supabase = createClient()
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function submit() {
    setError('')
    setMessage('')
    const { error: updateError } = await supabase.auth.updateUser({ password })
    if (updateError) {
      setError(updateError.message)
      return
    }
    setMessage('Password updated. You can now sign in.')
    await supabase.auth.signOut()
    router.replace('/auth/login')
  }

  return (
    <section className="mx-auto mt-16 max-w-md space-y-4 rounded-lg border bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold">Update password</h1>
      <input
        type="password"
        value={password}
        onChange={event => setPassword(event.target.value)}
        placeholder="New password"
        className="w-full rounded border px-3 py-2 text-sm"
      />
      <button type="button" onClick={submit} className="w-full rounded bg-blue-600 py-2 text-sm text-white">
        Update password
      </button>
      {message && <p className="text-sm text-emerald-600">{message}</p>}
      {error && <p className="text-sm text-rose-600">{error}</p>}
    </section>
  )
}

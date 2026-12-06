// app/auth/register/page.tsx
'use client'

import { useSearchParams } from "next/navigation"
import { useState, Suspense } from "react"
import { createClient } from '@/lib/supabase/client'

function RegisterContent() {
  const params = useSearchParams()
  const role = params.get("as") === 'teacher' ? 'teacher' : 'student'
  const supabase = createClient()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  return (
    <div className="max-w-md mx-auto mt-16 p-6 rounded-lg border bg-white shadow-sm">
      <h1 className="text-2xl font-bold mb-2">Register</h1>
      <p className="text-sm text-slate-600 mb-4">
        {role === "teacher"
          ? "Create Teacher Account"
          : "Create Student Account"}
      </p>

      <div className="space-y-3">
        <input
          type="email"
          placeholder="Email"
          className="w-full rounded border px-3 py-2 text-sm"
          value={email}
          onChange={e => setEmail(e.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
          className="w-full rounded border px-3 py-2 text-sm"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />

        <button
          onClick={async () => {
            if (!email || !password) {
              alert('Please enter email and password')
              return
            }
            try {
              const { error } = await supabase.auth.signUp({
                email: email.trim(),
                password,
                options: { data: { role } },
              })
              if (error) throw error
              alert('Check your email for confirmation or login now.')
              window.location.href = `/auth/login?as=${role}`
            } catch (err) {
              alert('Registration error: ' + (err instanceof Error ? err.message : String(err)))
            }
          }}
          className="w-full mt-2 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 text-sm"
        >
          Register
        </button>
      </div>

      <p className="text-xs text-slate-500 mt-4">
        Your account and identity are managed by Supabase Auth.
      </p>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <RegisterContent />
    </Suspense>
  )
}

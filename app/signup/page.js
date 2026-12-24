import Link from 'next/link'

// Sign-ups are closed. Accounts are created by the team from the admin page.
export default function SignupPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-10 max-w-md w-full text-center">
        <div className="font-display font-bold text-xl text-slate-900 mb-1">DD Pro</div>
        <h1 className="font-display font-bold text-2xl text-slate-900 mb-3">Sign-ups are closed</h1>
        <p className="text-slate-600 mb-4 leading-relaxed">
          We set up new accounts ourselves. Email us at{' '}
          <a href="mailto:hello@karvonix.com" className="text-amber-600 hover:underline">hello@karvonix.com</a>{' '}
          and we will get you started.
        </p>
        <p className="text-sm text-slate-500">
          Already have an account?{' '}
          <Link href="/login" className="text-amber-600 font-semibold hover:underline">Sign in →</Link>
        </p>
      </div>
    </div>
  )
}

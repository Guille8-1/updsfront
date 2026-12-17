import type { ReactNode } from 'react'

interface PageShellProps {
  title: string
  subtitle: string
  children?: ReactNode
}

export function PageShell({ title, subtitle, children }: PageShellProps) {
  return (
    <section className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
      </header>

      {children ?? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-500">
            Placeholder for {title.toLowerCase()} form and data table.
          </p>
        </div>
      )}
    </section>
  )
}

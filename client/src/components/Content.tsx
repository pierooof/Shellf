import { Check, Copy } from 'lucide-react'
import { lazy, Suspense, useState, type ComponentProps } from 'react'
import { useToast } from './ui.tsx'

const LazyEditor = lazy(() => import('./CodeEditor.tsx'))
const LazyMarkdown = lazy(() => import('./Markdown.tsx'))

export function Code(props: ComponentProps<typeof LazyEditor>) {
  const fallback = (
    <pre className="code max-h-[70vh] overflow-auto p-3 font-mono text-[13.5px] whitespace-pre-wrap">{props.value}</pre>
  )
  return (
    <Suspense fallback={fallback}>
      <LazyEditor {...props} />
    </Suspense>
  )
}

export function Markdown({ children }: { children: string }) {
  return (
    <Suspense fallback={<p className="whitespace-pre-wrap">{children}</p>}>
      <LazyMarkdown>{children}</LazyMarkdown>
    </Suspense>
  )
}

export function CopyButton({ text, label = 'Copiar', className = 'btn-primary' }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  const toast = useToast()
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      toast('Copiado al portapapeles')
    } catch {
      toast('El navegador no ha permitido copiar. Selecciona el texto y cópialo a mano.')
    }
  }
  const Icon = copied ? Check : Copy
  return (
    <button type="button" className={`btn ${className}`} onClick={copy}>
      <Icon size={16} aria-hidden />
      {label}
    </button>
  )
}

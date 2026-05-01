// frontend/components/footer.tsx
import Link from "next/link"
import { Dna } from "lucide-react"
import { useTranslations } from 'next-intl'

export function Footer() {
  const t = useTranslations('footer')

  return (
    <footer className="relative border-t border-border">
      <div className="mx-auto max-w-7xl px-4 py-12 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#9b5dff] to-[#00c6ff]">
                <Dna className="h-4 w-4 text-[#0a0a14]" />
              </div>
              <span className="text-lg font-bold font-mono text-gradient-purple">AYVANA</span>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t('description')}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-[#00c6ff]">{t('sections.dermaLynx.title')}</h3>
            <nav className="flex flex-col gap-2" aria-label={t('sections.dermaLynx.title')}>
              <Link href="/dermatology/chatbot" className="text-sm text-muted-foreground transition-colors hover:text-[#00c6ff]">
                {t('sections.dermaLynx.links.chatbot')}
              </Link>
              <Link href="/dermatology/knowledge-hub" className="text-sm text-muted-foreground transition-colors hover:text-[#00c6ff]">
                {t('sections.dermaLynx.links.knowledgeHub')}
              </Link>
              <Link href="/dermatology/severity/Melanoma" className="text-sm text-muted-foreground transition-colors hover:text-[#00c6ff]">
                {t('sections.dermaLynx.links.severity')}
              </Link>
            </nav>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-[#00ff87]">{t('sections.agriLynx.title')}</h3>
            <nav className="flex flex-col gap-2" aria-label={t('sections.agriLynx.title')}>
              <Link href="/agriculture/chatbot" className="text-sm text-muted-foreground transition-colors hover:text-[#00ff87]">
                {t('sections.agriLynx.links.chatbot')}
              </Link>
              <Link href="/agriculture/knowledge-hub" className="text-sm text-muted-foreground transition-colors hover:text-[#00ff87]">
                {t('sections.agriLynx.links.knowledgeHub')}
              </Link>
              <Link href="/agriculture/severity/Tomato_Late_blight" className="text-sm text-muted-foreground transition-colors hover:text-[#00ff87]">
                {t('sections.agriLynx.links.severity')}
              </Link>
            </nav>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-[#9b5dff]">{t('sections.platform.title')}</h3>
            <nav className="flex flex-col gap-2" aria-label={t('sections.platform.title')}>
              <Link href="/auth/login" className="text-sm text-muted-foreground transition-colors hover:text-[#9b5dff]">
                {t('sections.platform.links.signIn')}
              </Link>
              <Link href="/auth/signup" className="text-sm text-muted-foreground transition-colors hover:text-[#9b5dff]">
                {t('sections.platform.links.createAccount')}
              </Link>
            </nav>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            {t('copyright', { year: new Date().getFullYear() })}
          </p>
          <p className="text-xs text-muted-foreground">
            {t('tagline')}
          </p>
        </div>
      </div>
    </footer>
  )
}
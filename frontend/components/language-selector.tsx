"use client"

import { useRouter } from 'next/navigation'
import { useLocale } from 'next-intl'
import { setCookie } from 'cookies-next'
import { Globe } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const languages = [
  { code: "en", name: "English" },
  { code: "te", name: "Telugu" },
  { code: "hi", name: "Hindi" },
  { code: "ta", name: "Tamil" },
  { code: "fr", name: "French" },
  { code: "es", name: "Spanish" },
  { code: "de", name: "German" },
]

export function LanguageSelector() {
  const router = useRouter()
  const currentLocale = useLocale()
  const selectedLang = languages.find(l => l.code === currentLocale) || languages[0]

  const switchLocale = (code: string) => {
    setCookie('NEXT_LOCALE', code, { maxAge: 60 * 60 * 24 * 365 })
    router.refresh()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 text-sm" aria-label="Select language">
          <Globe className="h-4 w-4" />
          <span className="hidden sm:inline">{selectedLang.name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => switchLocale(lang.code)}
            className={currentLocale === lang.code ? "bg-primary/10 text-primary font-medium" : ""}
          >
            {lang.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
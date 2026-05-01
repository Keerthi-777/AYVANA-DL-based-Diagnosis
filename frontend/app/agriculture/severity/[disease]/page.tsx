"use client"

import { use } from "react"
import { SeverityLayout } from "@/components/severity-layout"
import { agricultureCategories } from "@/lib/data"

export default function AgricultureSeverityPage({ params }: { params: Promise<{ disease: string }> }) {
  const { disease } = use(params)

  return (
    <SeverityLayout
      domain="agriculture"
      domainLabel="AgriLynx AI"
      disease={disease}
      categories={agricultureCategories}
    />
  )
}
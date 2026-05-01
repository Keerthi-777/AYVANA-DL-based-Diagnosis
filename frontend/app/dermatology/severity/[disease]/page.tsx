"use client"

import { use } from "react"
import { SeverityLayout } from "@/components/severity-layout"
import { dermatologyCategories } from "@/lib/data"

export default function DermatologySeverityPage({ params }: { params: Promise<{ disease: string }> }) {
  const { disease } = use(params)

  return (
    <SeverityLayout
      domain="dermatology"
      domainLabel="DermaLynx AI"
      disease={disease}
      categories={dermatologyCategories}
    />
  )
}
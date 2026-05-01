"use client"

import { use } from "react"
import { KnowledgeHubLayout } from "@/components/knowledge-hub-layout"   
import { dermatologyCategories } from "@/lib/data"

export default function DermatologyKnowledgeHubPage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = use(params)
  const diseaseSlug = slug?.[0] || "melanoma"

  return (
    <KnowledgeHubLayout
      domain="dermatology"
      domainLabel="DermaLynx AI"
      slug={diseaseSlug}
      categories={dermatologyCategories}
    />
  )
}
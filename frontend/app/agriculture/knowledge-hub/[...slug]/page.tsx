"use client"

import { use } from "react"
import { KnowledgeHubLayout } from "@/components/knowledge-hub-layout"   
import { agricultureCategories } from "@/lib/data"

export default function AgricultureKnowledgeHubPage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = use(params)
  // slug[0] will be the English slug like "tomato_late_blight"
  const diseaseSlug = slug?.[0] || "tomato_late_blight"

  return (
    <KnowledgeHubLayout
      domain="agriculture"
      domainLabel="AgriLynx AI"
      slug={diseaseSlug}  // Pass English slug to component
      categories={agricultureCategories}
    />
  )
}
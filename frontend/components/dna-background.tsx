"use client"

import { useEffect, useRef } from "react"

interface DNABackgroundProps {
  opacity?: number
  particleCount?: number
  reducedOnMobile?: boolean
}

export function DNAAnimatedBackground({
  opacity = 0.4,
  particleCount = 50,
  reducedOnMobile = true,
}: DNABackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let animationId: number
    let width = window.innerWidth
    let height = window.innerHeight
    const isMobile = width < 768

    canvas.width = width
    canvas.height = height

    const actualParticleCount =
      reducedOnMobile && isMobile ? Math.floor(particleCount * 0.4) : particleCount

    // Particles
    const particles: {
      x: number
      y: number
      vx: number
      vy: number
      size: number
      alpha: number
      color: string
    }[] = []

    const colors = [
      "rgba(155, 93, 255,",
      "rgba(0, 198, 255,",
      "rgba(0, 255, 135,",
    ]

    for (let i = 0; i < actualParticleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        size: Math.random() * 2 + 0.5,
        alpha: Math.random() * 0.5 + 0.1,
        color: colors[Math.floor(Math.random() * colors.length)],
      })
    }

    // DNA helix parameters
    const dnaStrands = isMobile ? 1 : 2
    const helixAmplitude = isMobile ? 30 : 50
    const helixSpeed = 0.008

    let time = 0

    function drawDNA() {
      if (!ctx) return
      for (let strand = 0; strand < dnaStrands; strand++) {
        const xOffset = strand === 0 ? width * 0.25 : width * 0.75
        const points = 60
        const segmentHeight = height / points

        for (let i = 0; i < points; i++) {
          const y = i * segmentHeight
          const phase = time + i * 0.15 + strand * Math.PI
          const x1 = xOffset + Math.sin(phase) * helixAmplitude
          const x2 = xOffset + Math.sin(phase + Math.PI) * helixAmplitude

          const depth1 = (Math.sin(phase) + 1) / 2
          const depth2 = (Math.sin(phase + Math.PI) + 1) / 2

          // Connection bars
          if (i % 4 === 0) {
            ctx.beginPath()
            ctx.moveTo(x1, y)
            ctx.lineTo(x2, y)
            ctx.strokeStyle = `rgba(155, 93, 255, ${0.08 * opacity})`
            ctx.lineWidth = 1
            ctx.stroke()
          }

          // Strand 1 node
          ctx.beginPath()
          ctx.arc(x1, y, 2 + depth1 * 2, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(0, 198, 255, ${(0.15 + depth1 * 0.2) * opacity})`
          ctx.fill()

          // Strand 2 node
          ctx.beginPath()
          ctx.arc(x2, y, 2 + depth2 * 2, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(155, 93, 255, ${(0.15 + depth2 * 0.2) * opacity})`
          ctx.fill()
        }
      }
    }

    function drawParticles() {
      if (!ctx) return
      particles.forEach((p) => {
        p.x += p.vx
        p.y += p.vy

        if (p.x < 0) p.x = width
        if (p.x > width) p.x = 0
        if (p.y < 0) p.y = height
        if (p.y > height) p.y = 0

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fillStyle = `${p.color} ${p.alpha * opacity})`
        ctx.fill()
      })
    }

    function animate() {
      if (!ctx) return
      ctx.clearRect(0, 0, width, height)
      time += helixSpeed
      drawDNA()
      drawParticles()
      animationId = requestAnimationFrame(animate)
    }

    animate()

    const handleResize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width
      canvas.height = height
    }

    window.addEventListener("resize", handleResize)

    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener("resize", handleResize)
    }
  }, [opacity, particleCount, reducedOnMobile])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0"
      style={{ opacity }}
      aria-hidden="true"
    />
  )
}

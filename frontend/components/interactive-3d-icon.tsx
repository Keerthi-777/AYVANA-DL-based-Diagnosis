"use client"

import type React from "react"
import { useRef, useState } from "react"
import { motion } from "framer-motion"
import { Stethoscope, Leaf } from "lucide-react"

interface Interactive3DIconProps {
  type: "dermatology" | "agriculture"
  onStart: () => void
}

export default function Interactive3DIcon({ type, onStart }: Interactive3DIconProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [rotation, setRotation] = useState({ x: 0, y: 0 })
  const [isHovered, setIsHovered] = useState(false)
  const [isClicked, setIsClicked] = useState(false)

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    const rotateX = (e.clientY - centerY) / 10
    const rotateY = (e.clientX - centerX) / 10
    setRotation({ x: -rotateX, y: rotateY })
  }

  const handleMouseLeave = () => {
    setRotation({ x: 0, y: 0 })
    setIsHovered(false)
  }

  const handleClick = () => {
    setIsClicked(true)
    setTimeout(() => {
      setIsClicked(false)
      onStart()
    }, 600)
  }

  const Icon = type === "dermatology" ? Stethoscope : Leaf
  const gradientColors =
    type === "dermatology"
      ? "from-[#00c6ff] via-[#0072ff] to-[#9b5dff]"
      : "from-[#00ff87] via-[#38f9d7] to-[#00c6ff]"
  const borderColor = type === "dermatology" ? "border-[#00c6ff]/50" : "border-[#00ff87]/50"

  return (
    <div
      ref={containerRef}
      className="relative flex flex-col items-center justify-center"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseEnter={() => setIsHovered(true)}
    >
      {/* Animated background rings */}
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className={`absolute w-64 h-64 rounded-full border-2 border-dashed ${borderColor} opacity-30`}
        />
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
          className={`absolute w-80 h-80 rounded-full border ${borderColor} opacity-20`}
        />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
          className={`absolute w-96 h-96 rounded-full border border-dashed ${borderColor} opacity-10`}
        />
      </div>

      {/* Pulsing glow effect */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.6, 0.3],
        }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        className={`absolute w-48 h-48 rounded-full ${type === "dermatology" ? "bg-[#00c6ff]/30" : "bg-[#00ff87]/30"} blur-3xl`}
      />

      {/* 3D Icon Container */}
      <motion.div
        style={{
          transform: `perspective(1000px) rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
          transformStyle: "preserve-3d",
        }}
        animate={{
          scale: isClicked ? [1, 1.2, 0.9, 1.1] : isHovered ? 1.1 : 1,
          rotateZ: isHovered && !isClicked ? [0, 5, -5, 0] : 0,
        }}
        transition={{ duration: 0.3 }}
        onClick={handleClick}
        className="relative cursor-pointer"
      >
        {/* Glow on click */}
        <motion.div
          animate={{
            opacity: isClicked ? [0, 1, 0] : 0,
            scale: isClicked ? [1, 2, 3] : 1,
          }}
          transition={{ duration: 0.6 }}
          className={`absolute inset-0 rounded-full ${type === "dermatology" ? "bg-[#00c6ff]" : "bg-[#00ff87]"} blur-xl`}
        />

        {/* Main icon background */}
        <motion.div
          animate={{
            boxShadow: isClicked
              ? `0 0 60px 20px ${type === "dermatology" ? "rgba(0, 198, 255, 0.8)" : "rgba(0, 255, 135, 0.8)"}`
              : isHovered
                ? `0 0 40px 10px ${type === "dermatology" ? "rgba(0, 198, 255, 0.5)" : "rgba(0, 255, 135, 0.5)"}`
                : `0 0 20px 5px ${type === "dermatology" ? "rgba(0, 198, 255, 0.3)" : "rgba(0, 255, 135, 0.3)"}`,
          }}
          className={`relative w-32 h-32 sm:w-40 sm:h-40 rounded-full bg-gradient-to-br ${gradientColors} flex items-center justify-center shadow-2xl`}
        >
          {/* Inner glow */}
          <div className="absolute inset-2 rounded-full bg-white/20 backdrop-blur-sm" />

          {/* Icon */}
          <motion.div
            animate={{
              rotateY: isHovered ? [0, 360] : 0,
            }}
            transition={{ duration: 1, ease: "easeInOut" }}
          >
            <Icon className="w-16 h-16 sm:w-20 sm:h-20 text-white drop-shadow-lg relative z-10" />
          </motion.div>
        </motion.div>

        {/* Floating particles around icon */}
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            animate={{
              y: [0, -20, 0],
              x: [0, Math.sin(i) * 10, 0],
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 2 + i * 0.3,
              repeat: Infinity,
              delay: i * 0.2,
            }}
            className={`absolute w-2 h-2 rounded-full ${type === "dermatology" ? "bg-[#00c6ff]" : "bg-[#00ff87]"}`}
            style={{
              left: `${50 + Math.cos((i * 60 * Math.PI) / 180) * 80}%`,
              top: `${50 + Math.sin((i * 60 * Math.PI) / 180) * 80}%`,
              transform: "translate(-50%, -50%)",
            }}
          />
        ))}
      </motion.div>

      {/* Click to start text */}
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-8 text-muted-foreground font-bold text-lg"
      >
      </motion.p>

      {/* Type label */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className={`mt-4 px-6 py-2 rounded-full bg-gradient-to-r ${gradientColors} text-white font-bold text-xl shadow-lg`}
      >
        {type === "dermatology" ? "DermaLynx AI" : "AgriLynx AI"}
      </motion.div>
    </div>
  )
}
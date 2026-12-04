"use client"

import { Button } from "@/components/ui/button/button"
import { cn } from "@/lib/utils"

interface CTAProps {
  badge?: {
    text: string
  }
  title: string
  description?: string
  action: {
    text: string
    href: string
    variant?: "default" | "glow"
  }
  withGlow?: boolean
  className?: string
}

export function CTASection({
  badge,
  title,
  description,
  action,
  withGlow = true,
  className,
}: CTAProps) {
  return (
    <section className={cn("overflow-hidden pt-0 md:pt-0", className)}>
      <div className="glass relative mx-auto flex max-w-container flex-col items-center gap-6 overflow-hidden rounded-3xl px-8 py-12 text-center sm:gap-8 md:py-20">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[70%] -translate-x-1/2 rounded-full bg-[#003CF0]/45 blur-[100px]" />
        {/* Badge */}
        {badge && (
          <span className="eyebrow relative opacity-0 animate-fade-in-up delay-100">{badge.text}</span>
        )}

        {/* Title */}
        <h2 className="text-glow-blue relative text-3xl font-bold tracking-tight sm:text-5xl opacity-0 animate-fade-in-up delay-200">
          {title}
        </h2>

        {/* Description */}
        {description && (
          <p className="relative max-w-xl text-white/65 opacity-0 animate-fade-in-up delay-300">
            {description}
          </p>
        )}

        {/* Action Button */}
        <Button
          variant={action.variant as "default" | "outline" | "secondary" | "ghost" | "link" | null | undefined}
          size="lg"
          className="btn-glow relative rounded-xl border-0 px-8 opacity-0 animate-fade-in-up delay-500"
          asChild
        >
          <a href={action.href}>{action.text}</a>
        </Button>

        {/* Glow Effect */}
        {withGlow && (
          <div className="fade-top-lg pointer-events-none absolute inset-0 rounded-2xl shadow-glow opacity-0 animate-scale-in delay-700" />
        )}
      </div>
    </section>
  )
}

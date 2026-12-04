import { cn } from "@/lib/utils"
import { TestimonialCard, TestimonialAuthor } from "@/components/features/landing/testimonies/testimonial-card"

interface TestimonialsSectionProps {
  title: string
  description: string
  testimonials: Array<{
    author: TestimonialAuthor
    text: string
    href?: string
  }>
  className?: string
}

export function TestimonialsSection({ 
  title,
  description,
  testimonials,
  className 
}: TestimonialsSectionProps) {
  return (
    <section className={cn(
      "text-foreground",
      "py-12 sm:py-20 lg:py-10 px-0",
      className
    )}>
      <div className="mx-auto flex max-w-container flex-col items-center gap-4 text-center sm:gap-16">
        <div className="flex flex-col items-center gap-4 px-4 sm:gap-8">
          <h2 className="text-glow-blue max-w-[720px] text-3xl font-bold tracking-tight leading-tight sm:text-5xl sm:leading-tight">
            {title}
          </h2>
          <p className="text-md max-w-[600px] font-medium text-white/60 sm:text-xl">
            {description}
          </p>
        </div>

        <div className="relative flex w-full flex-col items-center justify-center overflow-hidden group">
          <div className="flex overflow-hidden p-2 [--gap:1rem] flex-row">
            <div className="flex shrink-0 [gap:var(--gap)] flex-row animate-marquee-continuous will-change-transform group-hover:[animation-play-state:paused]">
              {/* Deux copies identiques : l'animation glisse de 50 % pour boucler sans saut */}
              {[0, 1].map((copy) =>
                [...Array(2)].flatMap((_, setIndex) =>
                  testimonials.map((testimonial, i) => (
                    <TestimonialCard key={`${copy}-${setIndex}-${i}`} {...testimonial} />
                  ))
                )
              )}
            </div>
          </div>

          <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-1/3 bg-gradient-to-r from-(--site-bg-solid) via-(--site-bg-solid)/40 to-transparent sm:block" />
          <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/3 bg-gradient-to-l from-(--site-bg-solid) via-(--site-bg-solid)/40 to-transparent sm:block" />
        </div>
      </div>
    </section>
  )
}
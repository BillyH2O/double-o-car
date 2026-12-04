import { cn } from "@/lib/utils"

export interface TestimonialAuthor {
  name: string
  /** Photo du client : si absente, on affiche ses initiales. */
  avatar?: string
}

export interface TestimonialCardProps {
  author: TestimonialAuthor
  text: string
  href?: string
  className?: string
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("")

export function TestimonialCard({ author, text, href, className }: TestimonialCardProps) {
  const Card = href ? "a" : "div"

  return (
    <Card
      {...(href ? { href } : {})}
      className={cn(
        // Pas de flou d'arrière-plan sur des cartes en mouvement : il scintille pendant le défilement
        "testimonial-card flex w-[280px] shrink-0 flex-col rounded-2xl p-5 text-start sm:w-[320px] sm:p-6",
        className
      )}
    >
      <div className="flex items-center gap-3">
        {author.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={author.avatar} alt="" className="h-11 w-11 rounded-full object-cover ring-2 ring-[#4d7bff]/50" />
        ) : (
          <span
            aria-hidden
            className="keep-white flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-[#003CF0] to-[#4d7bff] text-sm font-bold text-white shadow-[0_8px_24px_-8px_rgba(0,60,240,0.9)]"
          >
            {initials(author.name)}
          </span>
        )}
        <div className="flex flex-col items-start">
          <h3 className="text-md font-semibold leading-none text-white">{author.name}</h3>
          <span className="mt-1.5 text-xs tracking-widest text-[#ffc94d]" aria-label="5/5">
            ★★★★★
          </span>
        </div>
      </div>
      <p className="sm:text-md mt-4 text-sm leading-relaxed text-white/65">{text}</p>
    </Card>
  )
}

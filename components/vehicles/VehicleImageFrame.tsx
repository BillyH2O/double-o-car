"use client"

import Image from "next/image"
import { useState } from "react"

/**
 * Cadre d'image véhicule de taille constante.
 *
 * Les photos n'ont pas toutes le même cadrage : certaines voitures détourées (PNG transparents)
 * ont beaucoup de marge vide, d'autres très peu, et les photos avec un fond ne remplissent
 * pas le cadre. À l'affichage, on mesure la zone réellement occupée par la voiture et on
 * l'agrandit pour qu'elle remplisse toujours le cadre de la même façon :
 * - image détourée : la voiture (hors marges transparentes) occupe ~90 % de la largeur ;
 * - photo avec fond : elle recouvre tout le cadre (object-cover).
 */
interface Props {
  src: string
  alt: string
  /** Rapport largeur / hauteur du cadre. */
  ratio?: number
  /** Part de la largeur (et hauteur) du cadre que doit occuper la voiture détourée. */
  fill?: number
  sizes?: string
  priority?: boolean
  className?: string
  /**
   * Position verticale du bas de la voiture détourée, en fraction de la hauteur du cadre
   * (ex. 0.85 : les roues posées à 85 % de la hauteur). Par défaut la voiture est centrée.
   */
  bottomAt?: number
}

type Fit =
  | { mode: "pending" }
  | { mode: "cover" }
  | { mode: "contain" }
  | { mode: "trim"; width: number; left: number; top: number }

const fitCache = new Map<string, Fit>()

export default function VehicleImageFrame({ src, alt, ratio = 16 / 10, fill = 0.9, sizes = "(max-width: 640px) 100vw, 400px", priority, className = "", bottomAt }: Props) {
  const cacheKey = `${src}|${ratio}|${fill}|${bottomAt ?? "c"}`
  const [fit, setFit] = useState<Fit>(() => fitCache.get(cacheKey) ?? { mode: "pending" })

  const measure = (img: HTMLImageElement) => {
    const key = cacheKey
    if (fitCache.has(key)) return setFit(fitCache.get(key)!)
    let result: Fit = { mode: "contain" }
    try {
      const w = img.naturalWidth
      const h = img.naturalHeight
      const scale = Math.min(1, 160 / Math.max(w, h))
      const cw = Math.max(1, Math.round(w * scale))
      const ch = Math.max(1, Math.round(h * scale))
      const canvas = document.createElement("canvas")
      canvas.width = cw
      canvas.height = ch
      const ctx = canvas.getContext("2d", { willReadFrequently: true })
      if (ctx) {
        ctx.drawImage(img, 0, 0, cw, ch)
        const data = ctx.getImageData(0, 0, cw, ch).data
        let x0 = cw, y0 = ch, x1 = -1, y1 = -1, transparent = 0
        // Bas des parties opaques : les roues, sans l'ombre semi-transparente dessinée sous la voiture
        let yHard = -1
        for (let y = 0; y < ch; y++) {
          for (let x = 0; x < cw; x++) {
            const a = data[(y * cw + x) * 4 + 3]
            if (a < 16) {
              transparent++
              continue
            }
            if (x < x0) x0 = x
            if (x > x1) x1 = x
            if (y < y0) y0 = y
            if (y > y1) y1 = y
            if (a >= 200 && y > yHard) yHard = y
          }
        }
        if (transparent < cw * ch * 0.02) {
          // Photo avec fond : elle remplit le cadre
          result = { mode: "cover" }
        } else if (x1 >= x0 && y1 >= y0) {
          // Voiture détourée : on cadre sur sa zone visible
          const bw = (x1 - x0 + 1) / cw
          const bh = (y1 - y0 + 1) / ch
          const imgAspect = w / h
          // Échelle en « largeurs de cadre » : la voiture tient dans fill × cadre
          const sW = fill / bw
          const sH = (fill / bh) * (1 / ratio) * imgAspect
          const width = Math.min(sW, sH) // largeur de l'image / largeur du cadre
          const heightFrac = (width / imgAspect) * ratio // hauteur de l'image / hauteur du cadre
          const cx = (x0 / cw + bw / 2) * width
          const cy = (y0 / ch + bh / 2) * heightFrac
          // Ancrage en bas : le bas visible de la voiture (les roues) tombe sur bottomAt
          const ground = yHard >= y0 ? (yHard + 1) / ch : y0 / ch + bh
          const top = bottomAt !== undefined ? bottomAt - ground * heightFrac : 0.5 - cy
          result = { mode: "trim", width: width * 100, left: (0.5 - cx) * 100, top: top * 100 }
        }
      }
    } catch {
      // Image d'un autre domaine illisible : simple ajustement
      result = { mode: "contain" }
    }
    fitCache.set(key, result)
    setFit(result)
  }

  const style: React.CSSProperties =
    fit.mode === "trim"
      ? { position: "absolute", width: `${fit.width}%`, height: "auto", left: `${fit.left}%`, top: `${fit.top}%`, maxWidth: "none" }
      : {}

  return (
    <div className={`relative w-full overflow-hidden ${className}`} style={{ aspectRatio: ratio }}>
      <Image
        src={src}
        alt={alt}
        width={800}
        height={Math.round(800 / ratio)}
        sizes={sizes}
        priority={priority}
        onLoad={(e) => measure(e.currentTarget)}
        style={style}
        className={`transition-opacity duration-300 ${fit.mode === "pending" ? "opacity-0" : "opacity-100"} ${
          fit.mode === "trim" ? "" : `absolute inset-0 h-full w-full ${fit.mode === "cover" ? "object-cover" : "object-contain"}`
        }`}
      />
    </div>
  )
}

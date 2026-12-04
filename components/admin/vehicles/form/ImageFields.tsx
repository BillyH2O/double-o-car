/* eslint-disable @next/next/no-img-element -- aperçus d'admin : URL quelconques (Blob, anciens liens), pas d'optimisation utile */
import { useRef, useState } from "react"
import { VehicleFormData } from "@/lib/services/vehicleService"
import { uploadVehicleImage } from "@/lib/imageUpload"

interface ImageFieldsProps {
  formData: VehicleFormData
  updateField: <K extends keyof VehicleFormData>(field: K, value: VehicleFormData[K]) => void
  addImage: (image: string) => boolean
  removeImage: (index: number) => void
}

interface Pending {
  id: number
  name: string
  preview: string
  target: "main" | "gallery"
}

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif"

/**
 * Photos du véhicule : envoi direct depuis l'ordinateur ou le téléphone (glisser-déposer ou bouton),
 * compression automatique, stockage Vercel Blob. Un lien peut toujours être collé à la main.
 */
export function ImageFields({ formData, updateField, addImage, removeImage }: ImageFieldsProps) {
  const [pending, setPending] = useState<Pending[]>([])
  const [error, setError] = useState<string | null>(null)
  const [showLinks, setShowLinks] = useState(false)
  const [newLink, setNewLink] = useState("")
  const [dragOver, setDragOver] = useState<"main" | "gallery" | null>(null)
  const mainInput = useRef<HTMLInputElement>(null)
  const galleryInput = useRef<HTMLInputElement>(null)
  const seq = useRef(0)

  const send = async (files: File[], target: "main" | "gallery") => {
    const images = files.filter((f) => f.type.startsWith("image/"))
    if (!images.length) {
      setError("Choisissez une image (JPEG, PNG, WebP).")
      return
    }
    setError(null)
    const list = target === "main" ? images.slice(0, 1) : images
    const jobs = list.map((file) => ({ id: ++seq.current, name: file.name, preview: URL.createObjectURL(file), file, target }))
    setPending((p) => [...p, ...jobs])

    const failures: string[] = []
    // Une par une : ordre conservé dans la galerie, connexion mobile ménagée
    for (const job of jobs) {
      try {
        const url = await uploadVehicleImage(job.file)
        if (target === "main") updateField("image", url)
        else addImage(url)
      } catch (err) {
        failures.push(`${job.name} : ${err instanceof Error ? err.message : "échec"}`)
      } finally {
        URL.revokeObjectURL(job.preview)
        setPending((p) => p.filter((x) => x.id !== job.id))
      }
    }
    if (failures.length) setError(failures.join("\n"))
  }

  const onPick = (target: "main" | "gallery") => (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ""
    if (files.length) send(files, target)
  }

  const dropProps = (target: "main" | "gallery") => ({
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(target)
    },
    onDragLeave: () => setDragOver(null),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(null)
      send(Array.from(e.dataTransfer.files), target)
    },
  })

  /** La photo de la galerie devient la principale ; l'ancienne principale prend sa place dans la galerie. */
  const makeMain = (index: number) => {
    const chosen = formData.images[index]
    const next = [...formData.images]
    if (formData.image) next[index] = formData.image
    else next.splice(index, 1)
    updateField("images", next)
    updateField("image", chosen)
  }

  const addLink = () => {
    const url = newLink.trim()
    if (!url) return
    if (!formData.image) updateField("image", url)
    else if (!addImage(url)) return
    setNewLink("")
  }

  const busy = pending.length > 0
  const mainPending = pending.find((p) => p.target === "main") ?? null

  return (
    <div className="space-y-5">
      {/* Photo principale */}
      <div className="relative">
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <label className="block text-white font-montserrat font-semibold">Photo principale *</label>
          <span className="text-xs text-white/50 font-montserrat">Affichée sur la liste et en tête de la fiche</span>
        </div>

        <div
          {...dropProps("main")}
          className={`relative overflow-hidden rounded-2xl border-2 border-dashed transition-colors ${
            dragOver === "main" ? "border-blue-400 bg-blue-500/20" : "border-white/25 bg-white/5"
          }`}
        >
          {mainPending ? (
            <div className="relative aspect-[16/9] w-full bg-black/30">
              <img src={mainPending.preview} alt="" className="h-full w-full object-contain opacity-40" />
              <Spinner label="Envoi de la photo…" />
            </div>
          ) : formData.image ? (
            <div className="relative aspect-[16/9] w-full bg-black/30">
              <img src={formData.image} alt="Photo principale" className="h-full w-full object-contain" />
              <div className="absolute inset-x-0 bottom-0 flex flex-wrap justify-end gap-2 bg-linear-to-t from-black/70 to-transparent p-3">
                <button
                  type="button"
                  onClick={() => mainInput.current?.click()}
                  disabled={busy}
                  className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-[#001141] font-montserrat hover:bg-white/90 disabled:opacity-50"
                >
                  Remplacer
                </button>
                <button
                  type="button"
                  onClick={() => updateField("image", "")}
                  disabled={busy}
                  className="rounded-lg bg-red-500/90 px-3 py-1.5 text-sm font-semibold text-white font-montserrat hover:bg-red-500 disabled:opacity-50"
                >
                  Retirer
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => mainInput.current?.click()}
              className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-3 text-white/70 hover:text-white"
            >
              <svg className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5V18a2 2 0 002 2h14a2 2 0 002-2v-1.5M16 8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              <span className="font-montserrat font-semibold">Choisir une photo</span>
              <span className="text-xs text-white/50 font-montserrat">ou glissez-la ici · JPEG, PNG, WebP</span>
            </button>
          )}
        </div>
        {/* Bloque l'enregistrement tant qu'il n'y a pas de photo principale */}
        <input
          tabIndex={-1}
          aria-hidden
          required
          value={formData.image}
          onChange={() => {}}
          onInvalid={(e) => (e.target as HTMLInputElement).setCustomValidity("Ajoutez une photo principale")}
          onInput={(e) => (e.target as HTMLInputElement).setCustomValidity("")}
          className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px opacity-0"
        />
        <input ref={mainInput} type="file" accept={ACCEPT} className="hidden" onChange={onPick("main")} />
      </div>

      {/* Galerie */}
      <div>
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <label className="block text-white font-montserrat font-semibold">
            Galerie <span className="font-normal text-white/50">({formData.images.length})</span>
          </label>
          <span className="text-xs text-white/50 font-montserrat">Plusieurs photos à la fois possible</span>
        </div>

        <div
          {...dropProps("gallery")}
          className={`grid grid-cols-3 gap-3 rounded-2xl border-2 border-dashed p-3 transition-colors sm:grid-cols-4 md:grid-cols-5 ${
            dragOver === "gallery" ? "border-blue-400 bg-blue-500/20" : "border-white/15 bg-white/[0.03]"
          }`}
        >
          {formData.images.map((img, index) => (
            <div key={`${img}-${index}`} className="group relative aspect-square overflow-hidden rounded-xl bg-black/30 ring-1 ring-white/10">
              <img src={img} alt={`Photo ${index + 1}`} className="h-full w-full object-cover" />
              <div className="absolute inset-0 flex flex-col justify-between p-1.5 transition sm:opacity-0 sm:group-hover:bg-black/40 sm:group-hover:opacity-100">
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  aria-label="Retirer cette photo"
                  className="ml-auto flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-sm font-bold text-white shadow"
                >
                  ×
                </button>
                <button
                  type="button"
                  onClick={() => makeMain(index)}
                  className="rounded-lg bg-white/90 px-2 py-1 text-[11px] font-semibold text-[#001141] font-montserrat shadow"
                >
                  ★ Principale
                </button>
              </div>
            </div>
          ))}

          {pending
            .filter((p) => p !== mainPending)
            .map((p) => (
              <div key={p.id} className="relative aspect-square overflow-hidden rounded-xl bg-black/30 ring-1 ring-white/10">
                <img src={p.preview} alt="" className="h-full w-full object-cover opacity-40" />
                <Spinner />
              </div>
            ))}

          <button
            type="button"
            onClick={() => galleryInput.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-white/20 bg-white/5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <span className="text-2xl leading-none">+</span>
            <span className="text-xs font-semibold font-montserrat">Ajouter</span>
          </button>
        </div>
        <input ref={galleryInput} type="file" accept={ACCEPT} multiple className="hidden" onChange={onPick("gallery")} />
      </div>

      {error && (
        <p className="whitespace-pre-line rounded-lg bg-red-500/20 px-3 py-2 text-sm text-red-200 font-montserrat">{error}</p>
      )}

      {/* Repli : coller un lien d'image existant */}
      <div>
        <button
          type="button"
          onClick={() => setShowLinks((s) => !s)}
          className="text-sm text-white/60 underline decoration-white/30 underline-offset-2 hover:text-white font-montserrat"
        >
          {showLinks ? "Masquer" : "Ou coller le lien d'une image"}
        </button>
        {showLinks && (
          <div className="mt-2 flex gap-2">
            <input
              type="url"
              value={newLink}
              onChange={(e) => setNewLink(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addLink())}
              className="flex-1 px-4 py-2 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="https://…"
            />
            <button type="button" onClick={addLink} className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-montserrat">
              {formData.image ? "Ajouter à la galerie" : "Utiliser"}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function Spinner({ label }: { label?: string }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
      <span className="h-7 w-7 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      {label && <span className="text-sm font-semibold text-white font-montserrat">{label}</span>}
    </div>
  )
}

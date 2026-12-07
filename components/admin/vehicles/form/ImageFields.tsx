/* eslint-disable @next/next/no-img-element -- aperçus d'admin : URL quelconques (Blob, anciens liens), pas d'optimisation utile */
import { useEffect, useRef, useState } from "react"
import { VehicleFormData } from "@/lib/services/vehicleService"
import { uploadVehicleImage } from "@/lib/imageUpload"
import { fieldCls, labelCls } from "./styles"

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
  const [showLibrary, setShowLibrary] = useState(false)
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
    <div className="space-y-4">
      {/* Photo principale */}
      <div className="relative">
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <span className={labelCls}>Photo principale *</span>
          <span className="text-[11px] text-muted-ink">Liste et en-tête de fiche</span>
        </div>

        <div
          {...dropProps("main")}
          className={`relative overflow-hidden rounded-xl border border-dashed transition-colors ${
            dragOver === "main" ? "border-blue-400 bg-blue-500/20" : "border-line bg-app"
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
              <div className="absolute inset-x-0 bottom-0 flex flex-wrap justify-end gap-1.5 bg-linear-to-t from-black/70 to-transparent p-2">
                <button
                  type="button"
                  onClick={() => mainInput.current?.click()}
                  disabled={busy}
                  className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-[#001141] hover:bg-white/90 disabled:opacity-50"
                >
                  Remplacer
                </button>
                <button
                  type="button"
                  onClick={() => updateField("image", "")}
                  disabled={busy}
                  className="rounded-md bg-red-500/90 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"
                >
                  Retirer
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => mainInput.current?.click()}
              className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-1.5 text-muted-ink hover:text-ink"
            >
              <svg className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5V18a2 2 0 002 2h14a2 2 0 002-2v-1.5M16 8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              <span className="text-sm font-semibold">Choisir une photo</span>
              <span className="text-[11px]">ou glissez-la ici · JPEG, PNG, WebP</span>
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
          <span className={labelCls}>Galerie ({formData.images.length})</span>
          <span className="text-[11px] text-muted-ink">Plusieurs à la fois</span>
        </div>

        <div
          {...dropProps("gallery")}
          className={`grid grid-cols-4 gap-2 rounded-xl border border-dashed p-2 transition-colors sm:grid-cols-6 lg:grid-cols-4 ${
            dragOver === "gallery" ? "border-blue-400 bg-blue-500/20" : "border-line bg-app"
          }`}
        >
          {formData.images.map((img, index) => (
            <div key={`${img}-${index}`} className="group relative aspect-square overflow-hidden rounded-lg bg-black/30 ring-1 ring-white/10">
              <img src={img} alt={`Photo ${index + 1}`} className="h-full w-full object-contain p-1" />
              <div className="absolute inset-0 flex flex-col justify-between p-1 transition sm:opacity-0 sm:group-hover:bg-black/40 sm:group-hover:opacity-100">
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  aria-label="Retirer cette photo"
                  className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white shadow"
                >
                  ×
                </button>
                <button
                  type="button"
                  onClick={() => makeMain(index)}
                  className="rounded-md bg-white/90 px-1 py-0.5 text-[10px] font-semibold text-[#001141] shadow"
                  title="Utiliser comme photo principale"
                >
                  ★ Princ.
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
            className="flex aspect-square flex-col items-center justify-center rounded-lg border border-line bg-surface text-muted-ink transition-colors hover:bg-tint/10 hover:text-ink"
          >
            <span className="text-xl leading-none">+</span>
            <span className="text-[10px] font-semibold">Ajouter</span>
          </button>
        </div>
        <input ref={galleryInput} type="file" accept={ACCEPT} multiple className="hidden" onChange={onPick("gallery")} />

        <button
          type="button"
          onClick={() => setShowLibrary((s) => !s)}
          className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted-ink ring-1 ring-inset ring-line hover:bg-tint/10 hover:text-ink"
        >
          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.6-4.6a2 2 0 012.8 0L16 16m-2-2l1.6-1.6a2 2 0 012.8 0L20 14M14 8h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          {showLibrary ? "Fermer les photos du site" : "Photos déjà sur le site"}
        </button>
        {showLibrary && (
          <PhotoLibrary
            selected={[formData.image, ...formData.images].filter(Boolean)}
            onPick={(url) => {
              if (!formData.image) updateField("image", url)
              else addImage(url)
            }}
          />
        )}
      </div>

      {error && (
        <p className="whitespace-pre-line rounded-lg bg-red-500/20 px-3 py-2 text-sm text-red-200 font-montserrat">{error}</p>
      )}

      {/* Repli : coller un lien d'image existant */}
      <div>
        <button
          type="button"
          onClick={() => setShowLinks((s) => !s)}
          className="text-xs text-muted-ink underline decoration-ink/30 underline-offset-2 hover:text-ink"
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
              className={fieldCls}
              placeholder="https://…"
            />
            <button type="button" onClick={addLink} className="h-9 shrink-0 rounded-lg px-3 text-xs font-semibold text-ink ring-1 ring-inset ring-line hover:bg-tint/10">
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
      <span className="h-7 w-7 animate-spin rounded-full border-2 border-tint/30 border-t-ink" />
      {label && <span className="text-sm font-semibold text-ink font-montserrat">{label}</span>}
    </div>
  )
}

interface LibraryPhoto {
  url: string
  usedBy: string[]
}

/** Photos déjà présentes sur le site (autres véhicules, envois précédents) : un clic les ajoute. */
function PhotoLibrary({ selected, onPick }: { selected: string[]; onPick: (url: string) => void }) {
  const [photos, setPhotos] = useState<LibraryPhoto[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [broken, setBroken] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    let alive = true
    fetch("/api/admin/photos", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`)
        if (alive) setPhotos(data.photos as LibraryPhoto[])
      })
      .catch((err) => alive && setError(err instanceof Error ? err.message : "Chargement impossible"))
    return () => {
      alive = false
    }
  }, [])

  const visible = photos?.filter((p) => !broken.has(p.url)) ?? []

  return (
    <div className="mt-2 rounded-xl border border-line bg-app p-2">
      <p className="mb-3 text-xs text-ink/50 font-montserrat">
        Cliquez sur une photo pour l&apos;ajouter{selected.length ? " à la galerie" : " comme photo principale"}.
      </p>
      {error ? (
        <p className="text-sm text-red-200 font-montserrat">{error}</p>
      ) : !photos ? (
        <div className="relative h-24">
          <Spinner />
        </div>
      ) : visible.length === 0 ? (
        <p className="text-sm text-ink/60 font-montserrat">Aucune photo pour l&apos;instant.</p>
      ) : (
        <div className="grid max-h-64 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6 lg:grid-cols-4">
          {visible.map((p) => {
            const used = selected.includes(p.url)
            return (
              <button
                key={p.url}
                type="button"
                disabled={used}
                onClick={() => onPick(p.url)}
                title={p.usedBy.length ? `Utilisée par : ${p.usedBy.join(", ")}` : "Photo envoyée, pas encore utilisée"}
                className="group relative aspect-square overflow-hidden rounded-xl bg-black/30 ring-1 ring-white/10 transition hover:ring-2 hover:ring-blue-400 disabled:cursor-default disabled:hover:ring-white/10"
              >
                <img
                  src={p.url}
                  alt=""
                  loading="lazy"
                  onError={() => setBroken((b) => new Set(b).add(p.url))}
                  className={`h-full w-full object-cover ${used ? "opacity-40" : ""}`}
                />
                {used ? (
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-ink font-montserrat">
                    ✓ Déjà ajoutée
                  </span>
                ) : (
                  <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-1.5 py-1 text-[10px] text-ink/80 font-montserrat">
                    {p.usedBy[0] ?? "Non utilisée"}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

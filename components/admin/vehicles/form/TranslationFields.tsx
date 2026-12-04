import { useState } from "react"
import { X } from "lucide-react"
import { VehicleFormData } from "@/lib/services/vehicleService"
import { fieldCls, labelCls, textareaCls } from "./styles"

type Locale = "fr" | "en" | "nl"

interface TranslationFieldsProps {
  formData: VehicleFormData
  updateField: <K extends keyof VehicleFormData>(field: K, value: VehicleFormData[K]) => void
  updateTranslation: (locale: "en" | "nl", field: "bio" | "features", value: string | string[]) => void
  addTranslationFeature: (locale: "en" | "nl", feature: string) => boolean
  removeTranslationFeature: (locale: "en" | "nl", index: number) => void
}

const TABS: { id: Locale; label: string; flag: string; placeholder: string }[] = [
  { id: "fr", label: "Français", flag: "🇫🇷", placeholder: "Description du véhicule…" },
  { id: "en", label: "English", flag: "🇬🇧", placeholder: "Vehicle description in English…" },
  { id: "nl", label: "Nederlands", flag: "🇳🇱", placeholder: "Voertuigbeschrijving in het Nederlands…" },
]

/** Description et équipements par langue, en onglets. */
export function TranslationFields({ formData, updateField, updateTranslation, addTranslationFeature, removeTranslationFeature }: TranslationFieldsProps) {
  const [tab, setTab] = useState<Locale>("fr")
  const [newFeature, setNewFeature] = useState("")

  const tr = tab === "fr" ? null : formData.translations.find((t) => t.locale === tab) ?? { locale: tab, bio: "", features: [] }
  const bio = tab === "fr" ? formData.bio : tr!.bio
  const features = tab === "fr" ? formData.features : tr!.features
  const missing = (loc: "en" | "nl") => {
    const t = formData.translations.find((x) => x.locale === loc)
    return Boolean(formData.bio.trim()) && !t?.bio.trim()
  }

  const add = () => {
    if (tab === "fr" || !newFeature.trim()) return
    if (addTranslationFeature(tab, newFeature)) setNewFeature("")
  }

  return (
    <div>
      <div className="mb-3 flex gap-1 rounded-lg bg-tint/[0.07] p-1 ring-1 ring-inset ring-line" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => {
              setTab(t.id)
              setNewFeature("")
            }}
            className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
              tab === t.id ? "bg-surface text-ink shadow-sm ring-1 ring-line" : "text-muted-ink hover:text-ink"
            }`}
          >
            <span aria-hidden>{t.flag}</span>
            {t.label}
            {t.id !== "fr" && missing(t.id) && <span className="h-1.5 w-1.5 rounded-full bg-orange-400" title="Description à traduire" />}
          </button>
        ))}
      </div>

      <label className={labelCls}>Description</label>
      <textarea
        value={bio}
        onChange={(e) => (tab === "fr" ? updateField("bio", e.target.value) : updateTranslation(tab, "bio", e.target.value))}
        rows={4}
        className={textareaCls}
        placeholder={TABS.find((t) => t.id === tab)!.placeholder}
      />

      <div className="mt-3">
        <span className={labelCls}>Équipements affichés ({features.length})</span>
        {features.length ? (
          <div className="flex flex-wrap gap-1.5">
            {features.map((f, i) => (
              <span key={`${f}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-tint/10 py-1 pl-2.5 pr-1 text-xs text-ink">
                {f}
                {tab !== "fr" && (
                  <button type="button" onClick={() => removeTranslationFeature(tab, i)} aria-label={`Retirer ${f}`} className="rounded-full p-0.5 text-muted-ink hover:bg-tint/15 hover:text-ink">
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-ink">Aucun équipement : choisissez-les dans la section Équipements.</p>
        )}
        {tab !== "fr" && (
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={newFeature}
              onChange={(e) => setNewFeature(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
              className={fieldCls}
              placeholder={tab === "en" ? "Add a custom feature" : "Eigen uitrusting toevoegen"}
            />
            <button type="button" onClick={add} className="h-9 shrink-0 rounded-lg px-3 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:bg-tint/10">
              Ajouter
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

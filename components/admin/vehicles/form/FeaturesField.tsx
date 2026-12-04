import { useState } from "react"
import { Check, Plus, X } from "lucide-react"
import { VehicleFormData } from "@/lib/services/vehicleService"
import { EQUIPMENT_GROUPS, EQUIPMENT_TEMPLATES, findEquipment, sameLabel, type EquipmentTemplate } from "@/lib/vehicleEquipment"
import { fieldCls } from "./styles"

interface FeaturesFieldProps {
  formData: VehicleFormData
  updateField: <K extends keyof VehicleFormData>(field: K, value: VehicleFormData[K]) => void
}

/**
 * Équipements : un clic sur un modèle l'ajoute en français, anglais et néerlandais.
 * Un équipement hors catalogue peut toujours être saisi (en français ; traductions dans l'onglet Description).
 */
export function FeaturesField({ formData, updateField }: FeaturesFieldProps) {
  const [custom, setCustom] = useState("")

  const isOn = (t: EquipmentTemplate) => formData.features.some((f) => findEquipment(f)?.id === t.id)

  const withoutTemplate = (list: string[], t: EquipmentTemplate) => list.filter((f) => findEquipment(f)?.id !== t.id)
  const addUnique = (list: string[], label: string) => (list.some((f) => sameLabel(f, label)) ? list : [...list, label])

  const toggle = (t: EquipmentTemplate) => {
    const on = isOn(t)
    updateField("features", on ? withoutTemplate(formData.features, t) : addUnique(formData.features, t.fr))
    updateField(
      "translations",
      formData.translations.map((tr) => ({
        ...tr,
        features: on ? withoutTemplate(tr.features, t) : addUnique(tr.features, tr.locale === "en" ? t.en : t.nl),
      }))
    )
  }

  const addCustom = () => {
    const label = custom.trim()
    if (!label) return
    const template = findEquipment(label)
    if (template) {
      if (!isOn(template)) toggle(template)
    } else {
      updateField("features", addUnique(formData.features, label))
    }
    setCustom("")
  }

  const removeCustom = (label: string) => updateField("features", formData.features.filter((f) => f !== label))
  const customs = formData.features.filter((f) => !findEquipment(f))
  const count = formData.features.length

  return (
    <div className="space-y-4">
      {EQUIPMENT_GROUPS.map((group) => (
        <div key={group}>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-ink">{group}</p>
          <div className="flex flex-wrap gap-1.5">
            {EQUIPMENT_TEMPLATES.filter((t) => t.group === group).map((t) => {
              const on = isOn(t)
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => toggle(t)}
                  aria-pressed={on}
                  title={`EN : ${t.en} · NL : ${t.nl}`}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition-colors ${
                    on
                      ? "bg-accent-admin text-white ring-accent-admin"
                      : "bg-app text-ink/80 ring-line hover:bg-tint/10 hover:text-ink"
                  }`}
                >
                  {on ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3 opacity-60" />}
                  {t.fr}
                </button>
              )
            })}
          </div>
        </div>
      ))}

      <div className="border-t border-line pt-4">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-ink">Autre équipement</p>
        <div className="flex gap-2">
          <input
            type="text"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCustom())}
            className={fieldCls}
            placeholder="Ex : Porte-vélos"
          />
          <button
            type="button"
            onClick={addCustom}
            className="h-9 shrink-0 rounded-lg px-3 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:bg-tint/10"
          >
            Ajouter
          </button>
        </div>
        {customs.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {customs.map((f) => (
              <span key={f} className="inline-flex items-center gap-1 rounded-full bg-tint/10 py-1 pl-2.5 pr-1 text-xs text-ink">
                {f}
                <button type="button" onClick={() => removeCustom(f)} aria-label={`Retirer ${f}`} className="rounded-full p-0.5 text-muted-ink hover:bg-tint/15 hover:text-ink">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
        {customs.length > 0 && (
          <p className="mt-2 text-[11px] text-muted-ink">
            Les équipements hors catalogue ne sont pas traduits automatiquement : ajoutez-les en anglais et néerlandais dans l&apos;onglet Description.
          </p>
        )}
      </div>
      <p className="text-xs text-muted-ink">
        {count} équipement{count > 1 ? "s" : ""} sélectionné{count > 1 ? "s" : ""} · ajoutés automatiquement en anglais et en néerlandais.
      </p>
    </div>
  )
}

import { VehicleFormData } from "@/lib/services/vehicleService"
import { Field, fieldCls } from "./styles"

type Update = <K extends keyof VehicleFormData>(field: K, value: VehicleFormData[K]) => void

interface Props {
  formData: VehicleFormData
  updateField: Update
}

/** Modèle, année, immatriculation (la marque est à côté, dans BrandSelector). */
export function IdentityFields({ formData, updateField }: Props) {
  return (
    <>
      <Field label="Modèle *">
        <input type="text" required value={formData.model} onChange={(e) => updateField("model", e.target.value)} className={fieldCls} placeholder="Ex : Clio V" />
      </Field>
      <Field label="Année *">
        <input type="number" required value={formData.year} onChange={(e) => updateField("year", e.target.value)} className={fieldCls} placeholder="2024" />
      </Field>
      <Field label="Immatriculation" hint="Visible uniquement dans l'admin.">
        <input
          type="text"
          value={formData.licensePlate}
          onChange={(e) => updateField("licensePlate", e.target.value.toUpperCase())}
          placeholder="50865-D-26"
          autoComplete="off"
          spellCheck={false}
          className={`${fieldCls} font-mono uppercase tracking-wider placeholder:font-sans placeholder:normal-case placeholder:tracking-normal`}
        />
      </Field>
    </>
  )
}

export function PricingFields({ formData, updateField }: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Field label="Prix / jour (€) *">
        <input type="number" step="0.01" min={0} required value={formData.pricePerDay} onChange={(e) => updateField("pricePerDay", e.target.value)} className={fieldCls} />
      </Field>
      <Field label="Prix / semaine (€)">
        <input type="number" step="0.01" min={0} value={formData.pricePerWeek} onChange={(e) => updateField("pricePerWeek", e.target.value)} className={fieldCls} placeholder="Optionnel" />
      </Field>
      <Field label="Prix / mois (€)">
        <input type="number" step="0.01" min={0} value={formData.pricePerMonth} onChange={(e) => updateField("pricePerMonth", e.target.value)} className={fieldCls} placeholder="Optionnel" />
      </Field>
    </div>
  )
}

export function SpecsFields({ formData, updateField }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Field label="Carburant *">
        <select required value={formData.fuelType} onChange={(e) => updateField("fuelType", e.target.value)} className={fieldCls}>
          <option value="ESSENCE">Essence</option>
          <option value="DIESEL">Diesel</option>
          <option value="ELECTRIC">Électrique</option>
          <option value="HYBRID">Hybride</option>
          <option value="HYBRID_PLUGIN">Hybride rechargeable</option>
        </select>
      </Field>
      <Field label="Transmission *">
        <select required value={formData.transmission} onChange={(e) => updateField("transmission", e.target.value)} className={fieldCls}>
          <option value="MANUAL">Manuelle</option>
          <option value="AUTOMATIC">Automatique</option>
        </select>
      </Field>
      <Field label="Places *">
        <input type="number" min={1} required value={formData.seats} onChange={(e) => updateField("seats", e.target.value)} className={fieldCls} placeholder="5" />
      </Field>
      <Field label="Portes *">
        <input type="number" min={1} required value={formData.doors} onChange={(e) => updateField("doors", e.target.value)} className={fieldCls} placeholder="5" />
      </Field>
    </div>
  )
}

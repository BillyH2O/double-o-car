import { useState } from "react"
import Image from "next/image"
import { VehicleFormData } from "@/lib/services/vehicleService"
import { fieldCls, labelCls } from "./styles"

interface Brand {
  id: string
  name: string
  logo: string
}

interface BrandSelectorProps {
  formData: VehicleFormData
  brands: Brand[]
  updateField: <K extends keyof VehicleFormData>(field: K, value: VehicleFormData[K]) => void
  createBrand: (data: { name: string; logo: string }) => Promise<Brand>
}

export function BrandSelector({ formData, brands, updateField, createBrand }: BrandSelectorProps) {
  const [showNewBrandInput, setShowNewBrandInput] = useState(false)
  const [newBrand, setNewBrand] = useState({ name: '', logo: '' })

  if (!showNewBrandInput) {
    return (
      <div>
        <label className={labelCls}>Marque *</label>
        <div className="relative">
          <select
            required
            value={formData.brand}
            onChange={(e) => {
              if (e.target.value === '__NEW__') {
                setShowNewBrandInput(true)
                updateField('brand', '')
              } else {
                updateField('brand', e.target.value)
              }
            }}
            className={`${fieldCls} ${brands.find(b => b.name === formData.brand)?.logo ? "pl-10" : ""}`}
          >
            <option value="">Sélectionner une marque</option>
            {brands.map((brand, index) => (
              <option key={brand.id || `brand-${index}`} value={brand.name}>
                {brand.name}
              </option>
            ))}
            <option value="__NEW__">+ Ajouter une nouvelle marque</option>
          </select>
          {brands.find(b => b.name === formData.brand)?.logo && (
            <Image
              src={brands.find(b => b.name === formData.brand)?.logo || ''}
              width={20}
              height={20}
              alt=""
              className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 object-contain"
            />
          )}
        </div>
      </div>
    )
  }

  return (
    <div>
      <label className={labelCls}>Nouvelle marque</label>
      <div className="space-y-2 rounded-lg border border-line bg-app p-3">
        <div>
          <label className={labelCls}>Nom *</label>
          <input
            type="text"
            required
            value={newBrand.name}
            onChange={(e) => setNewBrand({ ...newBrand, name: e.target.value })}
            placeholder="Ex: Tesla, BMW, Mercedes..."
            className={fieldCls}
            autoFocus
          />
        </div>
        <div>
          <label className={labelCls}>Logo (URL) *</label>
          <input
            type="text"
            required
            value={newBrand.logo}
            onChange={(e) => setNewBrand({ ...newBrand, logo: e.target.value })}
            placeholder="https://example.com/logo.svg ou /logo.svg"
            className={fieldCls}
          />
          {newBrand.logo && (
            <div className="mt-2">
              <Image
                src={newBrand.logo}
                alt="Preview logo"
                className="rounded bg-tint/10 object-contain p-1"
                width={40}
                height={40}
              />
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              if (newBrand.name.trim() && newBrand.logo.trim()) {
                try {
                  const createdBrand = await createBrand({
                    name: newBrand.name.trim(),
                    logo: newBrand.logo.trim(),
                  })
                  updateField('brand', createdBrand.name)
                  setNewBrand({ name: '', logo: '' })
                  setShowNewBrandInput(false)
                } catch (err) {
                  alert(err instanceof Error ? err.message : 'Erreur lors de la création de la marque')
                }
              }
            }}
            className="h-8 whitespace-nowrap rounded-lg bg-[#003CF0] px-3 text-xs font-semibold text-white hover:bg-[#1f55ff]"
          >
            Créer la marque
          </button>
          <button
            type="button"
            onClick={() => {
              setShowNewBrandInput(false)
              setNewBrand({ name: '', logo: '' })
              if (!formData.brand) {
                updateField('brand', '')
              }
            }}
            className="h-8 rounded-lg px-3 text-xs font-semibold text-muted-ink ring-1 ring-inset ring-line hover:bg-tint/10 hover:text-ink"
          >
            Annuler
          </button>
        </div>
      </div>
    </div>
  )
}


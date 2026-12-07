"use client"

import { useParams } from "next/navigation"
import { useVehicle } from "@/hooks/useVehicle"
import { useVehicleForm } from "@/hooks/useVehicleForm"
import { useVehicleSubmit } from "@/hooks/useVehicleSubmit"
import { useBrands } from "@/hooks/useBrands"
import Loader from "@/components/ui/Loader"
import { VehicleFormHeader } from "@/components/admin/vehicles/VehicleFormHeader"
import { BrandSelector } from "@/components/admin/vehicles/form/BrandSelector"
import { IdentityFields, PricingFields, SpecsFields } from "@/components/admin/vehicles/form/BasicInfoFields"
import { ImageFields } from "@/components/admin/vehicles/form/ImageFields"
import { FeaturesField } from "@/components/admin/vehicles/form/FeaturesField"
import { TranslationFields } from "@/components/admin/vehicles/form/TranslationFields"
import { AvailabilityField } from "@/components/admin/vehicles/form/AvailabilityField"
import { FormActions } from "@/components/admin/vehicles/form/FormActions"
import { FormSection } from "@/components/admin/vehicles/form/styles"
import { PriceRulesField } from "@/components/admin/vehicles/form/PriceRulesField"

export default function EditVehiclePage() {
  const params = useParams()
  const id = params?.id as string
  const isNew = id === 'new'

  // Hooks pour la gestion des données
  const { vehicle, loading: vehicleLoading, error: vehicleError } = useVehicle(isNew ? null : id)
  const {
    formData,
    updateField,
    addImage,
    removeImage,
    updateTranslation,
    addTranslationFeature,
    removeTranslationFeature,
    getPayload,
  } = useVehicleForm(vehicle || undefined)
  const { submit, saving, error: submitError } = useVehicleSubmit(id, isNew)
  const { brands, createBrand } = useBrands()

  const loading = vehicleLoading
  const error = vehicleError || submitError

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const payload = getPayload()
      await submit(payload)
    } catch (error: unknown) {
      console.error('Error submitting vehicle:', error)
      // L'erreur est déjà gérée dans le hook
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl">
      <VehicleFormHeader isNew={isNew} />
      <form onSubmit={handleSubmit} className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3">
              <p className="text-sm text-red-300">{error}</p>
            </div>
          )}

          <FormSection title="Informations">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <BrandSelector formData={formData} brands={brands} updateField={updateField} createBrand={createBrand} />
              <IdentityFields formData={formData} updateField={updateField} />
            </div>
          </FormSection>

          <FormSection title="Tarifs">
            <PricingFields formData={formData} updateField={updateField} />
          </FormSection>

          {!isNew && (
            <FormSection
              title="Prix par période"
              description="Un autre prix par jour sur des dates choisies (saison, vacances, promo). Enregistré immédiatement."
            >
              <PriceRulesField vehicleId={id} basePrice={formData.pricePerDay} />
            </FormSection>
          )}

          <FormSection title="Caractéristiques">
            <SpecsFields formData={formData} updateField={updateField} />
          </FormSection>

          <FormSection title="Équipements" description="Un clic ajoute l'équipement en français, anglais et néerlandais.">
            <FeaturesField formData={formData} updateField={updateField} />
          </FormSection>

          <FormSection title="Description" description="Texte affiché sur la fiche du véhicule, dans chaque langue.">
            <TranslationFields
              formData={formData}
              updateField={updateField}
              updateTranslation={updateTranslation}
              addTranslationFeature={addTranslationFeature}
              removeTranslationFeature={removeTranslationFeature}
            />
          </FormSection>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
          <FormSection title="Photos">
            <ImageFields formData={formData} updateField={updateField} addImage={addImage} removeImage={removeImage} />
          </FormSection>
          <FormSection title="Publication">
            <div className="space-y-3">
              <AvailabilityField formData={formData} updateField={updateField} />
              <FormActions isNew={isNew} saving={saving} />
            </div>
          </FormSection>
        </aside>
      </form>
    </div>
  )
}

"use client";

import { Suspense } from "react";
import { useVehicles } from "@/hooks/useVehicles";
import { useVehicleFilters } from "@/hooks/useVehicleFilters";
import { useVehicleNavigation } from "@/hooks/useVehicleNavigation";
import { useVehiclesMapping } from "@/hooks/useVehicleMapping";
import { useVehicleBrands } from "@/hooks/useVehicleBrands";
import SearchForm from "@/components/form/SearchForm";
import VehicleFilters from "@/components/vehicles/VehicleFilters";
import VehicleList from "@/components/vehicles/VehicleList";
import { Navbar } from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import Loader from "@/components/ui/Loader";
import { useTranslations } from "next-intl";
function VehiculesPageContent() {
  const t = useTranslations("vehicle");
  const tNav = useTranslations("navbar");
  // Hooks personnalisés pour la logique métier
  const {
    filters,
    setFilters,
    urlStartDate,
    urlEndDate,
    urlPickupLocation,
    urlReturnLocation,
  } = useVehicleFilters();

  const { vehicles, loading, error } = useVehicles({
    isAvailable: true,
    brand: filters.brand || undefined,
    fuelType: filters.fuelType || undefined,
    transmission: filters.transmission || undefined,
    startDate: urlStartDate,
    endDate: urlEndDate,
  });

  // Marques sans filtre de marque/carburant/boîte → liste toujours complète
  const { brands: allBrands } = useVehicleBrands({
    isAvailable: true,
    startDate: urlStartDate,
    endDate: urlEndDate,
  });

  const { cars } = useVehiclesMapping(vehicles);

  const { navigateToVehicle } = useVehicleNavigation({
    urlStartDate,
    urlEndDate,
    urlPickupLocation,
    urlReturnLocation,
  });

  return (
    <div className="min-h-screen site-bg">
      <Navbar />

      <section className="pt-24 sm:pt-32 pb-12 sm:pb-16 px-4 sm:px-6">
        <div className="container mx-auto max-w-7xl">
          <header className="mb-5 sm:mb-6">
            <h1 className="text-glow-blue font-montserrat text-3xl font-bold tracking-tight sm:text-4xl">{tNav("vehiclesLabel")}</h1>
          </header>

          {/* Recherche (lieu, dates) sur une ligne */}
          <SearchForm redirectTo="/vehicules" horizontal />

          {/* Filtres + nombre de résultats */}
          <div className="mt-4 mb-5 flex flex-col gap-3 sm:mt-5 sm:mb-6 lg:flex-row lg:items-center lg:justify-between">
            <VehicleFilters filters={filters} onFiltersChange={setFilters} allBrands={allBrands} />
            {!loading && !error && (
              <p className="shrink-0 font-montserrat text-sm text-white/60 lg:ml-auto" aria-live="polite">
                {t("resultsCount", { count: cars.length })}
              </p>
            )}
          </div>

          <VehicleList
            cars={cars}
            vehicles={vehicles}
            onVehicleClick={navigateToVehicle}
            loading={loading}
            error={error}
          />
        </div>
      </section>
      <Footer />
    </div>
  );
}

export default function VehiculesPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen site-bg">
        <Navbar />
        <div className="pt-24 sm:pt-32 pb-12 sm:pb-16 px-4 sm:px-6">
          <div className="container mx-auto max-w-6xl">
            <div className="flex items-center justify-center min-h-[400px]">
              <Loader />
            </div>
          </div>
        </div>
        <Footer />
      </div>
    }>
      <VehiculesPageContent />
    </Suspense>
  );
}


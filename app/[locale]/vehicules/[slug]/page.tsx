"use client";

import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useVehicleBySlug } from "@/hooks/useVehicleBySlug";
import { useVehicleMapping } from "@/hooks/useVehicleMapping";
import Loader from "@/components/ui/Loader";
import { Navbar } from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { VehicleDetailHeader } from "@/components/vehicles/detail/VehicleDetailHeader";
import { VehicleDetailTitle } from "@/components/vehicles/detail/VehicleDetailTitle";
import { VehicleImage } from "@/components/vehicles/detail/VehicleImage";
import { VehicleCharacteristics } from "@/components/vehicles/detail/VehicleCharacteristics";
import { VehiclePricing } from "@/components/vehicles/detail/VehiclePricing";
import { VehicleDescription } from "@/components/vehicles/detail/VehicleDescription";
import { VehicleFeatures } from "@/components/vehicles/detail/VehicleFeatures";
import { VehicleDetailSidebar } from "@/components/vehicles/detail/VehicleDetailSidebar";
import { VehicleErrorState } from "@/components/vehicles/detail/VehicleErrorState";
import { useTranslations } from "next-intl";

function VehiculeDetailPageContent() {
  const t = useTranslations("vehicle");
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params?.slug as string;

  // Récupérer les paramètres de recherche depuis l'URL
  const startDate = searchParams?.get('startDate') || undefined;
  const endDate = searchParams?.get('endDate') || undefined;
  const pickupLocation = searchParams?.get('pickupLocation') || undefined;
  const returnLocation = searchParams?.get('returnLocation') || undefined;

  // Hooks pour la gestion des données
  const { vehicle, loading, error } = useVehicleBySlug(slug);
  const { car } = useVehicleMapping(vehicle);

  if (loading) {
    return (
      <div className="min-h-screen site-bg flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (error || !vehicle || !car) {
    return <VehicleErrorState error={error || t("vehicleNotFound")} />;
  }

  return (
    <div className="min-h-screen site-bg">
      <Navbar />

      <section className="pt-24 sm:pt-32 pb-12 sm:pb-16 px-4 sm:px-6">
        <div className="container mx-auto max-w-6xl">
          <VehicleDetailHeader vehicle={vehicle} />

          {/* Mobile : réservation puis détails. Grand écran : détails à gauche, réservation fixe à droite. */}
          <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-8">
            <VehicleDetailSidebar
              vehicle={vehicle}
              slug={slug}
              startDate={startDate}
              endDate={endDate}
              pickupLocation={pickupLocation}
              returnLocation={returnLocation}
            />

            <main className="min-w-0 space-y-5 lg:col-start-1 lg:row-start-1">
              <VehicleDetailTitle vehicle={vehicle} />
              <VehicleImage vehicle={vehicle} />
              <VehicleDescription vehicle={vehicle} />
              <VehicleFeatures vehicle={vehicle} />
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <VehicleCharacteristics vehicle={vehicle} car={car} />
                <VehiclePricing vehicle={vehicle} car={car} />
              </div>
            </main>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

export default function VehiculeDetailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen site-bg flex items-center justify-center">
        <Loader />
      </div>
    }>
      <VehiculeDetailPageContent />
    </Suspense>
  );
}


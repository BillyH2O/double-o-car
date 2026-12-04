"use client";

import { Suspense, useState, useEffect, startTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import LocationModal from "@/components/ui/LocationModal";
import DatePickerModal from "@/components/ui/DatePickerModal";
import { useTranslations, useLocale } from "next-intl";

function CompactBookingFormContent() {
  const t = useTranslations("booking");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);
  
  // États pour les valeurs du formulaire
  const [pickupLocation, setPickupLocation] = useState(t("defaultLocation"));
  const [returnLocation, setReturnLocation] = useState(t("defaultLocation"));
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("10:00");

  // Mettre à jour les valeurs depuis l'URL (seulement si l'URL a des paramètres)
  useEffect(() => {
    if (searchParams) {
      const urlStart = searchParams.get('startDate');
      const urlEnd = searchParams.get('endDate');
      const urlPickup = searchParams.get('pickupLocation');
      const urlReturn = searchParams.get('returnLocation');
      
      // Ne mettre à jour que si l'URL contient des valeurs (pour éviter d'écraser les valeurs saisies)
      // Utiliser startTransition pour éviter l'appel synchrone de setState dans l'effet
      startTransition(() => {
      if (urlStart) setStartDate(urlStart);
      if (urlEnd) setEndDate(urlEnd);
      if (urlPickup) setPickupLocation(urlPickup);
      if (urlReturn) setReturnLocation(urlReturn);
      });
    }
  }, [searchParams]);

  const handleSearch = () => {
    // Vérifier que les dates sont bien définies
    if (!startDate || !endDate) {
      console.warn('⚠️ Dates manquantes:', { startDate, endDate });
      alert(t("selectDatesMessage"));
      return;
    }
    
    // Construire l'URL avec les paramètres de recherche
    const params = new URLSearchParams();
    params.append('startDate', startDate);
    params.append('endDate', endDate);
    if (pickupLocation) params.append('pickupLocation', pickupLocation);
    if (returnLocation) params.append('returnLocation', returnLocation);
    
    const queryString = params.toString();
    const url = `/vehicules?${queryString}`;
    console.log('🔍 Navigation vers:', url, { startDate, endDate, pickupLocation, returnLocation });
    // Ne pas appeler onSearch() car cela déclenche CarList qui redirige sans paramètres
    router.push(url);
  };

  // Formater les dates pour l'affichage
  const formatDate = (dateString: string) => {
    if (!dateString || dateString.trim() === '') return null;
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return null;
      return date.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    } catch {
      return null;
    }
  };

  const formattedStartDate = formatDate(startDate);
  const formattedEndDate = formatDate(endDate);
  
  const displayDates = formattedStartDate && formattedEndDate
    ? `${formattedStartDate} - ${formattedEndDate}`
    : t("selectDates");

  return (
    <>
      <div className="glass rounded-2xl overflow-hidden mx-auto w-full">
        {/* Form Content - Horizontal on desktop, vertical on mobile */}
        <div className="p-4 md:p-5">
          <div className="flex flex-col md:flex-row md:items-stretch lg:grid lg:grid-cols-2 gap-3">
            {/* Pickup Location */}
            <button
              type="button"
              className="field-btn group flex-1 w-full md:w-auto md:min-w-[200px] lg:w-full lg:min-w-0"
              onClick={() => setIsLocationModalOpen(true)}
            >
              <span className="flex items-center gap-3">
                <span className="shrink-0 w-10 h-10 rounded-full bg-[#003CF0]/20 ring-1 ring-[#4d7bff]/40 flex items-center justify-center">
                  <Image className="brightness-0 invert" src="/position.png" alt="Location" width={16} height={16} />
                </span>
                <span className="block flex-1 min-w-0 text-left">
                  <span className="block text-xs text-white/50 mb-1 font-montserrat font-semibold uppercase tracking-wide">
                    {t("pickupLocationLabel")}
                  </span>
                  <span className="block truncate text-white text-sm font-montserrat font-medium">
                    {pickupLocation}
                </span>
              </span>
              <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-white/40 transition-colors group-hover:text-white/80" />
              </span>
            </button>

            {/* Date Selection */}
            <button
              type="button"
              className="field-btn group flex-1 w-full md:w-auto md:min-w-[180px] lg:w-full lg:min-w-0"
              onClick={() => setIsDateModalOpen(true)}
            >
              <span className="flex items-center gap-3">
                <span className="shrink-0 w-10 h-10 rounded-full bg-[#003CF0]/20 ring-1 ring-[#4d7bff]/40 flex items-center justify-center">
                  <Image className="brightness-0 invert" src="/calendar.png" alt="Calendar" width={16} height={16} />
                </span>
                <span className="block flex-1 min-w-0 text-left">
                  <span className="block text-xs text-white/50 mb-1 font-montserrat font-semibold uppercase tracking-wide">
                    {t("dates")}
                  </span>
                  <span className="block truncate text-white text-sm font-montserrat font-medium">
                    {displayDates}
                </span>
              </span>
              <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-white/40 transition-colors group-hover:text-white/80" />
              </span>
            </button>

            {/* Search Button */}
            <div className="w-full md:w-auto md:shrink-0 md:flex lg:col-span-2 lg:w-full">
              <button
                onClick={handleSearch}
                className="btn-glow w-full md:w-auto md:px-8 py-3 px-6 rounded-xl font-montserrat font-semibold text-sm whitespace-nowrap h-12 md:h-auto lg:h-12 lg:w-full flex items-center justify-center"
              >
                {t("searchButton")}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Location Modal */}
      <LocationModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        pickupLocation={pickupLocation}
        returnLocation={returnLocation}
        onPickupChange={setPickupLocation}
        onReturnChange={setReturnLocation}
        onConfirm={() => {}}
      />

      {/* Date Picker Modal */}
      <DatePickerModal
        isOpen={isDateModalOpen}
        onClose={() => setIsDateModalOpen(false)}
        startDate={startDate}
        endDate={endDate}
        startTime={startTime}
        endTime={endTime}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onStartTimeChange={setStartTime}
        onEndTimeChange={setEndTime}
        onConfirm={() => {}}
      />
    </>
  );
}

export default function CompactBookingForm() {
  const t = useTranslations("booking");
  
  return (
    <Suspense fallback={
      <div className="glass rounded-2xl overflow-hidden mx-auto w-full">
        <div className="p-4 md:p-6">
          <div className="flex flex-col md:flex-row md:items-stretch lg:grid lg:grid-cols-2 gap-3">
            <div className="text-center text-white/50 py-8">{t("loading")}</div>
          </div>
        </div>
      </div>
    }>
      <CompactBookingFormContent />
    </Suspense>
  );
}


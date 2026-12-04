"use client";

import { Suspense, useState, useEffect, startTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import LocationModal from "@/components/ui/LocationModal";
import DatePickerModal from "@/components/ui/DatePickerModal";
import { useTranslations, useLocale } from "next-intl";

interface SearchFormProps {
  onSearch?: () => void;
  redirectTo?: string; // Par défaut redirige vers /vehicules
  className?: string;
  /** Sans carte autour (champs seuls), pour l'intégrer dans un autre bloc. */
  bare?: boolean;
  /** Champs alignés sur une ligne à partir de la tablette (barre de recherche). */
  horizontal?: boolean;
}

function SearchFormContent({ onSearch, redirectTo = '/vehicules', className, bare, horizontal }: SearchFormProps) {
  const t = useTranslations("booking");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Initialiser depuis l'URL si disponible
  const urlStartDate = searchParams?.get('startDate') || '';
  const urlEndDate = searchParams?.get('endDate') || '';
  const urlPickupLocation = searchParams?.get('pickupLocation') || t("defaultLocation");
  const urlReturnLocation = searchParams?.get('returnLocation') || t("defaultLocation");
  
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);
  
  const [pickupLocation, setPickupLocation] = useState(urlPickupLocation);
  const [returnLocation, setReturnLocation] = useState(urlReturnLocation);
  
  const [startDate, setStartDate] = useState(urlStartDate);
  const [endDate, setEndDate] = useState(urlEndDate);
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("10:00");

  // Mettre à jour les valeurs quand l'URL change
  useEffect(() => {
    if (searchParams) {
      const urlStart = searchParams.get('startDate') || '';
      const urlEnd = searchParams.get('endDate') || '';
      const defaultLoc = t("defaultLocation");
      const urlPickup = searchParams.get('pickupLocation') || defaultLoc;
      const urlReturn = searchParams.get('returnLocation') || defaultLoc;
      
      startTransition(() => {
      setStartDate(urlStart);
        setEndDate(urlEnd);
        setPickupLocation(urlPickup);
        setReturnLocation(urlReturn);
      })
    }
  }, [searchParams, t]);

  const handleSearch = () => {
    // Construire l'URL avec les paramètres de recherche
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (pickupLocation) params.append('pickupLocation', pickupLocation);
    if (returnLocation) params.append('returnLocation', returnLocation);
    
    const queryString = params.toString();
    router.push(`${redirectTo}${queryString ? `?${queryString}` : ''}`);
    if (onSearch) onSearch();
  };

  // Formater les dates pour l'affichage
  const formatDate = (dateString: string) => {
    if (!dateString) return t("select");
    const date = new Date(dateString);
    return date.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  };

  const displayDates = startDate && endDate 
    ? `${formatDate(startDate)} - ${formatDate(endDate)}`
    : t("selectDates");

  return (
    <>
      <div className={`${bare ? '' : 'glass rounded-2xl overflow-hidden'} mx-auto w-full ${className || ''}`}>
        <div className={bare ? '' : horizontal ? 'p-3 sm:p-4' : 'p-4 md:p-6'}>
          <div className={horizontal ? 'flex flex-col gap-3 md:flex-row md:items-stretch' : 'flex flex-col gap-3'}>
            {/* Pickup Location */}
            <button
              type="button"
              className={`field-btn group w-full ${horizontal ? "md:min-w-0 md:flex-1" : ""}`}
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
              className={`field-btn group w-full ${horizontal ? "md:min-w-0 md:flex-1" : ""}`}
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
            <div className={horizontal ? "w-full md:flex md:w-auto md:shrink-0" : "w-full"}>
              <button
                onClick={handleSearch}
                className={`btn-glow w-full py-3 px-6 rounded-xl transition-colors font-montserrat font-semibold text-sm whitespace-nowrap flex items-center justify-center hover:cursor-pointer ${horizontal ? "h-12 md:h-auto md:px-8" : "h-10"}`}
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

export default function SearchForm(props: SearchFormProps) {
  const t = useTranslations("booking");
  
  return (
    <Suspense fallback={
      <div className={`glass rounded-2xl overflow-hidden mx-auto w-full ${props.className || ''}`}>
        <div className="p-4 md:p-6">
          <div className="flex flex-col gap-3">
            <div className="text-center text-white/50 py-8">{t("loading")}</div>
          </div>
        </div>
      </div>
    }>
      <SearchFormContent {...props} />
    </Suspense>
  );
}


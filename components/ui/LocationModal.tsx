"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { createPortal } from "react-dom";

interface LocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  pickupLocation: string;
  returnLocation: string;
  onPickupChange: (location: string) => void;
  onReturnChange: (location: string) => void;
  onConfirm: () => void;
}

export default function LocationModal({
  isOpen,
  onClose,
  pickupLocation,
  returnLocation,
  onPickupChange,
  onReturnChange,
  onConfirm,
}: LocationModalProps) {
  const t = useTranslations("booking");
  
  // Rendu dans <body> : un parent avec backdrop-filter (cartes .glass) enfermerait sinon
  // la fenêtre « fixed » dans sa propre boîte, sous les cartes voisines et inclicable.
  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div onClick={(e) => e.target === e.currentTarget && onClose()} className="fixed inset-0 z-[100] overflow-y-auto py-6 flex items-center justify-center bg-black/70 backdrop-blur-md">
      <div className="glass-solid rounded-2xl shadow-[0_30px_80px_-20px_rgba(0,60,240,0.55)] text-white w-full max-w-md mx-4 p-6 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white/50 hover:text-white transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <h2 className="text-xl font-montserrat font-bold text-white mb-6">{t("selectLocations")}</h2>

        {/* Pickup Location */}
        <div className="mb-6">
          <label className="block text-sm text-white/60 mb-2 font-montserrat font-semibold">
            {t("pickupLocationPlaceholder")}
          </label>
          <div className="flex items-center gap-3 border border-[rgb(150_175_255/0.16)] bg-black/40 rounded-lg p-3 focus-within:border-[#4d7bff] transition-colors">
            <Image className="brightness-0 invert opacity-80" src="/position.png" alt="Location" width={20} height={20} />
            <input
              type="text"
              value={pickupLocation}
              onChange={(e) => onPickupChange(e.target.value)}
              className="flex-1 bg-transparent outline-none text-white font-montserrat [color-scheme:dark] placeholder:text-white/35"
              placeholder={t("enterPickupLocation")}
            />
          </div>
        </div>

        {/* Return Location */}
        <div className="mb-6">
          <label className="block text-sm text-white/60 mb-2 font-montserrat font-semibold">
            {t("returnLocationPlaceholder")}
          </label>
          <div className="flex items-center gap-3 border border-[rgb(150_175_255/0.16)] bg-black/40 rounded-lg p-3 focus-within:border-[#4d7bff] transition-colors">
            <Image className="brightness-0 invert opacity-80" src="/position.png" alt="Location" width={20} height={20} />
            <input
              type="text"
              value={returnLocation}
              onChange={(e) => onReturnChange(e.target.value)}
              className="flex-1 bg-transparent outline-none text-white font-montserrat [color-scheme:dark] placeholder:text-white/35"
              placeholder={t("enterReturnLocation")}
            />
          </div>
          <button
            onClick={() => onReturnChange(pickupLocation)}
            className="mt-2 text-sm text-[#7d9bff] hover:text-white font-montserrat font-medium transition-colors"
          >
            {t("useSameLocation")}
          </button>
        </div>

        {/* Confirm Button */}
        <button
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className="btn-glow w-full py-3 rounded-lg transition-colors font-montserrat font-semibold"
        >
          {t("confirm")}
        </button>
      </div>
    </div>,
    document.body
  );
}


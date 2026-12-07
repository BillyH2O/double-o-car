"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { createPortal } from "react-dom";

interface DatePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  onStartTimeChange: (time: string) => void;
  onEndTimeChange: (time: string) => void;
  onConfirm: () => void;
}

export default function DatePickerModal({
  isOpen,
  onClose,
  startDate,
  endDate,
  startTime,
  endTime,
  onStartDateChange,
  onEndDateChange,
  onStartTimeChange,
  onEndTimeChange,
  onConfirm,
}: DatePickerModalProps) {
  const t = useTranslations("booking");
  
  // Rendu dans <body> : un parent avec backdrop-filter (cartes .glass) enfermerait sinon
  // la fenêtre « fixed » dans sa propre boîte, sous les cartes voisines et inclicable.
  if (!isOpen || typeof document === "undefined") return null;

  // Obtenir la date minimale (aujourd'hui)
  const today = new Date().toISOString().split('T')[0];

  return createPortal(
    <div onClick={(e) => e.target === e.currentTarget && onClose()} className="fixed inset-0 z-[100] overflow-y-auto py-6 flex items-center justify-center bg-black/70 backdrop-blur-md">
      <div className="glass-solid rounded-2xl shadow-[0_30px_80px_-20px_rgba(0,60,240,0.55)] text-white w-full max-w-lg mx-4 p-6 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white/50 hover:text-white transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <h2 className="text-xl font-montserrat font-bold text-white mb-6">{t("selectDates")}</h2>

        <div className="space-y-6">
          {/* Start Date */}
          <div>
            <label className="block text-sm text-white/60 mb-2 font-montserrat font-semibold">
              {t("startDate")}
            </label>
            <div className="flex items-center gap-3 border border-[rgb(150_175_255/0.16)] bg-black/40 rounded-lg p-3 focus-within:border-[#4d7bff] transition-colors">
              <Image className="brightness-0 invert opacity-80" src="/calendar.png" alt="Calendar" width={20} height={20} />
              <input
                type="date"
                onClick={(e) => { try { e.currentTarget.showPicker?.() } catch {} }}
                value={startDate}
                onChange={(e) => {
                  const newStartDate = e.target.value;
                  onStartDateChange(newStartDate);
                  // Si la date de fin est antérieure à la nouvelle date de début, mettre à jour la date de fin
                  if (endDate && newStartDate > endDate) {
                    onEndDateChange(newStartDate);
                  }
                }}
                min={today}
                className="flex-1 bg-transparent outline-none text-white font-montserrat [color-scheme:dark] placeholder:text-white/35"
              />
            </div>
            <div className="mt-2">
              <label className="block text-xs text-white/50 mb-1 font-montserrat">{t("time")}</label>
              <input
                type="time"
                onClick={(e) => { try { e.currentTarget.showPicker?.() } catch {} }}
                value={startTime}
                onChange={(e) => onStartTimeChange(e.target.value)}
                className="w-full border border-[rgb(150_175_255/0.16)] bg-black/40 rounded-lg p-2 outline-none focus:border-[#4d7bff] transition-colors text-white [color-scheme:dark] font-montserrat"
              />
            </div>
          </div>

          {/* End Date */}
          <div>
            <label className="block text-sm text-white/60 mb-2 font-montserrat font-semibold">
              {t("endDate")}
            </label>
            <div className="flex items-center gap-3 border border-[rgb(150_175_255/0.16)] bg-black/40 rounded-lg p-3 focus-within:border-[#4d7bff] transition-colors">
              <Image className="brightness-0 invert opacity-80" src="/calendar.png" alt="Calendar" width={20} height={20} />
              <input
                type="date"
                onClick={(e) => { try { e.currentTarget.showPicker?.() } catch {} }}
                value={endDate}
                onChange={(e) => {
                  const selectedDate = e.target.value;
                  // Si la date sélectionnée est antérieure à la date de début, utiliser la date de début
                  if (startDate && selectedDate < startDate) {
                    onEndDateChange(startDate);
                  } else {
                    onEndDateChange(selectedDate);
                  }
                }}
                min={startDate || today}
                className="flex-1 bg-transparent outline-none text-white font-montserrat [color-scheme:dark] placeholder:text-white/35"
              />
            </div>
            <div className="mt-2">
              <label className="block text-xs text-white/50 mb-1 font-montserrat">{t("time")}</label>
              <input
                type="time"
                onClick={(e) => { try { e.currentTarget.showPicker?.() } catch {} }}
                value={endTime}
                onChange={(e) => onEndTimeChange(e.target.value)}
                className="w-full border border-[rgb(150_175_255/0.16)] bg-black/40 rounded-lg p-2 outline-none focus:border-[#4d7bff] transition-colors text-white [color-scheme:dark] font-montserrat"
              />
            </div>
          </div>
        </div>

        {/* Confirm Button */}
        <button
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className="btn-glow w-full py-3 rounded-lg transition-colors font-montserrat font-semibold mt-6"
        >
          {t("confirm")}
        </button>
      </div>
    </div>,
    document.body
  );
}


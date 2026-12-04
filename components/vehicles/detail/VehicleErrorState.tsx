import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"

interface VehicleErrorStateProps {
  error: string
}

export function VehicleErrorState({ error }: VehicleErrorStateProps) {
  const router = useRouter()
  const t = useTranslations("vehicle")

  return (
    <div className="min-h-screen site-bg flex items-center justify-center">
      <div className="text-center">
        <p className="text-red-200 font-montserrat mb-4">{error}</p>
        <button
          onClick={() => router.push('/vehicules')}
          className="btn-glow px-6 py-2 rounded-lg font-montserrat"
        >
          {t("backToList")}
        </button>
      </div>
    </div>
  )
}


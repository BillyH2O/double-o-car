import Image from "next/image"
import { Vehicle } from "@/types"

interface VehicleImageProps {
  vehicle: Vehicle
}

/** Photo du véhicule dans une carte à hauteur limitée (pas de photo géante sur grand écran). */
export function VehicleImage({ vehicle }: VehicleImageProps) {
  return (
    <div className="glass relative overflow-hidden rounded-2xl px-4 pb-6 pt-4 sm:px-8 sm:pb-8 sm:pt-6">
      <div className="pointer-events-none absolute inset-x-[15%] bottom-[8%] h-1/2 rounded-full bg-[#003CF0]/35 blur-[70px]" />
      <div className="relative mx-auto h-[200px] w-full sm:h-[280px] lg:h-[320px]">
        <div className="absolute inset-x-[8%] -bottom-3 h-[30%]">
          <Image src="/elipse.png" alt="" fill className="object-contain opacity-70 mix-blend-screen" />
        </div>
        <Image
          src={vehicle.image}
          alt={`${vehicle.brand} ${vehicle.model}`}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 720px"
          className="relative z-10 object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.6)]"
        />
      </div>
    </div>
  )
}

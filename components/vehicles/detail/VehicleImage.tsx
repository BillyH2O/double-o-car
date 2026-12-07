import Image from "next/image"
import { Vehicle } from "@/types"
import VehicleImageFrame from "@/components/vehicles/VehicleImageFrame"

interface VehicleImageProps {
  vehicle: Vehicle
}

/** Hauteur (fraction du cadre) où se posent les roues : le socle est centré dessus. */
const GROUND = 0.84

/**
 * Photo du véhicule posée sur son socle. Les marges transparentes de la photo sont mesurées
 * (VehicleImageFrame) pour que les roues touchent toujours le socle, quel que soit le cadrage.
 */
export function VehicleImage({ vehicle }: VehicleImageProps) {
  return (
    <div className="glass relative overflow-hidden rounded-2xl px-4 pb-4 pt-4 sm:px-8 sm:pb-6 sm:pt-6">
      <div className="pointer-events-none absolute inset-x-[15%] bottom-[8%] h-1/2 rounded-full bg-[#003CF0]/35 blur-[70px]" />
      <div className="relative mx-auto w-full max-w-[600px]">
        <div
          className="pointer-events-none absolute left-[13%] w-[74%]"
          style={{ top: `${GROUND * 100}%`, aspectRatio: 4.05, transform: "translateY(-62%)" }}
        >
          <Image src="/elipse.png" alt="" fill sizes="600px" className="object-contain opacity-70 mix-blend-screen" />
        </div>
        <VehicleImageFrame
          src={vehicle.image}
          alt={`${vehicle.brand} ${vehicle.model}`}
          ratio={16 / 9}
          fill={0.8}
          bottomAt={GROUND}
          priority
          sizes="(max-width: 1024px) 100vw, 600px"
          className="z-10 drop-shadow-[0_30px_40px_rgba(0,0,0,0.6)]"
        />
      </div>
    </div>
  )
}

"use client"

import type { CSSProperties } from 'react';
import CompactBookingForm from '@/components/form/CompactBookingForm';

interface HeroSectionProps {
  backgroundImage: string;
  /** Image du mode jour (sinon, fond clair uni avec halos). */
  lightBackgroundImage?: string;
  darkEffect?: boolean;
  title: string;
  description: string;
}

const HeroSection3 = ({ 
  backgroundImage, 
  lightBackgroundImage,
  darkEffect = false,
  title, 
  description, 
}: HeroSectionProps) => {
  return (
    <section 
      className="hero-bg relative w-full bg-cover bg-center cn mb-24 max-h-[350px] sm:max-h-[500px] md:max-h-[600px] pb-28 sm:pb-16 md:pb-36 lg:mb-0 lg:flex lg:max-h-none lg:min-h-[min(100svh,960px)] lg:flex-col lg:justify-center lg:pb-20"
      style={{
        backgroundImage: `url('${backgroundImage}')`,
        ['--hero-light' as string]: lightBackgroundImage ? `url('${lightBackgroundImage}')` : 'none',
      } as CSSProperties}  
    >
      
      {darkEffect && <div className="hero-dim absolute inset-0 bg-black/35 z-10" />}
      {/* Voile clair en mode jour pour garder le texte lisible sur la photo */}
      <div className="hero-veil pointer-events-none absolute inset-0 z-10" />
      {/* Fondu vers le noir du site + lumière bleue */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-2/3 bg-linear-to-b from-transparent via-(--site-bg-solid)/60 to-(--site-bg-solid)" />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-40 bg-linear-to-b from-(--site-bg-solid)/80 to-transparent" />
      <div className="pointer-events-none absolute -bottom-40 left-1/2 z-10 h-80 w-[80%] -translate-x-1/2 rounded-full bg-[#003CF0]/30 blur-[120px]" />
      <div className="relative w-full max-w-7xl mx-auto flex flex-col items-center justify-center gap-8 lg:items-start lg:gap-10 pt-28 sm:pt-36 md:pt-40 lg:pt-28 px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-14 text-white z-20">
          <div className='hero-copy w-full flex flex-col items-start justify-center gap-8 lg:max-w-[520px] lg:gap-5 xl:max-w-[600px] sm:mb-20 lg:mb-0'>
            <h1 className='text-glow-blue w-full md:max-w-[800px] lg:max-w-none text-3xl sm:text-4xl md:text-5xl xl:text-6xl font-bold font-montserrat tracking-tight leading-[1.05] text-left'>{title}</h1>
            <p className='w-full max-w-6xl md:w-full lg:max-w-none text-lg font-medium md:text-2xl lg:text-xl font-montserrat text-white/70 text-left'>{description}</p>
          </div>
          <div className="w-full flex flex-col items-center justify-center z-20 lg:max-w-[520px] xl:max-w-[640px]">
              <CompactBookingForm />
          </div>
      </div>
    </section>
  )
}

export default HeroSection3
"use client";

import { useState, useEffect } from "react";
import { MenuIcon } from "lucide-react";
import { Button } from "@/components/ui/button/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { navbarData } from "@/data/layout/footer/navbar";
import { LanguageSelector } from "@/components/ui/language-selector";
import { SiteThemeToggle } from "@/components/layout/theme/SiteThemeToggle";

type NavbarProps = {
  solid?: boolean
}

export const Navbar = ({ solid = false }: NavbarProps) => {
  const t = useTranslations("navbar");
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isSolid = solid || isScrolled;

  // Structure des items du menu avec traductions
  const menuItems = [
    {
      label: t("vehiclesLabel"),
      href: navbarData.menuItems[0].href,
      hasDropdown: false,
    },
    {
      label: t("reviewsLabel"),
      href: navbarData.menuItems[1].href,
      hasDropdown: false,
    },
    {
      label: t("faqLabel"),
      href: navbarData.menuItems[2].href,
      hasDropdown: false,
    },
    {
      label: t("aboutLabel"),
      href: navbarData.menuItems[3].href,
      hasDropdown: false,
    },
  ];

  const mobileMenuItems = [
    {
      label: t("vehiclesLabel"),
      href: navbarData.mobileMenuItems[0].href,
    },
    {
      label: t("reviewsLabel"),
      href: navbarData.mobileMenuItems[1].href,
    },
    {
      label: t("faqLabel"),
      href: navbarData.mobileMenuItems[2].href,
    },
    {
      label: t("aboutLabel"),
      href: navbarData.mobileMenuItems[3].href,
    },
  ];

  return (
    <section
      className={`py-4 px-4 md:px-10 xl:px-20 w-full fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isSolid ? "site-nav-solid bg-black/55 backdrop-blur-xl border-b border-[rgb(150_175_255/0.12)] shadow-[0_10px_40px_-20px_rgba(0,60,240,0.6)]" : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="container mx-auto">
        <nav className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-6">
          <a
            href={navbarData.logo.href}
            className="flex items-center gap-2"
          >
            <Image 
              src={navbarData.logo.src} 
              alt={t("logoAlt")} 
              width={navbarData.logo.width} 
              height={navbarData.logo.height}
              className="theme-dark-only h-14 w-auto sm:h-12 md:h-14"
            />
<Image 
              src="/logo-light.png" 
              alt={t("logoAlt")} 
              width={navbarData.logo.width} 
              height={navbarData.logo.height}
              className="theme-light-only h-14 w-auto sm:h-12 md:h-14"
            />
          </a>
          <NavigationMenu className="hidden lg:block">
            <NavigationMenuList>
              {menuItems.map((item, index) => (
                <NavigationMenuItem key={index}>
                  {item.hasDropdown ? (
                    <>
                      <NavigationMenuTrigger className="text-lg! bg-transparent hover:bg-transparent focus:bg-transparent data-active:bg-transparent data-[state=open]:bg-transparent transition-colors duration-300 text-white hover:text-white/50 data-active:text-white data-[state=open]:text-white">
                        {item.label}
                      </NavigationMenuTrigger>
                      <NavigationMenuContent className="bg-popover border shadow-md">
                        <div className="grid w-[600px] grid-cols-2 p-3">
                          
                        </div>
                      </NavigationMenuContent>
                    </>
                  ) : (
                    <NavigationMenuLink
                      href={item.href}
                      className={`${navigationMenuTriggerStyle()} text-base! font-medium bg-transparent hover:bg-transparent focus:bg-transparent data-active:bg-transparent transition-colors duration-300 text-white/75 hover:text-white data-active:text-white`}
                    >
                      {item.label}
                    </NavigationMenuLink>
                  )}
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
          </div>
          <div className="hidden items-center gap-4 lg:flex">
            <SiteThemeToggle />
            <LanguageSelector />
            <Link href={navbarData.buttons.CTA1.href}>
              <Button variant={navbarData.buttons.CTA1.variant as "outline" | "default"} className="btn-glow rounded-xl border-0 px-5 hover:cursor-pointer">
                {t("reserveButton")}
              </Button>
            </Link>
            <Link href={navbarData.buttons.CTA2.href}>
              <Button variant={navbarData.buttons.CTA2.variant as "outline" | "default"} className="glass rounded-xl text-white hover:cursor-pointer hover:bg-white/10 hover:text-white">
                {t("contactButton")}
              </Button>
            </Link>
          </div>
          <div className="flex items-center gap-2 lg:hidden">
          <SiteThemeToggle />
          <Sheet>
            <SheetTrigger asChild className="lg:hidden glass rounded-xl hover:bg-white/10">
              <Button variant="outline" size="icon">
                <MenuIcon className="h-4 w-4 text-white" />
              </Button>
            </SheetTrigger>
            <SheetContent side="top" className="site-sheet max-h-screen overflow-auto border-b border-[rgb(150_175_255/0.14)] bg-black/85 backdrop-blur-2xl">
              <SheetHeader>
                <SheetTitle>
                  <a
                    href={navbarData.logo.href}
                    className="flex items-center gap-2"
                  >
                    <Image
                      src={navbarData.logo.src}
                      alt={t("logoAlt")}
                      width={navbarData.logo.width}
                      height={navbarData.logo.height}
                      className="theme-dark-only h-14 sm:h-16 w-auto"
                    />
<Image
                      src="/logo-light.png"
                      alt={t("logoAlt")}
                      width={navbarData.logo.width}
                      height={navbarData.logo.height}
                      className="theme-light-only h-14 sm:h-16 w-auto"
                    />
                  </a>
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-col p-4">
                
                <div className="flex flex-col gap-1">
                  {mobileMenuItems.map((item, index) => (
                    <a key={index} href={item.href} className="rounded-xl px-3 py-2 text-lg font-medium text-white/85 transition-colors hover:bg-white/5 hover:text-white">
                      {item.label}
                    </a>
                  ))}
                </div>
                <div className="mt-6 flex flex-col gap-4">
                  <LanguageSelector mobile />
                  <Link href={navbarData.buttons.CTA1.href}>
                    <Button variant={navbarData.buttons.CTA1.variant as "outline" | "default"} className="btn-glow w-full rounded-xl border-0 hover:cursor-pointer">
                      {t("reserveButton")}
                    </Button>
                  </Link>
                  <Link href={navbarData.buttons.CTA2.href}>
                    <Button variant={navbarData.buttons.CTA2.variant as "outline" | "default"} className="glass w-full rounded-xl text-white hover:cursor-pointer hover:bg-white/10 hover:text-white">
                      {t("contactButton")}
                    </Button>
                  </Link>
                </div>
              </div>
            </SheetContent>
          </Sheet>
          </div>
        </nav>
      </div>
    </section>
  );
};

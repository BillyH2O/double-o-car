/**
 * Équipements types d'un véhicule, avec leur libellé dans chaque langue du site.
 * Dans le formulaire admin, un clic sur un équipement l'ajoute en français
 * et ajoute en même temps son équivalent anglais et néerlandais.
 */
export interface EquipmentTemplate {
  id: string
  group: 'Confort' | 'Multimédia' | 'Conduite' | 'Sécurité' | 'Services'
  fr: string
  en: string
  nl: string
}

export const EQUIPMENT_TEMPLATES: EquipmentTemplate[] = [
  // Confort
  { id: 'ac', group: 'Confort', fr: 'Climatisation', en: 'Air conditioning', nl: 'Airconditioning' },
  { id: 'auto-ac', group: 'Confort', fr: 'Climatisation automatique', en: 'Automatic climate control', nl: 'Automatische klimaatregeling' },
  { id: 'power-windows', group: 'Confort', fr: 'Vitres électriques', en: 'Power windows', nl: 'Elektrische ramen' },
  { id: 'central-locking', group: 'Confort', fr: 'Fermeture centralisée', en: 'Central locking', nl: 'Centrale vergrendeling' },
  { id: 'keyless', group: 'Confort', fr: 'Démarrage sans clé', en: 'Keyless start', nl: 'Sleutelloos starten' },
  { id: 'heated-seats', group: 'Confort', fr: 'Sièges chauffants', en: 'Heated seats', nl: 'Stoelverwarming' },
  { id: 'leather', group: 'Confort', fr: 'Sièges en cuir', en: 'Leather seats', nl: 'Lederen stoelen' },
  { id: 'sunroof', group: 'Confort', fr: 'Toit ouvrant', en: 'Sunroof', nl: 'Schuifdak' },
  { id: 'large-boot', group: 'Confort', fr: 'Grand coffre', en: 'Large boot', nl: 'Grote kofferbak' },
  // Multimédia
  { id: 'gps', group: 'Multimédia', fr: 'GPS', en: 'GPS', nl: 'GPS' },
  { id: 'bluetooth', group: 'Multimédia', fr: 'Bluetooth', en: 'Bluetooth', nl: 'Bluetooth' },
  { id: 'carplay', group: 'Multimédia', fr: 'Apple CarPlay', en: 'Apple CarPlay', nl: 'Apple CarPlay' },
  { id: 'android-auto', group: 'Multimédia', fr: 'Android Auto', en: 'Android Auto', nl: 'Android Auto' },
  { id: 'touchscreen', group: 'Multimédia', fr: 'Écran tactile', en: 'Touchscreen', nl: 'Touchscreen' },
  { id: 'usb', group: 'Multimédia', fr: 'Prise USB', en: 'USB port', nl: 'USB-aansluiting' },
  // Conduite
  { id: 'cruise', group: 'Conduite', fr: 'Régulateur de vitesse', en: 'Cruise control', nl: 'Cruisecontrol' },
  { id: 'limiter', group: 'Conduite', fr: 'Limiteur de vitesse', en: 'Speed limiter', nl: 'Snelheidsbegrenzer' },
  { id: 'rear-camera', group: 'Conduite', fr: 'Caméra de recul', en: 'Reversing camera', nl: 'Achteruitrijcamera' },
  { id: 'parking-sensors', group: 'Conduite', fr: 'Radar de recul', en: 'Rear parking sensors', nl: 'Parkeersensoren achter' },
  { id: 'start-stop', group: 'Conduite', fr: 'Start & Stop', en: 'Start & Stop', nl: 'Start-stopsysteem' },
  { id: 'multifunction-wheel', group: 'Conduite', fr: 'Volant multifonction', en: 'Multifunction steering wheel', nl: 'Multifunctioneel stuur' },
  { id: '4x4', group: 'Conduite', fr: 'Transmission intégrale 4x4', en: 'Four-wheel drive (4x4)', nl: 'Vierwielaandrijving (4x4)' },
  { id: 'alloy', group: 'Conduite', fr: 'Jantes alliage', en: 'Alloy wheels', nl: 'Lichtmetalen velgen' },
  // Sécurité
  { id: 'abs', group: 'Sécurité', fr: 'ABS', en: 'ABS', nl: 'ABS' },
  { id: 'esp', group: 'Sécurité', fr: 'ESP', en: 'ESP', nl: 'ESP' },
  { id: 'airbags', group: 'Sécurité', fr: 'Airbags', en: 'Airbags', nl: 'Airbags' },
  { id: 'isofix', group: 'Sécurité', fr: 'Fixations Isofix', en: 'Isofix child seat anchors', nl: 'Isofix-bevestigingen' },
  // Services
  { id: 'child-seat', group: 'Services', fr: 'Siège enfant sur demande', en: 'Child seat on request', nl: 'Kinderzitje op aanvraag' },
  { id: 'unlimited-km', group: 'Services', fr: 'Kilométrage illimité', en: 'Unlimited mileage', nl: 'Onbeperkt aantal kilometers' },
  { id: 'insurance', group: 'Services', fr: 'Assurance incluse', en: 'Insurance included', nl: 'Verzekering inbegrepen' },
  { id: 'delivery', group: 'Services', fr: 'Livraison possible', en: 'Delivery available', nl: 'Levering mogelijk' },
]

export const EQUIPMENT_GROUPS = ['Confort', 'Multimédia', 'Conduite', 'Sécurité', 'Services'] as const

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

/** Modèle correspondant à un libellé, quelle que soit sa langue (accents et casse ignorés). */
export function findEquipment(label: string): EquipmentTemplate | undefined {
  const n = norm(label)
  return EQUIPMENT_TEMPLATES.find((t) => norm(t.fr) === n || norm(t.en) === n || norm(t.nl) === n)
}

export const sameLabel = (a: string, b: string) => norm(a) === norm(b)

import { AvatarConfig } from '../../types';

export const DEFAULT_AVATAR: AvatarConfig = {
  skinTone: 'warm-light',
  hairStyle: 'curtain-bangs',
  hairColor: 'chestnut',
  eyeStyle: 'bright',
  outfit: 'hoodie-joggers',
  outfitColor: 'coral',
  shoes: 'sneakers',
  shoesColor: 'white',
  accessory: 'none',
};

export const SKIN_TONES = [
  { id: 'fair', label: 'Ανοιχτή', hex: '#FFE2D1', shadow: '#EEBFA8' },
  { id: 'warm-light', label: 'Ζεστή ανοιχτή', hex: '#F7C9A6', shadow: '#DC9F74' },
  { id: 'olive', label: 'Σταρένια', hex: '#E1AE82', shadow: '#BE8456' },
  { id: 'tan', label: 'Μελαχρινή', hex: '#BD7C4E', shadow: '#965931' },
  { id: 'deep', label: 'Σκούρα', hex: '#824B32', shadow: '#5D311E' },
];

export const HAIR_STYLES = [
  { id: 'wolf-cut', label: 'Wolf Cut' },
  { id: 'curtain-bangs', label: 'Curtain Bangs' },
  { id: 'sleek-straight', label: 'Ίσια μακριά' },
  { id: 'wavy-long', label: 'Κυματιστά μακριά' },
  { id: 'bob-blunt', label: 'Μοντέρνο καρέ' },
  { id: 'high-ponytail', label: 'Ψηλή αλογοουρά' },
  { id: 'half-up', label: 'Μισά πάνω-κάτω' },
  { id: 'space-buns', label: 'Δύο κότσοι' },
  { id: 'messy-bun', label: 'Χαλαρός κότσος' },
  { id: 'curly-afro', label: 'Πλούσια σγουρά' },
  { id: 'dutch-braids', label: 'Δύο πλεξούδες' },
  { id: 'pixie', label: 'Μοντέρνο Pixie' },
];

export const HAIR_COLORS = [
  { id: 'black', label: 'Μαύρο', hex: '#14151F', highlight: '#3B3E54' },
  { id: 'espresso', label: 'Σκούρο καστανό', hex: '#382018', highlight: '#633C2F' },
  { id: 'chestnut', label: 'Καστανό', hex: '#7D4124', highlight: '#AC603B' },
  { id: 'honey', label: 'Ξανθό μέλι', hex: '#F0B43C', highlight: '#FCE08B' },
  { id: 'platinum', label: 'Πλατινέ', hex: '#FAF0D1', highlight: '#FFFFFF' },
  { id: 'copper', label: 'Χάλκινο φλογερό', hex: '#E65319', highlight: '#FF8647' },
  { id: 'cherry', label: 'Κερασί έντονο', hex: '#B51748', highlight: '#EA4C7E' },
  { id: 'lavender', label: 'Λιλά ηλεκτρίκ', hex: '#9D5CFF', highlight: '#C8A2FF' },
  { id: 'teal', label: 'Τυρκουάζ πετρόλ', hex: '#00A8A8', highlight: '#3CE2E2' },
];

export const EYE_STYLES = [
  { id: 'bright', label: 'Φωτεινά' },
  { id: 'almond', label: 'Αμυγδαλωτά' },
  { id: 'curious', label: 'Μεγάλα εκφραστικά' },
  { id: 'lashes', label: 'Με βλεφαρίδες' },
  { id: 'relaxed', label: 'Ήρεμα' },
];

export const OUTFITS = [
  { id: 'hoodie-joggers', label: 'Φούτερ & φόρμα' },
  { id: 'crop-cargo', label: 'Crop top & cargo' },
  { id: 'denim-tee', label: 'Τζιν μπουφάν & τζιν' },
  { id: 'varsity', label: 'Κολεγιακό μπουφάν' },
  { id: 'sweater-skirt', label: 'Πουλόβερ & φούστα' },
  { id: 'overall-dress', label: 'Τζιν σαλοπέτα' },
  { id: 'athleisure', label: 'Αθλητικό σετ' },
  { id: 'blazer-casual', label: 'Σακάκι & παντελόνι' },
];

export const OUTFIT_COLORS = [
  { id: 'coral', label: 'Κοραλί έντονο', hex: '#FF493C', dark: '#C81E2B', light: '#FFE4DF', accent: '#FFB703' },
  { id: 'teal', label: 'Βεραμάν ζωντανό', hex: '#00B894', dark: '#00816A', light: '#CCFBF1', accent: '#38BDF8' },
  { id: 'indigo', label: 'Ηλεκτρίκ μπλε', hex: '#3B49DF', dark: '#222B96', light: '#DBEAFE', accent: '#FF4D8D' },
  { id: 'amber', label: 'Ηλιόλουστο κίτρινο', hex: '#FFA800', dark: '#CC7000', light: '#FEF3C7', accent: '#FF493C' },
  { id: 'sage', label: 'Σμαραγδί φρέσκο', hex: '#10B981', dark: '#047857', light: '#D1FAE5', accent: '#FDE047' },
  { id: 'rose', label: 'Φούξια ποπ', hex: '#EC2F89', dark: '#AE115B', light: '#FCE7F3', accent: '#38BDF8' },
  { id: 'charcoal', label: 'Γραφίτης street', hex: '#1F2937', dark: '#0F172A', light: '#E2E8F0', accent: '#FF493C' },
  { id: 'cream', label: 'Εκρού καθαρό', hex: '#FFF7EB', dark: '#D6C8B4', light: '#FFFFFF', accent: '#3B49DF' },
];

export const SHOES = [
  { id: 'sneakers', label: 'Chunky Sneakers' },
  { id: 'high-tops', label: 'Μποτάκια High-Top' },
  { id: 'combat-boots', label: 'Αρβυλάκια' },
  { id: 'platforms', label: 'Πλατφόρμες' },
  { id: 'loafers', label: 'Loafers με κάλτσες' },
  { id: 'sandals', label: 'Σανδάλια' },
  { id: 'slides', label: 'Παντόφλες με κάλτσες' },
];

export const SHOE_COLORS = [
  { id: 'white', label: 'Λευκό καθαρό', hex: '#FFFFFF', dark: '#CBD5E1' },
  { id: 'black', label: 'Μαύρο γυαλιστερό', hex: '#17171E', dark: '#060609' },
  { id: 'coral', label: 'Κοραλί', hex: '#FF493C', dark: '#C81E2B' },
  { id: 'teal', label: 'Τυρκουάζ', hex: '#00B894', dark: '#00816A' },
  { id: 'lavender', label: 'Μωβ neon', hex: '#9333EA', dark: '#6B21A8' },
  { id: 'camel', label: 'Κάμελ χρυσαφί', hex: '#D97706', dark: '#92400E' },
];

export const ACCESSORIES = [
  { id: 'none', label: 'Χωρίς' },
  { id: 'glasses', label: 'Στρογγυλά γυαλιά' },
  { id: 'sunglasses', label: 'Γυαλιά ηλίου' },
  { id: 'headphones', label: 'Ακουστικά' },
  { id: 'beanie', label: 'Σκουφάκι beanie' },
  { id: 'cap', label: 'Τζόκεϊ καπέλο' },
  { id: 'star-clip', label: 'Τσιμπιδάκια αστέρια' },
  { id: 'crossbody-bag', label: 'Τσαντάκι χιαστί' },
  { id: 'scarf', label: 'Κασκόλ' },
];

export function normalizeAvatar(partial?: Partial<AvatarConfig> | null): AvatarConfig {
  return {
    skinTone: partial?.skinTone || DEFAULT_AVATAR.skinTone,
    hairStyle: partial?.hairStyle || DEFAULT_AVATAR.hairStyle,
    hairColor: partial?.hairColor || DEFAULT_AVATAR.hairColor,
    eyeStyle: partial?.eyeStyle || DEFAULT_AVATAR.eyeStyle,
    outfit: partial?.outfit || DEFAULT_AVATAR.outfit,
    outfitColor: partial?.outfitColor || DEFAULT_AVATAR.outfitColor,
    shoes: partial?.shoes || DEFAULT_AVATAR.shoes,
    shoesColor: partial?.shoesColor || DEFAULT_AVATAR.shoesColor,
    accessory: partial?.accessory || DEFAULT_AVATAR.accessory,
  };
}

export function createRandomNpcAvatar(seedIndex: number): AvatarConfig {
  return {
    skinTone: SKIN_TONES[seedIndex % SKIN_TONES.length].id,
    hairStyle: HAIR_STYLES[(seedIndex * 3 + 1) % HAIR_STYLES.length].id,
    hairColor: HAIR_COLORS[(seedIndex * 2) % HAIR_COLORS.length].id,
    eyeStyle: EYE_STYLES[(seedIndex + 1) % EYE_STYLES.length].id,
    outfit: OUTFITS[(seedIndex * 3) % OUTFITS.length].id,
    outfitColor: OUTFIT_COLORS[(seedIndex + 2) % OUTFIT_COLORS.length].id,
    shoes: SHOES[(seedIndex * 2 + 1) % SHOES.length].id,
    shoesColor: SHOE_COLORS[(seedIndex + 1) % SHOE_COLORS.length].id,
    accessory: ACCESSORIES[(seedIndex + 2) % ACCESSORIES.length].id,
  };
}

export interface Place {
  slug: string
  en: string
  si: string
  ta: string
  lat: number
  lng: number
}

/** The main town of every district, plus Negombo; the first one is the default. */
export const PLACES: readonly Place[] = [
  { slug: 'colombo', en: 'Colombo', si: 'කොළඹ', ta: 'கொழும்பு', lat: 6.9271, lng: 79.8612 },
  { slug: 'gampaha', en: 'Gampaha', si: 'ගම්පහ', ta: 'கம்பஹா', lat: 7.0917, lng: 79.9999 },
  { slug: 'negombo', en: 'Negombo', si: 'මීගමුව', ta: 'நீர்கொழும்பு', lat: 7.2008, lng: 79.8737 },
  { slug: 'kalutara', en: 'Kalutara', si: 'කළුතර', ta: 'களுத்துறை', lat: 6.5854, lng: 79.9607 },
  { slug: 'kandy', en: 'Kandy', si: 'මහනුවර', ta: 'கண்டி', lat: 7.2906, lng: 80.6337 },
  { slug: 'matale', en: 'Matale', si: 'මාතලේ', ta: 'மாத்தளை', lat: 7.4675, lng: 80.6234 },
  { slug: 'nuwara-eliya', en: 'Nuwara Eliya', si: 'නුවරඑළිය', ta: 'நுவரெலியா', lat: 6.9497, lng: 80.7891 },
  { slug: 'galle', en: 'Galle', si: 'ගාල්ල', ta: 'காலி', lat: 6.0535, lng: 80.221 },
  { slug: 'matara', en: 'Matara', si: 'මාතර', ta: 'மாத்தறை', lat: 5.9549, lng: 80.555 },
  { slug: 'hambantota', en: 'Hambantota', si: 'හම්බන්තොට', ta: 'அம்பாந்தோட்டை', lat: 6.1429, lng: 81.1212 },
  { slug: 'kurunegala', en: 'Kurunegala', si: 'කුරුණෑගල', ta: 'குருநாகல்', lat: 7.4863, lng: 80.3623 },
  { slug: 'puttalam', en: 'Puttalam', si: 'පුත්තලම', ta: 'புத்தளம்', lat: 8.0362, lng: 79.8283 },
  { slug: 'anuradhapura', en: 'Anuradhapura', si: 'අනුරාධපුරය', ta: 'அனுராதபுரம்', lat: 8.3114, lng: 80.4037 },
  { slug: 'polonnaruwa', en: 'Polonnaruwa', si: 'පොළොන්නරුව', ta: 'பொலன்னறுவை', lat: 7.9403, lng: 81.0188 },
  { slug: 'badulla', en: 'Badulla', si: 'බදුල්ල', ta: 'பதுளை', lat: 6.9934, lng: 81.055 },
  { slug: 'moneragala', en: 'Moneragala', si: 'මොණරාගල', ta: 'மொணராகலை', lat: 6.8728, lng: 81.3507 },
  { slug: 'ratnapura', en: 'Ratnapura', si: 'රත්නපුර', ta: 'இரத்தினபுரி', lat: 6.6828, lng: 80.3992 },
  { slug: 'kegalle', en: 'Kegalle', si: 'කෑගල්ල', ta: 'கேகாலை', lat: 7.2513, lng: 80.3464 },
  { slug: 'jaffna', en: 'Jaffna', si: 'යාපනය', ta: 'யாழ்ப்பாணம்', lat: 9.6615, lng: 80.0255 },
  { slug: 'kilinochchi', en: 'Kilinochchi', si: 'කිලිනොච්චිය', ta: 'கிளிநொச்சி', lat: 9.3803, lng: 80.377 },
  { slug: 'mannar', en: 'Mannar', si: 'මන්නාරම', ta: 'மன்னார்', lat: 8.981, lng: 79.9044 },
  { slug: 'vavuniya', en: 'Vavuniya', si: 'වවුනියාව', ta: 'வவுனியா', lat: 8.7542, lng: 80.4982 },
  { slug: 'mullaitivu', en: 'Mullaitivu', si: 'මුලතිව්', ta: 'முல்லைத்தீவு', lat: 9.2671, lng: 80.8142 },
  { slug: 'trincomalee', en: 'Trincomalee', si: 'ත්‍රිකුණාමලය', ta: 'திருகோணமலை', lat: 8.5874, lng: 81.2152 },
  { slug: 'batticaloa', en: 'Batticaloa', si: 'මඩකලපුව', ta: 'மட்டக்களப்பு', lat: 7.7102, lng: 81.6924 },
  { slug: 'ampara', en: 'Ampara', si: 'අම්පාර', ta: 'அம்பாறை', lat: 7.2912, lng: 81.6724 },
]

export const findPlace = (slug?: string | null) => PLACES.find((p) => p.slug === slug)

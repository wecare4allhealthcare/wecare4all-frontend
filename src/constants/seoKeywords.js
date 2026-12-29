// src/constants/seoKeywords.js — client-provided target keywords, split
// into per-page groups for the <SEO keywords> meta tag. These are search
// phrases for metadata only: visible copy frames "best ..." as what
// people search for, spells "attendar" as "attendant", and refers to
// pigmentation concerns instead of skin whitening.

export const SEO_KEYWORD_GROUPS = {
  home: [
    "we care", "we care 4 all", "we care for all", "care at its best",
    "health care consultancy in chennai", "healthcare consultancy in chennai",
    "health care consultancy in india", "personalized care in chennai",
    "affordable care in chennai", "patient care", "best doctors in chennai",
    "tele consultation", "online consultation",
  ],
  doctors: [
    "best doctors in chennai", "best doctors in india", "best doctors near me",
    "doctors near me", "ethical doctors near me", "ethical specialists in chennai",
    "online consultation with specialists", "online consultation in india",
    "best gastroenterologist in chennai", "best gastro near me", "gastric centre near me",
    "best ortho near me", "best neuro near me", "neurologists near me",
    "dentist near me", "best smile clinic in chennai", "best dentist in chennai",
    "PCOD doctor", "weight loss doctor", "dermatologist in chennai",
  ],
  physiotherapists: [
    "physiotherapy at doorstep", "physiotherapy home visit", "physio home service",
    "physiotherapy near me", "rehab services in chennai", "pain therapy",
    "sports therapist home visit", "paediatric therapist", "neuro therapist",
  ],
  secondOpinion: [
    "second opinion doctor", "best surgeons in chennai", "best surgeons in india",
    "ethical specialists in india", "surgery for diabetes", "weight loss surgery",
    "tummy tuck", "best cosmetic care",
  ],
  homeHealthcare: [
    "home health care", "home care services", "nursing care",
    "best nursing care in chennai", "attendar care", "attendant care",
    "post surgical care", "patient care",
  ],
  hospitalConsultancy: [
    "hospital consultancy", "hospital marketing", "brand promotion",
    "empanelments in chennai", "corporate tie ups in chennai",
    "insurance support in chennai", "OHC operators in chennai", "OHC maintenance",
    "hospital planning and management", "insurance empanelment",
    "revenue cycle management", "NABH JCI accreditation", "medical tourism support",
  ],
  carePlus: [
    "geriatric care", "old age care", "elderly care at home", "hospice care chennai",
    "palliative care at home", "senior citizen care", "home nursing for elderly",
    "24 hour attendant for elderly",
  ],
  blog: [
    "health blog", "hair fall treatment", "acne removal", "scar removal",
    "best skin whitening", "best cosmetic care",
  ],
};

// Comma-separated strings, ready for <SEO keywords={PAGE_KEYWORDS.home} />.
export const PAGE_KEYWORDS = Object.fromEntries(
  Object.entries(SEO_KEYWORD_GROUPS).map(([page, list]) => [page, list.join(", ")])
);

// Fallback used by pages/public/BlogPost.jsx for any post that doesn't
// have its own meta_keywords set in the admin Blog editor.
export const BLOG_DEFAULT_KEYWORDS = [
  "best doctors in chennai", "best gastroenterologist in chennai", "home health care", "nursing care",
  "attendar care", "physiotherapy at doorstep", "geriatric care", "best surgeons in chennai",
  "best surgeons in india", "home care services", "best nursing care in chennai", "sports therapist home visit",
  "physiotherapy home visit", "pain therapy", "rehab services in chennai", "weight loss surgery",
  "surgery for diabetes", "personalized care in chennai", "we care", "we care 4 all", "we care for all",
  "care at its best", "hospital consultancy", "best doctors in india", "tele consultation", "online consultation",
  "online consultation with specialists", "online consultation in india", "paediatric therapist", "neuro therapist",
  "physiotherapy near me", "best doctors near me", "doctors near me", "best gastro near me", "best ortho near me",
  "best neuro near me", "ethical doctors near me", "ethical specialists in india", "ethical specialists in chennai",
  "neurologists near me", "gastric centre near me", "dentist near me", "best smile clinic in chennai",
  "best dentist in chennai", "affordable care in chennai", "health care consultancy in chennai",
  "health care consultancy in india", "hospital marketing", "brand promotion", "empanelments in chennai",
  "corporate tie ups in chennai", "insurance support in chennai", "OHC operators in chennai", "OHC maintenance",
  "weight loss doctor", "PCOD doctor", "dermatologist in chennai", "best cosmetic care", "best skin whitening",
  "tummy tuck", "patient care", "old age care", "post surgical care", "hair fall treatment", "acne removal",
  "scar removal", "physio home service",
].join(", ");

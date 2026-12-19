import { ACADEMY_SOCIAL_LINKS } from "@/data/social";
import {
  getCoursesForInstructor,
  getInstructorBySlug,
  type TeamMember,
} from "@/data/instructors";
import { truncateSeoText } from "./seo";
import {
  FOUNDER_SLUG,
  SITE_DEFAULT_DESCRIPTION,
  SITE_EMAIL,
  SITE_LOGO_HEIGHT,
  SITE_LOGO_PATH,
  SITE_LOGO_WIDTH,
  SITE_NAME_AR,
  SITE_NAME_EN,
  SITE_PHONE,
  SITE_URL,
  SITE_WHATSAPP_URL,
  absoluteUrl,
} from "./site";

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const FOUNDER_PERSON_ID = `${absoluteUrl(`/instructors/${FOUNDER_SLUG}`)}#person`;

// The academy TikTok account is the founder's personal handle; other official
// profiles represent the organization.
const PERSONAL_SOCIAL_PROFILES = [
  "https://www.tiktok.com/@eslamelshaer83",
];

const ORGANIZATION_SAME_AS = Array.from(
  new Set(
    ACADEMY_SOCIAL_LINKS
      .filter((channel) => channel.category !== "chat")
      .filter((channel) => !PERSONAL_SOCIAL_PROFILES.includes(channel.url))
      .map((channel) => channel.url)
  )
);

const ORGANIZATION_KNOWS_ABOUT = [
  "تصميم اللآندسكيب",
  "شبكات الري",
  "المكتب الفني",
  "AutoCAD",
  "SketchUp",
  "3ds Max",
  "Landscape Design",
  "Irrigation Systems Design",
  "Technical Office",
];

export function buildPersonSchema(instructor: TeamMember): Record<string, unknown> {
  const profileUrl = absoluteUrl(`/instructors/${instructor.slug}`);
  const profilePageId = `${profileUrl}#profilepage`;
  const personId = `${profileUrl}#person`;
  const isFounder = instructor.slug === FOUNDER_SLUG;
  const courseTitles = getCoursesForInstructor(instructor.slug).map(
    (course) => course.title
  );

  return {
    "@type": "Person",
    "@id": personId,
    name: instructor.name,
    alternateName: instructor.englishName,
    url: profileUrl,
    image: {
      "@type": "ImageObject",
      url: absoluteUrl(instructor.image),
      width: 500,
      height: 500,
      caption: `${instructor.name} — ${instructor.englishName}`,
    },
    jobTitle: [instructor.role, instructor.catalogRole],
    description: instructor.bio.replace(/\s+/g, " ").trim(),
    worksFor: { "@id": ORGANIZATION_ID },
    knowsAbout: [instructor.specialization, ...courseTitles],
    knowsLanguage: ["ar", "en"],
    mainEntityOfPage: { "@id": profilePageId },
    ...(isFounder ? { sameAs: PERSONAL_SOCIAL_PROFILES } : {}),
  };
}

export function buildGlobalStructuredData(): Record<string, unknown> {
  const founder = getInstructorBySlug(FOUNDER_SLUG);

  const graph: Record<string, unknown>[] = [
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      name: SITE_NAME_AR,
      alternateName: SITE_NAME_EN,
      url: SITE_URL,
      description: SITE_DEFAULT_DESCRIPTION,
      inLanguage: "ar",
      publisher: { "@id": ORGANIZATION_ID },
    },
    {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: SITE_NAME_AR,
      alternateName: SITE_NAME_EN,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        "@id": `${SITE_URL}/#logo`,
        url: absoluteUrl(SITE_LOGO_PATH),
        contentUrl: absoluteUrl(SITE_LOGO_PATH),
        width: SITE_LOGO_WIDTH,
        height: SITE_LOGO_HEIGHT,
        caption: SITE_NAME_AR,
      },
      image: { "@id": `${SITE_URL}/#logo` },
      description: SITE_DEFAULT_DESCRIPTION,
      email: SITE_EMAIL,
      telephone: SITE_PHONE,
      sameAs: ORGANIZATION_SAME_AS,
      founder: { "@id": FOUNDER_PERSON_ID },
      knowsAbout: ORGANIZATION_KNOWS_ABOUT,
      contactPoint: [
        {
          "@type": "ContactPoint",
          contactType: "customer service",
          telephone: SITE_PHONE,
          email: SITE_EMAIL,
          url: SITE_WHATSAPP_URL,
          availableLanguage: ["ar", "en"],
        },
      ],
    },
  ];

  if (founder) {
    graph.push(buildPersonSchema(founder));
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function buildProfilePageSchema(
  instructor: TeamMember
): Record<string, unknown> {
  const profileUrl = absoluteUrl(`/instructors/${instructor.slug}`);
  const person = buildPersonSchema(instructor);

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${profileUrl}#profilepage`,
    url: profileUrl,
    name: `${instructor.name} — ${instructor.role}`,
    description: truncateSeoText(instructor.bio, 200),
    inLanguage: "ar",
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": `${profileUrl}#person` },
    mainEntity: person,
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: absoluteUrl(instructor.image),
      width: 500,
      height: 500,
      caption: `${instructor.name} — ${instructor.englishName}`,
    },
    publisher: { "@id": ORGANIZATION_ID },
  };
}

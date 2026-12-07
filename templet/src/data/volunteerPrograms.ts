export type VolunteerProgramTheme =
  | "landscape"
  | "documents"
  | "autocad"
  | "intro";

export interface VolunteerProgram {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  ctaLabel: string;
  playlistUrl: string;
  theme: VolunteerProgramTheme;
}

/**
 * Official academy YouTube channel supplied by the owner.
 * Kept as a local constant so the volunteer page does not depend on the
 * general social-links list or the course catalogue.
 */
export const ACADEMY_YOUTUBE_CHANNEL = {
  label: "قناة المكتب الفني لأعمال اللآندسكيب",
  url: "https://youtube.com/@landscapetechnicaloffice?si=bnd6KVTAa-h8hdER",
} as const;

/**
 * The four owner-approved free programs.
 * Only the exact titles, descriptions, CTAs and playlist URLs supplied by the
 * owner are stored here — no durations, lesson counts or completion claims.
 */
export const volunteerPrograms: VolunteerProgram[] = [
  {
    id: "landscape-camp",
    title: "كامب اللآندسكيب المجاني",
    description:
      "كامب تدريبي مجاني في مجال اللآندسكيب، متاح للمشاهدة عبر قناة الأكاديمية على يوتيوب.",
    ctaLabel: "شاهد الكامب مجانًا",
    playlistUrl:
      "https://youtube.com/playlist?list=PLbmMY6C3dS6g&si=wyupR36r_s7wVMpN",
    theme: "landscape",
  },
  {
    id: "technical-office-papers",
    title: "كورس ورقيات ومهام المكتب الفني",
    description:
      "تعرّف على الورقيات ومهام المكتب الفني من خلال محتوى تدريبي مجاني متخصص.",
    ctaLabel: "ابدأ مشاهدة الكورس",
    playlistUrl:
      "https://youtube.com/playlist?list=PLk-xy4YqJlQNR0cjU7p5bH05cbzgP53Tl&si=BqhoOczkq56fNPpM",
    theme: "documents",
  },
  {
    id: "autocad-from-scratch",
    title: "كورس الأوتوكاد المتخصص من الصفر",
    description:
      "مسار تعليمي مجاني لتعلّم AutoCAD من البداية عبر المحاضرات المتاحة على يوتيوب.",
    ctaLabel: "تعلّم الأوتوكاد مجانًا",
    playlistUrl:
      "https://youtube.com/playlist?list=PLk-xy4YqJlQOgLF-_rfd0HHYvWGt4Yg7D&si=oJaYbCzTZuXWUNrM",
    theme: "autocad",
  },
  {
    id: "landscape-introduction",
    title: "بوابتك الي عالم اللآندسكيب والمكتب الفني",
    subtitle: "كورس تعريفي لأعمال المكتب الفني واللآندسكيب",
    description:
      "برنامج تعريفي مجاني للراغبين في التعرف على مجال اللآندسكيب وأعمال المكتب الفني.",
    ctaLabel: "استكشف البرنامج",
    playlistUrl:
      "https://youtube.com/playlist?list=PLk-xy4YqJlQNEn_1qxAKW5dxq6bEsQfub&si=AgPYgXC_G_rzwlYa",
    theme: "intro",
  },
];

export const featuredVolunteerProgram = volunteerPrograms[0];

export const libraryVolunteerPrograms = volunteerPrograms.slice(1);

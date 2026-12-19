import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import InstructorBackButton from "@/components/instructors/InstructorBackButton";
import InstructorProfileHero from "@/components/instructors/InstructorProfileHero";
import InstructorCoursesList from "@/components/instructors/InstructorCoursesList";
import JsonLd from "@/components/seo/JsonLd";
import {
  getAllInstructorSlugs,
  getInstructorBySlug,
  getCoursesForInstructor,
} from "@/data/instructors";
import { createPageMetadata } from "@/lib/seo";
import { buildProfilePageSchema } from "@/lib/structured-data";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getAllInstructorSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const instructor = getInstructorBySlug(slug);

  if (!instructor) {
    return createPageMetadata({
      title: "المحاضر غير موجود",
      description: "الصفحة المطلوبة غير موجودة في منصة المكتب الفني لأعمال اللآندسكيب.",
      noIndex: true,
    });
  }

  return createPageMetadata({
    title: `${instructor.name} — ${instructor.role}`,
    description: `${instructor.name} (${instructor.englishName}) — ${instructor.role}. ${instructor.bio}`,
    path: `/instructors/${instructor.slug}`,
    image: instructor.image,
    imageAlt: `${instructor.name} — ${instructor.englishName}`,
    type: "profile",
    keywords: [
      instructor.name,
      instructor.englishName,
      instructor.role,
      instructor.catalogRole,
      instructor.specialization,
      "المكتب الفني لأعمال اللآندسكيب",
      "Landscape Technical Office",
    ],
  });
}

export default async function InstructorProfilePage({ params }: PageProps) {
  const { slug } = await params;
  const instructor = getInstructorBySlug(slug);

  if (!instructor) {
    notFound();
  }

  const courses = getCoursesForInstructor(slug);

  return (
    <>
      <JsonLd data={buildProfilePageSchema(instructor)} />
      <main className="main-wrapper instructor-profile-page-wrapper" dir="rtl">
        {/* Shared Morphing Header */}
        <Header />

        {/* Main Profile Content */}
        <div className="instructor-profile-main-content">
          <div className="container">
            {/* Back Navigation Bar */}
            <InstructorBackButton />
          </div>

          {/* Profile Intro & Portrait */}
          <InstructorProfileHero
            instructor={instructor}
            courseCount={courses.length}
          />

          {/* Courses Taught Section */}
          <InstructorCoursesList
            courses={courses}
            instructorName={instructor.name}
          />
        </div>

        {/* Shared Footer */}
        <Footer />
      </main>
    </>
  );
}

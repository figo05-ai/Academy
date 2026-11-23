import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import InstructorBackButton from "@/components/instructors/InstructorBackButton";
import InstructorProfileHero from "@/components/instructors/InstructorProfileHero";
import InstructorCoursesList from "@/components/instructors/InstructorCoursesList";
import {
  getAllInstructorSlugs,
  getInstructorBySlug,
  getCoursesForInstructor,
} from "@/data/instructors";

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
    return {
      title: "المحاضر غير موجود — المكتب الفني لأعمال اللاندسكيب",
      description: "الصفحة المطلوبة غير موجودة في منصة المكتب الفني لأعمال اللاندسكيب.",
    };
  }

  return {
    title: `${instructor.name} | ${instructor.role} — المكتب الفني لأعمال اللاندسكيب`,
    description: instructor.bio,
    openGraph: {
      title: `${instructor.name} | ${instructor.role} — المكتب الفني لأعمال اللاندسكيب`,
      description: instructor.bio,
      type: "profile",
      locale: "ar_EG",
      images: [
        {
          url: instructor.image,
          width: 500,
          height: 500,
          alt: instructor.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${instructor.name} | ${instructor.role}`,
      description: instructor.bio,
      images: [instructor.image],
    },
  };
}

export default async function InstructorProfilePage({ params }: PageProps) {
  const { slug } = await params;
  const instructor = getInstructorBySlug(slug);

  if (!instructor) {
    notFound();
  }

  const courses = getCoursesForInstructor(slug);

  return (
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
  );
}

import Link from "next/link";
import Image from "next/image";
import { recentCourses } from "@/data/courses";

export default function RecentCoursesSection() {
  return (
    <section id="new_course" className="section_padding pt_0">
      <div className="container">
        <div className="section_title_area">
          <span className="heading_subtitle newcourse_subtitle">Recent Courses</span>
          <h2>Recently added courses</h2>
        </div>

        <div className="row">
          {recentCourses.map((course) => (
            <div key={course.id} className="col-lg-3 col-md-4 col-sm-6">
              <div className="card new_course">
                <div className="course-image img_arrow_section">
                  <Image
                    src={course.image}
                    alt={course.title}
                    width={350}
                    height={220}
                    style={{ width: "100%", height: "auto" }}
                  />
                  <Link href={course.link || "#"} aria-label={course.title}>
                    <i className="ti-arrow-top-right"></i>
                  </Link>
                </div>
                <div className="course-info">
                  <span className={`intro ${course.badgeClass}`}>{course.category}</span>
                  <span className="price">{course.price}</span>
                  <Link href={course.link || "#"}>
                    <h5>{course.title}</h5>
                  </Link>
                  <div className="rating">
                    <span>
                      <i className="fa-solid fa-star"></i>
                      {course.rating.toFixed(1)}
                    </span>
                    <p>
                      <i className="fa-regular fa-user me-1"></i>
                      {course.studentsCount} <span>students</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <div className="btn text-center mt-4">
            <Link href="/course-list" className="browse_btn">
              Browse all Course
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

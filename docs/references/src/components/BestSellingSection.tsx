import Link from "next/link";
import Image from "next/image";
import { bestSellingCourses } from "@/data/courses";

export default function BestSellingSection() {
  return (
    <section id="pricing" className="section_padding pt_0">
      <div className="container">
        <div className="section_title_area">
          <span className="heading_subtitle selling_subtitle">Best selling</span>
          <h2>Best selling courses</h2>
        </div>

        <div className="row">
          {bestSellingCourses.map((course) => (
            <div key={course.id} className="col-lg-3 col-md-4 col-sm-6">
              <div className="pricing_course card">
                <div className="img_arrow_section">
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
                      {course.studentsCount} <span>students</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

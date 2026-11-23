import Link from "next/link";
import Image from "next/image";
import { instructorsData } from "@/data/instructors";

export default function TopInstructorsSection() {
  return (
    <section id="top_rating_instructor" className="section_padding">
      <div className="container">
        <div className="row">
          <div className="section_title_area">
            <span className="heading_subtitle topinstructor_subtitle">Top instructor</span>
            <h2>Top instructor of the month</h2>
          </div>

          {instructorsData.map((instructor) => (
            <div key={instructor.id} className="col-lg-3 col-md-4 col-sm-6 top_rating_card">
              <div className="card instructor_card">
                <div className="instructor_img">
                  <Image
                    src={instructor.image}
                    alt={instructor.name}
                    width={350}
                    height={300}
                    style={{ width: "100%", height: "auto" }}
                  />

                  <div className="instructor_icons">
                    <a href={instructor.socials.facebook || "#"} aria-label="Facebook">
                      <i className="fa-brands fa-facebook-f"></i>
                    </a>
                    <a href={instructor.socials.instagram || "#"} aria-label="Instagram">
                      <i className="fa-brands fa-instagram"></i>
                    </a>
                    <a href={instructor.socials.linkedin || "#"} aria-label="LinkedIn">
                      <i className="fa-brands fa-linkedin-in"></i>
                    </a>
                    <a href={instructor.socials.twitter || "#"} aria-label="Twitter">
                      <i className="fa-brands fa-x-twitter"></i>
                    </a>
                  </div>
                </div>

                <div className="course-info">
                  <div className="top_rating_head">
                    <Link href="#">
                      <h3>{instructor.name}</h3>
                    </Link>
                    <p>{instructor.role}</p>
                  </div>
                  <div className="rating top_rating">
                    <span>
                      <i className="fa-solid fa-star"></i>
                      {instructor.rating.toFixed(1)}
                    </span>
                    <p>
                      {instructor.studentsCount}
                      <span>students</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <div className="top_rating_btn">
            <p>
              Thousands of students waiting for a instructor. Start teaching &amp; earning now!.
              <Link href="/signup">Become Instructor</Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

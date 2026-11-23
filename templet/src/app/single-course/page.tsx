import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import Image from "next/image";
import Link from "next/link";

export const metadata = {
  title: "Machine Learning A-Z™ - Single Course | Educat",
  description: "Learn Machine Learning with top experts online.",
};

export default function SingleCoursePage() {
  return (
    <main className="main-wrapper">
      <Header />
      <Breadcrumb
        title="Machine Learning A-Z™: Hands-On Python & R In Data Science"
        items={[{ label: "Courses", href: "/course-list" }]}
      />

      <section className="section_padding">
        <div className="container">
          <div className="row">
            <div className="col-lg-8">
              <div className="course_detail_img mb-4">
                <Image
                  src="/img/Course_Images.jpg"
                  alt="Machine Learning"
                  width={800}
                  height={450}
                  style={{ width: "100%", height: "auto", borderRadius: "12px" }}
                />
              </div>

              <div className="course_description">
                <h3 className="mb-3">Course Description</h3>
                <p>
                  Master Machine Learning on Python &amp; R. Have a great intuition of many Machine
                  Learning models. Make robust Machine Learning models, and learn how to combine
                  them to solve complex real-world problems.
                </p>
                <h4 className="mt-4 mb-3">What You Will Learn</h4>
                <ul className="list-unstyled">
                  <li className="mb-2">
                    <i className="fa-solid fa-check text-success me-2"></i> Master Machine Learning
                    on Python &amp; R
                  </li>
                  <li className="mb-2">
                    <i className="fa-solid fa-check text-success me-2"></i> Make accurate
                    predictions and powerful analysis
                  </li>
                  <li className="mb-2">
                    <i className="fa-solid fa-check text-success me-2"></i> Handle specific topics
                    like Reinforcement Learning, NLP, and Deep Learning
                  </li>
                  <li className="mb-2">
                    <i className="fa-solid fa-check text-success me-2"></i> Build robust AI models
                    ready for production
                  </li>
                </ul>
              </div>
            </div>

            <div className="col-lg-4">
              <div className="card p-4 shadow-sm" style={{ borderRadius: "16px" }}>
                <h2 className="text-primary mb-3">$57.00</h2>
                <Link href="/checkout" className="btn_1 text-center mb-3">
                  Enroll Now
                </Link>
                <hr />
                <h5 className="mb-3">This course includes:</h5>
                <ul className="list-unstyled text-muted" style={{ lineHeight: "2" }}>
                  <li>
                    <i className="fa-regular fa-clock me-2"></i> 44 hours on-demand video
                  </li>
                  <li>
                    <i className="fa-regular fa-file-lines me-2"></i> 75 downloadable resources
                  </li>
                  <li>
                    <i className="fa-solid fa-mobile-screen me-2"></i> Access on mobile and TV
                  </li>
                  <li>
                    <i className="fa-solid fa-certificate me-2"></i> Certificate of completion
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}

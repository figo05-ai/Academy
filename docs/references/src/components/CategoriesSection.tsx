import { categoriesData } from "@/data/categories";

export default function CategoriesSection() {
  return (
    <section id="category" className="section_padding">
      <div className="container">
        <div className="row">
          <div className="section_title_area">
            <span className="heading_subtitle">Top Categories</span>
            <h2>Browse Top Categories</h2>
          </div>

          {categoriesData.map((category) => (
            <div key={category.id} className="col-lg-3 col-md-4 col-sm-6">
              <div className={`dashboard_course_area margin_b ${category.bgClass}`}>
                <div className="dashboard_course">
                  <div className="dashboard_svg">{category.icon}</div>
                  <div className="category category_description_list">
                    <h3>{category.title}</h3>
                    <p>{category.coursesCount}</p>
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

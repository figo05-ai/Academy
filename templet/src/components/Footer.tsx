import Link from "next/link";
import Image from "next/image";
import { footerCompanyInfo, footerNavGroups, ACADEMY_SOCIAL_LINKS } from "@/data/footer";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer id="footer_section" className="official_footer" dir="rtl">
      <div className="footer_main_content">
        <div className="container" dir="rtl">
          <div className="row g-4 justify-content-between" dir="rtl">
            {/* Column 1: Brand, About & Direct Contact (RTL Right side) */}
            <div className="col-lg-4 col-md-12 footer_brand_col">
              <div className="footer_brand_wrap">
                <Link href="/" className="footer_brand_logo d-inline-block mb-3">
                  <Image
                    src="/images/logo.webp"
                    alt="المكتب الفني لأعمال اللاندسكيب"
                    width={220}
                    height={220}
                    style={{
                      width: "auto",
                      height: "125px",
                      maxHeight: "125px",
                      objectFit: "contain",
                      display: "block",
                    }}
                  />
                </Link>

                <h3 className="footer_brand_title">{footerCompanyInfo.name}</h3>
                <p className="footer_brand_desc">{footerCompanyInfo.description}</p>

                {/* Direct Contact Info */}
                <div className="footer_contact_info">
                  <a
                    href={`tel:${footerCompanyInfo.phoneRaw}`}
                    className="footer_contact_link"
                    aria-label={`الهاتف: ${footerCompanyInfo.phone}`}
                  >
                    <i className="fas fa-phone-alt footer_contact_icon" aria-hidden="true"></i>
                    <span dir="ltr" className="footer_contact_text">
                      {footerCompanyInfo.phone}
                    </span>
                  </a>

                  <a
                    href={footerCompanyInfo.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer_contact_link footer_whatsapp_link"
                    aria-label="واتساب رقم خدمة العملاء"
                  >
                    <i className="fab fa-whatsapp footer_contact_icon footer_whatsapp_icon" aria-hidden="true"></i>
                    <span dir="ltr" className="footer_contact_text">
                      {footerCompanyInfo.phone}
                    </span>
                    <span className="footer_whatsapp_tag">خدمة العملاء</span>
                  </a>

                  <a
                    href={`mailto:${footerCompanyInfo.email}`}
                    className="footer_contact_link"
                    aria-label={`البريد الإلكتروني: ${footerCompanyInfo.email}`}
                  >
                    <i className="fas fa-envelope footer_contact_icon" aria-hidden="true"></i>
                    <span className="footer_contact_text">{footerCompanyInfo.email}</span>
                  </a>
                </div>

                {/* Official Social Media Channels */}
                <div className="footer_social_section mt-4 pt-2">
                  <span className="footer_social_label d-block mb-2">تابعنا وتواصل معنا:</span>
                  <div className="footer_social_grid">
                    {ACADEMY_SOCIAL_LINKS.map((item) => (
                      <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`footer_social_icon_btn social_btn_${item.id}`}
                        aria-label={item.ariaLabel}
                        title={item.name}
                      >
                        <i className={item.icon} aria-hidden="true"></i>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Columns 2-5: Four Official Navigation Groups */}
            <div className="col-lg-8 col-md-12">
              <div className="row g-4" dir="rtl">
                {footerNavGroups.map((group) => (
                  <div
                    key={group.title}
                    className="col-xl-3 col-lg-3 col-md-3 col-6 footer_nav_col"
                  >
                    <div className="footer_nav_group">
                      <h4 className="footer_nav_heading">{group.title}</h4>
                      <ul className="footer_nav_list list-unstyled mb-0">
                        {group.links.map((link, idx) => (
                          <li key={idx} className="footer_nav_item">
                            {link.disabled || !link.href ? (
                              <span className="footer_nav_link disabled_nav_link">
                                {link.title}
                              </span>
                            ) : (
                              <Link href={link.href} className="footer_nav_link">
                                {link.title}
                              </Link>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Bottom Bar: Copyright */}
      <div className="footer_bottom_bar">
        <div className="container text-center" dir="rtl">
          <p className="footer_copyright_text mb-0">
        المكتب الفني لأعمال اللاندسكيب — جميع الحقوق محفوظة {currentYear} ©
          </p>
        </div>
      </div>
    </footer>
  );
}

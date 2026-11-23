import Link from "next/link";
import Image from "next/image";

export default function Footer() {
  return (
    <footer id="footer_section">
      <div className="footer">
        <div className="container">
          <div className="row footer_top align-items-center">
            <div className="col-lg-6 col-md-12 col-sm-12">
              <div className="footer_text_top">
                <h1>Start learning with 67.1k students around the world.</h1>
              </div>
            </div>

            <div className="col-lg-6 col-md-12 col-sm-12">
              <div className="footer_stats">
                <div className="row">
                  <div className="col-lg-4 col-md-4 col-sm-6">
                    6.3k <span>Online courses</span>
                  </div>
                  <div className="col-lg-4 col-md-4 col-sm-6">
                    26k <span>Certified Instructor</span>
                  </div>
                  <div className="col-lg-4 col-md-4 col-sm-6">
                    99.9% <span>Success Rate</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="border_1"></div>

          <div className="row footer_middle section_padding">
            <div className="col-lg-3 col-md-6 col-sm-12 brand">
              <Link href="/">
                <Image src="/img/LOGO3.svg" alt="Educat Logo" width={140} height={40} />
              </Link>
              <p>Aliquam rhoncus ligula est, non pulvinar elit convallis nec.</p>

              <div className="social-icons">
                <a href="#" aria-label="Facebook">
                  <i className="fa-brands fa-facebook-f"></i>
                </a>
                <a href="#" aria-label="LinkedIn">
                  <i className="fa-brands fa-linkedin-in"></i>
                </a>
                <a href="#" aria-label="Twitter">
                  <i className="fa-brands fa-x-twitter"></i>
                </a>
                <a href="#" aria-label="YouTube">
                  <i className="fa-brands fa-youtube"></i>
                </a>
              </div>
            </div>

            <div className="col-lg-2 col-md-6 col-sm-12">
              <div className="list_item">
                <h3>TOP 4 CATEGORY</h3>
                <ul>
                  <li>
                    <Link href="/category">Development</Link>
                  </li>
                  <li>
                    <Link href="/category">Finance &amp; Accounting</Link>
                  </li>
                  <li>
                    <Link href="/category">Design</Link>
                  </li>
                  <li>
                    <Link href="/category">Business</Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="col-lg-2 col-md-6 col-sm-12 list_item">
              <h3>QUICK LINKS</h3>
              <ul>
                <li>
                  <Link href="/about">About</Link>
                </li>
                <li>
                  <Link href="/signup">Become Instructor</Link>
                </li>
                <li>
                  <Link href="/contact">Contact</Link>
                </li>
                <li>
                  <Link href="/career">Career</Link>
                </li>
              </ul>
            </div>

            <div className="col-lg-2 col-md-6 col-sm-12 list_item">
              <h3>SUPPORT</h3>
              <ul>
                <li>
                  <Link href="/help">Help Center</Link>
                </li>
                <li>
                  <Link href="/faqs">FAQs</Link>
                </li>
                <li>
                  <Link href="/terms">Terms &amp; Condition</Link>
                </li>
                <li>
                  <Link href="/privacy">Privacy Policy</Link>
                </li>
              </ul>
            </div>

            <div className="col-lg-3 col-md-6 col-sm-12 list_item">
              <h3>DOWNLOAD OUR APP</h3>
              <div className="icons_button">
                <a href="#" aria-label="App Store" className="me-2 d-inline-block">
                  <Image src="/img/footer/app.svg" alt="App Store" width={135} height={40} />
                </a>
                <a href="#" aria-label="Google Play" className="d-inline-block">
                  <Image src="/img/footer/play.svg" alt="Google Play" width={135} height={40} />
                </a>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <Link href="#">
              <p>
                ©2025 - Educat | Designed by <span>Apexels</span>. Rebuilt with Next.js. All rights
                reserved
              </p>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

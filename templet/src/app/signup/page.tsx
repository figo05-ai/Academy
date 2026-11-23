import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import Link from "next/link";

export const metadata = {
  title: "Create Account - Educat",
  description: "Sign up for an Educat account to start learning.",
};

export default function SignUpPage() {
  return (
    <main className="main-wrapper">
      <Header />
      <Breadcrumb title="Create Account" items={[{ label: "Pages" }]} />

      <section className="section_padding">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-6 col-md-8">
              <div className="card p-4 p-md-5 border-0 shadow-sm" style={{ borderRadius: "16px" }}>
                <h3 className="text-center mb-4">Create Your Account</h3>
                <form>
                  <div className="mb-3">
                    <label className="form-label">Full Name</label>
                    <input type="text" required className="form-control" placeholder="John Doe" />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Email Address</label>
                    <input
                      type="email"
                      required
                      className="form-control"
                      placeholder="john@example.com"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Password</label>
                    <input
                      type="password"
                      required
                      className="form-control"
                      placeholder="••••••••"
                    />
                  </div>
                  <div className="mb-4 form-check">
                    <input type="checkbox" required className="form-check-input" id="terms" />
                    <label className="form-check-label text-muted" htmlFor="terms">
                      I agree to the <Link href="/terms">Terms &amp; Conditions</Link>
                    </label>
                  </div>
                  <button type="submit" className="btn_1 w-100 text-center mb-3">
                    Sign Up
                  </button>
                  <p className="text-center text-muted mb-0">
                    Already have an account? <Link href="/signin">Sign In</Link>
                  </p>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}

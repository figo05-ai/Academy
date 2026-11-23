import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import Link from "next/link";

export const metadata = {
  title: "Sign In - Educat",
  description: "Sign in to your Educat learning account.",
};

export default function SignInPage() {
  return (
    <main className="main-wrapper">
      <Header />
      <Breadcrumb title="Sign In" items={[{ label: "Pages" }]} />

      <section className="section_padding">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-6 col-md-8">
              <div className="card p-4 p-md-5 border-0 shadow-sm" style={{ borderRadius: "16px" }}>
                <h3 className="text-center mb-4">Welcome Back</h3>
                <form>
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
                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <div className="form-check">
                      <input type="checkbox" className="form-check-input" id="remember" />
                      <label className="form-check-label text-muted" htmlFor="remember">
                        Remember me
                      </label>
                    </div>
                    <Link href="#" className="text-primary" style={{ fontSize: "14px" }}>
                      Forgot password?
                    </Link>
                  </div>
                  <button type="submit" className="btn_1 w-100 text-center mb-3">
                    Sign In
                  </button>
                  <p className="text-center text-muted mb-0">
                    Don&apos;t have an account? <Link href="/signup">Create Account</Link>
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

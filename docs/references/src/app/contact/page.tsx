"use client";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import { useState, FormEvent } from "react";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSent(true);
    setTimeout(() => setSent(false), 5000);
  };

  return (
    <main className="main-wrapper">
      <Header />
      <Breadcrumb title="Contact Us" items={[{ label: "Pages" }]} />

      <section className="section_padding">
        <div className="container">
          <div className="row">
            <div className="col-lg-5 mb-4">
              <div className="section_title_area text-start mb-4">
                <span className="heading_subtitle">Get In Touch</span>
                <h2>We&apos;d love to hear from you</h2>
                <p className="text-muted mt-2">
                  Have questions about our courses or need assistance with your account? Fill out the
                  form and our team will get back to you shortly.
                </p>
              </div>

              <div className="contact-info mt-4">
                <p className="mb-2">
                  <i className="fa-solid fa-location-dot me-2 text-primary"></i> 123 Education Lane,
                  Tech City
                </p>
                <p className="mb-2">
                  <i className="fa-solid fa-envelope me-2 text-primary"></i> support@educat.com
                </p>
                <p className="mb-2">
                  <i className="fa-solid fa-phone me-2 text-primary"></i> +1 (555) 019-2834
                </p>
              </div>
            </div>

            <div className="col-lg-7">
              <div className="card p-4 p-md-5 border-0 shadow-sm" style={{ borderRadius: "16px" }}>
                {sent && (
                  <div className="alert alert-success">
                    Your message has been sent successfully! We will contact you soon.
                  </div>
                )}
                <form onSubmit={handleSubmit}>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Full Name</label>
                      <input type="text" required className="form-control" placeholder="John Doe" />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Email Address</label>
                      <input
                        type="email"
                        required
                        className="form-control"
                        placeholder="john@example.com"
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Subject</label>
                    <input type="text" required className="form-control" placeholder="Course inquiry" />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Message</label>
                    <textarea
                      rows={5}
                      required
                      className="form-control"
                      placeholder="Write your message here..."
                    ></textarea>
                  </div>
                  <button type="submit" className="btn_1 mt-2">
                    Send Message
                  </button>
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

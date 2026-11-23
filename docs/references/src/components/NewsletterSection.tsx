"use client";

import { useState, FormEvent } from "react";

export default function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubmitted(true);
      setEmail("");
      setTimeout(() => setSubmitted(false), 4000);
    }
  };

  return (
    <section className="newsletter-one bg_newsletter">
      <div className="container">
        <div className="row newsletter-one__inner align-items-center">
          <div className="col-md-6">
            <h2 className="newsletter-one__title title-animation">Subscribe Newsletter</h2>
            <p className="newsletter-one__text">
              Get the latest SEO tips and software insights straight to your inbox with updates and
              strategies!
            </p>
          </div>
          <div className="col-md-6">
            <form className="newsletter-one__form" onSubmit={handleSubmit}>
              <div className="newsletter-one__input">
                <input
                  type="email"
                  required
                  placeholder="Enter Your Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <button type="submit" className="btn_1 newsletter__btn">
                Subscribe{" "}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="10"
                  height="10"
                  viewBox="0 0 12 12"
                  fill="none"
                >
                  <path
                    d="M12 0.514515V9.43267C12 9.56914 11.9459 9.7 11.8494 9.79647C11.7528 9.89294 11.6219 9.94721 11.4856 9.94721C11.3491 9.94721 11.2183 9.89294 11.1217 9.79647C11.0252 9.7 10.971 9.56914 10.971 9.43267V1.75791L0.869497 11.8508C0.77398 11.9463 0.644425 12 0.509332 12C0.374252 12 0.244696 11.9463 0.149179 11.8508C0.0536616 11.7554 0 11.6258 0 11.4907C0 11.3556 0.0536616 11.2261 0.149179 11.1306L10.2421 1.02903H2.56737C2.43092 1.02903 2.30005 0.974819 2.20356 0.878326C2.10707 0.781834 2.05286 0.650973 2.05286 0.514515C2.05286 0.378056 2.10707 0.247196 2.20356 0.150703C2.30005 0.0542101 2.43092 1.21958e-05 2.56737 0H11.4856C11.6219 1.21958e-05 11.7528 0.0542101 11.8494 0.150703C11.9459 0.247196 12 0.378056 12 0.514515Z"
                    fill="white"
                  />
                </svg>
              </button>
            </form>
            {submitted && (
              <p className="text-success mt-2 mb-0" style={{ fontSize: "14px" }}>
                ✓ Thank you for subscribing!
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

import Link from "next/link";

export default function EarningStepsSection() {
  const steps = [
    { number: 1, text: "Apply to become instructor", extraClass: "" },
    { number: 2, text: "Apply to become instructor", extraClass: "left_30" },
    { number: 3, text: "Apply to become instructor", extraClass: "" },
    { number: 4, text: "Apply to become instructor", extraClass: "left_30" },
  ];

  return (
    <section id="earning_steps" className="section_padding">
      <div className="container">
        <div className="row align-items-center">
          <div className="col-lg-6">
            <div className="section_title earning_steps_title">
              <h2>Become an instructor</h2>
              <p>
                Instructors from around the world teach millions
                <br />
                of students on Udemy. We provide the tools
                <br />
                and skills to teach what you love.
              </p>
              <div className="buttons_area">
                <Link href="/signup" className="btn_1">
                  Create Account{" "}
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
                </Link>
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="earning_step_card">
              <div className="earning_steps_bottom_section">
                <h2>Your teaching & earning steps</h2>
                <ul className="all_step">
                  {steps.map((step) => (
                    <li key={step.number} className={`single_step ${step.extraClass}`}>
                      <ul className="step_content">
                        <li className={`step-number step-${step.number}`}>{step.number}</li>
                        <li className="step-description">{step.text}</li>
                      </ul>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

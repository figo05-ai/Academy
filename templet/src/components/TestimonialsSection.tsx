"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { testimonialsData } from "@/data/testimonials";

export default function TestimonialsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const target = sectionRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      {
        threshold: 0.1,
        rootMargin: "0px 0px -12% 0px",
      }
    );

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, []);

  // Duplicate for seamless infinite marquee scroll
  const duplicatedTestimonials = [...testimonialsData, ...testimonialsData, ...testimonialsData];

  return (
    <section ref={sectionRef} className="testimonial-one section_padding pt_0" id="testimonial">
      <div className="testimonial-one__wrap">
        <div className={`section-title-two text-center testimonials_title_area ${isVisible ? "is_revealed" : ""}`}>
          <div className="section_title_area">
            <span className="heading_subtitle topinstructor_subtitle">Review</span>
            <h2>Our Students Feedback</h2>
          </div>
        </div>

        <div className={`marquee-wrapper testimonials_marquee_wrap ${isVisible ? "is_revealed" : ""}`}>
          <div className="marquee-track">
            <ul className="list-unstyled testimonial-one__list marquee-content">
              {duplicatedTestimonials.map((item, index) => (
                <li key={`${item.id}-${index}`}>
                  <div className="testimonial-one__single">
                    <div className="testimonial-one__rating">
                      {Array.from({ length: item.rating }).map((_, i) => (
                        <span key={i} className="icon-star">
                          <i className="fa-solid fa-star"></i>
                        </span>
                      ))}
                    </div>
                    <p className="testimonial-one__text">{item.review}</p>
                    <div className="testimonial-one__client-info">
                      <div className="testimonial-one__client-img">
                        <Image
                          src={item.image}
                          alt={item.name}
                          width={60}
                          height={60}
                          style={{ borderRadius: "50%", objectFit: "cover" }}
                        />
                      </div>
                      <div className="testimonial-one__client-content">
                        <h4 className="testimonial-one__client-name">
                          <Link href="#">{item.name}</Link>
                        </h4>
                        <p className="testimonial-one__client-sub-title">{item.role}</p>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

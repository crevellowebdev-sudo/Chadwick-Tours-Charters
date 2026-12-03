import { useState } from "react";
import { ArrowUpRight, Minus, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { PageMotion, SectionLabel } from "../components";
import { quoteUrl } from "../data";
import { faqs } from "../faq";

export default function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <PageMotion className="faq-page">
      <div className="faq-layout section-container">
        <div className="faq-intro">
          <SectionLabel>Everything Before Departure</SectionLabel>
          <h1>
            <span className="hero-line">
              <span>BEFORE</span>
            </span>
            <span className="hero-line">
              <span>
                YOU GO<span className="amber">.</span>
              </span>
            </span>
          </h1>
          <p className="hero-support">
            A little clarity for the road ahead.
            <br />
            Find answers to common questions.
          </p>
          <div className="faq-assistance">
            <span className="mono">STILL HAVE A QUESTION?</span>
            <p>We&apos;re here to help you plan.</p>
            <Link to={quoteUrl()}>
              Talk to Chadwick <ArrowUpRight size={20} />
            </Link>
            <a href="tel:+16478864503">647-886-4503</a>
          </div>
        </div>
        <div className="faq-list">
          {faqs.map((item, index) => (
            <article
              className={`faq-item ${open === index ? "is-open" : ""}`}
              key={item.question}
            >
              <h2>
                <button
                  id={`question-${index}`}
                  aria-expanded={open === index}
                  aria-controls={`answer-${index}`}
                  onClick={() => setOpen(open === index ? null : index)}
                >
                  <span className="faq-number mono">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{item.question}</span>
                  <span className="faq-indicator" aria-hidden="true">
                    {open === index ? <Minus size={19} /> : <Plus size={19} />}
                  </span>
                </button>
              </h2>
              <div
                className="faq-answer-grid"
                id={`answer-${index}`}
                role="region"
                aria-labelledby={`question-${index}`}
                aria-hidden={open !== index}
                inert={open !== index}
              >
                <div className="faq-answer">
                  {item.answer.split(/\r?\n\s*\r?\n/).map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </PageMotion>
  );
}

import { Link } from "react-router-dom";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import {
  Button,
  PageHero,
  PageMotion,
  Photo,
  SectionLabel,
} from "../components";
import { quoteUrl, services } from "../data";
import { mediaUrl } from "../mediaUrl";

export default function Services() {
  const [niagara, wine, charter, corporate, event, shuttle] = services;
  return (
    <PageMotion className="services-page">
      <PageHero
        image="hero"
        alt="A panoramic view of Niagara Falls and the Canadian landscape"
        video="service"
        label="Chadwick / Our Services"
        lines={["CHOOSE YOUR", "JOURNEY."]}
      />
      <nav className="service-jump-nav" aria-label="Jump to a service">
        {services.map((service, i) => (
          <Link to={`#${service.id}`} key={service.id}>
            <span className="mono">0{i + 1}</span>
            {service.short}
            <ArrowDown size={13} />
          </Link>
        ))}
      </nav>
      <section
        className="service-niagara section-container service-block"
        id={niagara.id}
      >
        <div className="service-feature-title">
          <SectionLabel number="01">A Niagara Experience</SectionLabel>
          <h2 data-reveal="heading">
            A SIGHT THAT
            <br />
            <span>STAYS WITH YOU.</span>
          </h2>
        </div>
        <div className="niagara-feature-grid">
          <Photo
            name="niagara"
            alt="The spectacular Horseshoe Falls in Niagara"
            className="niagara-feature-photo"
          />
          <div className="service-feature-copy">
            <span className="mono">TORONTO TO NIAGARA FALLS</span>
            <h3>{niagara.name}</h3>
            {niagara.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            <Button to={quoteUrl(niagara.id)}>{niagara.cta}</Button>
            <small className="booking-note">
              Book Now starts a Niagara Falls Tour inquiry.
            </small>
          </div>
        </div>
      </section>
      <section
        className="service-wine section-container service-block"
        id={wine.id}
      >
        <div className="wine-copy">
          <SectionLabel number="02">Take Your Time</SectionLabel>
          <h2 data-reveal="heading">
            A LITTLE
            <br />
            CHANGE
            <br />
            <span>OF PACE.</span>
          </h2>
          <h3>{wine.name}</h3>
          {wine.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <Button to={quoteUrl(wine.id)} variant="dark">
            {wine.cta}
          </Button>
        </div>
        <Photo
          name="vineyard"
          alt="Vineyard and outdoor tasting setting in Niagara-on-the-Lake"
          className="wine-photo from-right"
        />
      </section>
      <section className="service-charter service-block" id={charter.id}>
        <div className="section-container">
          <SectionLabel number="03" light>
            Private Charter
          </SectionLabel>
          <div className="charter-title">
            <h2 data-reveal="heading">
              YOUR PEOPLE.
              <br />
              YOUR PLANS.
              <br />
              <span>YOUR WAY.</span>
            </h2>
            <div>
              <h3>{charter.name}</h3>
              {charter.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
              <Button to={quoteUrl(charter.id)}>{charter.cta}</Button>
            </div>
          </div>
          <div className="photo charter-photo" data-reveal="image">
            <img
              src={mediaUrl("/images/t.png")}
              width={1672}
              height={941}
              alt="Passenger vans and a motorcoach at Niagara Falls for private group transportation"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </section>
      <section
        className="service-corporate section-container service-block"
        id={corporate.id}
      >
        <div className="corporate-top">
          <SectionLabel number="04">
            Corporate Event Transportation
          </SectionLabel>
          <span className="mono">PEOPLE MAKE IT HAPPEN</span>
        </div>
        <div className="corporate-content">
          <h2 data-reveal="heading">
            BRING
            <br />
            EVERYONE
            <br />
            <span>TOGETHER.</span>
          </h2>
          <div>
            <h3>{corporate.name}</h3>
            {corporate.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <Button to={quoteUrl(corporate.id)} variant="dark">
              {corporate.cta}
            </Button>
          </div>
        </div>
        <Photo
          name="toronto-panorama"
          alt="Toronto's waterfront and city skyline"
          className="corporate-photo"
        />
      </section>
      <section
        className="service-event section-container service-block"
        id={event.id}
      >
        <div className="photo event-photo" data-reveal="image">
          <img
            src={mediaUrl("/images/r.png")}
            width={1672}
            height={941}
            alt="Passenger vans and a motorcoach beside Niagara Falls"
            loading="lazy"
            decoding="async"
          />
        </div>
        <div>
          <SectionLabel number="05">Special Event Transportation</SectionLabel>
          <h2 data-reveal="heading">
            FOR THE
            <br />
            <span>OCCASION.</span>
          </h2>
          <h3>{event.name}</h3>
          {event.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <Button to={quoteUrl(event.id)} variant="dark">
            {event.cta}
          </Button>
        </div>
      </section>
      <section className="service-shuttle service-block" id={shuttle.id}>
        <div className="section-container">
          <SectionLabel number="06">Shuttle Services</SectionLabel>
          <div className="shuttle-content">
            <h2 data-reveal="heading">
              KEEP YOUR
              <br />
              GROUP MOVING<span>.</span>
            </h2>
            <div>
              <p>{shuttle.paragraphs[0]}</p>
              <Button to={quoteUrl(shuttle.id)} variant="dark">
                {shuttle.cta}
              </Button>
            </div>
          </div>
          <Link to={quoteUrl()} className="service-last-link">
            Not sure which service you need? Let&apos;s talk.
            <ArrowUpRight size={21} />
          </Link>
        </div>
      </section>
    </PageMotion>
  );
}

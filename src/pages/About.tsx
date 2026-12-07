import {
  Button,
  PageHero,
  PageMotion,
  SectionLabel,
} from "../components";
import { quoteUrl } from "../data";
import { mediaUrl } from "../mediaUrl";

export default function About() {
  return (
    <PageMotion className="about-page">
      <PageHero
        image="sprinter"
        alt="Chadwick's Mercedes-Benz Sprinter in a leafy Canadian setting"
        video="about"
        lines={["About Chadwick", "Tours & Charters"]}
        className="about-hero"
      />
      <section className="about-intro section-container">
        <SectionLabel number="01">Welcome to Chadwick</SectionLabel>
        <div className="about-intro-grid">
          <div className="experience-type">
            <span>20</span>
            <div className="mono">
              YEARS OF
              <br />
              TOUR EXPERIENCE
            </div>
          </div>
          <div className="about-intro-copy">
            <h2 data-reveal="heading">
              A PERSONAL TOUCH.
              <br />
              <span>A WORLD OF DIFFERENCE.</span>
            </h2>
            <p className="large-body">
              From the moment we pick you up, you can settle in and enjoy the ride.
            </p>
            <p>
              With 20 years of experience welcoming travellers, we know how much
              the little things matter. A friendly greeting when you board. A
              courteous driver who makes your group feel welcome. A guide who
              gets everyone laughing along the way. Those are the details our
              guests remember and the care we bring to every trip.
            </p>
          </div>
        </div>
      </section>
      <section className="about-people section-container">
        <div className="about-people-image">
          <div className="photo" data-reveal="image">
            <img
              src={mediaUrl("/images/gg.png")}
              width={1254}
              height={1254}
              alt="A shared travel experience with Chadwick Tours and Charters"
              loading="lazy"
              decoding="async"
            />
          </div>
          <span className="mono">REAL PEOPLE. SHARED EXPERIENCES.</span>
        </div>
        <div className="about-people-story">
          <SectionLabel number="02">The Chadwick Approach</SectionLabel>
          <p>
            Whether you’re meeting family at the airport, getting your team to a
            company outing, or bringing wedding guests from the hotel to the
            reception, we help you plan the ride around your day. We offer private
            charters and long-distance group transportation across Ontario and
            Quebec, corporate and special event transportation, and local shuttles
            with airport pickups and drop-offs. You can also join us for Niagara
            Falls sightseeing and wine tasting tours.
          </p>
          <div className="photo people-secondary from-right" data-reveal="image">
            <img
              src={mediaUrl("/images/tete.png")}
              width={1448}
              height={1086}
              alt="Travelling with Chadwick Tours and Charters"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </section>
      <section className="about-coverage">
        <div className="section-container">
          <SectionLabel number="03" light>
            Closer to What Matters
          </SectionLabel>
          <div className="about-coverage-content">
            <h2 data-reveal="heading">
              ONTARIO.
              <br />
              QUEBEC.
              <br />
              <span>AND YOU.</span>
            </h2>
            <div>
              <p className="large-body">
                Our passenger vans and motorcoach offer seating for 14 to 54
                passengers.
              </p>
              <p>
                Tell us where you’re headed, when you need to be there, and who’s
                coming. We’ll help you choose the vehicle and plan the pickups,
                stops, and ride home.
              </p>
              <Button to={quoteUrl()}>Request a Quote</Button>
            </div>
          </div>
        </div>
      </section>
    </PageMotion>
  );
}

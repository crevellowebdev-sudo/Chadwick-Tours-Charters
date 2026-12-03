import {
  Button,
  PageHero,
  PageMotion,
  Photo,
  RouteDrawing,
  SectionLabel,
} from "../components";
import { quoteUrl } from "../data";

export default function About() {
  return (
    <PageMotion className="about-page">
      <PageHero
        image="sprinter"
        alt="Chadwick's Mercedes-Benz Sprinter in a leafy Canadian setting"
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
              With 20 years of experience providing breathtaking tour services
              for international tourists, we&apos;re dedicated to making your
              stay in Niagara Falls an unforgettable experience.
            </p>
            <p>
              Our goal is to establish a reputation for providing high-quality,
              enjoyable, and safe tours that make us the leader in the Niagara
              area&apos;s sightseeing/tour market. We are committed to offering
              friendly and courteous service to our clients.
            </p>
          </div>
        </div>
        <RouteDrawing />
      </section>
      <section className="about-people section-container">
        <div className="about-people-image">
          <Photo
            name="travellers"
            alt="Two Chadwick travellers smiling inside a passenger van"
          />
          <span className="mono">REAL PEOPLE. SHARED EXPERIENCES.</span>
        </div>
        <div className="about-people-story">
          <SectionLabel number="02">The Chadwick Approach</SectionLabel>
          <blockquote data-reveal="heading">
            &ldquo;We are committed to offering friendly and courteous service
            to our clients.&rdquo;
          </blockquote>
          <p>
            Customer satisfaction is our top priority. Tourists will be able to
            enjoy all the natural beauty of Niagara Falls without worrying about
            planning their own itinerary. This is an excellent way to make the
            most of their trip.
          </p>
          <Photo
            name="journey"
            alt="A group of Chadwick travellers enjoying a stop together"
            className="people-secondary from-right"
          />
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
                Sightseeing tours. Private charters. Corporate and special
                events. Shuttle services.
              </p>
              <p>
                From Niagara Falls to Qu&eacute;bec City, get in touch to
                discuss your next journey with Chadwick Tours &amp; Charters.
              </p>
              <Button to={quoteUrl()}>Request a Quote</Button>
            </div>
          </div>
        </div>
      </section>
    </PageMotion>
  );
}

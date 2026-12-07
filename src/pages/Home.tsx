import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type TouchEvent,
} from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Button,
  NextMove,
  PageMotion,
  SectionLabel,
  TextLink,
} from "../components";
import { destinations, quoteUrl, vehicles } from "../data";
import { imageProps } from "../imageProps";
import Vehicle360Viewer from "../Vehicle360Viewer";

const destinationVideos: Record<string, string> = {
  "Niagara Falls": "/videos/niagara-falls.mp4",
  Windsor: "/videos/windsor.mp4",
  Hamilton: "/videos/hamilton.mp4",
  Toronto: "/videos/toronto.mp4",
  Kingston: "/videos/yutt.mp4",
  Ottawa: "/videos/ottawa.mp4",
  "Montréal": "/videos/montreal-short.mp4",
  "Québec City": "/videos/tr.mp4",
};

function DestinationExplorer() {
  const [active, setActive] = useState(0);
  const [displayed, setDisplayed] = useState(0);
  const [transition, setTransition] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const touchStart = useRef(0);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});
  const [readyVideos, setReadyVideos] = useState<Record<string, boolean>>({});
  const destination = destinations[active];
  const videoSrc = destinationVideos[destination.name];
  const showVideo = Boolean(videoSrc) && !failedVideos[destination.name];
  useEffect(() => {
    if (!showVideo || readyVideos[destination.name]) setDisplayed(active);
  }, [active, destination.name, showVideo, readyVideos]);
  useEffect(() => {
    Object.entries(videoRefs.current).forEach(([name, el]) => {
      if (!el) return;
      if (name === destination.name) {
        el.play().catch(() => {});
      } else {
        el.pause();
      }
    });
  }, [destination.name]);
  const markReady = (name: string) =>
    setReadyVideos((prev) => (prev[name] ? prev : { ...prev, [name]: true }));
  const markFailed = (name: string) =>
    setFailedVideos((prev) => (prev[name] ? prev : { ...prev, [name]: true }));
  const select = (next: number) => {
    const index = (next + destinations.length) % destinations.length;
    if (index === active) return;
    setActive(index);
    setTransition((value) => value + 1);
  };
  const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (["ArrowRight", "ArrowDown"].includes(event.key))
      next = (index + 1) % destinations.length;
    else if (["ArrowLeft", "ArrowUp"].includes(event.key))
      next = (index + destinations.length - 1) % destinations.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = destinations.length - 1;
    else return;
    event.preventDefault();
    select(next);
    tabs.current[next]?.focus();
  };
  const onTouchEnd = (event: TouchEvent) => {
    const distance = touchStart.current - event.changedTouches[0].clientX;
    if (Math.abs(distance) > 50) select(active + (distance > 0 ? 1 : -1));
  };
  return (
    <section className="destinations-section" id="destinations">
      <div className="section-container">
        <SectionLabel number="03" light>
          The Destination Explorer
        </SectionLabel>
        <div className="destination-heading">
          <h2 data-reveal="heading">
            FAMILIAR ROADS.
            <br />
            <span>NEW PERSPECTIVES.</span>
          </h2>
          <p>
            From Niagara to Qu&eacute;bec City.
            <br />
            Explore our service coverage across
            <br className="desktop-only" /> Ontario and Quebec.
          </p>
        </div>
        <div className="destination-explorer">
          <div
            className="destination-index"
            role="tablist"
            aria-label="Explore destinations"
            aria-orientation="vertical"
          >
            {destinations.map((item, index) => (
              <button
                key={item.name}
                ref={(el) => {
                  tabs.current[index] = el;
                }}
                id={`destination-tab-${index}`}
                role="tab"
                aria-selected={active === index}
                aria-controls="destination-panel"
                tabIndex={active === index ? 0 : -1}
                onKeyDown={(event) => onKey(event, index)}
                onClick={() => select(index)}
                className={active === index ? "is-active" : ""}
              >
                <span className="mono">0{index + 1}</span>
                <span>{item.name}</span>
                <ArrowUpRight size={18} strokeWidth={1.5} />
              </button>
            ))}
          </div>
          <div
            className="destination-visual"
            role="tabpanel"
            id="destination-panel"
            aria-labelledby={`destination-tab-${active}`}
            onTouchStart={(event) => {
              touchStart.current = event.touches[0].clientX;
            }}
            onTouchEnd={onTouchEnd}
          >
            {!showVideo && (
              <img
                key={transition}
                className={`destination-image ${transition ? "image-arrive" : ""}`}
                {...imageProps(destination.image)}
                alt={destination.alt}
                loading="lazy"
              />
            )}
            {Object.entries(destinationVideos).map(([name, src]) => {
              const isActive = name === destination.name;
              const isDisplayed = name === destinations[displayed].name && showVideo;
              return (
                <video
                  key={name}
                  ref={(el) => {
                    videoRefs.current[name] = el;
                  }}
                  className={`destination-image destination-video ${isDisplayed ? "is-active" : ""} ${readyVideos[name] ? "is-ready" : ""}`}
                  src={src}
                  muted
                  loop
                  playsInline
                  preload={isActive ? "metadata" : "none"}
                  aria-hidden="true"
                  onCanPlay={() => markReady(name)}
                  onPlaying={() => markReady(name)}
                  onLoadedData={() => markReady(name)}
                  onError={() => markFailed(name)}
                />
              );
            })}
            <div className="destination-image-shade" />
            <div className="destination-topline">
              <span className="mono">
                {destination.region.toUpperCase()}, CANADA
              </span>
              <span className="mono">0{active + 1} / 08</span>
            </div>
            <div className="destination-caption">
              <h3 key={active} className="title-arrive">
                {destination.name}
              </h3>
              <div className="gallery-controls">
                <button
                  onClick={() => select(active - 1)}
                  aria-label="Previous destination"
                >
                  <ArrowLeft size={20} />
                </button>
                <button
                  onClick={() => select(active + 1)}
                  aria-label="Next destination"
                >
                  <ArrowRight size={20} />
                </button>
              </div>
            </div>
            <div className="destination-progress" role="presentation">
              <span
                style={{
                  width: `${((active + 1) / destinations.length) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>
        <div className="destination-footnote">
          <span>Great places. One connected journey.</span>
          <span>Service coverage, not a scheduled tour list.</span>
        </div>
      </div>
    </section>
  );
}

function FleetShowroom() {
  const [active, setActive] = useState(0);
  const vehicle = vehicles[active];
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    vehicles.forEach((item) => {
      const image = new Image();
      image.src = `/images/${item.image}.webp`;
    });
  }, []);
  const keyboard = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % vehicles.length;
    else if (event.key === "ArrowLeft")
      next = (index + vehicles.length - 1) % vehicles.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = vehicles.length - 1;
    else return;
    event.preventDefault();
    setActive(next);
    refs.current[next]?.focus();
  };
  return (
    <section className="fleet-section section-container" id="fleet">
      <SectionLabel number="04">The Fleet Showroom</SectionLabel>
      <div className="fleet-heading">
        <h2 data-reveal="heading">
          THE RIGHT RIDE.
          <br />
          FOR YOUR JOURNEY.
        </h2>
        <p>
          Different groups. Different journeys.
          <br />
          Find the vehicle for yours.
        </p>
      </div>
      <div className="fleet-tabs" role="tablist" aria-label="Choose a vehicle">
        {vehicles.map((item, index) => (
          <button
            key={item.name}
            ref={(el) => {
              refs.current[index] = el;
            }}
            id={`fleet-tab-${index}`}
            role="tab"
            aria-selected={active === index}
            tabIndex={active === index ? 0 : -1}
            aria-controls="fleet-panel"
            onKeyDown={(event) => keyboard(event, index)}
            onClick={() => setActive(index)}
            className={active === index ? "is-active" : ""}
          >
            <span className="mono">0{index + 1}</span>
            <span>{item.short}</span>
            <ArrowUpRight size={18} />
          </button>
        ))}
      </div>
      <div
        className="fleet-showroom"
        id="fleet-panel"
        role="tabpanel"
        aria-labelledby={`fleet-tab-${active}`}
      >
        <div className={`fleet-image-wrap fleet-image-${vehicle.image}`}>
          {vehicle.image === 'ford' || vehicle.image === 'sprinter' || vehicle.image === 'prevost' ? (
            <Vehicle360Viewer key={vehicle.image} vehicle={vehicle.image} />
          ) : (
            <>
              <img
                key={vehicle.image}
                className="fleet-image image-arrive"
                {...imageProps(vehicle.image, '(max-width: 767px) 100vw, 65vw')}
                alt={vehicle.alt}
                loading="lazy"
              />
              <span className="fleet-image-caption mono">{vehicle.note}</span>
            </>
          )}
        </div>
        <div className="fleet-specification" key={vehicle.name}>
          <div className="capacity">
            <span className="capacity-number title-arrive">
              {vehicle.capacity}
            </span>
            <div>
              <span className="mono">PASSENGERS</span>
              <small>Excluding the driver</small>
            </div>
          </div>
          <h3 className="title-arrive">{vehicle.name}</h3>
          <p>{vehicle.description}</p>
          <Button to={quoteUrl("private-charter")} variant="dark">
            Request a Quote
          </Button>
        </div>
      </div>
      <div className="fleet-bottomline">
        <span className="mono">CHADWICK TOURS &amp; CHARTERS</span>
        <span className="mono">YOUR GROUP. OUR FLEET.</span>
      </div>
    </section>
  );
}

export default function Home() {
  const journeyGallery = useRef<HTMLDivElement>(null);
  const journeyDrag = useRef<{ x: number; scrollLeft: number } | null>(null);
  useEffect(() => {
    const gallery = journeyGallery.current;
    if (!gallery) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer = 0;
    let hovered = false;
    let touching = false;
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const bounds = gallery.getBoundingClientRect();
        if (!reducedMotion.matches && !document.hidden && !hovered && !touching &&
            !journeyDrag.current && !gallery.contains(document.activeElement) &&
            bounds.top < window.innerHeight && bounds.bottom > 0) {
          const count = gallery.querySelectorAll("figure").length;
          const next = (Math.round(gallery.scrollLeft / gallery.clientWidth) + 1) % count;
          gallery.scrollTo({ left: next * gallery.clientWidth, behavior: "smooth" });
        }
        schedule();
      }, 5000);
    };
    const enter = (event: globalThis.PointerEvent) => {
      if (event.pointerType === "mouse") hovered = true;
      schedule();
    };
    const leave = () => { hovered = false; schedule(); };
    const down = () => { touching = true; schedule(); };
    const up = () => { touching = false; schedule(); };
    gallery.addEventListener("pointerenter", enter);
    gallery.addEventListener("pointerleave", leave);
    gallery.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    gallery.addEventListener("scroll", schedule, { passive: true });
    gallery.addEventListener("focusout", schedule);
    document.addEventListener("visibilitychange", schedule);
    schedule();
    return () => {
      window.clearTimeout(timer);
      gallery.removeEventListener("pointerenter", enter);
      gallery.removeEventListener("pointerleave", leave);
      gallery.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      gallery.removeEventListener("scroll", schedule);
      gallery.removeEventListener("focusout", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, []);
  const finishJourneyDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!journeyDrag.current) return;
    const gallery = event.currentTarget;
    const target = Math.round(gallery.scrollLeft / gallery.clientWidth) * gallery.clientWidth;
    journeyDrag.current = null;
    gallery.classList.remove("is-dragging");
    if (gallery.hasPointerCapture(event.pointerId)) gallery.releasePointerCapture(event.pointerId);
    gallery.scrollTo({
      left: target,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };
  return (
    <PageMotion className="home-page">
      <section className="home-hero">
        <video
          className="hero-video"
          poster="/images/hero.webp"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        >
          <source
            src="/videos/hero-4k.mp4"
            type="video/mp4"
            media="(min-width: 1024px)"
          />
          <source src="/videos/hero.mp4" type="video/mp4" />
        </video>
        <div className="home-hero-shade" />
        <div className="hero-content">
          <div className="hero-concept">
            <span className="hero-rule" />
            <span>CHADWICK TOURS &amp; CHARTERS</span>
          </div>
          <h1>
            <span className="hero-line">
              <span>Tours &amp; charters.</span>
            </span>
            <span className="hero-line">
              <span>Ontario &amp; Quebec.</span>
            </span>
          </h1>
          <p className="hero-support">
            Sightseeing tours, private charters and shuttle services for your
            group. Share your itinerary, and we’ll help you plan the journey.
          </p>
          <div className="hero-actions">
            <Button to={quoteUrl()}>Request a Quote</Button>
            <Button to="/services/" variant="text">
              Explore Our Services
            </Button>
          </div>
          <dl className="hero-details">
            <div>
              <dt>GROUP SIZE</dt>
              <dd>14–54 passengers</dd>
            </div>
            <div>
              <dt>OUR FLEET</dt>
              <dd>Passenger vans &amp; motorcoach</dd>
            </div>
          </dl>
        </div>
        <a
          href="#movement"
          className="hero-scroll"
          aria-label="Discover the Chadwick journey"
        >
          <ArrowDown size={17} strokeWidth={1.5} />
          <span className="mono">DISCOVER CHADWICK</span>
        </a>
        <svg
          className="hero-wave-divider"
          viewBox="0 0 1440 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M0 40C240 100 480 100 720 60S1200 0 1440 40V100H0Z" />
        </svg>
      </section>
      <section className="movement-section section-container" id="movement">
        <SectionLabel number="02">Movement With Purpose</SectionLabel>
        <div className="movement-heading">
          <h2 data-reveal="heading">
            TOURS, CHARTERS
            <br />
            AND SHUTTLES FOR
            <br />
            <span>EVERY OCCASION.</span>
          </h2>
          <div className="movement-intro">
            <span className="editorial-star" aria-hidden="true">
              <ArrowUpRight strokeWidth={0.8} />
            </span>
            <p>
              The destination is only
              <br />
              part of the story.
            </p>
          </div>
        </div>
        <div className="movement-story">
          <div
            ref={journeyGallery}
            className="journey-photo-sequence movement-photo"
            role="region"
            aria-label="Departure, people, journey and destination. Drag, swipe, scroll horizontally, or use the left and right arrow keys to browse images."
            tabIndex={0}
            data-reveal="image"
            onDragStart={(event) => event.preventDefault()}
            onPointerDown={(event) => {
              if (event.pointerType !== "mouse" || event.button !== 0) return;
              const gallery = event.currentTarget;
              journeyDrag.current = { x: event.clientX, scrollLeft: gallery.scrollLeft };
              gallery.classList.add("is-dragging");
              gallery.setPointerCapture(event.pointerId);
              gallery.focus({ preventScroll: true });
              event.preventDefault();
            }}
            onPointerMove={(event) => {
              if (!journeyDrag.current) return;
              event.currentTarget.scrollLeft = journeyDrag.current.scrollLeft + journeyDrag.current.x - event.clientX;
            }}
            onPointerUp={finishJourneyDrag}
            onPointerCancel={finishJourneyDrag}
            onLostPointerCapture={finishJourneyDrag}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              event.preventDefault();
              const gallery = event.currentTarget;
              const index = Math.round(gallery.scrollLeft / gallery.clientWidth);
              gallery.scrollTo({
                left: (index + (event.key === "ArrowRight" ? 1 : -1)) * gallery.clientWidth,
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
              });
            }}
          >
            <div className="journey-photo-track">
              <figure>
                <img
                  src="/images/spe.png"
                  width={1122}
                  height={1402}
                  alt="The departure: Chadwick's black Mercedes-Benz Sprinter on a tree-lined driveway"
                  loading="lazy"
                />
                <figcaption className="mono">01 / THE DEPARTURE</figcaption>
              </figure>
              <figure>
                <img
                  src="/images/people.png"
                  width={1448}
                  height={1086}
                  alt="The people: travellers sharing a Chadwick experience"
                  loading="lazy"
                />
                <figcaption className="mono">02 / THE PEOPLE</figcaption>
              </figure>
              <figure>
                <img
                  src="/images/gg.png"
                  width={1254}
                  height={1254}
                  alt="The journey with Chadwick Tours and Charters"
                  loading="lazy"
                />
                <figcaption className="mono">03 / THE JOURNEY</figcaption>
              </figure>
              <figure>
                <img
                  src="/images/desti.png"
                  width={1122}
                  height={1185}
                  alt="The destination with Chadwick Tours and Charters"
                  loading="lazy"
                />
                <figcaption className="mono">04 / THE DESTINATION</figcaption>
              </figure>
            </div>
          </div>
          <div className="movement-copy">
            <span className="mono">WELCOME ABOARD</span>
            <h3>
              Good journeys start
              <br />
              with good people.
            </h3>
            <p>
              Explore Ontario and Quebec with Chadwick Tours &amp; Charters.
              Whether you’re travelling solo, planning an outing with friends,
              or arranging transportation for a corporate event, we offer tours,
              private charters, and shuttle services for local outings and
              long-distance trips.
            </p>
            <p>
              We can take you to destinations across both provinces, including
              Niagara Falls, Windsor, Hamilton, Toronto, Kingston, Ottawa,
              Montréal, and Québec City.
            </p>
            <TextLink to="/about/">
              Get to know Chadwick Tours &amp; Charters
            </TextLink>
          </div>
        </div>
        <div className="movement-links">
          <Link to="/services/#niagara-falls-tour">
            <span>Sightseeing &amp; Experiences</span>
            <ArrowUpRight size={23} />
          </Link>
          <Link to="/services/#private-charter">
            <span>Private &amp; Corporate Travel</span>
            <ArrowUpRight size={23} />
          </Link>
          <Link to="/services/#special-event">
            <span>Special Events &amp; Shuttles</span>
            <ArrowUpRight size={23} />
          </Link>
        </div>
      </section>
      <DestinationExplorer />
      <FleetShowroom />
      <NextMove />
    </PageMotion>
  );
}

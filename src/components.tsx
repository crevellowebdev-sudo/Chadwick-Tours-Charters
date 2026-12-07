import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, Menu, X } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { company, gmailComposeUrl, navigation, pageMeta, quoteUrl, services } from "./data";
import PolicyDialog from "./PolicyDialog";
import type { PolicyName } from "./terms";
import { imageProps } from "./imageProps";

gsap.registerPlugin(ScrollTrigger);

export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const update = () => {
      const footer = document.querySelector('.site-footer');
      setVisible(
        window.scrollY > 400 &&
        (!footer || footer.getBoundingClientRect().top >= window.innerHeight),
      );
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [location.key]);

  if (!visible) return null;

  return (
    <button
      type="button"
      className="back-to-top"
      onClick={() => {
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reducedMotion ? "instant" : "smooth" });
        document.getElementById("main-content")?.focus({ preventScroll: true });
      }}
    >
      <ArrowUp size={19} aria-hidden="true" />
      <span>Back to top</span>
    </button>
  );
}

export function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <Link to="/" className="brand" aria-label="Chadwick Tours & Charters home">
      <img
        src={`/images/logo-${dark ? "dark" : "light"}.png`}
        width="805"
        height="152"
        alt="Chadwick Tours and Charters Inc."
      />
    </Link>
  );
}
export function Button({
  to,
  children,
  variant = "amber",
  className = "",
}: {
  to: string;
  children: ReactNode;
  variant?: "amber" | "light" | "text" | "dark";
  className?: string;
}) {
  return (
    <Link to={to} className={`button button--${variant} ${className}`}>
      <span>{children}</span>
      <span className="button-arrow" aria-hidden="true">
        <ArrowUpRight size={19} strokeWidth={1.6} />
      </span>
    </Link>
  );
}
export function SectionLabel({
  number,
  children,
  light = false,
}: {
  number?: string;
  children: ReactNode;
  light?: boolean;
}) {
  return (
    <div className={`section-label ${light ? "is-light" : ""}`}>
      {number && <span>{number}</span>}
      <span className="label-line" />
      <span>{children}</span>
    </div>
  );
}
export function Photo({
  name,
  alt,
  className = "",
  eager = false,
  reveal = true,
}: {
  name: string;
  alt: string;
  className?: string;
  eager?: boolean;
  reveal?: boolean;
}) {
  return (
    <div
      className={`photo ${className}`}
      data-reveal={reveal ? "image" : undefined}
    >
      <img
        {...imageProps(name, className.includes('next-move') || className.includes('charter') ? '100vw' : '(max-width: 767px) 100vw, 60vw')}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={eager ? "high" : "auto"}
      />
    </div>
  );
}
export function RouteDrawing({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`route-drawing ${className}`}
      viewBox="0 0 800 140"
      fill="none"
      aria-hidden="true"
    >
      <path
        className="route-track"
        d="M1 115H210c70 0 64-90 132-90h95c72 0 61 90 132 90h229"
      />
      <path
        className="route-ink"
        pathLength="1"
        d="M1 115H210c70 0 64-90 132-90h95c72 0 61 90 132 90h229"
      />
      <circle cx="210" cy="115" r="5" />
      <circle cx="570" cy="115" r="5" />
    </svg>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const location = useLocation();
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const lightPage = ["/faq/", "/contact/"].includes(
    location.pathname.replace(/\/?$/, "/"),
  );
  useEffect(() => {
    setOpen(false);
    setHidden(false);
  }, [location.key]);
  useEffect(() => {
    let lastY = window.scrollY,
      pending = false;
    const update = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setHidden(y > lastY && y > 350);
      lastY = y;
      pending = false;
    };
    const onScroll = () => {
      if (!pending) {
        window.requestAnimationFrame(update);
        pending = true;
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const background = document.querySelectorAll("main, .site-footer");
    background.forEach((element) => element.setAttribute("inert", ""));
    const focusable = () =>
      Array.from(
        menuRef.current?.querySelectorAll<HTMLElement>("a, button") || [],
      );
    const timer = window.setTimeout(() => focusable()[0]?.focus(), 80);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
      if (event.key !== "Tab") return;
      const items = focusable(),
        first = items[0],
        last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    const onResize = () => {
      if (window.innerWidth > 960) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      background.forEach((element) => element.removeAttribute("inert"));
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);
  return (
    <>
      <header
        className={`site-header ${scrolled || lightPage ? "header-solid" : ""} ${hidden && !open ? "header-hidden" : ""}`}
      >
        <Brand />
        <nav className="desktop-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink key={item.path} to={item.path} end={item.path === "/"}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <Button to={quoteUrl()} className="header-quote">
          Request a Quote
        </Button>
        <button
          ref={toggleRef}
          className="menu-toggle"
          aria-label="Open navigation"
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen(true)}
        >
          <Menu size={26} />
        </button>
      </header>
      <div
        ref={menuRef}
        id="mobile-navigation"
        className={`mobile-menu ${open ? "is-open" : ""}`}
        role="dialog"
        aria-modal={open ? true : undefined}
        aria-label="Navigation"
        inert={!open}
      >
        <div className="mobile-menu-top">
          <Brand />
          <button
            className="menu-close"
            onClick={() => {
              setOpen(false);
              toggleRef.current?.focus();
            }}
            aria-label="Close navigation"
          >
            <X size={28} />
          </button>
        </div>
        <span className="mono mobile-menu-label">YOUR JOURNEY STARTS HERE</span>
        <nav aria-label="Mobile navigation">
          {navigation.map((item, i) => (
            <NavLink
              style={{ "--item-index": i } as CSSProperties}
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              onClick={() => setOpen(false)}
            >
              <span className="mono">0{i + 1}</span>
              {item.label}
              <ArrowUpRight strokeWidth={1} />
            </NavLink>
          ))}
        </nav>
        <Button to={quoteUrl()}>Request a Quote</Button>
        <a className="mobile-phone" href="tel:+16478864503">
          647-886-4503
        </a>
      </div>
      {open && <div className="menu-backdrop" />}
    </>
  );
}

export function PageMotion({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();
  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        const select = gsap.utils.selector(ref);
        const entrance = gsap.timeline({ defaults: { ease: "power3.out" } });
        if (select(".hero-photo").length)
          entrance.from(
            ".hero-photo",
            { clipPath: "inset(0 100% 0 0)", scale: 1.06, duration: 1.35 },
            0,
          );
        entrance.from(
          ".hero-brand, .hero-line > span",
          { yPercent: 115, stagger: 0.105, duration: 1.05 },
          0.12,
        );
        if (select(".hero-support").length)
          entrance.from(
            ".hero-support",
            { y: 16, opacity: 0, duration: 0.7 },
            0.6,
          );
        if (select(".hero-actions").length)
          entrance.from(
            ".hero-actions",
            { y: 10, opacity: 0, duration: 0.65 },
            0.75,
          );
        if (select(".hero-rule").length)
          entrance.from(
            ".hero-rule",
            { scaleX: 0, transformOrigin: "left", duration: 1 },
            0.4,
          );
        gsap.utils.toArray<HTMLElement>('[data-reveal="image"]').forEach((el) =>
          gsap.from(el, {
            clipPath: el.classList.contains("from-right")
              ? "inset(0 0 0 100%)"
              : "inset(0 100% 0 0)",
            duration: 1.05,
            ease: "power3.inOut",
            scrollTrigger: { trigger: el, start: "top 91%", once: true },
          }),
        );
        gsap.utils
          .toArray<HTMLElement>('[data-reveal="heading"]')
          .forEach((el) =>
            gsap.from(el, {
              y: 32,
              opacity: 0.2,
              duration: 0.8,
              scrollTrigger: { trigger: el, start: "top 94%", once: true },
            }),
          );
        gsap.utils.toArray<SVGElement>(".route-ink").forEach((el) =>
          gsap.fromTo(
            el,
            { strokeDasharray: 1, strokeDashoffset: 1 },
            {
              strokeDashoffset: 0,
              ease: "none",
              scrollTrigger: {
                trigger: el,
                start: "top 95%",
                end: "bottom 35%",
                scrub: 1,
              },
            },
          ),
        );
      }, ref);
      return () => ctx.revert();
    });
    media.add(
      "(min-width: 961px) and (prefers-reduced-motion: no-preference)",
      () => {
        const ctx = gsap.context(() => {
          if (!ref.current?.querySelector(".journey-photo-track")) return;
          gsap.to(".journey-photo-track", {
            xPercent: -200 / 3,
            ease: "none",
            scrollTrigger: {
              trigger: ".movement-story",
              start: "top 65%",
              end: "bottom 25%",
              scrub: 0.8,
            },
          });
        }, ref);
        return () => ctx.revert();
      },
    );
    const timer = window.setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => {
      media.revert();
      window.clearTimeout(timer);
    };
  }, [location.pathname]);
  return (
    <div ref={ref} className={`page ${className}`}>
      {children}
    </div>
  );
}
export function PageHero({
  image,
  alt,
  label,
  lines,
  video,
  className = "",
}: {
  image: string;
  alt: string;
  label?: string;
  lines: string[];
  video?: string;
  className?: string;
}) {
  return (
    <section className={`page-hero ${className}`}>
      {video ? (
        <video
          className="hero-video"
          poster={`/images/${image}.webp`}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={alt}
        >
          <source src={`/videos/${video}.mp4`} type="video/mp4" />
        </video>
      ) : (
        <img
          className="hero-photo"
          {...imageProps(image, '100vw')}
          alt={alt}
          fetchPriority="high"
        />
      )}
      <div className="page-hero-shade" />
      <div className="page-hero-content">
        {label && <SectionLabel light>{label}</SectionLabel>}
        <h1>
          {lines.map((line, i) => (
            <span key={i} className="hero-line">
              <span>{line}</span>
            </span>
          ))}
        </h1>
      </div>
      <span className="hero-rule" />
    </section>
  );
}
export function NextMove() {
  return (
    <section className="next-move">
      <Photo
        name="falls-authentic"
        alt="Niagara Falls photographed by Chadwick"
        className="next-move-photo"
      />
      <div className="next-move-shade" />
      <div className="next-move-content">
        <SectionLabel number="05" light>
          The Next Move
        </SectionLabel>
        <h2 data-reveal="heading">
          WHERE TO
          <br />
          NEXT?
        </h2>
        <div>
          <p>
            Tell us where you want to go.
            <br />
            We will help you plan the journey.
          </p>
          <Button to={quoteUrl()}>Request a Quote</Button>
        </div>
      </div>
    </section>
  );
}
export function Footer() {
  const [openPolicy, setOpenPolicy] = useState<PolicyName | null>(null);
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div>
          <span className="mono footer-eyebrow">
            THE JOURNEY IS JUST BEGINNING
          </span>
          <h2>
            BEYOND THE
            <br />
            <span>DESTINATION.</span>
          </h2>
        </div>
        <Link
          className="footer-cta"
          to={quoteUrl()}
          aria-label="Request a quote"
        >
          <ArrowUpRight strokeWidth={1} />
        </Link>
      </div>
      <div className="footer-details">
        <div className="footer-company">
          <Brand />
          <p>
            Sightseeing tours, private charters and group transportation across
            Ontario and Quebec.
          </p>
        </div>
        <nav aria-label="Footer navigation">
          <span className="mono">EXPLORE</span>
          {navigation.map((item) => (
            <Link key={item.path} to={item.path}>
              {item.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Our services">
          <span className="mono">YOUR JOURNEY</span>
          {services.map((item) => (
            <Link key={item.id} to={`/services/#${item.id}`}>
              {item.short}
            </Link>
          ))}
        </nav>
        <div className="footer-contact">
          <span className="mono">LET'S TALK</span>
          <a href="tel:+16478864503">{company.phone}</a>
          <a href={gmailComposeUrl()} target="_blank" rel="noopener noreferrer">{company.email}</a>
          <Link className="footer-quote-link" to={quoteUrl()}>
            Request a Quote <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
      <nav className="footer-policies" aria-label="Website policies">
        <button type="button" onClick={() => setOpenPolicy("terms")}>Terms &amp; Conditions</button>
        <button type="button" onClick={() => setOpenPolicy("privacy")}>Privacy Policy</button>
      </nav>
      <PolicyDialog policy={openPolicy} onClose={() => setOpenPolicy(null)} />
      <div className="footer-bottom">
        <span>
          &copy; {new Date().getFullYear()} Chadwick Tours &amp; Charters Inc.
        </span>
        <span className="mono">ONTARIO &amp; QUEBEC, CANADA</span>
        <button
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                .matches
                ? "instant"
                : "smooth",
            })
          }
        >
          Back to top <ArrowDown size={14} />
        </button>
      </div>
    </footer>
  );
}
export function RouteEffects() {
  const { pathname, hash, search, key } = useLocation();
  const previousKey = useRef(key);
  useEffect(() => {
    const path = pathname === "/" ? "/" : `${pathname.replace(/\/$/, "")}/`,
      meta = pageMeta[path] || pageMeta["/"];
    document.title = meta.title;
    const setMeta = (selector: string, attribute: string, value: string) =>
      document.querySelector(selector)?.setAttribute(attribute, value);
    setMeta('meta[name="description"]', "content", meta.description);
    setMeta('meta[property="og:title"]', "content", meta.title);
    setMeta('meta[property="og:description"]', "content", meta.description);
    setMeta('meta[property="og:url"]', "content", `${company.website}${path}`);
    setMeta('link[rel="canonical"]', "href", `${company.website}${path}`);
    let frames = 0,
      frame = 0;
    const routeChanged = previousKey.current !== key;
    previousKey.current = key;
    const scroll = () => {
      if (routeChanged)
        document.getElementById("main-content")?.focus({ preventScroll: true });
      if (hash) {
        let anchorId = hash.slice(1);
        try {
          anchorId = decodeURIComponent(anchorId);
        } catch {
          /* Keep a malformed fragment harmless. */
        }
        const target = document.getElementById(anchorId);
        if (target) {
          target.tabIndex = -1;
          target.focus({ preventScroll: true });
          target.scrollIntoView({ block: "start", behavior: "instant" });
          return;
        }
        if (frames++ < 12) frame = window.requestAnimationFrame(scroll);
      } else window.scrollTo({ top: 0, behavior: "instant" });
    };
    frame = window.requestAnimationFrame(scroll);
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, hash, search, key]);
  return null;
}
export function TextLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Link to={to} className="text-link">
      <span>{children}</span>
      <ArrowRight size={20} strokeWidth={1.5} />
    </Link>
  );
}

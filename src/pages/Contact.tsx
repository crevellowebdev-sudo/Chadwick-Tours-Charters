import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpRight, Check, LoaderCircle, Mail, MapPin, Phone, X } from "lucide-react";
import { PageMotion, SectionLabel } from "../components";
import { company, gmailComposeUrl, inquiryOptions } from "../data";
import PolicyDialog from "../PolicyDialog";
import { mediaUrl } from "../mediaUrl";
import { termsVersion, privacyVersion, type PolicyName } from "../terms";

type Fields = {
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
};
type Errors = Partial<Record<keyof Fields | "termsAccepted", string>>;
const emptyFields: Fields = {
  name: "",
  email: "",
  phone: "",
  service: "",
  message: "",
};
const successMessage =
  "Thanks for reaching out to Chadwick Tours & Charters. We\u2019ve received your message and will follow up using the contact details you provided.";

export default function Contact() {
  const [search] = useSearchParams();
  const [fields, setFields] = useState<Fields>(emptyFields);
  const [errors, setErrors] = useState<Errors>({});
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [openPolicy, setOpenPolicy] = useState<PolicyName | null>(null);
  const [status, setStatus] = useState<
    "idle" | "loading" | "error" | "success"
  >("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const successRef = useRef<HTMLDialogElement>(null);
  const requestIdRef = useRef("");
  const scriptUrl = (import.meta as ImportMeta & { env: Record<string, string> })
    .env.VITE_GOOGLE_SCRIPT_URL?.trim();
  const deliveryConfigured = !!scriptUrl && /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(scriptUrl);
  const canPreviewSuccess =
    (import.meta as ImportMeta & { env: { DEV: boolean } }).env.DEV && !deliveryConfigured;

  useEffect(() => {
    const service = search.get("service") || "";
    setFields((old) => ({
      ...old,
      service: inquiryOptions.some((option) => option.value === service)
        ? service
        : "",
    }));
  }, [search]);
  useEffect(() => () => controllerRef.current?.abort(), []);
  useEffect(() => {
    if (status !== "success") return;
    const dialog = successRef.current;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [status]);
  const change = (field: keyof Fields, value: string) => {
    requestIdRef.current = "";
    setFields((old) => ({ ...old, [field]: value }));
    setErrors((old) => ({ ...old, [field]: undefined }));
    if (status === "error") setStatus("idle");
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "loading") return;
    const nextErrors: Errors = {};
    if (!fields.name.trim()) nextErrors.name = "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email))
      nextErrors.email = "Please enter a valid email address.";
    if (
      !/^[+\d\s().-]{7,25}$/.test(fields.phone) ||
      fields.phone.replace(/\D/g, "").length < 7
    )
      nextErrors.phone = "Please enter a valid phone number.";
    if (!inquiryOptions.some((option) => option.value === fields.service))
      nextErrors.service = "Please select a service.";
    if (!fields.message.trim())
      nextErrors.message = "Please tell us a little about your plans.";
    if (!termsAccepted)
      nextErrors.termsAccepted = "Please agree to the Terms & Conditions and acknowledge the Privacy Policy.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      formRef.current
        ?.querySelector<HTMLElement>(`[name="${Object.keys(nextErrors)[0]}"]`)
        ?.focus();
      return;
    }
    if (!deliveryConfigured) {
      setStatus("error");
      setErrorMessage(
        "Online message delivery is not connected yet. Your message has not been sent. Please call us or use the email draft below to send your inquiry directly.",
      );
      return;
    }
    setStatus("loading");
    const controller = new AbortController();
    controllerRef.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    try {
      const data = new URLSearchParams();
      for (const [key, value] of new FormData(event.currentTarget)) {
        if (typeof value === "string") data.set(key, value);
      }
      requestIdRef.current ||= crypto.randomUUID();
      data.set("request_id", requestIdRef.current);
      data.set("terms_version", termsVersion);
      data.set("privacy_acknowledged", "yes");
      data.set("privacy_version", privacyVersion);
      const response = await fetch(scriptUrl!, {
        method: "POST",
        body: data,
        redirect: "follow",
        signal: controller.signal,
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true)
        throw new Error("Submission was not accepted.");
      setStatus("success");
      setFields(emptyFields);
      setTermsAccepted(false);
      requestIdRef.current = "";
    } catch {
      setStatus("error");
      setErrorMessage(
        "We could not confirm delivery of your message. Please try again, call 647-886-4503 or email chadwicktours@gmail.com.",
      );
    } finally {
      window.clearTimeout(timeout);
      controllerRef.current = null;
    }
  };
  const mailBody = `Full name: ${fields.name}\nEmail: ${fields.email}\nPhone: ${fields.phone}\nService: ${inquiryOptions.find((o) => o.value === fields.service)?.label || "General Inquiry"}\nTerms & Conditions agreed: ${termsAccepted ? "Yes" : "No"}\nTerms version: ${termsVersion}\nPrivacy Policy acknowledged: ${termsAccepted ? "Yes" : "No"}\nPrivacy version: ${privacyVersion}\n\n${fields.message}`;
  const draftUrl = gmailComposeUrl("Website General Inquiry", mailBody);

  return (
    <PageMotion className="contact-page">
      <div className="contact-layout">
        <aside className="contact-intro" aria-labelledby="contact-options-heading">
          <SectionLabel number="05" light>Contact</SectionLabel>
          <h1><span>Contact &amp; </span><span>inquiries</span></h1>
          <h2 id="contact-options-heading" className="contact-intro-title">Contact Chadwick Tours &amp; Charters</h2>
          <p className="contact-tagline">Tell us where you’re headed. We’ll help you plan the ride.</p>
          <a className="contact-form-jump" href="#general-inquiries">Go to inquiry form <ArrowUpRight size={17} aria-hidden="true" /></a>
          <div className="contact-direct">
            <a className="contact-method" href="tel:+16478864503">
              <span className="contact-method-icon"><Phone size={20} aria-hidden="true" /></span>
              <span className="contact-method-details"><span>Call</span><strong>647-886-4503</strong></span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
            <a className="contact-method" href={gmailComposeUrl()} target="_blank" rel="noopener noreferrer">
              <span className="contact-method-icon"><Mail size={20} aria-hidden="true" /></span>
              <span className="contact-method-details"><span>Email</span><strong>{company.email}</strong></span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          </div>
          <p className="contact-inquiry-description">
            Have a question about a Niagara Falls tour or wine tasting trip? Need
            a private charter, event transportation, or an airport shuttle? Use
            the General Inquiries form to ask a question or request a quote for
            your trip across Ontario or Quebec.
          </p>
          <div className="photo contact-photo">
            <img
              src={mediaUrl("/images/yut.png")}
              width={1671}
              height={941}
              alt="Chadwick Tours and Charters transportation"
              decoding="async"
              fetchPriority="high"
            />
          </div>
          <p className="contact-coverage"><MapPin size={17} aria-hidden="true" /> Ontario &amp; Quebec, Canada</p>
        </aside>
        <section className="contact-form-section" id="general-inquiries" aria-labelledby="inquiry-heading">
          <div className="form-heading">
            <h2 id="inquiry-heading">
              General Inquiries
            </h2>
            <p>
              Ask us about a tour, pickup location, existing reservation, or any
              other travel detail.
            </p>
            <p className="form-required-note">All fields marked <span>*</span> are required.</p>
            {!deliveryConfigured && (
              <p className="delivery-note">
                Online delivery is not connected in this preview. You can
                prepare your inquiry below, or{" "}
                <a href={gmailComposeUrl()} target="_blank" rel="noopener noreferrer">email Chadwick directly</a>.
              </p>
            )}
            {canPreviewSuccess && (
              <button
                type="button"
                className="button button--dark success-preview-button"
                onClick={() => {
                  setStatus("success");
                }}
              >
                Preview success message
              </button>
            )}
          </div>
            <dialog
              className="form-success success-dialog"
              ref={successRef}
              aria-labelledby="success-title"
              aria-describedby="success-message"
              onClose={() => setStatus("idle")}
              onClick={(event) => {
                if (event.target === event.currentTarget) successRef.current?.close();
              }}
            >
              <button
                type="button"
                className="success-dialog-close"
                aria-label="Close success message"
                autoFocus
                onClick={() => successRef.current?.close()}
              >
                <X size={22} aria-hidden="true" />
              </button>
              {canPreviewSuccess && (
                <p className="delivery-note">Preview only: no message was sent.</p>
              )}
              <span className="success-check">
                <Check size={28} />
              </span>
              <h3 id="success-title">Message received.</h3>
              <p id="success-message">{successMessage}</p>
              <button
                type="button"
                className="button button--dark"
                onClick={() => successRef.current?.close()}
              >
                Done <Check size={19} aria-hidden="true" />
              </button>
            </dialog>
            <form
              onSubmit={submit}
              noValidate
              ref={formRef}
              aria-busy={status === "loading"}
            >
              <div className="form-field">
                <label htmlFor="full-name">
                  Full name <span>*</span>
                </label>
                <input
                  id="full-name"
                  name="name"
                  autoComplete="name"
                  maxLength={120}
                  value={fields.name}
                  onChange={(e) => change("name", e.target.value)}
                  required
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? "name-error" : undefined}
                  placeholder="Your full name"
                />
                {errors.name && (
                  <span className="field-error" id="name-error">
                    {errors.name}
                  </span>
                )}
              </div>
              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="email">
                    Email address <span>*</span>
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    value={fields.email}
                    onChange={(e) => change("email", e.target.value)}
                    required
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? "email-error" : undefined}
                    placeholder="you@example.com"
                  />
                  {errors.email && (
                    <span className="field-error" id="email-error">
                      {errors.email}
                    </span>
                  )}
                </div>
                <div className="form-field">
                  <label htmlFor="phone">
                    Phone number <span>*</span>
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={25}
                    value={fields.phone}
                    onChange={(e) => change("phone", e.target.value)}
                    required
                    aria-invalid={!!errors.phone}
                    aria-describedby={errors.phone ? "phone-error" : undefined}
                    placeholder="Your phone number"
                  />
                  {errors.phone && (
                    <span className="field-error" id="phone-error">
                      {errors.phone}
                    </span>
                  )}
                </div>
              </div>
              <div className="form-field">
                <label htmlFor="service">
                  What can we help you with? <span>*</span>
                </label>
                <select
                  id="service"
                  name="service"
                  value={fields.service}
                  onChange={(e) => change("service", e.target.value)}
                  required
                  aria-invalid={!!errors.service}
                  aria-describedby={errors.service ? "service-error" : undefined}
                >
                  <option value="">Select a service</option>
                  {inquiryOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {errors.service && (
                  <span className="field-error" id="service-error">
                    {errors.service}
                  </span>
                )}
              </div>
              <div className="form-field">
                <label htmlFor="message">
                  Message <span>*</span>
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={4}
                  maxLength={5000}
                  value={fields.message}
                  onChange={(e) => change("message", e.target.value)}
                  required
                  aria-invalid={!!errors.message}
                  aria-describedby={
                    errors.message ? "message-error" : "message-hint"
                  }
                  placeholder="Where would you like to go? Tell us about your dates, group size and plans."
                />
                <span className="field-hint" id="message-hint">
                  Please do not include payment or sensitive personal
                  information.
                </span>
                {errors.message && (
                  <span className="field-error" id="message-error">
                    {errors.message}
                  </span>
                )}
              </div>
              <div className="form-terms">
                <div className="form-terms-choice">
                  <input
                    id="terms-accepted"
                    name="termsAccepted"
                    type="checkbox"
                    value="yes"
                    required
                    checked={termsAccepted}
                    onChange={(event) => {
                      setTermsAccepted(event.target.checked);
                      setErrors((old) => ({ ...old, termsAccepted: undefined }));
                      if (status === "error") setStatus("idle");
                    }}
                    aria-invalid={!!errors.termsAccepted}
                    aria-labelledby="terms-agreement-text"
                    aria-describedby={errors.termsAccepted ? "privacy-consent-note terms-error" : "privacy-consent-note"}
                  />
                  <div>
                    <p id="terms-agreement-text">
                      I agree to the{" "}
                      <button type="button" className="terms-inline-link" onClick={() => setOpenPolicy("terms")}>Terms &amp; Conditions</button>
                      {" "}and acknowledge the{" "}
                      <button type="button" className="terms-inline-link" onClick={() => setOpenPolicy("privacy")}>Privacy Policy</button>.
                      {" "}<span className="required-marker" aria-hidden="true">*</span>
                    </p>
                    <p className="privacy-consent-note" id="privacy-consent-note">
                      I consent to my details being used to respond to my inquiry.
                    </p>
                  </div>
                </div>
                {errors.termsAccepted && <span className="field-error" id="terms-error">{errors.termsAccepted}</span>}
              </div>
              <div className="form-honeypot" hidden aria-hidden="true">
                <label htmlFor="company-website">Leave this field empty</label>
                <input
                  id="company-website"
                  name="_gotcha"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>
              {status === "error" && (
                <div className="form-error" role="alert">
                  <p>{errorMessage}</p>
                  <a href={draftUrl} target="_blank" rel="noopener noreferrer">
                    Open a Gmail draft <ArrowUpRight size={16} />
                  </a>
                </div>
              )}
              <button
                className="button button--dark submit-button"
                type="submit"
                disabled={status === "loading"}
              >
                <span>
                  {status === "loading" ? "Sending Message" : "Send Message"}
                </span>
                <span className="button-arrow">
                  {status === "loading" ? (
                    <LoaderCircle className="spinner" size={19} />
                  ) : (
                    <ArrowUpRight size={19} />
                  )}
                </span>
              </button>
              <p className="form-footnote">
                Your details will only be used to respond to your inquiry.
              </p>
            </form>
        </section>

      </div>
      <PolicyDialog policy={openPolicy} onClose={() => setOpenPolicy(null)} />
    </PageMotion>
  );
}

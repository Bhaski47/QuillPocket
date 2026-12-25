import Link from "next/link";
import type { Metadata } from "next";
import { FiArrowRight, FiArrowDown, FiFileText, FiSmartphone, FiTag } from "react-icons/fi";
import Logo from "@/components/Logo";
import { siteDescription, siteTitle, siteUrl } from "@/constants/site";
import { Preview, Schedule, Tasks } from "./_landing/Preview";
import FloatingSupportButton from "./_landing/FloatingSupportButton";
import s from "./_landing/landing.module.css";

export const metadata: Metadata = {
  title: { absolute: siteTitle },
  description: siteDescription,
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: "/",
    siteName: "QuillPocket",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: siteTitle, description: siteDescription },
};

const schema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "QuillPocket",
  url: siteUrl + "/",
  description: siteDescription,
  applicationCategory: "ProductivityApplication",
  operatingSystem: "Web",
};

function Signup() {
  return (
    <a className={s.primary} href="/auth?mode=signup">
      Get started <FiArrowRight aria-hidden />
    </a>
  );
}

function Links() {
  return (
    <>
      <a href="#features">Features</a>
      <a href="#how-it-works">How it works</a>
    </>
  );
}

const features = [
  [
    "Notes",
    "Capture ideas before they disappear.",
    "Write a quick thought or flesh out a plan with headings and lists.",
    <div key="note">
      <b className="flex items-center gap-2">
        <FiFileText /> Picnic ideas
      </b>
      <p>Pack fresh bread, peaches and a flask of tea. Find a quiet spot by the lake.</p>
    </div>,
  ],
  [
    "Tasks",
    "Know what needs to get done.",
    "Turn a plan into small steps. Check each one off as you go.",
    <Tasks key="tasks" />,
  ],
  [
    "Calendar",
    "See your schedule at a glance.",
    "Switch between day, week and month views to see where your tasks fit.",
    <Schedule key="schedule" />,
  ],
  [
    "Tags",
    "Keep everything organized.",
    "Group related notes with tags so you can pick up where you left off.",
    <div key="tags" className="flex flex-wrap justify-center gap-3">
      {["Travel", "Work", "Personal"].map((tag) => (
        <span className={s.tag} key={tag}>
          <FiTag />
          {tag}
        </span>
      ))}
    </div>,
  ],
  [
    "Install QuillPocket",
    "Take your workspace wherever you go.",
    "Add QuillPocket to your home screen from a supported browser. Open it with a tap.",
    <div key="mobile" className="flex items-center justify-center gap-4">
      <FiSmartphone size={32} />
      <Logo size={32} />
    </div>,
  ],
] as const;

export default function Home() {
  return (
    <div className={s.page}>
      {/* Existing installations may still launch the old root URL. */}
      <script dangerouslySetInnerHTML={{ __html: `
        if (navigator.standalone || matchMedia("(display-mode: standalone)").matches) {
          location.replace("/auth");
        }
      ` }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />
      <header className={s.bar}>
        <Link href="/" aria-label="QuillPocket home">
          <Logo size={34} />
        </Link>
        <nav aria-label="Main">
          <Links />
        </nav>
        <div>
          <a href="/auth">Log in</a>
          <Signup />
        </div>
      </header>
      <main>
        <div className={s.intro}>
          <div className={s.hero}>
            <h1>
              Clear your mind.
              <br />
              <span>Organize your day.</span>
            </h1>
            <p>Capture ideas, manage tasks, and plan your schedule in one simple workspace.</p>
            <div className={s.actions}>
              <Signup />
              <a href="#features">
                Explore features <FiArrowDown aria-hidden />
              </a>
            </div>
          </div>
          <Preview />
        </div>
        <section id="features" aria-label="Features" className={s.features}>
          {features.map(([name, title, text, example]) => (
            <div key={name}>
              <div>
                <b>{name}</b>
                <h2>{title}</h2>
                <p>{text}</p>
              </div>
              <div className={s.example}>{example}</div>
            </div>
          ))}
        </section>
        <section id="how-it-works" className={s.steps}>
          <h2>How it works</h2>
          <ol>
            {["Capture your thoughts.", "Organize your priorities.", "Plan your day."].map((step, i) => (
              <li key={step}>
                <span>0{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </section>
        <section className={s.cta}>
          <h2>Make room for what matters.</h2>
          <p>Start organizing your day with QuillPocket.</p>
          <Signup />
        </section>
      </main>
      <footer className={s.bar}>
        <Logo size={28} />
        <nav aria-label="Footer">
          <Links />
        </nav>
        <small>© {new Date().getFullYear()} QuillPocket</small>
      </footer>
      <FloatingSupportButton />
    </div>
  );
}

import { FaGithub } from "react-icons/fa6";
import { LuArrowUpRight } from "react-icons/lu";
import { GITHUB_REPO_URL } from "@/constants/github";
import s from "./landing.module.css";

// Circumference for r=18 is ~113.1. Decorative ~67% bright mint arc over a
// deep emerald full track, inspired by the attached pill reference image.
const RING_RADIUS = 18;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const RING_ARC = RING_CIRCUMFERENCE * 0.66;

export default function FloatingSupportButton() {
  return (
    <a
      href={GITHUB_REPO_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Support QuillPocket on GitHub (opens in a new tab)"
      className={s.supportPill}
    >
      <span className={s.supportRing} aria-hidden="true">
        <svg viewBox="0 0 44 44" className={s.supportRingSvg}>
          <circle
            cx="22"
            cy="22"
            r={RING_RADIUS}
            fill="none"
            stroke="#087C59"
            strokeWidth="3.5"
          />
          <circle
            cx="22"
            cy="22"
            r={RING_RADIUS}
            fill="none"
            stroke="#00E7A0"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={`${RING_ARC} ${RING_CIRCUMFERENCE}`}
            transform="rotate(-90 22 22)"
            className={s.supportRingArc}
          />
        </svg>
        <FaGithub className={s.supportGithubIcon} />
      </span>
      <span className={s.supportCopy}>
        <span className={s.supportTitle}>Support</span>
        <span className={s.supportSub}>
          Connect on GitHub
          <LuArrowUpRight className={s.supportArrow} aria-hidden="true" />
        </span>
      </span>
    </a>
  );
}

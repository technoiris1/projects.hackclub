import Image from "next/image";
import stamp from "@/public/stamp.png";
import { FOOTER_TEXT, INSTAGRAM_URL, SITE_NAME } from "@/lib/site";

const LINKS = [
  { label: "Hack Club", href: "https://hackclub.com/" },
  { label: "Slack", href: "https://hackclub.com/slack/" },
  { label: "Instagram", href: INSTAGRAM_URL },
  { label: "Privacy", href: "https://hackclub.com/privacy-and-terms" },
];

// The footer is the back of a postcard: the message on the left, the stamp, a postmark
// and the links written as address lines on the right.
export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="postcard">
          <div className="postcard-message">
            <p className="footer-mark">
              projects<span>.hackclub</span>
            </p>
            <p>{FOOTER_TEXT}</p>
            <p>Hack Club is a 501(c)(3) nonprofit and a network of 100k+ technical high schoolers who learn by building.</p>
          </div>
          <div className="postcard-address">
            <div className="postage" aria-hidden="true">
              <svg className="postmark" viewBox="0 0 250 120" width="250" height="120" fill="none" stroke="currentColor" strokeWidth="1.6">
                <circle cx="60" cy="60" r="54" />
                <circle cx="60" cy="60" r="33" />
                <path id="postmark-ring" d="M60 60m-40 0a40 40 0 1 1 80 0a40 40 0 1 1-80 0" stroke="none" />
                <text className="postmark-ring" stroke="none" fill="currentColor">
                  <textPath href="#postmark-ring" textLength="246" lengthAdjust="spacing">
                    TEENAGERS MAKING COOL STUFF · {SITE_NAME.toUpperCase()} ·
                  </textPath>
                </text>
                <text className="postmark-year" x="60" y="66" textAnchor="middle" stroke="none" fill="currentColor">
                  {new Date().getFullYear()}
                </text>
                <path d="M120 33q16-10 32 0t32 0t32 0t32 0M120 51q16-10 32 0t32 0t32 0t32 0M120 69q16-10 32 0t32 0t32 0t32 0M120 87q16-10 32 0t32 0t32 0t32 0" strokeLinecap="round" />
              </svg>
              <Image className="postage-stamp" src={stamp} alt="" width={104} height={104} sizes="104px" />
            </div>
            <ul className="address">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a href={l.href} rel="noopener">
                    <span>{l.label}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p>
            Made with <span className="heart">♥</span> by teenagers, for teenagers at Hack Club
          </p>
          <a href="#top">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}

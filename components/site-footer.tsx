import Image from "next/image";
import stamp from "@/public/stamp.png";
import { FOOTER_TEXT, INSTAGRAM_URL } from "@/lib/site";

const LINKS = [
  { label: "Hack Club", href: "https://hackclub.com/" },
  { label: "Slack", href: "https://hackclub.com/slack/" },
  { label: "Instagram", href: INSTAGRAM_URL },
  { label: "YouTube", href: "https://www.youtube.com/@HackClubHQ" },
  { label: "Privacy", href: "https://hackclub.com/privacy-and-terms" },
];

// The footer is the back of a postcard: the logo and message on the left,
// the links written as address lines on the right.
export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="postcard">
          <div className="postcard-message">
            <p className="footer-mark">
              <Image src={stamp} alt="" width={64} height={64} sizes="64px" />
              <span>
                projects<em>.hackclub</em>
              </span>
            </p>
            <p>{FOOTER_TEXT}</p>
            <p>Hack Club is a 501(c)(3) nonprofit and a network of 100k+ technical high schoolers who learn by building.</p>
          </div>
          <div className="postcard-address">
            <ul className="address">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a href={l.href} target="_blank" rel="noopener">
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

/* eslint-disable @next/next/no-img-element -- the kit's place layout sizes plain <img> frames itself */
/*
  type: place (a pickleball club people come to)
  deal: hero place (never dealt), nav nav-split (no panel: short page), close close-photo on colour-band,
        footer footer-visit, rhythm colour-band, buttons solid, mark dots, offer pair (short page: groups + one
        photograph), place wall (not used: short page), type moment address (not used: short page), rooms row (not used)
  moments: picture-develops on the section's photograph (#visit), the page's one moment
  palette: the club's own colours through start.mjs brand (white, court ink #14202B, court blue #2B6A9B)
  photographs: 5 usable frames (legacy uploads, Unsplash) -> the short page, 3 screens
*/
import Link from "next/link";

const BOOK = "/venues";

function Arrow() {
  return (
    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path className="m-arrow__stem" d="M1 6h8" />
      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
    </svg>
  );
}

function Hours() {
  return (
    <dl className="hours" data-tz="Asia/Manila" data-assumed="">
      <dt data-days="mon-sun">Every day</dt>
      <dd>6:00 to 22:00</dd>
    </dl>
  );
}

export default function Home() {
  return (
    <>
      <header className="nav nav--split">
        <div className="wrap nav__bar">
          <a className="skip-link" href="#top">
            Skip to content
          </a>
          <a className="nav__logo" href="#top">
            <span className="mark" data-mark="dots" aria-hidden="true"></span>Kusina Pickle Club
          </a>
          <nav className="nav__links" aria-label="Main">
            <div className="nav__item">
              <a className="nav__link" href="#court-rental">
                Courts
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#open-play">
                Open Play
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#visit">
                Hours
              </a>
            </div>
          </nav>
          <div className="nav__actions">
            <Link className="nav__link" href="/login">
              Log in
            </Link>
            <Link className="btn btn--primary" href={BOOK}>
              Book a court
            </Link>
          </div>
          <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero hero--place" data-enter="" aria-labelledby="hero-h">
          {/* stand-in: a ball on the court lines (Unsplash, legacy upload); replace with the club’s own courts */}
          <img
            className="hero__bg"
            data-phone-fill=""
            src="/img/ball-on-line.jpg"
            srcSet="/img/ball-on-line-800.jpg 800w, /img/ball-on-line.jpg 1600w"
            sizes="(max-width: 639px) 170vw, 100vw"
            alt="A yellow pickleball resting where two white lines meet on a blue hard court"
            style={{ ["--ly-pos" as string]: "50% 50%" }}
            fetchPriority="high"
            data-source="client"
            data-subject="court lines"
          />
          <div className="wrap">
            <div className="hero-text">
              <div className="hero__text">
                <h1 id="hero-h">Pickleball courts in Metro Manila</h1>
                <p className="hero__lead">
                  Four courts for rent, open every day <span data-assumed="">6:00 to 22:00</span>, from{" "}
                  <span data-assumed="">₱400</span> an hour.
                </p>
                <div className="btn-row">
                  <Link className="btn btn--primary" href={BOOK}>
                    Book a court
                    <Arrow />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="visit" data-place="visit" style={{ ["--h" as string]: 1, ["--hm" as string]: 2 }} aria-labelledby="visit-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="visit-h">
                Court rental, Open Play and hours. <span className="muted">Kusina is the kitchen, the zone by the net.</span>
              </h2>
            </div>
            <div className="grid grid--top">
              <div className="span-3" id="court-rental">
                <p className="t-label">Court rental, per hour</p>
                <ul className="rows">
                  <li>
                    <span className="rows__name">Hard court, 1 and 2</span>
                    <span className="rows__value" data-assumed="">₱400</span>
                  </li>
                  <li>
                    <span className="rows__name">Cushioned, 3 and 4</span>
                    <span className="rows__value" data-assumed="">₱500</span>
                  </li>
                </ul>
              </div>
              <div className="span-3" id="open-play">
                <p className="t-label">Open Play, per player</p>
                <ul className="rows">
                  <li>
                    <span className="rows__name">Weeknights, 18:00</span>
                    <span className="rows__value" data-assumed="">₱150</span>
                  </li>
                  <li>
                    <span className="rows__name">Weekends, 8:00</span>
                    <span className="rows__value" data-assumed="">₱200</span>
                  </li>
                </ul>
              </div>
              <figure
                className="pl-photo develop span-6"
                style={{ ["--pl-r" as string]: 1.5 }}
                data-moment="picture-develops"
              >
                {/* stand-in: a player at the kitchen line (Unsplash, legacy upload) */}
                <img
                  src="/img/player-at-kitchen.jpg"
                  srcSet="/img/player-at-kitchen-800.jpg 800w, /img/player-at-kitchen.jpg 1600w"
                  sizes="(min-width: 1024px) 50vw, (max-width: 639px) 190vw, 100vw"
                  alt="A player in a cap returns a low ball at the kitchen line on an outdoor court"
                  width={1600}
                  height={1067}
                  loading="lazy"
                  data-source="client"
                  data-subject="open play"
                />
              </figure>
            </div>
            <div className="visit visit--cols">
              <div className="visit__cols">
                <div className="visit__col">
                  <p className="t-label">Where</p>
                  <address className="visit__address">Metro Manila</address>
                </div>
                <div className="visit__col">
                  <p className="t-label">Opening hours</p>
                  <Hours />
                </div>
                <div className="visit__col">
                  <p className="t-label">Booking</p>
                  <p>Pick a court and an hour online. The club confirms it and your receipt appears in your account.</p>
                  <p>
                    <Link className="link" href="/open-play">
                      See Open Play dates
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer closing footer--visit ground-brand" id="contact" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--photo">
            <div className="section-head--split">
              <div>
                <h2 id="close-h">Courts from ₱400 an hour</h2>
                <p className="t-lead">
                  Open every day <span data-assumed="">6:00 to 22:00</span>. Sign up once, then book in a minute.
                </p>
              </div>
              <Link className="btn btn--primary" href={BOOK}>
                Book a court
                <Arrow />
              </Link>
            </div>
            <div className="close__media">
              {/* stand-in: paddles and balls at the net (Unsplash, legacy upload) */}
              <img
                src="/img/paddles-at-net.jpg"
                srcSet="/img/paddles-at-net-800.jpg 800w, /img/paddles-at-net.jpg 1600w"
                sizes="(min-width: 1024px) 90vw, (max-width: 639px) 190vw, 100vw"
                alt="Two blue paddles and three yellow balls resting against a net on a clay court"
                loading="lazy"
                style={{ ["--pos" as string]: "50% 55%" }}
                data-source="client"
                data-subject="paddles"
              />
            </div>
          </div>
          <div className="closing__links">
            <div className="grid">
              <div className="span-6 stack-4">
                <address className="footer__address">Metro Manila</address>
              </div>
              <div className="span-6 start-7 stack-4">
                <h3>Opening hours</h3>
                <Hours />
              </div>
            </div>
            <nav className="footer__nav" aria-label="Footer">
              <a href="#court-rental">Courts</a>
              <Link href="/open-play">Open Play</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/signup">Sign up</Link>
            </nav>
            <div className="footer__legal">
              <span>© 2026 Kusina Pickle Club</span>
              <span className="credits">Photographs via Unsplash</span>
            </div>
          </div>
        </div>
      </footer>

      <nav className="actionbar" aria-label="Quick actions">
        <Link className="btn btn--primary" href={BOOK}>
          Book a court
        </Link>
      </nav>
    </>
  );
}

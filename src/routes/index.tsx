import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  MapPin,
  ShieldCheck,
  Box,
  MoveUpRight,
  Check,
  Warehouse,
  Truck,
} from "lucide-react";
import { meta } from "@/lib/sparebay";
export const Route = createFileRoute("/")({
  head: () => meta("Local space. Last-mile advantage."),
  component: Index,
});
function Index() {
  return (
    <>
      <main>
        <section className="hero page">
          <div className="hero-copy">
            <div className="pill">
              <span className="dot" /> LOCAL STORAGE. BIG POSSIBILITIES.
            </div>
            <h1>
              Spare space.
              <br />A <em>head start.</em>
            </h1>
            <p className="hero-tagline">Spare space for faster deliveries.</p>
            <p className="hero-description">
              Your next delivery is closer than you think. Find flexible storage in neighbourhood
              shops, right where your customers are.
            </p>
            <div className="hero-actions">
              <Link className="btn coral" to="/search">
                Find storage space <ArrowRight size={18} />
              </Link>
              <Link className="text-link" to="/auth">
                List your spare space <MoveUpRight size={16} />
              </Link>
            </div>
            <div className="hero-checks">
              <span>
                <Check size={15} /> Flexible durations
              </span>
              <span>
                <Check size={15} /> No long-term leases
              </span>
            </div>
          </div>
          <div
            className="bay-illustration"
            aria-label="Illustration of a neighbourhood storage bay"
          >
            <div className="illustration-label">
              <span className="dot" /> A little space goes a long way
            </div>
            <div className="shop">
              <div className="shop-roof">
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
              <div className="shop-sign">YOUR NEIGHBOURHOOD. YOUR ADVANTAGE.</div>
              <div className="shop-inside">
                <div className="shelf">
                  <div className="crate c1">↑↑</div>
                  <div className="crate c2">▥</div>
                  <div className="crate c3">↑↑</div>
                </div>
                <div className="shelf">
                  <div className="crate c4">▥</div>
                  <div className="empty-slot">
                    +<small>YOUR SPACE</small>
                  </div>
                </div>
              </div>
              <div className="shop-base" />
            </div>
            <div className="floating-note">
              <span className="note-icon">
                <MapPin size={20} />
              </span>
              <div>
                <b>Closer to your customers</b>
                <small>Less distance. Faster deliveries.</small>
              </div>
            </div>
            <div className="available-note">
              <span className="dot" /> Space available
            </div>
            <span className="illustration-caption">Small shops. A smarter supply chain.</span>
          </div>
        </section>
        <section className="trust-strip">
          <span>
            NEIGHBOURHOOD SPACES.
            <br />
            <b>City-wide possibilities.</b>
          </span>
          <div>
            <Warehouse />
            <b>Local, verified spaces</b>
          </div>
          <div>
            <Box />
            <b>Pay for what you need</b>
          </div>
          <div>
            <Truck />
            <b>Built for last-mile delivery</b>
          </div>
        </section>
        <section className="page how">
          <div className="section-heading">
            <div>
              <p className="eyebrow">LESS DISTANCE. MORE MOMENTUM.</p>
              <h2>Your next stop, simplified.</h2>
            </div>
            <p className="muted">
              From finding a bay to moving your goods.
              <br />
              Three steps. No complicated commitments.
            </p>
          </div>
          <div className="steps">
            {[
              {
                icon: MapPin,
                title: "Find your neighbourhood",
                text: "Explore local storage spaces in Bengaluru. Filter by location, dates, budget and the units you need.",
              },
              {
                icon: Box,
                title: "Book just enough space",
                text: "Choose your space and send a request. Your shop owner confirms availability before you move in.",
              },
              {
                icon: Truck,
                title: "Deliver from closer",
                text: "Store your goods around the corner from your customers. Make the last mile a little shorter.",
              },
            ].map((s, i) => (
              <div className="step" key={s.title}>
                <div className="row">
                  <s.icon size={28} strokeWidth={1.4} />
                  <span className="step-number">0{i + 1}</span>
                </div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="page">
          <div className="owner-banner">
            <div>
              <p className="eyebrow">FOR NEIGHBOURHOOD SHOP OWNERS</p>
              <h2>
                Your spare corner.
                <br />
                Your next opportunity.
              </h2>
              <p>
                Turn unused space into a new income stream.
                <br />
                You stay in control of your space and bookings.
              </p>
              <Link className="btn light" to="/auth">
                Become a space partner <ArrowRight size={17} />
              </Link>
            </div>
            <div className="partner-symbol">
              <Warehouse size={120} strokeWidth={0.8} />
              <span>
                <ShieldCheck size={21} /> Your shop. Your terms.
              </span>
            </div>
          </div>
        </section>
        <section className="page demo-note">
          <ShieldCheck size={20} />
          <p>
            <b>A little heads-up:</b> SpareBay is a demo. Explore sample Bengaluru spaces and try
            booking — no real payments.
          </p>
        </section>
      </main>
      <footer className="footer page">
        <span>© SpareBay · Spare space for faster deliveries.</span>
        <span>Made for a more connected neighbourhood.</span>
      </footer>
    </>
  );
}

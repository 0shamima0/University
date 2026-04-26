import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import Header from "./Header";
import Footer from "./Footer";
const images = [
  "/images/1.jpg",
  "/images/2.png",
  "/images/3.png",
];

function useCountUp(target, duration = 2000, start = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start) return;
    let startTime = null;
    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      setCount(Math.floor(progress * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration, start]);
  return count;
}

export default function Home() {
  const [index, setIndex] = useState(0);
  const [statsVisible, setStatsVisible] = useState(false);
  const statsRef = useRef(null);

  const students = useCountUp(4500, 2000, statsVisible);
  const faculty = useCountUp(120, 2000, statsVisible);
  const years = useCountUp(25, 2000, statsVisible);
  const programs = useCountUp(12, 2000, statsVisible);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % images.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setStatsVisible(true); },
      { threshold: 0.3 }
    );
    if (statsRef.current) observer.observe(statsRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", background: "#f8f6f1", color: "#1a1a2e" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;0,700;1,400&family=Outfit:wght@300;400;500;600&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --navy: #0a1628;
          --gold: #c9a84c;
          --gold-light: #e8c96d;
          --cream: #f8f6f1;
          --white: #ffffff;
          --text-dark: #1a1a2e;
          --text-muted: #6b6b7b;
        }

        html { scroll-behavior: smooth; }

        .btn-gold {
          display: inline-block;
          background: var(--gold);
          color: var(--navy);
          font-family: 'Outfit', sans-serif;
          font-weight: 600;
          font-size: 0.8rem;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          padding: 14px 32px;
          border: 2px solid var(--gold);
          cursor: pointer;
          text-decoration: none;
          transition: all 0.3s ease;
        }
        .btn-gold:hover { background: transparent; color: var(--gold); }

        .btn-outline {
          display: inline-block;
          background: transparent;
          color: var(--white);
          font-family: 'Outfit', sans-serif;
          font-weight: 500;
          font-size: 0.8rem;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          padding: 12px 30px;
          border: 2px solid rgba(255,255,255,0.6);
          cursor: pointer;
          text-decoration: none;
          transition: all 0.3s ease;
        }
        .btn-outline:hover { background: rgba(255,255,255,0.15); border-color: var(--white); }

        .section-label {
          font-family: 'Outfit', sans-serif;
          font-size: 0.72rem;
          font-weight: 600;
          letter-spacing: 0.25em;
          text-transform: uppercase;
          color: var(--gold);
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 14px;
        }
        .section-label::before {
          content: '';
          display: block;
          width: 32px;
          height: 2px;
          background: var(--gold);
        }

        .card-hover { transition: transform 0.4s ease, box-shadow 0.4s ease; }
        .card-hover:hover { transform: translateY(-6px); box-shadow: 0 20px 50px rgba(10,22,40,0.15) !important; }

        .stat-card {
          text-align: center;
          padding: 36px 24px;
          border: 1px solid rgba(201,168,76,0.25);
          background: rgba(255,255,255,0.06);
          backdrop-filter: blur(8px);
          transition: all 0.3s;
        }
        .stat-card:hover { background: rgba(255,255,255,0.12); border-color: var(--gold); }

        .divider-gold {
          width: 60px;
          height: 3px;
          background: linear-gradient(90deg, var(--gold), var(--gold-light));
          margin: 18px 0 28px;
        }

        .leader-card { background: #fff; border: 1px solid #ebe8e0; transition: all 0.4s ease; overflow: hidden; }
        .leader-card:hover { transform: translateY(-8px); box-shadow: 0 24px 60px rgba(10,22,40,0.12); }
        .leader-card-top { background: var(--navy); padding: 32px; display: flex; flex-direction: column; align-items: center; }

        .dot-nav span {
          display: inline-block;
          width: 8px; height: 8px;
          border-radius: 50%;
          background: rgba(255,255,255,0.4);
          margin: 0 4px;
          cursor: pointer;
          transition: all 0.3s;
        }
        .dot-nav span.active { background: var(--gold); transform: scale(1.3); }

        /* â”€â”€ Hamburger: hidden on desktop (â‰¥1024px), visible below â”€â”€ */
        .hamburger-btn {
          background: none;
          border: none;
          cursor: pointer;
          display: none;           /* hidden by default */
          flex-direction: column;
          gap: 5px;
          padding: 4px;
        }

        /* â”€â”€ Apply Now in header: visible on desktop, hidden below â”€â”€ */
        .header-apply {
          display: inline-block;   /* visible on desktop */
        }

        /* â”€â”€ Desktop nav links (desktop only) â”€â”€ */
        .desktop-nav {
          display: flex;
          gap: 32px;
          align-items: center;
        }
        .desktop-nav a {
          font-family: 'Outfit', sans-serif;
          font-weight: 500;
          font-size: 0.82rem;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--navy);
          text-decoration: none;
          position: relative;
          padding-bottom: 4px;
          transition: color 0.3s;
        }
        .desktop-nav a::after {
          content: '';
          position: absolute;
          bottom: 0; left: 0;
          width: 0; height: 2px;
          background: var(--gold);
          transition: width 0.3s ease;
        }
        .desktop-nav a:hover { color: var(--gold); }
        .desktop-nav a:hover::after { width: 100%; }

        /* Tablet & Mobile (< 1024px): show hamburger, hide desktop-nav & header-apply */
        @media (max-width: 1023px) {
          .hamburger-btn { display: flex !important; }
          .header-apply  { display: none   !important; }
          .desktop-nav   { display: none   !important; }
        }

        /* â”€â”€ Grid responsive â”€â”€ */
        /* Default (mobile first): single column */
        .about-grid    { grid-template-columns: 1fr; gap: 48px; }
        .programs-grid { grid-template-columns: 1fr; }
        .leaders-grid  { grid-template-columns: 1fr; }
        .contact-cards { grid-template-columns: 1fr; }
        .cta-grid      { grid-template-columns: 1fr; }
        .stat-grid     { grid-template-columns: 1fr 1fr; }

        /* Tablet (768-1023) */
        @media (min-width: 768px) {
          .programs-grid { grid-template-columns: repeat(2, 1fr); }
          .leaders-grid  { grid-template-columns: 1fr 1fr; }
          .contact-cards { grid-template-columns: 1fr 1fr; }
          .stat-grid     { grid-template-columns: repeat(4, 1fr); }
          .hero-title    { font-size: 3rem !important; }
        }

        /* Desktop (â‰¥1024) */
        @media (min-width: 1024px) {
          .about-grid    { grid-template-columns: 1fr 1fr; gap: 80px; }
          .programs-grid { grid-template-columns: repeat(3, 1fr); }
          .leaders-grid  { grid-template-columns: 1fr 1fr; }
          .contact-cards { grid-template-columns: 1fr 1fr 1fr; }
          .cta-grid      { grid-template-columns: 1fr 1fr; }
          .stat-grid     { grid-template-columns: repeat(4, 1fr); }
          .hero-title    { font-size: 3.8rem !important; }
        }

        /* Small mobile */
        @media (max-width: 480px) {
          .hero-title    { font-size: 1.9rem !important; }
          .hero-subtitle { font-size: 0.9rem !important; }
          .hero-btns     { flex-direction: column; align-items: center; gap: 12px; }
          .btn-outline   { margin-top: 0 !important; }
          .section-pad   { padding: 60px 0 !important; }
          .scroll-hint   { display: none !important; }
        }
      `}</style>

      {/* ══════════════ HEADER ══════════════ */}
      <Header activePage="home" />

      {/* ══════════════ HERO ══════════════ */}
      <section style={{ position: "relative", height: "90vh", overflow: "hidden" }}>
        {images.map((img, i) => (
          <motion.img
            key={i} src={img}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: i === index ? 1 : 0, scale: i === index ? 1 : 1.05 }}
            transition={{ duration: 1.2 }}
          />
        ))}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, rgba(10,22,40,0.85) 0%, rgba(10,22,40,0.55) 60%, rgba(10,22,40,0.75) 100%)" }} />

        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <motion.div
            initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.3 }}
            style={{ textAlign: "center", padding: "0 24px", maxWidth: 800 }}
          >
            <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.3em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
              <span style={{ width: 28, height: 1, background: "var(--gold)", display: "block" }}></span>
              Chittagong Institute of Engineering & Technology
              <span style={{ width: 28, height: 1, background: "var(--gold)", display: "block" }}></span>
            </div>
            <h1 className="hero-title" style={{ fontWeight: 700, color: "#fff", lineHeight: 1.15, marginBottom: 20, fontStyle: "italic" }}>
              Shaping <span style={{ color: "var(--gold-light)" }}>Leaders</span> of<br />Tomorrow
            </h1>
            <p className="hero-subtitle" style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 300, fontSize: "1.05rem", color: "rgba(255,255,255,0.75)", lineHeight: 1.7, maxWidth: 520, margin: "0 auto 40px" }}>
              A premier institution dedicated to excellence in engineering education, research, and innovation since 2000.
            </p>
            <div className="hero-btns" style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 12 }}>
              <a href="#" className="btn-gold">Explore Programs</a>
              <a href="#" className="btn-outline">Learn More</a>
            </div>
          </motion.div>
        </div>

        <div className="dot-nav" style={{ position: "absolute", bottom: 28, left: "50%", transform: "translateX(-50%)" }}>
          {images.map((_, i) => (
            <span key={i} className={i === index ? "active" : ""} onClick={() => setIndex(i)} />
          ))}
        </div>

        <motion.div
          className="scroll-hint"
          animate={{ y: [0, 10, 0] }} transition={{ repeat: Infinity, duration: 2 }}
          style={{ position: "absolute", bottom: 36, right: 48, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, color: "rgba(255,255,255,0.5)" }}
        >
          <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: "0.6rem", letterSpacing: "0.2em", textTransform: "uppercase" }}>Scroll</span>
          <svg width="16" height="24" viewBox="0 0 16 24" fill="none"><rect x="0.5" y="0.5" width="15" height="23" rx="7.5" stroke="currentColor"/><circle cx="8" cy="7" r="2" fill="currentColor"/></svg>
        </motion.div>
      </section>

      {/* ══════════════ STATS ══════════════ */}
      <section ref={statsRef} style={{ background: "var(--navy)", padding: "64px 0" }}>
        <div className="stat-grid" style={{ maxWidth: 1100, margin: "0 auto", padding: "0 28px", display: "grid", gap: 1 }}>
          {[
            { value: students, suffix: "+", label: "Students Enrolled" },
            { value: faculty,  suffix: "+", label: "Expert Faculty" },
            { value: years,    suffix: " yrs", label: "Of Excellence" },
            { value: programs, suffix: "",   label: "Academic Programs" },
          ].map((stat, i) => (
            <motion.div key={i} className="stat-card"
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.1 }}
            >
              <div style={{ fontSize: "2.8rem", fontWeight: 700, color: "var(--gold)", lineHeight: 1, marginBottom: 8 }}>
                {stat.value}{stat.suffix}
              </div>
              <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "0.72rem", fontWeight: 400, letterSpacing: "0.1em", textTransform: "uppercase", color: "rgba(255,255,255,0.6)" }}>
                {stat.label}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ══════════════ ABOUT ══════════════ */}
      <section className="section-pad" style={{ padding: "100px 0", background: "var(--cream)" }}>
        <div className="about-grid" style={{ maxWidth: 1100, margin: "0 auto", padding: "0 28px", display: "grid", alignItems: "center" }}>

          <motion.div initial={{ opacity: 0, x: -40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }} style={{ position: "relative" }}>
            <div style={{ position: "absolute", top: -16, left: -16, width: "100%", height: "100%", border: "2px solid var(--gold)", zIndex: 0, opacity: 0.35 }} />
            <img src="/images/4.jpg" alt="Campus" style={{ width: "100%", height: 360, objectFit: "cover", position: "relative", zIndex: 1, display: "block" }} />
            <div style={{ position: "absolute", bottom: -18, right: -18, background: "var(--navy)", color: "var(--gold)", padding: "18px 24px", zIndex: 2 }}>
              <div style={{ fontSize: "1.8rem", fontWeight: 700, lineHeight: 1 }}>2000</div>
              <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "0.68rem", letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.8 }}>Founded</div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
            <div className="section-label">Our Heritage</div>
            <h2 style={{ fontSize: "2.4rem", fontWeight: 700, lineHeight: 1.2, color: "var(--navy)", marginBottom: 8, fontStyle: "italic" }}>
              A Legacy of Academic Excellence
            </h2>
            <div className="divider-gold" />
            <p style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 300, fontSize: "1rem", lineHeight: 1.85, color: "var(--text-muted)", marginBottom: 24 }}>
              The Chittagong Institute of Engineering and Technology is nestled in Hathazari, 22 km north of Chattogram city. Since our establishment in 2000, we have been a cornerstone of engineering education and research in Bangladesh.
            </p>
            <p style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 300, fontSize: "1rem", lineHeight: 1.85, color: "var(--text-muted)", marginBottom: 36 }}>
              Our commitment to holistic development, innovation, and academic rigor has produced thousands of graduates who lead industries across the nation and beyond.
            </p>
            <a href="#" className="btn-gold">Our Story</a>
          </motion.div>
        </div>
      </section>

      {/* ══════════════ PROGRAMS ══════════════ */}
      <section className="section-pad" style={{ padding: "100px 0", background: "#fff" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 28px" }}>
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <div className="section-label" style={{ justifyContent: "center" }}>Academics</div>
            <h2 style={{ fontSize: "2.2rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic" }}>Programs We Offer</h2>
            <div className="divider-gold" style={{ margin: "18px auto 0" }} />
          </div>
          <div className="programs-grid" style={{ display: "grid", gap: 24 }}>
            {[
              { icon: "⚙️", title: "Mechanical Engineering",  desc: "Design, analysis, and manufacturing of mechanical systems." },
              { icon: "💡", title: "Electrical Engineering",  desc: "Power systems, electronics, and telecommunications." },
              { icon: "🏗️", title: "Civil Engineering",       desc: "Structural design, construction, and infrastructure." },
              { icon: "💻", title: "Computer Science",        desc: "Software development, AI, and data systems." },
              { icon: "🔬", title: "Chemical Engineering",    desc: "Process design, materials, and industrial chemistry." },
              { icon: "🥻", title: "Textile Engineering.",      desc: "Sustainable solutions for a cleaner future." },
            ].map((prog, i) => (
              <motion.div key={i} className="card-hover"
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.07 }}
                style={{ border: "1px solid #ebe8e0", padding: "28px 24px", background: "var(--cream)", cursor: "pointer" }}
              >
                <div style={{ fontSize: "1.8rem", marginBottom: 12 }}>{prog.icon}</div>
                <h4 style={{ fontWeight: 700, fontSize: "1rem", color: "var(--navy)", marginBottom: 8 }}>{prog.title}</h4>
                <p style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 300, fontSize: "0.88rem", color: "var(--text-muted)", lineHeight: 1.7 }}>{prog.desc}</p>
                <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 6, color: "var(--gold)", fontFamily: "'Outfit', sans-serif", fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                  Learn more <span>→</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════ LEADERSHIP ══════════════ */}
      <section className="section-pad" style={{ padding: "100px 0", background: "var(--cream)" }}>
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "0 28px" }}>
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <div className="section-label" style={{ justifyContent: "center" }}>Leadership</div>
            <h2 style={{ fontSize: "2.2rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic" }}>Our Distinguished Leaders</h2>
            <div className="divider-gold" style={{ margin: "18px auto 0" }} />
          </div>
          <div className="leaders-grid" style={{ display: "grid", gap: 36 }}>
            {[
              { name: "KM Musa",     title: "Chairman", quote: "Dedicated to building the next generation of engineers." },
              { name: "Hridoy Islam", title: "Principal", quote: "Excellence through discipline, creativity, and hard work." },
            ].map((person, i) => (
              <motion.div key={i} className="leader-card"
                initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.15 }}
              >
                <div className="leader-card-top">
                  <div style={{ width: 92, height: 92, borderRadius: "50%", overflow: "hidden", border: "3px solid var(--gold)", marginBottom: 18 }}>
                    <img src="/images/5.jpg" alt={person.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                  <h4 style={{ fontSize: "1.2rem", fontWeight: 700, color: "#fff", marginBottom: 4 }}>{person.name}</h4>
                  <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "0.72rem", fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)" }}>{person.title}</div>
                </div>
                <div style={{ padding: "24px 24px 20px" }}>
                  <p style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 300, fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: 1.75, fontStyle: "italic", marginBottom: 18, borderLeft: "3px solid var(--gold)", paddingLeft: 14 }}>
                    "{person.quote}"
                  </p>
                  <a href="#" style={{ fontFamily: "'Outfit', sans-serif", fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--navy)", textDecoration: "none", display: "flex", alignItems: "center", gap: 8 }}>
                    View Profile <span style={{ color: "var(--gold)" }}>→</span>
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════ CONTACT ══════════════ */}
      <section className="section-pad" style={{ padding: "100px 0", background: "var(--navy)" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 28px" }}>
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <div className="section-label" style={{ justifyContent: "center", color: "var(--gold)" }}>Get In Touch</div>
            <h2 style={{ fontSize: "2.2rem", fontWeight: 700, color: "#fff", fontStyle: "italic" }}>We'd Love to Hear From You</h2>
            <div className="divider-gold" style={{ margin: "18px auto 0" }} />
          </div>

          <div className="contact-cards" style={{ display: "grid", gap: 24 }}>
            {[
              { icon: "✉", label: "Email",        value: "info@ciet.edu.bd" },
              { icon: "☎", label: "Phone",        value: "+880 123 456 789" },
              { icon: "⌚", label: "Office Hours", value: "Sun–Thu: 9AM–5PM" },
            ].map((item, i) => (
              <motion.div key={i} className="card-hover"
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                style={{ border: "1px solid rgba(201,168,76,0.25)", padding: "36px 28px", textAlign: "center", background: "rgba(255,255,255,0.04)", transition: "all 0.3s" }}
              >
                <div style={{ fontSize: "1.7rem", marginBottom: 14, color: "var(--gold)" }}>{item.icon}</div>
                <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 10 }}>{item.label}</div>
                <div style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 300, fontSize: "0.92rem", color: "rgba(255,255,255,0.75)" }}>{item.value}</div>
              </motion.div>
            ))}
          </div>

          <motion.div
            className="cta-grid"
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            style={{ marginTop: 56, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(201,168,76,0.2)", padding: "48px", display: "grid", gap: 28, alignItems: "center" }}
          >
            <div>
              <h3 style={{ fontSize: "1.7rem", fontWeight: 700, color: "#fff", marginBottom: 12, fontStyle: "italic" }}>Start Your Journey Today</h3>
              <p style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 300, fontSize: "0.92rem", color: "rgba(255,255,255,0.6)", lineHeight: 1.7 }}>
                Admissions are open. Join a community of driven learners and innovators at CIET.
              </p>
            </div>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              <a href="/apply" className="btn-gold">Apply Now</a>
              <a href="#" style={{ display: "inline-block", fontFamily: "'Outfit', sans-serif", fontWeight: 500, fontSize: "0.8rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "rgba(255,255,255,0.7)", textDecoration: "none", padding: "14px 0", borderBottom: "2px solid rgba(201,168,76,0.4)", transition: "all 0.3s" }}>
                Download Prospectus
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ══════════════ FOOTER ══════════════ */}
      <Footer />

    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import DarkSpaceBg from "./DarkSpaceBg.jsx";
import CustomCursor from "./CustomCursor.jsx";
import MusicPlayer from "./MusicPlayer.jsx";
import CertificateMedia, { getDocsId, isPdfUrl } from "./CertificateMedia.jsx";
import { PROFILE, SKILLS, PROJECTS, RESEARCH, CERTS, EXPERIENCE } from "./data.js";

const SNIP = ["def forward(self, x):","    h = self.encoder(x)","    return softmax(h @ W.T)","for epoch in range(EPOCHS):","    loss.backward(); opt.step()","model.fit(X_train, y_train)","SELECT * FROM signs WHERE conf>0.9;","const res = await detect(frame);","if (!ok) throw new Error('retry');","#include <stdio.h>","int main(void){ return run(); }","embeddings = model.encode(chunks)","scores = cosine(q, vecs)","git commit -m 'update'","docker build -t portfolio ."];
let CODE = ""; for (let i = 0; i < 60; i++) CODE += SNIP[(i * 7 + 3) % SNIP.length] + "\n"; CODE += CODE;

// Helper function to extract YouTube video ID
function getYouTubeId(url) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

// Helper function to extract Google Slides ID
function getSlidesId(url) {
  if (!url) return null;
  const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : null;
}

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("in"); io.disconnect(); } }, { threshold: 0.08 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}
function Section({ id, title, children }) {
  const ref = useReveal();
  return <section id={id} ref={ref} className="rv"><h2>{title}</h2>{children}</section>;
}
const Ladder = () => RANKS.map((r, i) => <span key={r[0]} className={i === stats.ri ? "on" : i < stats.ri ? "done" : ""}>{r[0]}</span>);
function Cards({ items, empty }) {
  if (!items.length) return <div className="grid"><div className="empty">{empty}</div></div>;
  return (
    <div className="grid">
      {items.map((x) => (
        <div className="card" key={x.title}>
          <h3>{x.title}</h3>
          <div className="meta">{x.date}</div>
          <p>{x.desc}</p>
          {(x.tags || []).map((t) => <span className="tag" key={t}>{t}</span>)}
          
          {/* YouTube embed */}
          {x.youtube && getYouTubeId(x.youtube) && (
            <div className="media-embed">
              <h4 className="media-label">📹 Project Video</h4>
              <iframe
                width="100%"
                height="200"
                src={`https://www.youtube.com/embed/${getYouTubeId(x.youtube)}`}
                title={x.title}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          )}
          
          {/* Google Slides embed */}
          {x.slides && getSlidesId(x.slides) && (
            <div className="media-embed">
              <h4 className="media-label">📊 Project Slides</h4>
              <iframe
                width="100%"
                height="200"
                src={`https://docs.google.com/presentation/d/${getSlidesId(x.slides)}/embed?start=false&loop=false&delayms=3000`}
                frameBorder="0"
                allowFullScreen
              ></iframe>
            </div>
          )}
          
          {/* PDF or Google Docs embed */}
          {x.docs && (
            <div className="media-embed">
              <h4 className="media-label">📄 Project Documentation</h4>
              {isPdfUrl(x.docs) ? (
                <iframe
                  width="100%"
                  height="300"
                  src={x.docs}
                  frameBorder="0"
                ></iframe>
              ) : getDocsId(x.docs) ? (
                <iframe
                  width="100%"
                  height="300"
                  src={`https://docs.google.com/document/d/${getDocsId(x.docs)}/preview`}
                  frameBorder="0"
                ></iframe>
              ) : (
                <a href={x.docs} target="_blank" rel="noopener noreferrer" className="doc-link">
                  📄 View Document
                </a>
              )}
            </div>
          )}

          {/* Optional certificate image / PDF / document */}
          {x.file && <CertificateMedia url={x.file} title={x.title} />}
          
          {x.link && <div style={{ marginTop: 6 }}><a href={x.link} target="_blank" rel="noopener noreferrer">View on GitHub &rarr;</a></div>}
        </div>
      ))}
    </div>
  );
}
function Typed() {
  const [txt, setTxt] = useState("");
  useEffect(() => {
    let ro = 0, ch = 0, del = false, id;
    const tick = () => {
      const w = PROFILE.roles[ro]; ch += del ? -1 : 1; setTxt(w.slice(0, ch));
      let d = del ? 40 : 85;
      if (!del && ch === w.length) { del = true; d = 1400; }
      else if (del && ch === 0) { del = false; ro = (ro + 1) % PROFILE.roles.length; d = 300; }
      id = setTimeout(tick, d);
    };
    tick();
    return () => clearTimeout(id);
  }, []);
  return <div className="role">{txt}</div>;
}

export default function App() {
  const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${PROFILE.email}&su=${encodeURIComponent("Opportunity for Mazharul Islam")}`;
  return (
    <>
      <DarkSpaceBg />
      <CustomCursor />
      <MusicPlayer />
      <nav>
        <b>M.ISLAM</b>
        <div>
          {["skills","projects","research","certs","exp","contact"].map((s) => 
            <a key={s} href={"#" + s}>{s === "exp" ? "Experience" : s === "certs" ? "Certs" : s}</a>
          )}
          <a href="/editor" style={{color: "var(--fire)"}}>Admin</a>
        </div>
      </nav>
      <main>
        <section className="hero" id="top">
          <div>
            <small>// SYSTEM ONLINE</small>
            <h1>{PROFILE.name}</h1>
            <Typed />
            <p>{PROFILE.bio}</p>
            <div className="btns"><a className="btn" href="#projects">View Projects</a><a className="btn f" href="#contact">Contact</a></div>
          </div>
          <div className="stage">
            <img src={PROFILE.profileImage} alt={PROFILE.name} className="profile-image" />
          </div>
        </section>

        <Section id="skills" title="Skills">
          <div className="grid">
            {Object.entries(SKILLS).map(([cat, arr]) => (
              <div className="card" key={cat}><h3>{cat}</h3>
                {arr.map((s) => (
                  <div className="sk" key={s[0]}><span>{s[0]}</span>
                    <span className="dots">{[1,2,3,4,5].map((n) => <i key={n} className={n <= s[1] ? "on" : ""} />)}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Section>

        <Section id="projects" title="Projects"><Cards items={PROJECTS} empty="No projects yet." /></Section>
        <Section id="research" title="Research"><Cards items={RESEARCH} empty="No research entries yet." /></Section>
        <Section id="certs" title="Certificates"><Cards items={CERTS} empty="No certificates yet." /></Section>
        <Section id="exp" title="Experience"><Cards items={EXPERIENCE} empty="First quest pending. Experience entries will appear here once added." /></Section>

        <Section id="contact" title="Contact">
          <div className="card">
            <p style={{ color: "var(--muted)", marginTop: 0 }}>Open to internships, research positions and full-time roles. Remote, hybrid or on-site.</p>
            <div className="btns">
              <a className="btn" href={gmail} target="_blank" rel="noopener noreferrer">Email</a>
              <a className="btn" href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
              <a className="btn f" href={PROFILE.github} target="_blank" rel="noopener noreferrer">GitHub</a>
            </div>
            <p style={{ color: "var(--muted)", fontSize: 13, margin: "16px 0 0" }}>{PROFILE.email} &middot; <a href={"mailto:" + PROFILE.email} style={{ color: "var(--cyan)" }}>use my default mail app instead</a></p>
          </div>
        </Section>
      </main>
      <footer>&copy; {new Date().getFullYear()} Mazharul Islam &middot; Built like a dungeon, shipped like a product.</footer>
    </>
  );
}

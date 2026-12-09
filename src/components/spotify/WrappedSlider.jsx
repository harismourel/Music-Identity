import { useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import Pill from "../ui/Pill";
import { Icon } from "../ui/cardIcons";
import "./WrappedSlider.scss";

// Επίσημο Spotify Wrapped (WrappedXXXX.json) σε slider, για να χωράει σε 1/3 της σειράς.
// Swiper: αλλάζει με swipe (δάχτυλο), σύρσιμο με το ποντίκι ή τα κουμπιά ‹ ›. Χωρίς autoplay.
function slidesOf(w) {
  return [
    {
      key: "age", tone: "green", label: "Listening age",
      body: <><div className="ws__huge">{w.listeningAge}</div><div className="ws__sub">Your taste peaks in the <b>{w.decade}</b></div></>,
    },
    {
      key: "club", tone: "purple", label: "Your club",
      body: <><div className="ws__big">{w.club}</div><div className="ws__role">Role · <b>{w.role}</b></div><div className="ws__sub">{w.clubPct}% of listeners are in this club</div></>,
    },
    {
      key: "fan", tone: "mix", label: "Top fan",
      body: <><div className="ws__big">Top {w.topFanPct}%</div><div className="ws__sub">of <b>{w.topArtist}</b>'s listeners worldwide</div><div className="ws__fanbar"><span style={{ width: `${100 - w.topFanPct}%` }} /></div></>,
    },
    {
      key: "numbers", tone: "plain", label: "Your year in numbers",
      body: <Grid items={[[w.minutes.toLocaleString(), "Minutes"], [w.days, "Listening days"], [`${w.streak} days`, "Longest streak"], [w.discovered, "Artists discovered"]]} />,
    },
    {
      key: "style", tone: "plain", label: "Your style",
      body: <Grid items={[[w.genres, "Genres explored"], [w.artists.toLocaleString(), "Unique artists"], [`${w.nightPct}%`, "Night listening"], [`${w.partyPct}%`, "Party tracks"]]} />,
    },
  ];
}

function Grid({ items }) {
  return (
    <div className="ws__grid">
      {items.map(([v, l]) => (
        <div key={l} className="ws__stat"><div className="ws__stat-v">{v}</div><div className="ws__stat-l">{l}</div></div>
      ))}
    </div>
  );
}

export default function WrappedSlider({ year, w }) {
  const slides = slidesOf(w);
  const [swiper, setSwiper] = useState(null);
  const [active, setActive] = useState(0);

  return (
    <section className="panel ws">
      <header className="panel__title">
        {Icon.star}
        <span>Spotify Wrapped {year}</span>
        <span className="panel__extra"><Pill>official</Pill></span>
      </header>

      <Swiper
        className="ws__swiper"
        slidesPerView={1}
        spaceBetween={16}
        grabCursor
        onSwiper={setSwiper}
        onSlideChange={(sw) => setActive(sw.activeIndex)}
      >
        {slides.map((s) => (
          <SwiperSlide key={s.key}>
            <div className={`ws__slide ws__slide--${s.tone}`}>
              <div className="ws__label">{s.label}</div>
              {s.body}
            </div>
          </SwiperSlide>
        ))}
      </Swiper>

      <footer className="ws__nav">
        <button type="button" onClick={() => swiper?.slidePrev()} disabled={active === 0} aria-label="previous">‹</button>
        <div className="ws__dots">
          {slides.map((x, n) => (
            <button key={x.key} type="button" className={n === active ? "is-active" : ""} onClick={() => swiper?.slideTo(n)} aria-label={x.label} />
          ))}
        </div>
        <button type="button" onClick={() => swiper?.slideNext()} disabled={active === slides.length - 1} aria-label="next">›</button>
      </footer>
    </section>
  );
}

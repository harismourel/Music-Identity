import "./Header.scss";
import { tabInfo } from "../constants/tabInfo";
import { Icon } from "./ui/cardIcons";
import Pill from "./ui/Pill";
import { useSpotifyProfile } from "../data/useSpotify";

// Διακοσμητικά πράσινα κύματα πίσω από τον τίτλο
function HeaderWaves() {
  const w = 420, h = 70, count = 30;
  return (
    <svg className="header__waves" viewBox="0 0 420 110" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const o = i * (h / count) * 0.35;
        return (
          <path
            key={i}
            d={`M0,${h * 0.75 + o} C${w * 0.3},${h * 0.95 + o} ${w * 0.45},${h * 0.1 + o} ${w * 0.7},${h * 0.3 + o} S${w},${h * 0.2 + o} ${w},${h * 0.1 + o}`}
            fill="none"
            stroke="#1ed760"
            strokeOpacity={0.7 * (1 - i / count)}
            strokeWidth="1"
          />
        );
      })}
    </svg>
  );
}

// Φωτογραφία προφίλ από το Spotify· χωρίς φωτογραφία το αρχικό του ονόματος· χωρίς σύνδεση ο μωβ κύκλος
function Avatar() {
  const profile = useSpotifyProfile();
  if (profile?.image) {
    return <div className="header__avatar has-image" title={profile.name} style={{ backgroundImage: `url("${profile.image}")` }} />;
  }
  return (
    <div className="header__avatar" title={profile?.name}>
      {profile?.name && <span>{profile.name.trim().charAt(0).toUpperCase()}</span>}
    </div>
  );
}

function Header({ activeTab, year, years = [], soon = null, onYearChange }) {
  const tab = tabInfo[activeTab];
  const { Logo } = tab;

  return (
    <header className="header">
      <div className={`header__logo ${tab.logoClass}`}>
        <Logo />
      </div>

      <div className="header__titles">
        <h1>{tab.title}</h1>
        <div className="header__subtitle">{tab.subtitle(year)}</div>
      </div>

      <HeaderWaves />

      <div className="header__right">
        {tab.pill && <Pill variant={activeTab === "evolution" ? "green" : "gray"}>{tab.pill}</Pill>}

        {/* η πρώτη χρονιά της λίστας είναι η live (η τρέχουσα) */}
        {tab.hasYearSelect && year === years[0] && <span className="header__live"><span className="live-dot" />LIVE</span>}
        {tab.hasYearSelect && (
          <label className="header__year">
            {Icon.calendar}
            <select value={year} onChange={(e) => onYearChange(Number(e.target.value))}>
              {/* τον Δεκέμβριο: η επόμενη χρονιά, που ανοίγει την 1η Ιανουαρίου */}
              {soon && <option value={soon} disabled>{`${soon} · soon`}</option>}
              {years.map((y) => (
                <option key={y} value={y}>{y === years[0] ? `${y} · Live` : y}</option>
              ))}
            </select>
          </label>
        )}

        <Avatar />
      </div>
    </header>
  );
}

export default Header;

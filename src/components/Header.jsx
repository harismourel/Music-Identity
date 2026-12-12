import "./Header.scss";
import { tabInfo } from "../constants/tabInfo";
import { Icon } from "./ui/cardIcons";
import Pill from "./ui/Pill";
import { useSpotifyProfile } from "../data/useSpotify";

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

      {/* απαλή πράσινη λάμψη πίσω από τα κουμπιά δεξιά */}
      <div className="header__glow" aria-hidden="true" />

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

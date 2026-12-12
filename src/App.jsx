import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import SpotifyDashboard from "./pages/SpotifyDashboard";
import DiscogsDashboard from "./pages/DiscogsDashboard";
import EvolutionDashboard from "./pages/EvolutionDashboard";
import RadarDashboard from "./pages/RadarDashboard";
import TimeMachineDashboard from "./pages/TimeMachineDashboard";
import { useSpotifyYears } from "./data/useSpotify";

function App() {
  const [activeTab, setActiveTab] = useState("spotify");
  const { years, soon } = useSpotifyYears();
  // χωρίς επιλογή: πάντα η live (η πρώτη της λίστας), και την 1η Ιανουαρίου η νέα
  const [picked, setPicked] = useState(null);
  const year = years.includes(picked) ? picked : years[0];
  const setYear = (y) => setPicked(y === years[0] ? null : y);

  return (
    <div className="app">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="app__main">
        <Header activeTab={activeTab} year={year} years={years} soon={soon} onYearChange={setYear} />

        {activeTab === "spotify" && <SpotifyDashboard year={year} live={year === years[0]} />}
        {activeTab === "discogs" && <DiscogsDashboard />}
        {activeTab === "evolution" && <EvolutionDashboard />}
        {activeTab === "radar" && <RadarDashboard />}
        {activeTab === "timeMachine" && <TimeMachineDashboard />}
      </main>
    </div>
  );
}

export default App;

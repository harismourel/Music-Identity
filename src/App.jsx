import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import SpotifyDashboard from "./pages/SpotifyDashboard";
import DiscogsDashboard from "./pages/DiscogsDashboard";
import EvolutionDashboard from "./pages/EvolutionDashboard";
import RadarDashboard from "./pages/RadarDashboard";
import TimeMachineDashboard from "./pages/TimeMachineDashboard";
import { spotifyYears } from "./data/spotifyMock";

function App() {
  const [activeTab, setActiveTab] = useState("spotify");
  const [year, setYear] = useState(spotifyYears[0]);

  return (
    <div className="app">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="app__main">
        <Header activeTab={activeTab} year={year} years={spotifyYears} onYearChange={setYear} />

        {activeTab === "spotify" && <SpotifyDashboard year={year} />}
        {activeTab === "discogs" && <DiscogsDashboard />}
        {activeTab === "evolution" && <EvolutionDashboard />}
        {activeTab === "radar" && <RadarDashboard />}
        {activeTab === "timeMachine" && <TimeMachineDashboard />}
      </main>
    </div>
  );
}

export default App;

import { Icon } from "./cardIcons";

// Κουμπί "See all / Show less" για τις λίστες top 10
function SeeAll({ expanded, onToggle }) {
  return (
    <button type="button" className="see-all" onClick={onToggle}>
      {expanded ? "Show less" : "See all"} {Icon.arrowRight}
    </button>
  );
}

export default SeeAll;

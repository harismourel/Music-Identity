import "./ui.scss";

// variant: green | purple | gray
function Pill({ variant = "green", children }) {
  return <span className={`pill pill--${variant}`}>{children}</span>;
}

export default Pill;

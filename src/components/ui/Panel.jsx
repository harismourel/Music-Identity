import "./ui.scss";

// Η βασική κάρτα του dashboard: τίτλος με εικονίδιο, προαιρετικό στοιχείο δεξιά και περιεχόμενο.
function Panel({ icon, title, extra, className = "", children }) {
  return (
    <section className={`panel ${className}`}>
      {title && (
        <header className="panel__title">
          {icon}
          <span>{title}</span>
          {extra && <span className="panel__extra">{extra}</span>}
        </header>
      )}
      {children}
    </section>
  );
}

export default Panel;

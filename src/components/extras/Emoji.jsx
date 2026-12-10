// Emoji ως εικονίδιο τίτλου κάρτας
function Emoji({ children }) {
  return <span className="panel__emoji" aria-hidden="true">{children}</span>;
}

export default Emoji;

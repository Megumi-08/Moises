function ShinyText({ text, className = '', style = {} }) {
  return (
    <span className={`rb-shiny-text ${className}`} style={style}>
      {text}
    </span>
  );
}

export default ShinyText;

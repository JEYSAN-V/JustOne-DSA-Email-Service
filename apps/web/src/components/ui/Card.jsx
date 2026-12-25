const Card = ({ children, padded = true, className = "", ...props }) => {
  return (
    <div
      className={`bg-surface rounded-2xl border border-line shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${
        padded ? "p-6" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;

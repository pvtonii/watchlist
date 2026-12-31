/** Icon-over-label button of the actions row (movie and show pages). */
export default function ActionTile({
  active,
  disabled,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`action-tile transition-colors disabled:opacity-60 ${
        active ? "bg-primary text-primary-foreground" : "bg-secondary"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

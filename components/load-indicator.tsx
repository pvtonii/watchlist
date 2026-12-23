const labels = {
  loading: "Loading data",
  ready: "Data loaded",
  incomplete: "Data incomplete",
};

export type LoadStatus = keyof typeof labels;

export default function LoadIndicator({ status = "loading" }: { status?: LoadStatus }) {
  return (
    <span
      role="status"
      className={`relative size-2 shrink-0 rounded-full transition-[background-color,box-shadow] duration-300 motion-reduce:transition-none ${
        status === "ready"
          ? "bg-green-400 shadow-[0_0_7px_#4ade8099]"
          : "bg-zinc-500"
      }`}
    >
      {status === "loading" && (
        <span
          aria-hidden="true"
          className="absolute -inset-px rounded-full border border-zinc-300 motion-safe:animate-[load-wave_1.4s_ease-out_infinite] motion-reduce:hidden"
        />
      )}
      <span className="sr-only">{labels[status]}</span>
    </span>
  );
}

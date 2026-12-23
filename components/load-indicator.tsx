export default function LoadIndicator({ ready = false }: { ready?: boolean }) {
  return (
    <span
      role="status"
      className={`size-2 shrink-0 rounded-full transition-[background-color,box-shadow] duration-300 motion-reduce:transition-none ${
        ready
          ? "bg-green-400 shadow-[0_0_7px_#4ade8099]"
          : "bg-zinc-500"
      }`}
    >
      <span className="sr-only">{ready ? "Data loaded" : "Data incomplete"}</span>
    </span>
  );
}

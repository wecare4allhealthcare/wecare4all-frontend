export default function ListSkeleton({ count = 3, height = 180 }) {
  return (
    <div
      aria-hidden="true"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(min(260px, 100%), 1fr))",
        gap: 18,
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="wc-skel"
          style={{
            height,
            borderRadius: "var(--wc-radius-card, 16px)",
            background: "linear-gradient(90deg, #e6f1f8, #f8fbfe, #e6f1f8)",
            backgroundSize: "200% 100%",
            animation: "wcShimmer 1.2s ease-in-out infinite",
          }}
        />
      ))}
      <style>{"@keyframes wcShimmer{0%{background-position:100% 0}100%{background-position:-100% 0}}"}</style>
    </div>
  );
}

export function StatSkeleton() {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-block",
        width: 36,
        height: 22,
        borderRadius: 6,
        background: "linear-gradient(90deg, #e6f1f8, #f8fbfe, #e6f1f8)",
        backgroundSize: "200% 100%",
        animation: "wcShimmer 1.2s ease-in-out infinite",
      }}
    />
  );
}

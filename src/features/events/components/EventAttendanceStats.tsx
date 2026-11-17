interface EventAttendanceStatsProps {
  present: number;
  departed: number;
  total: number;
}

const LABELS = {
  present: "Present",
  departed: "Departed",
  total: "Total Pass",
} as const;

/**
 * Three-up attendance summary used across event surfaces. Keeping the labels
 * and accent styling here keeps the public page and the live rail identical.
 */
export function EventAttendanceStats({
  present,
  departed,
  total,
}: EventAttendanceStatsProps) {
  const stats = [
    { label: LABELS.present, value: present, accent: false },
    { label: LABELS.departed, value: departed, accent: false },
    { label: LABELS.total, value: total, accent: true },
  ];

  return (
    <div className="grid grid-cols-3 gap-px border-2 border-foreground bg-foreground">
      {stats.map((stat) => (
        <div key={stat.label} className="bg-card px-2 py-2 text-center">
          <p className="font-teletype text-micro font-bold uppercase tracking-label-wider text-muted-foreground">
            {stat.label}
          </p>
          <p
            className={`mt-0.5 font-grotesque text-lg font-bold leading-none ${
              stat.accent ? "text-primary" : "text-foreground"
            }`}
          >
            {stat.value.toLocaleString()}
          </p>
        </div>
      ))}
    </div>
  );
}

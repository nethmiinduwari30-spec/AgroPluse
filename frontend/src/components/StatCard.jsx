
export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{title}</span>

        {Icon && (
          <div className="stat-icon">
            <Icon size={22} />
          </div>
        )}
      </div>

      <h3>{value}</h3>

      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}

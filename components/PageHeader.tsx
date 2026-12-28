export function PageHeader({ eyebrow, title, description, icon }: { eyebrow: string; title: string; description?: string; icon: string }) {
  return (
    <div className="page-header">
      <div className="page-icon">{icon}</div>
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
    </div>
  );
}

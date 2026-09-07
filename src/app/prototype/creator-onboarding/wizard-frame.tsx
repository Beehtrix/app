interface WizardFrameProps {
  eyebrow?: string;
  title: string;
  description: string;
  footer: React.ReactNode;
  children: React.ReactNode;
}

export function WizardFrame({
  eyebrow,
  title,
  description,
  footer,
  children,
}: WizardFrameProps) {
  return (
    <div className="w-full max-w-lg">
      {eyebrow ? (
        <p className="mb-3 text-xs font-medium tabular-nums text-muted-foreground">
          {eyebrow}
        </p>
      ) : null}
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      <div className="mt-8 min-h-[155px]">{children}</div>
      <div className="mt-6 flex items-center justify-between">{footer}</div>
    </div>
  );
}

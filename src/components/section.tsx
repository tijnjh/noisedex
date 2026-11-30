import { cn } from "cn";
import type { ReactNode } from "react";

export function Section({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("flex flex-col gap-3", className)}>
      <h2 className="section-divider">{title}</h2>
      {children}
    </section>
  );
}

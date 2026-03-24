import { cn } from "@/lib/cn";

interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function PageContainer({ className, children, ...props }: PageContainerProps) {
  return (
    <div
      className={cn("mx-auto w-full max-w-6xl px-6 py-10", className)}
      {...props}
    >
      {children}
    </div>
  );
}

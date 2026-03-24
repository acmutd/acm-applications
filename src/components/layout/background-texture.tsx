import { cn } from "@/lib/cn";

interface BackgroundTextureProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function BackgroundTexture({
  className,
  children,
  ...props
}: BackgroundTextureProps) {
  return (
    <div className={cn("background-texture min-h-screen", className)} {...props}>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

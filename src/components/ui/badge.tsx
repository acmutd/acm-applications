import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";
import type { Division } from "./card";
import { divisionGradientMap } from "./card";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] transition",
  {
    variants: {
      variant: {
        default: "border border-border bg-background text-muted-foreground",
        active:
          "border border-foreground/20 bg-secondary px-3 py-1 text-xs font-medium text-foreground",
        outline: "border border-border text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  division?: Division;
}

function Badge({ className, variant, division, ...props }: BadgeProps) {
  if (division) {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full border-transparent px-3 py-1 text-xs text-white",
          divisionGradientMap[division],
          className,
        )}
        {...props}
      />
    );
  }

  return (
    <span
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };

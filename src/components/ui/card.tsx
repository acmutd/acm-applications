import * as React from "react";
import { cn } from "@/lib/cn";

type Division =
  | "acm"
  | "media"
  | "research"
  | "education"
  | "projects"
  | "development"
  | "community"
  | "hackutd"
  | "industry";

const divisionGradientMap: Record<Division, string> = {
  acm: "bg-acm-gradient",
  media: "bg-media-gradient",
  research: "bg-research-gradient",
  education: "bg-education-gradient",
  projects: "bg-projects-gradient",
  development: "bg-development-gradient",
  community: "bg-community-gradient",
  hackutd: "bg-hackutd-gradient",
  industry: "bg-industry-gradient",
};

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("rounded-xl border border-border bg-card p-4", className)}
    {...props}
  />
));
Card.displayName = "Card";

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5", className)}
    {...props}
  />
));
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn("text-base font-semibold leading-none tracking-tight", className)}
    {...props}
  />
));
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("pt-4", className)} {...props} />
));
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center pt-4", className)}
    {...props}
  />
));
CardFooter.displayName = "CardFooter";

interface CardAccentBarProps extends React.HTMLAttributes<HTMLDivElement> {
  division?: Division;
}

const CardAccentBar = React.forwardRef<HTMLDivElement, CardAccentBarProps>(
  ({ className, division = "acm", ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "mb-2 h-1.5 w-14 rounded-full",
        divisionGradientMap[division],
        className,
      )}
      {...props}
    />
  ),
);
CardAccentBar.displayName = "CardAccentBar";

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  CardAccentBar,
  divisionGradientMap,
};
export type { Division };

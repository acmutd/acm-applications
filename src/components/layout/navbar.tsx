import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, LogOut, User } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface NavbarUser {
  displayName: string;
  email: string;
  photoUrl: string;
  isInternal: boolean;
}

interface NavbarProps {
  user?: NavbarUser | null;
  onSignIn?: () => void;
  onSignOut?: () => void;
}

const navLinks = [
  { label: "Applications", href: "/applications", auth: false },
  { label: "My Applications", href: "/my-applications", auth: true },
  { label: "Manage", href: "/manage", internal: true },
];

export function Navbar({ user, onSignIn, onSignOut }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const visibleLinks = navLinks.filter((link) => {
    if (link.internal) return user?.isInternal;
    if (link.auth) return !!user;
    return true;
  });

  return (
    <nav className="h-16 border-b border-border">
      <div className="mx-auto flex h-full w-full max-w-6xl items-center px-6">
        {/* Logo — fixed width left */}
        <div className="flex flex-1 justify-start">
          <Link to="/" className="flex items-center gap-2">
            <img
              src="/assets/acm-logo.png"
              alt="ACM"
              className="h-8"
            />
            <span className="text-base font-semibold">
              ACM{" "}
              <span className="bg-acm-gradient bg-clip-text font-bold text-transparent">
                Applications
              </span>
            </span>
          </Link>
        </div>

        {/* Desktop nav links — centered */}
        <div className="hidden items-center gap-1 md:flex">
          {visibleLinks.map((link) => {
            const isActive = location.pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                to={link.href}
                className={cn(
                  "rounded-md px-3 py-2 text-sm transition",
                  isActive
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* User menu / sign in — fixed width right */}
        <div className="hidden flex-1 items-center justify-end gap-2 md:flex">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition hover:bg-secondary">
                  {user.photoUrl ? (
                    <img
                      src={user.photoUrl}
                      alt=""
                      className="h-7 w-7 rounded-full"
                    />
                  ) : (
                    <User className="h-5 w-5 text-muted-foreground" />
                  )}
                  <span className="max-w-[120px] truncate text-muted-foreground">
                    {user.displayName}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5">
                  <p className="text-sm font-medium">{user.displayName}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onSignOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button variant="gradient" size="sm" onClick={onSignIn}>
              Sign in
            </Button>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="text-muted-foreground transition hover:text-foreground md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-b border-border bg-background px-6 pb-4 md:hidden">
          <div className="flex flex-col gap-1">
            {visibleLinks.map((link) => {
              const isActive = location.pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  to={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-md px-3 py-2 text-sm transition",
                    isActive
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            {user ? (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut?.();
                }}
                className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition hover:text-foreground"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            ) : (
              <Button
                variant="gradient"
                size="sm"
                className="mt-2"
                onClick={() => {
                  setMobileOpen(false);
                  onSignIn?.();
                }}
              >
                Sign in
              </Button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, LogOut, User, Loader2, CheckCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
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
  { label: "Applications", href: "/applications", auth: true },
  { label: "My Applications", href: "/my-applications", auth: true },
  { label: "Manage", href: "/manage", internal: true },
];

export function Navbar({ user, onSignIn, onSignOut }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [signInSuccess, setSignInSuccess] = useState(false);
  const location = useLocation();

  const visibleLinks = navLinks.filter((link) => {
    if (link.internal) return user?.isInternal;
    if (link.auth) return !!user;
    return true;
  });

  async function handleSignIn() {
    setSigningIn(true);
    try {
      await onSignIn?.();
      // signInWithPopup resolved — user is now authenticated
      setSigningIn(false);
      setSignInSuccess(true);
      setTimeout(() => {
        setSignInSuccess(false);
        setSignInOpen(false);
      }, 3000);
    } catch {
      setSigningIn(false);
    }
  }

  return (
    <>
      <nav className="sticky top-0 z-50 h-16 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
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
              <Button variant="gradient" size="sm" onClick={() => setSignInOpen(true)}>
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
                    setSignInOpen(true);
                  }}
                >
                  Sign in
                </Button>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Sign in modal */}
      <Dialog open={signInOpen} onOpenChange={(open) => {
        if (!open && !signingIn) {
          setSignInOpen(false);
          setSignInSuccess(false);
        }
      }}>
        <DialogContent className="max-w-sm text-center">
          {signInSuccess ? (
            <div className="flex flex-col items-center py-4">
              <CheckCircle className="mb-3 h-10 w-10 text-green-400" />
              <DialogHeader className="items-center sm:text-center">
                <DialogTitle>Signed in successfully!</DialogTitle>
                <DialogDescription>
                  Welcome{user ? `, ${user.displayName}` : ""}. You're all set.
                </DialogDescription>
              </DialogHeader>
            </div>
          ) : signingIn ? (
            <div className="flex flex-col items-center py-8">
              <Loader2 className="mb-3 h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Waiting for Google sign-in...
              </p>
            </div>
          ) : (
            <>
              <DialogHeader className="items-center sm:text-center">
                <img
                  src="/assets/acm-logo.png"
                  alt="ACM"
                  className="mb-2 h-12"
                />
                <DialogTitle>Sign in to ACM Applications</DialogTitle>
                <DialogDescription>
                  Use your Google account to apply, track your applications, and more.
                </DialogDescription>
              </DialogHeader>
              <Button className="mt-2 w-full" onClick={handleSignIn}>
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continue with Google
              </Button>
              <p className="mt-1 text-xs text-muted-foreground">
                We only access your name, email, and profile photo.
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

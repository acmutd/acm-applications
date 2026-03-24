import { Outlet } from "react-router-dom";
import { Navbar } from "./navbar";
import { Footer } from "./footer";
import { BackgroundTexture } from "./background-texture";
import { useAuth } from "@/hooks/useAuth";

export function RootLayout() {
  const { user, userDoc, isInternal, signIn, signOut } = useAuth();

  // Fall back to Firebase Auth user data if Firestore doc hasn't loaded yet
  const navUser = user
    ? {
        displayName: userDoc?.displayName ?? user.displayName ?? "",
        email: userDoc?.email ?? user.email ?? "",
        photoUrl: userDoc?.photoUrl ?? user.photoURL ?? "",
        isInternal,
      }
    : null;

  return (
    <BackgroundTexture>
      <Navbar user={navUser} onSignIn={signIn} onSignOut={signOut} />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </BackgroundTexture>
  );
}

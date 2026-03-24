import {
  createContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  GoogleAuthProvider,
  type User,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { auth, googleProvider, db } from "@/lib/firebase";
import type { UserDocument } from "@/types";

export interface AuthContextValue {
  user: User | null;
  userDoc: UserDocument | null;
  loading: boolean;
  isInternal: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  getGoogleAccessToken: () => Promise<string>;
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  userDoc: null,
  loading: true,
  isInternal: false,
  signIn: async () => {},
  signOut: async () => {},
  getGoogleAccessToken: async () => "",
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userDoc, setUserDoc] = useState<UserDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);

  const isInternal =
    userDoc?.isInternal ??
    (user?.email?.endsWith("@acmutd.co") ?? false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        try {
          const userRef = doc(db, "users", firebaseUser.uid);
          const snapshot = await getDoc(userRef);

          if (snapshot.exists()) {
            await updateDoc(userRef, { lastLoginAt: serverTimestamp() });
            const data = snapshot.data() as UserDocument;
            setUserDoc({ ...data, uid: firebaseUser.uid });
          } else {
            const isInternalUser =
              firebaseUser.email?.endsWith("@acmutd.co") ?? false;
            const newUserDoc: Omit<UserDocument, "createdAt" | "lastLoginAt"> & {
              createdAt: ReturnType<typeof serverTimestamp>;
              lastLoginAt: ReturnType<typeof serverTimestamp>;
            } = {
              uid: firebaseUser.uid,
              email: firebaseUser.email ?? "",
              displayName: firebaseUser.displayName ?? "",
              photoUrl: firebaseUser.photoURL ?? "",
              isInternal: isInternalUser,
              division: null,
              createdAt: serverTimestamp(),
              lastLoginAt: serverTimestamp(),
            };
            await setDoc(userRef, newUserDoc);
            setUserDoc({
              ...newUserDoc,
              createdAt: null as unknown as UserDocument["createdAt"],
              lastLoginAt: null as unknown as UserDocument["lastLoginAt"],
            } as UserDocument);
          }
        } catch (error) {
          console.error("Error syncing user document:", error);
        }
      } else {
        setUserDoc(null);
        setGoogleAccessToken(null);
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signIn = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setGoogleAccessToken(credential.accessToken);
      }
    } catch (error) {
      console.error("Sign in error:", error);
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await firebaseSignOut(auth);
      window.location.href = "/";
    } catch (error) {
      console.error("Sign out error:", error);
    }
  }, []);

  // Get a fresh Google access token — reuses cached one or does a silent popup
  const getGoogleAccessToken = useCallback(async (): Promise<string> => {
    if (googleAccessToken) return googleAccessToken;

    // Need to re-auth to get a fresh token
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential?.accessToken;
    if (!token) throw new Error("Could not get Google access token");
    setGoogleAccessToken(token);
    return token;
  }, [googleAccessToken]);

  return (
    <AuthContext.Provider
      value={{ user, userDoc, loading, isInternal, signIn, signOut, getGoogleAccessToken }}
    >
      {children}
    </AuthContext.Provider>
  );
}

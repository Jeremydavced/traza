"use client";

import { useCallback } from "react";
import { ClerkProvider, useAuth, useClerk, useUser } from "@clerk/nextjs";
import { esES } from "@clerk/localizations";
import { Editor } from "./Editor";

function AuthenticatedEditor() {
  const { getToken, isLoaded, userId } = useAuth();
  const { openSignIn, signOut } = useClerk();
  const { user } = useUser();
  const open = useCallback(() => openSignIn({ forceRedirectUrl: "/", signUpForceRedirectUrl: "/" }), [openSignIn]);
  const logout = useCallback(() => signOut(), [signOut]);
  return <Editor auth={{
    userId: userId ?? null,
    userEmail: user?.primaryEmailAddress?.emailAddress ?? null,
    loaded: isLoaded,
    getToken,
    openSignIn: open,
    signOut: logout,
  }} />;
}

export function ClerkEditor() {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (!publishableKey) return <Editor />;
  return (
    <ClerkProvider publishableKey={publishableKey} localization={esES} afterSignOutUrl="/">
      <AuthenticatedEditor />
    </ClerkProvider>
  );
}

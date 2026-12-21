"use client";

import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "@/src/hooks/queries/use-auth";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export const GoogleSign = () => {
  const { submitSocialLogin } = useAuth();
  if (!GOOGLE_CLIENT_ID) return null;

  return (
    <GoogleLogin
      size="large"
      type="icon"
      theme="outline"
      onSuccess={(credentialResponse) => {
        if (credentialResponse.credential) {
          submitSocialLogin(credentialResponse.credential);
        }
      }}
      onError={() => {
        // Login failed; no action taken.
      }}
    />
  );
};

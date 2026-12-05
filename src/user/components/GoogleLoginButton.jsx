
import { useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";

// Google ko poori app mein sirf ek baar initialize karna hai.
let googleInitialized = false;
let activeGoogleCallback = null;

const GoogleLoginButton = ({ onSuccess, onError }) => {
  const buttonRef = useRef(null);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const googleLoginRef = useRef(null);

  const { googleLogin } = useAuth();

  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
    googleLoginRef.current = googleLogin;
  }, [onSuccess, onError, googleLogin]);

  useEffect(() => {
    let isMounted = true;

    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();

    if (!clientId) {
      onErrorRef.current?.(
        "Google Client ID is missing. Please check frontend .env file."
      );
      return;
    }

    const handleGoogleResponse = async (response) => {
      try {
        const result = await googleLoginRef.current(response.credential);

        if (!result.success) {
          onErrorRef.current?.(
            result.message || "Google login failed."
          );
          return;
        }

        onSuccessRef.current?.(result);
      } catch (error) {
        console.error("Google login error:", error);
        onErrorRef.current?.(
          "Unable to login with Google. Please try again."
        );
      }
    };

    activeGoogleCallback = handleGoogleResponse;

    const initializeGoogle = () => {
      if (!isMounted || !buttonRef.current) return;

      if (!window.google?.accounts?.id) {
        onErrorRef.current?.("Google Sign-In could not be loaded.");
        return;
      }

      if (!googleInitialized) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          use_fedcm_for_button: true,
          itp_support: true,
          callback: (response) => {
            activeGoogleCallback?.(response);
          },
        });

        googleInitialized = true;
      }

      buttonRef.current.innerHTML = "";

      const buttonWidth = Math.min(
        280,
        Math.max(220, window.innerWidth - 96)
      );

      window.google.accounts.id.renderButton(buttonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "pill",
        logo_alignment: "center",
        width: buttonWidth,
      });
    };

    const scriptId = "google-identity-services";
    let script = document.getElementById(scriptId);

    if (window.google?.accounts?.id) {
      initializeGoogle();
    } else if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;

      script.onload = initializeGoogle;

      script.onerror = () => {
        if (isMounted) {
          onErrorRef.current?.("Unable to load Google Sign-In.");
        }
      };

      document.head.appendChild(script);
    } else {
      script.addEventListener("load", initializeGoogle, {
        once: true,
      });
    }

    return () => {
      isMounted = false;

      if (activeGoogleCallback === handleGoogleResponse) {
        activeGoogleCallback = null;
      }

      if (buttonRef.current) {
        buttonRef.current.innerHTML = "";
      }
    };
  }, []);

  return (
    <div className="w-full max-w-full flex justify-center items-center mb-5 overflow-hidden">
      <div
        ref={buttonRef}
        className="flex max-w-full justify-center items-center"
      />
    </div>
  );
};

export default GoogleLoginButton;

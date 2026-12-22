"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    grecaptcha?: {
      enterprise?: {
        ready: (cb: () => void) => void;
        render: (
          container: HTMLElement,
          options: {
            sitekey: string;
            action?: string;
            callback: (token: string) => void;
            "expired-callback"?: () => void;
            "error-callback"?: () => void;
          }
        ) => number;
        reset: (widgetId?: number) => void;
      };
    };
  }
}

interface CaptchaWidgetProps {
  onVerify: (token: string) => void;
  onExpire?: () => void;
  resetKey?: number;
  action?: string;
}

const DEFAULT_RECAPTCHA_SITE_KEY = "6Lf1400uAAAAAKlfdCQwZwosTohK1IVVri5dnryQ";

export default function TurnstileWidget({
  onVerify,
  onExpire,
  resetKey = 0,
  action = "LOGIN",
}: CaptchaWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<number | null>(null);
  const siteKey =
    process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || DEFAULT_RECAPTCHA_SITE_KEY;

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;

    const renderWidget = () => {
      const enterprise = window.grecaptcha?.enterprise;
      if (!enterprise || !containerRef.current) return;
      enterprise.ready(() => {
        if (!containerRef.current || widgetIdRef.current !== null) return;
        widgetIdRef.current = enterprise.render(containerRef.current, {
          sitekey: siteKey,
          action,
          callback: (token: string) => onVerify(token),
          "expired-callback": () => {
            onVerify("");
            onExpire?.();
          },
          "error-callback": () => {
            onVerify("");
            onExpire?.();
          },
        });
      });
    };

    if (window.grecaptcha?.enterprise) {
      renderWidget();
      return;
    }

    const scriptId = "google-recaptcha-enterprise-script";
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://www.google.com/recaptcha/enterprise.js?render=explicit";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    const handleLoad = () => renderWidget();
    script.addEventListener("load", handleLoad);

    return () => {
      script?.removeEventListener("load", handleLoad);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteKey, action]);

  useEffect(() => {
    if (resetKey > 0 && widgetIdRef.current !== null && window.grecaptcha?.enterprise) {
      window.grecaptcha.enterprise.reset(widgetIdRef.current);
      onVerify("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  return <div ref={containerRef} className="min-h-[78px]" />;
}

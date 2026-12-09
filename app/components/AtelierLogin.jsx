import { useEffect, useState } from "react";
import { Form, useNavigation } from "react-router";
import { getAppEntryPath } from "../utils/login-routing";
import "../styles/atelier.css";

const REMEMBER_KEY = "fitsize_remembered_shop";

export default function AtelierLogin({ error = "" }) {
  const navigation = useNavigation();
  const [shop, setShop] = useState("");
  const [remember, setRemember] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const [standalone, setStandalone] = useState(false);

  const submitting = navigation.state === "submitting";

  useEffect(() => {
    if (window.self !== window.top) {
      window.location.replace(getAppEntryPath(window.location.href));
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      setStandalone(true);
      try {
        const saved = window.localStorage.getItem(REMEMBER_KEY);
        if (saved) setShop(saved);
      } catch {
        // Ignore storage access errors in restricted frames
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function handleSubmit() {
    try {
      if (remember && shop.trim()) {
        window.localStorage.setItem(REMEMBER_KEY, shop.trim());
      } else {
        window.localStorage.removeItem(REMEMBER_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
  }

  if (!standalone) return null;

  return (
    <main className="fs-login-shell">
      {/* Left Editorial Section */}
      <section className="fs-login-editorial" aria-label="FitSize Editorial">
        <div className="fs-brand-lockup">
          <div className="fs-brand-mark">
            <span className="fs-brand-monogram" aria-hidden="true">F</span>
            <span className="fs-brand-name">FitSize</span>
          </div>
          <span className="fs-brand-tag">Editorial Atelier</span>
        </div>

        <div className="fs-login-media">
          <img
            src="/images/atelier-login.jpg"
            alt="Tailored ivory blazer and measuring tape in a sunlit fashion atelier"
          />
          <span className="fs-login-media-caption">Precision Tailoring · Shopify</span>
        </div>

        <div className="fs-editorial-copy">
          <p className="fs-editorial-eyebrow">Bespoke Sizing for Modern Houses</p>
          <h1 className="fs-editorial-headline">
            The Art of Finding Your <em>Perfect Fit.</em>
          </h1>
          <p className="fs-editorial-desc">
            Crafted for apparel, footwear, and luxury labels on Shopify. Deliver effortless size
            clarity, tailored measurement guides, and fewer returns.
          </p>
        </div>
      </section>

      {/* Right Shopify OAuth Login Section */}
      <section className="fs-login-panel" aria-label="Merchant Sign In">
        <div className="fs-login-card">
          <p className="fs-login-kicker">Shopify Merchant Portal</p>
          <h2 className="fs-login-title">Welcome Back</h2>
          <p className="fs-login-subtitle">
            Enter your Shopify store domain to continue securely through Shopify OAuth.
          </p>

          {error ? (
            <div className="fs-error" role="alert">
              {error}
            </div>
          ) : null}

          <Form method="post" action="/auth/login" onSubmit={handleSubmit}>
            <div className="fs-field">
              <label className="fs-label" htmlFor="fs-shop-input">
                Shopify Store Domain
              </label>
              <div className={`fs-input-wrap${error ? " fs-input-wrap--error" : ""}`}>
                <input
                  id="fs-shop-input"
                  className="fs-input"
                  type="text"
                  name="shop"
                  value={shop}
                  onChange={(e) => setShop(e.target.value)}
                  placeholder="your-atelier.myshopify.com"
                  autoComplete="url"
                  required
                />
              </div>
              <span className="fs-hint">Example: maison-atelier.myshopify.com</span>
            </div>

            <div className="fs-row-between">
              <label className="fs-checkbox">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span>Remember this store</span>
              </label>

              <button
                type="button"
                className="fs-text-btn"
                onClick={() => setShowHelp((v) => !v)}
              >
                {showHelp ? "Hide store help" : "Can’t find your store URL?"}
              </button>
            </div>

            <button className="fs-submit" type="submit" disabled={submitting}>
              {submitting ? "Connecting to Shopify..." : "Continue with Shopify"}
            </button>
          </Form>

          {showHelp ? (
            <div className="fs-help-box">
              <strong>Finding your .myshopify.com domain:</strong> Open your Shopify Admin, go to{" "}
              <strong>Settings &gt; Domains</strong>, and copy your{" "}
              <code>*.myshopify.com</code> store URL. FitSize uses official Shopify OAuth—no
              separate password is required.
            </div>
          ) : null}

          <div className="fs-divider" />
          <p className="fs-trust-note">
            New to FitSize? Enter your <code>.myshopify.com</code> domain above to install or open
            the app directly in your Shopify Admin.
          </p>
        </div>
      </section>
    </main>
  );
}

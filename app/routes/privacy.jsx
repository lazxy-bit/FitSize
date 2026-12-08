export default function PublicPrivacy() {
    return (
        <main style={{ maxWidth: 760, margin: "40px auto", padding: "0 20px", lineHeight: 1.6 }}>
            <h1>FitSize Privacy Policy</h1>
            <p>Last updated: December 2026</p>

            <h2>Data we collect</h2>
            <p>FitSize stores only your shop domain, size chart tables, product assignments, and anonymous storefront view counts. We do not collect customer names, emails, addresses or order details.</p>

            <h2>How we protect data</h2>
            <p>Data is stored in an encrypted database over TLS and is never shared with advertisers. Analytics events older than 90 days are deleted automatically.</p>

            <h2>GDPR / CCPA</h2>
            <p>We handle Shopify's mandatory privacy webhooks. When the app is uninstalled, all shop data is deleted.</p>

            <h2>Contact</h2>
            <p>Email: your-email@example.com</p>
        </main>
    );
}
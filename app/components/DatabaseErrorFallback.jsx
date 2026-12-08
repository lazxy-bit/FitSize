export function isDatabaseConnectionError(error) {
  if (!error || typeof error !== "object") return false;
  const code = typeof error.code === "string" ? error.code : "";
  if (["P1001", "P1002", "P1008", "P1017", "P2024"].includes(code)) {
    return true;
  }
  const msg = typeof error.message === "string" ? error.message.toLowerCase() : "";
  return (
    msg.includes("can't reach database server") ||
    msg.includes("prismaclientinitializationerror") ||
    msg.includes("database server")
  );
}

export function DatabaseErrorFallback() {
  return (
    <div className="fs-page-wrap" style={{ padding: 32 }}>
      <div
        className="fs-card"
        role="alert"
        style={{ maxWidth: 640, margin: "0 auto" }}
      >
        <h1 className="fs-card-title" style={{ marginTop: 0 }}>
          Database temporarily unavailable
        </h1>
        <p className="fs-muted">
          FitSize couldn&apos;t connect to the PostgreSQL database right now. If
          your database just woke up from sleep or had a transient network
          hiccup, click Retry. Otherwise verify your{" "}
          <code>DATABASE_URL</code> configuration.
        </p>
        <button
          type="button"
          className="fs-btn fs-btn--primary"
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
      </div>
    </div>
  );
}


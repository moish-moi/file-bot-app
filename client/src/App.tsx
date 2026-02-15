import { useEffect, useMemo, useState } from "react";
import { fetchFiles } from "./api/filesApi";
import type { FileMeta } from "./api/filesApi";

function isImage(f: FileMeta) {
  return f.type === "image";
}

function isPdf(f: FileMeta) {
  return f.type === "pdf";
}

function FileCard({ f }: { f: FileMeta }) {
  return (
    <a
      key={f.id}
      href={f.url}
      target="_blank"
      rel="noreferrer"
      style={{
        display: "block",
        border: "1px solid #ddd",
        borderRadius: 12,
        padding: 10,
        textDecoration: "none",
        color: "inherit",
        background: "white",
      }}
      title={f.originalName ?? f.storedName}
    >
      <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 8 }}>
        {new Date(f.uploadedAt).toLocaleString()}
      </div>

      {isImage(f) && (
        <img
          src={f.url}
          alt={f.originalName ?? f.storedName}
          style={{
            width: "100%",
            height: 160,
            objectFit: "cover",
            borderRadius: 10,
            display: "block",
          }}
        />
      )}

      {isPdf(f) && (
        <embed
          src={f.url}
          type="application/pdf"
          style={{
            width: "100%",
            height: 160,
            borderRadius: 10,
            border: "1px solid #ddd",
            display: "block",
          }}
        />
      )}

      {!isImage(f) && !isPdf(f) && (
        <div
          style={{
            height: 160,
            borderRadius: 10,
            border: "1px dashed #bbb",
            display: "grid",
            placeItems: "center",
            fontWeight: 700,
            letterSpacing: 1,
          }}
        >
          FILE
        </div>
      )}

      <div style={{ marginTop: 10, fontSize: 13, lineHeight: 1.2 }}>
        {f.originalName ?? f.storedName}
      </div>

      {f.senderName && (
        <div style={{ marginTop: 6, fontSize: 12, opacity: 0.7 }}>
          From: {f.senderName}
        </div>
      )}
    </a>
  );
}

export default function App() {
  const [files, setFiles] = useState<FileMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchFiles()
      .then((data) => setFiles(data))
      .catch((err) => setError(String(err)))
      .finally(() => setLoading(false));
  }, []);

  const { images, otherFiles } = useMemo(() => {
    const imgs = files.filter((f) => f.type === "image");
    const others = files.filter((f) => f.type !== "image"); // pdf + file
    return { images: imgs, otherFiles: others };
  }, [files]);

  return (
    <div style={{ padding: 20, maxWidth: 1100, margin: "0 auto" }}>
      <h2 style={{ marginTop: 0 }}>Files</h2>

      {loading && <p>Loading...</p>}
      {error && <p style={{ color: "crimson" }}>{error}</p>}

      {!loading && !error && files.length === 0 && (
        <p>No files yet. Send something to the Telegram bot 📎</p>
      )}

      {!loading && !error && files.length > 0 && (
        <>
          {/* Two columns layout */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: 16,
              marginTop: 12,
            }}
          >
            {/* Column 1: Images */}
            <section>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  marginBottom: 10,
                }}
              >
                <h3 style={{ margin: 0 }}>Images</h3>
                <span style={{ fontSize: 12, opacity: 0.7 }}>
                  {images.length}
                </span>
              </div>

              {images.length === 0 ? (
                <p style={{ opacity: 0.7, marginTop: 0 }}>No images yet.</p>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                    gap: 12,
                  }}
                >
                  {images.map((f) => (
                    <FileCard key={f.id} f={f} />
                  ))}
                </div>
              )}
            </section>

            {/* Column 2: Files */}
            <section>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  marginBottom: 10,
                }}
              >
                <h3 style={{ margin: 0 }}>Files</h3>
                <span style={{ fontSize: 12, opacity: 0.7 }}>
                  {otherFiles.length}
                </span>
              </div>

              {otherFiles.length === 0 ? (
                <p style={{ opacity: 0.7, marginTop: 0 }}>No files yet.</p>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                    gap: 12,
                  }}
                >
                  {otherFiles.map((f) => (
                    <FileCard key={f.id} f={f} />
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Simple responsive fallback: stack columns on narrow screens */}
          <div
            style={{
              marginTop: 0,
            }}
          />
          <style>
            {`
              @media (max-width: 900px) {
                body div[style*="grid-template-columns: repeat(2, minmax(0, 1fr))"] {
                  grid-template-columns: 1fr !important;
                }
              }
            `}
          </style>
        </>
      )}
    </div>
  );
}

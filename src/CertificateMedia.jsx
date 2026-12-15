export function getCleanPath(url) {
  return String(url || "").split("#")[0].split("?")[0].toLowerCase();
}

export function isImageUrl(url) {
  if (!url) return false;
  if (url.startsWith("data:image/")) return true;
  return /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/.test(getCleanPath(url));
}

export function isPdfUrl(url) {
  if (!url) return false;
  if (url.startsWith("data:application/pdf")) return true;
  const clean = getCleanPath(url);
  return clean.endsWith(".pdf") || clean.includes("/pdf/");
}

export function isTextUrl(url) {
  if (!url) return false;
  return getCleanPath(url).endsWith(".txt");
}

export function getDriveId(url) {
  if (!url || !url.includes("drive.google.com")) return null;
  const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/) || url.match(/[?&]id=([a-zA-Z0-9-_]+)/);
  return match ? match[1] : null;
}

export function getDocsId(url) {
  if (!url) return null;
  const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : null;
}

export function getFileName(url) {
  if (!url) return "Certificate";
  const clean = String(url).split("#")[0].split("?")[0];
  const segment = clean.split("/").pop() || "Certificate";
  try {
    return decodeURIComponent(segment).replace(/^\d{10,}-/, "");
  } catch {
    return segment.replace(/^\d{10,}-/, "");
  }
}

export function getFileExtension(url) {
  const clean = getCleanPath(url);
  const idx = clean.lastIndexOf(".");
  if (idx === -1) return "DOC";
  return clean.slice(idx + 1).toUpperCase();
}

export default function CertificateMedia({ url, title = "Certificate", compact = false }) {
  if (!url) return null;

  const height = compact ? 220 : 320;
  const driveId = getDriveId(url);
  const docsId = !driveId ? getDocsId(url) : null;

  return (
    <div className="media-embed cert-embed">
      <h4 className="media-label">📜 Certificate</h4>
      {isImageUrl(url) ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="cert-image-link"
          title="Open full image in new tab"
        >
          <img
            src={url}
            alt={`${title} certificate`}
            className={compact ? "cert-image compact" : "cert-image"}
          />
        </a>
      ) : isPdfUrl(url) ? (
        <>
          <iframe
            width="100%"
            height={height}
            src={url}
            title={`${title} certificate`}
            frameBorder="0"
          ></iframe>
          <div className="cert-embed-footer">
            <a href={url} target="_blank" rel="noopener noreferrer" className="doc-link cert-doc-link">
              📄 Open PDF ({getFileName(url)})
            </a>
          </div>
        </>
      ) : driveId ? (
        <iframe
          width="100%"
          height={height}
          src={`https://drive.google.com/file/d/${driveId}/preview`}
          title={`${title} certificate`}
          frameBorder="0"
        ></iframe>
      ) : docsId ? (
        <iframe
          width="100%"
          height={height}
          src={`https://docs.google.com/document/d/${docsId}/preview`}
          title={`${title} certificate`}
          frameBorder="0"
        ></iframe>
      ) : isTextUrl(url) ? (
        <>
          <iframe
            width="100%"
            height={compact ? 180 : 240}
            src={url}
            title={`${title} certificate`}
            frameBorder="0"
          ></iframe>
          <div className="cert-embed-footer">
            <a href={url} target="_blank" rel="noopener noreferrer" className="doc-link cert-doc-link">
              📄 Open Document ({getFileName(url)})
            </a>
          </div>
        </>
      ) : (
        <div className="cert-doc-card">
          <span className="cert-doc-badge">{getFileExtension(url)}</span>
          <span className="cert-doc-name">{getFileName(url)}</span>
          <a href={url} target="_blank" rel="noopener noreferrer" className="doc-link cert-doc-link">
            📄 View / Download Certificate
          </a>
        </div>
      )}
    </div>
  );
}

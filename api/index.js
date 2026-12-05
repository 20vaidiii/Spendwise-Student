const app = require("../backend/server");

module.exports = (req, res) => {
  const parsedUrl = new URL(req.url, "http://localhost");
  const vercelPath = parsedUrl.searchParams.get("__vercel_path");

  if (vercelPath !== null) {
    parsedUrl.searchParams.delete("__vercel_path");
    const qs = parsedUrl.searchParams.toString();
    const cleanPath = vercelPath.replace(/^\/+/, "");
    req.url = cleanPath
      ? `/api/${cleanPath}${qs ? `?${qs}` : ""}`
      : `/api${qs ? `?${qs}` : ""}`;
  }

  return app(req, res);
};

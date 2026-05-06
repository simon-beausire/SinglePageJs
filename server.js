const http = require("http");
const fs = require("fs");
const path = require("path");

const HOST = "127.0.0.1";
const PORT = 3000;
const SCORE_FILE = path.join(__dirname, "scores.csv");

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
};

function ensureScoreFile() {
  if (!fs.existsSync(SCORE_FILE)) {
    fs.writeFileSync(SCORE_FILE, "timestamp,name,score\n", "utf8");
  }
}

function sanitizePlayerName(name) {
  if (typeof name !== "string") {
    return "Anonyme";
  }

  const cleanName = name.replace(/,/g, " ").trim().slice(0, 24);
  return cleanName || "Anonyme";
}

function readScores() {
  ensureScoreFile();
  const content = fs.readFileSync(SCORE_FILE, "utf8").trim();
  const lines = content ? content.split("\n").slice(1) : [];

  return lines
    .map((line) => {
      if (!line.trim()) {
        return null;
      }

      const parts = line.split(",");

      // Backward compatibility: old format was timestamp,score
      if (parts.length === 2) {
        const score = Number(parts[1]);
        if (!Number.isFinite(score)) {
          return null;
        }

        return {
          timestamp: parts[0],
          name: "Anonyme",
          score,
        };
      }

      const score = Number(parts[2]);
      if (!Number.isFinite(score)) {
        return null;
      }

      return {
        timestamp: parts[0],
        name: sanitizePlayerName(parts[1]),
        score,
      };
    })
    .filter(Boolean);
}

function readHighScore() {
  const scores = readScores();

  return scores.reduce((max, entry) => {
    return entry.score > max ? entry.score : max;
  }, 0);
}

function readTopScores(limit = 3) {
  return readScores()
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => ({
      name: entry.name,
      score: entry.score,
      timestamp: entry.timestamp,
    }));
}

function saveScore(score, playerName) {
  ensureScoreFile();
  const safeName = sanitizePlayerName(playerName);
  const entry = `${new Date().toISOString()},${safeName},${score}\n`;
  fs.appendFileSync(SCORE_FILE, entry, "utf8");
  return readHighScore();
}

function serveStaticFile(filePath, res) {
  const extension = path.extname(filePath).toLowerCase();
  const contentType = mimeTypes[extension] || "application/octet-stream";

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Fichier introuvable");
      return;
    }

    res.writeHead(200, { "Content-Type": contentType });
    res.end(data);
  });
}

function readRequestBody(req, callback) {
  let body = "";
  req.on("data", (chunk) => {
    body += chunk;
  });

  req.on("end", () => {
    callback(body);
  });
}

const server = http.createServer((req, res) => {
  if (req.url === "/api/highscore" && req.method === "GET") {
    const highScore = readHighScore();
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ highScore }));
    return;
  }

  if (req.url === "/api/leaderboard" && req.method === "GET") {
    const top = readTopScores(3);
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ top }));
    return;
  }

  if (req.url === "/api/highscore" && req.method === "POST") {
    readRequestBody(req, (body) => {
      try {
        const payload = JSON.parse(body || "{}");
        const score = Number(payload.score);
        const playerName = sanitizePlayerName(payload.playerName);

        if (!Number.isFinite(score) || score < 0) {
          res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8",
          });
          res.end(JSON.stringify({ message: "Score invalide" }));
          return;
        }

        const highScore = saveScore(score, playerName);
        const top = readTopScores(3);
        res.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
        });
        res.end(JSON.stringify({ highScore, top }));
      } catch (error) {
        res.writeHead(400, {
          "Content-Type": "application/json; charset=utf-8",
        });
        res.end(JSON.stringify({ message: "Requete invalide" }));
      }
    });
    return;
  }

  const safeUrl = req.url === "/" ? "/index.html" : req.url;
  const filePath = path.join(__dirname, safeUrl);

  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Acces refuse");
    return;
  }

  serveStaticFile(filePath, res);
});

server.listen(PORT, HOST, () => {
  ensureScoreFile();
  console.log(`Serveur demarre sur http://${HOST}:${PORT}`);
});

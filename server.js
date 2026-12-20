const express = require("express");
const mongoose = require("mongoose");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const readingRoutes = require("./routes/readingRoutes");
const Reading = require("./models/Reading");
const fetchWeather = require("./utils/fetchWeather");

const app = express();

// Render est derrière un proxy : nécessaire pour identifier la vraie IP du visiteur
app.set("trust proxy", 1);

// Config (valeurs locales par défaut, variables d'environnement en production)
const PORT = process.env.PORT || 3000;
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/WeatherDB";
// Intervalle de collecte : 1 heure par défaut
const COLLECT_INTERVAL_MS =
  Number(process.env.COLLECT_INTERVAL_MS) || 60 * 60 * 1000;

// Sécurité : en-têtes HTTP protecteurs
app.use(helmet());

// Limite générale : 120 requêtes par minute et par IP sur l'API
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Trop de requêtes, réessayez dans une minute" },
});

// Limite stricte sur les écritures (POST fetch-now, DELETE) : 10 par minute et par IP
const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Trop d'actions, réessayez dans une minute" },
});

// Middlewares
app.use(express.json({ limit: "10kb" }));
app.use(express.static("public"));

// Routes API (avec limitation de débit)
app.use("/api", apiLimiter);
app.use("/api", (req, res, next) => {
  if (req.method === "POST" || req.method === "DELETE") {
    return writeLimiter(req, res, next);
  }
  next();
});
app.use("/api", readingRoutes);

// Tâche périodique : récupérer et stocker une lecture
async function fetchAndStore() {
  try {
    const data = await fetchWeather();
    const reading = await Reading.create(data);
    console.log(
      `[${new Date().toISOString()}] Lecture stockée : ${reading.temperature}°C, ${reading.humidity}%`,
    );
  } catch (err) {
    console.error("Erreur collecte automatique :", err.message);
  }
}

// Connexion à MongoDB puis démarrage du serveur
mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log("✅ Connecté à MongoDB");

    // Collecte automatique périodique
    setInterval(fetchAndStore, COLLECT_INTERVAL_MS);
    console.log(
      `⏱️ Collecte automatique toutes les ${COLLECT_INTERVAL_MS / 1000} s`,
    );

    app.listen(PORT, () => {
      console.log(`🚀 Serveur lancé sur http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ Erreur de connexion MongoDB :", err.message);
    process.exit(1);
  });

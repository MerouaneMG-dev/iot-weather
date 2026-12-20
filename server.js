const express = require("express");
const mongoose = require("mongoose");
const readingRoutes = require("./routes/readingRoutes");
const Reading = require("./models/Reading");
const fetchWeather = require("./utils/fetchWeather");

const app = express();

// Config (valeurs locales par défaut, variables d'environnement en production)
const PORT = process.env.PORT || 3000;
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/WeatherDB";

// Middlewares
app.use(express.json());
app.use(express.static("public"));

// Routes API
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

    // Collecte automatique toutes les heures
    setInterval(fetchAndStore, 60 * 60 * 1000);

    app.listen(PORT, () => {
      console.log(`🚀 Serveur lancé sur http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ Erreur de connexion MongoDB :", err.message);
    process.exit(1);
  });

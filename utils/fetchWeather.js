const axios = require("axios");

const API_URL = "https://api.open-meteo.com/v1/forecast";

// Coordonnées d'Alger
const LATITUDE = 36.75;
const LONGITUDE = 3.06;

async function fetchWeather() {
  const response = await axios.get(API_URL, {
    params: {
      latitude: LATITUDE,
      longitude: LONGITUDE,
      current: "temperature_2m,relative_humidity_2m",
    },
    timeout: 10000, // 10 s max, pour ne pas bloquer si l'API ne répond pas
  });

  const current = response.data.current;

  if (
    !current ||
    current.temperature_2m == null ||
    current.relative_humidity_2m == null
  ) {
    throw new Error("Réponse invalide de l'API Open-Meteo");
  }

  return {
    temperature: current.temperature_2m,
    humidity: current.relative_humidity_2m,
    timestamp: new Date(),
  };
}

module.exports = fetchWeather;

const axios = require("axios");

// Coordonnées d'Alger
const LATITUDE = 36.75;
const LONGITUDE = 3.06;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Source principale : Open-Meteo
async function fromOpenMeteo() {
  const response = await axios.get("https://api.open-meteo.com/v1/forecast", {
    params: {
      latitude: LATITUDE,
      longitude: LONGITUDE,
      current: "temperature_2m,relative_humidity_2m",
    },
    timeout: 8000,
  });

  const current = response.data.current;

  if (
    !current ||
    current.temperature_2m == null ||
    current.relative_humidity_2m == null
  ) {
    throw new Error("Réponse invalide de Open-Meteo");
  }

  return {
    temperature: current.temperature_2m,
    humidity: current.relative_humidity_2m,
  };
}

// Source de secours : MET Norway (exige un User-Agent identifiable)
async function fromMetNorway() {
  const response = await axios.get(
    "https://api.met.no/weatherapi/locationforecast/2.0/compact",
    {
      params: { lat: LATITUDE, lon: LONGITUDE },
      headers: {
        "User-Agent":
          "iot-weather-student-project/1.0 https://github.com/MerouaneMG-dev/iot-weather",
      },
      timeout: 8000,
    },
  );

  const details =
    response.data?.properties?.timeseries?.[0]?.data?.instant?.details;

  if (
    !details ||
    details.air_temperature == null ||
    details.relative_humidity == null
  ) {
    throw new Error("Réponse invalide de MET Norway");
  }

  return {
    temperature: details.air_temperature,
    humidity: details.relative_humidity,
  };
}

async function fetchWeather() {
  let data = null;

  // 1) Open-Meteo avec 3 essais (pauses de 0,7 s puis 1,5 s entre les essais)
  const pauses = [0, 700, 1500];
  for (let i = 0; i < pauses.length; i++) {
    if (pauses[i] > 0) await sleep(pauses[i]);
    try {
      data = await fromOpenMeteo();
      console.log("Source météo : Open-Meteo");
      break;
    } catch (err) {
      console.warn(`Open-Meteo essai ${i + 1}/3 échoué : ${err.message}`);
    }
  }

  // 2) Si Open-Meteo échoue toujours : source de secours
  if (!data) {
    data = await fromMetNorway();
    console.log("Source météo : MET Norway (secours)");
  }

  return {
    temperature: data.temperature,
    humidity: data.humidity,
    timestamp: new Date(),
  };
}

module.exports = fetchWeather;

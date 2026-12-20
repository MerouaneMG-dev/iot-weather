const express = require("express");
const mongoose = require("mongoose");
const Reading = require("../models/Reading");
const fetchWeather = require("../utils/fetchWeather");

const router = express.Router();

// POST /api/readings/fetch-now : récupérer et stocker une nouvelle lecture
router.post("/readings/fetch-now", async (req, res) => {
  try {
    const data = await fetchWeather();
    const reading = await Reading.create(data);
    res.status(201).json(reading);
  } catch (err) {
    console.error("Erreur fetch-now :", err.message);
    res
      .status(500)
      .json({ error: "Impossible de récupérer ou stocker la lecture" });
  }
});

// GET /api/readings/current : dernière lecture
router.get("/readings/current", async (req, res) => {
  try {
    const reading = await Reading.findOne().sort({ timestamp: -1 });
    if (!reading) {
      return res.status(404).json({ error: "Aucune lecture disponible" });
    }
    res.json(reading);
  } catch (err) {
    console.error("Erreur current :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// GET /api/readings/last24 : lectures des dernières 24 heures
router.get("/readings/last24", async (req, res) => {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const readings = await Reading.find({ timestamp: { $gte: since } }).sort({
      timestamp: -1,
    });
    res.json(readings);
  } catch (err) {
    console.error("Erreur last24 :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// GET /api/readings : toutes les lectures
router.get("/readings", async (req, res) => {
  try {
    const readings = await Reading.find().sort({ timestamp: -1 });
    res.json(readings);
  } catch (err) {
    console.error("Erreur readings :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// DELETE /api/readings/:id : supprimer une lecture
router.delete("/readings/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "ID invalide" });
    }

    const deleted = await Reading.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: "Lecture introuvable" });
    }

    res.json({ message: "Lecture supprimée", id });
  } catch (err) {
    console.error("Erreur delete :", err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

module.exports = router;

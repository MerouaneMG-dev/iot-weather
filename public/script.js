const currentTempEl = document.getElementById("current-temp");
const currentHumEl = document.getElementById("current-hum");
const currentTimeEl = document.getElementById("current-time");
const fetchBtn = document.getElementById("fetch-btn");
const messageEl = document.getElementById("message");
const last24Body = document.getElementById("last24-body");
const allBody = document.getElementById("all-body");

// ---------- Utilitaires ----------

function formatDate(iso) {
  return new Date(iso).toLocaleString("fr-FR");
}

function showMessage(text, type) {
  messageEl.textContent = text;
  messageEl.className = "message " + type;
}

function createCell(text) {
  const td = document.createElement("td");
  td.textContent = text;
  return td;
}

// Remplit un tableau avec une liste de lectures
function renderTable(tbody, readings, withDelete) {
  tbody.innerHTML = "";

  if (readings.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = withDelete ? 4 : 3;
    td.className = "empty";
    td.textContent = "Aucune lecture";
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  readings.forEach((r) => {
    const tr = document.createElement("tr");
    tr.appendChild(createCell(formatDate(r.timestamp)));
    tr.appendChild(createCell(r.temperature));
    tr.appendChild(createCell(r.humidity));

    if (withDelete) {
      const td = document.createElement("td");
      const btn = document.createElement("button");
      btn.className = "delete-btn";
      btn.textContent = "Supprimer";
      btn.dataset.id = r._id;
      td.appendChild(btn);
      tr.appendChild(td);
    }

    tbody.appendChild(tr);
  });
}

// ---------- Chargement des données ----------

async function loadCurrent() {
  try {
    const res = await fetch("/api/readings/current");
    if (!res.ok) {
      currentTempEl.textContent = "--";
      currentHumEl.textContent = "--";
      currentTimeEl.textContent = "Aucune lecture";
      return;
    }
    const reading = await res.json();
    currentTempEl.textContent = reading.temperature + " °C";
    currentHumEl.textContent = reading.humidity + " %";
    currentTimeEl.textContent = "Mesuré le " + formatDate(reading.timestamp);
  } catch (err) {
    showMessage("Erreur de chargement de la lecture actuelle", "error");
  }
}

async function loadLast24() {
  try {
    const res = await fetch("/api/readings/last24");
    const readings = await res.json();
    renderTable(last24Body, readings, false);
  } catch (err) {
    showMessage("Erreur de chargement des dernières 24h", "error");
  }
}

async function loadAll() {
  try {
    const res = await fetch("/api/readings");
    const readings = await res.json();
    renderTable(allBody, readings, true);
  } catch (err) {
    showMessage("Erreur de chargement de l'historique", "error");
  }
}

function refreshAll() {
  loadCurrent();
  loadLast24();
  loadAll();
}

// ---------- Actions ----------

async function fetchNow() {
  fetchBtn.disabled = true;
  fetchBtn.textContent = "Chargement...";
  messageEl.textContent = "";

  try {
    const res = await fetch("/api/readings/fetch-now", { method: "POST" });
    if (!res.ok) {
      throw new Error("Réponse " + res.status);
    }
    showMessage("Nouvelle lecture enregistrée ✅", "success");
    refreshAll();
  } catch (err) {
    showMessage("Échec de la récupération ❌", "error");
  } finally {
    fetchBtn.disabled = false;
    fetchBtn.textContent = "Fetch Now";
  }
}

async function deleteReading(id) {
  if (!confirm("Supprimer cette lecture ?")) return;

  try {
    const res = await fetch("/api/readings/" + id, { method: "DELETE" });
    if (!res.ok) {
      throw new Error("Réponse " + res.status);
    }
    showMessage("Lecture supprimée 🗑️", "success");
    refreshAll();
  } catch (err) {
    showMessage("Échec de la suppression ❌", "error");
  }
}

// ---------- Événements ----------

fetchBtn.addEventListener("click", fetchNow);

// Délégation d'événements : un seul listener pour tous les boutons "Supprimer"
allBody.addEventListener("click", (e) => {
  if (e.target.classList.contains("delete-btn")) {
    deleteReading(e.target.dataset.id);
  }
});

// Chargement initial
refreshAll();

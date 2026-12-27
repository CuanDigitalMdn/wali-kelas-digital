
const connectionStatus = document.getElementById("connectionStatus");
const syncIndicator = document.getElementById("syncIndicator");

function updateConnection() {
  if (navigator.onLine) {
    connectionStatus.textContent = "Perangkat terhubung ke internet";
    syncIndicator.style.color = "#16a34a";
  } else {
    connectionStatus.textContent = "Offline - data lokal tetap dapat digunakan";
    syncIndicator.style.color = "#dc2626";
  }
}

window.addEventListener("online", updateConnection);
window.addEventListener("offline", updateConnection);

updateConnection();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("./service-worker.js");
      console.log("Service Worker berhasil didaftarkan");
    } catch (error) {
      console.error("Service Worker gagal:", error);
    }
  });
}

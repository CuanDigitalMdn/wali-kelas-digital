
const connectionStatus = document.getElementById("connectionStatus");
const syncIndicator = document.getElementById("syncIndicator");

// Memeriksa koneksi internet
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

// Mendaftarkan Service Worker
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

// Membuat dan membuka database lokal
async function initializeLocalDatabase() {
  try {
    await WKDDatabase.openDatabase();

    console.log("Database lokal berhasil dibuat!");
    console.log("WaliKelasDigitalDB siap digunakan.");

  } catch (error) {
    console.error("Database gagal dibuat:", error);
  }
}

initializeLocalDatabase();

async function testLocalDatabase() {
  try {
    const testData = {
      id: "TEST-001",
      nis: "999001",
      name: "Siswa Uji Coba",
      classId: "KELAS-001"
    };

    await WKDDatabase.saveRecord("students", testData);

    const hasil = await WKDDatabase.getRecord(
      "students",
      "TEST-001"
    );

    console.log("Uji simpan berhasil:", hasil);

    await WKDDatabase.deleteRecord("students", "TEST-001");

    console.log("Uji hapus berhasil.");

  } catch (error) {
    console.error("Pengujian database gagal:", error);
  }
}

testLocalDatabase();


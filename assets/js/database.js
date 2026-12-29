
const DB_NAME = "WaliKelasDigitalDB";
const DB_VERSION = 2;

let dbInstance = null;

// ==========================================
// MEMBUKA DATABASE
// ==========================================

function openDatabase() {
  if (dbInstance) {
    return Promise.resolve(dbInstance);
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      const transaction = event.target.transaction;

      // DATA KELAS
      if (!db.objectStoreNames.contains("classes")) {
        const store = db.createObjectStore("classes", {
          keyPath: "id"
        });

        store.createIndex("name", "name", { unique: false });
        store.createIndex("academicYear", "academicYear", {
          unique: false
        });
      }

      // DATA SISWA
      let studentStore;

      if (!db.objectStoreNames.contains("students")) {
        studentStore = db.createObjectStore("students", {
          keyPath: "id"
        });

        studentStore.createIndex("classId", "classId", {
          unique: false
        });

        studentStore.createIndex("nis", "nis", {
          unique: false
        });
      } else {
        studentStore = transaction.objectStore("students");
      }

      if (!studentStore.indexNames.contains("nisn")) {
        studentStore.createIndex("nisn", "nisn", {
          unique: false
        });
      }

      // DATA ABSENSI
      if (!db.objectStoreNames.contains("attendance")) {
        const store = db.createObjectStore("attendance", {
          keyPath: "id"
        });

        store.createIndex("studentId", "studentId", {
          unique: false
        });

        store.createIndex("classId", "classId", {
          unique: false
        });

        store.createIndex("date", "date", {
          unique: false
        });

        store.createIndex("syncStatus", "syncStatus", {
          unique: false
        });
      }

      // ANTREAN SINKRONISASI
      if (!db.objectStoreNames.contains("syncQueue")) {
        const store = db.createObjectStore("syncQueue", {
          keyPath: "id"
        });

        store.createIndex("status", "status", {
          unique: false
        });

        store.createIndex("createdAt", "createdAt", {
          unique: false
        });
      }

      // PENGATURAN
      if (!db.objectStoreNames.contains("settings")) {
        db.createObjectStore("settings", {
          keyPath: "key"
        });
      }
    };

    request.onsuccess = () => {
      dbInstance = request.result;

      dbInstance.onversionchange = () => {
        dbInstance.close();
        dbInstance = null;
      };

      resolve(dbInstance);
    };

    request.onerror = () => reject(request.error);
  });
}

// ==========================================
// MENYIMPAN DATA LOKAL + ANTREAN
// ==========================================

async function saveRecord(storeName, data, options = {}) {
  if (!data || !data.id) {
    throw new Error("Data harus memiliki ID.");
  }

  const db = await openDatabase();

  const perluSinkronisasi =
    options.sync !== false &&
    ["classes", "students"].includes(storeName);

  return new Promise((resolve, reject) => {
    const namaStore = perluSinkronisasi
      ? [storeName, "syncQueue"]
      : [storeName];

    const transaction = db.transaction(namaStore, "readwrite");

    transaction.objectStore(storeName).put(data);

    if (perluSinkronisasi) {
      const waktuSekarang = new Date().toISOString();
      const queueId = `${storeName}:${data.id}`;
      const queueStore = transaction.objectStore("syncQueue");

      const requestQueue = queueStore.get(queueId);

      requestQueue.onsuccess = () => {
        const antreanLama = requestQueue.result;

        queueStore.put({
          id: queueId,
          entityType: storeName,
          recordId: data.id,
          action: "upsert",
          payload: data,
          status: "pending",
          attempts: antreanLama
            ? antreanLama.attempts || 0
            : 0,
          createdAt: antreanLama
            ? antreanLama.createdAt
            : waktuSekarang,
          updatedAt: waktuSekarang
        });
      };
    }

    transaction.oncomplete = () => resolve(true);

    transaction.onerror = () => {
      reject(transaction.error);
    };

    transaction.onabort = () => {
      reject(transaction.error || new Error(
        "Penyimpanan data dibatalkan."
      ));
    };
  });
}

// ==========================================
// MEMBACA DATA
// ==========================================

async function getAllRecords(storeName) {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readonly");
    const request = transaction.objectStore(storeName).getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getRecord(storeName, id) {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readonly");
    const request = transaction.objectStore(storeName).get(id);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// ==========================================
// MENGHAPUS DATA LOKAL
// CATATAN: PENGHAPUSAN FISIK BELUM DISINKRONKAN
// ==========================================

async function deleteRecord(storeName, id) {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    transaction.objectStore(storeName).delete(id);

    transaction.oncomplete = () => resolve(true);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

// ==========================================
// MENYIMPAN DATA DARI SERVER
// TIDAK MEMBUAT ANTREAN BARU
// ==========================================

async function simpanDataPusat(storeName, dataLokal) {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");

    transaction.objectStore(storeName).put(dataLokal);

    transaction.oncomplete = () => resolve(true);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

// ==========================================
// IMPOR DATA KELAS DARI GOOGLE SPREADSHEET
// ==========================================

async function simpanDataKelasPusat(dataKelas) {
  if (!Array.isArray(dataKelas)) {
    throw new Error("Format data kelas tidak valid.");
  }

  let jumlahTersimpan = 0;

  for (const item of dataKelas) {
    const dataLokal = {
      id: item.ID,
      name: item.Nama || "",
      grade: item.Tingkat || "",
      major: item.Jurusan || "",
      academicYear: item["Tahun Ajaran"] || "",
      homeroomTeacher: item["Guru Wali Kelas"] || "",
      createdAt: item["Tanggal Dibuat"] || "",
      updatedAt: item["Terakhir Diubah"] || ""
    };

    if (!dataLokal.id) continue;

    await simpanDataPusat("classes", dataLokal);
    jumlahTersimpan++;
  }

  return jumlahTersimpan;
}

// ==========================================
// IMPOR DATA SISWA DARI GOOGLE SPREADSHEET
// ==========================================

async function simpanDataSiswaPusat(dataSiswa) {
  if (!Array.isArray(dataSiswa)) {
    throw new Error("Format data siswa tidak valid.");
  }

  let jumlahTersimpan = 0;

  for (const item of dataSiswa) {
    const dataLokal = {
      id: item.ID,
      nisn: item.NISN || "",
      nis: item.NIS || "",
      name: item.Nama || "",
      gender: item["Jenis Kelamin"] || "",
      birthDate: item["Tanggal Lahir"] || "",
      classId: item.Kelas || "",
      createdAt: item["Tanggal Dibuat"] || "",
      updatedAt: item["Terakhir Diubah"] || ""
    };

    if (!dataLokal.id) continue;

    await simpanDataPusat("students", dataLokal);
    jumlahTersimpan++;
  }

  return jumlahTersimpan;
}

// ==========================================
// FUNGSI YANG DAPAT DIAKSES APP.JS
// ==========================================

window.WKDDatabase = {
  openDatabase,
  saveRecord,
  getAllRecords,
  getRecord,
  deleteRecord,
  simpanDataKelasPusat,
  simpanDataSiswaPusat
};

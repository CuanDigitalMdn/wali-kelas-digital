
const DB_NAME = "WaliKelasDigitalDB";
const DB_VERSION = 2;

let dbInstance = null;

function openDatabase() {
  if (dbInstance) {
    return Promise.resolve(dbInstance);
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      // Data kelas
      if (!db.objectStoreNames.contains("classes")) {
        const store = db.createObjectStore("classes", {
          keyPath: "id"
        });

        store.createIndex("name", "name", {
          unique: false
        });

        store.createIndex("academicYear", "academicYear", {
          unique: false
        });
      }

      // Data siswa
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
        studentStore = request.transaction.objectStore("students");
      }

      if (!studentStore.indexNames.contains("nisn")) {
        studentStore.createIndex("nisn", "nisn", {
          unique: false
        });
      }

      // Data absensi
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

      // Antrean sinkronisasi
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

      // Pengaturan aplikasi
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

async function saveRecord(storeName, data) {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    transaction.objectStore(storeName).put(data);

    transaction.oncomplete = () => resolve(true);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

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

window.WKDDatabase = {
  openDatabase,
  saveRecord,
  getAllRecords,
  getRecord,
  deleteRecord
};

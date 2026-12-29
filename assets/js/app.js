
const connectionStatus = document.getElementById("connectionStatus");
const syncIndicator = document.getElementById("syncIndicator");

// ======================================
// 1. STATUS KONEKSI
// ======================================

function updateConnection() {
  if (connectionStatus && syncIndicator) {
    if (navigator.onLine) {
      connectionStatus.textContent = "Perangkat terhubung ke internet";
      syncIndicator.style.color = "#16a34a";
    } else {
      connectionStatus.textContent = "Offline - data lokal tetap dapat digunakan";
      syncIndicator.style.color = "#dc2626";
    }
  }
}

window.addEventListener("online", updateConnection);
window.addEventListener("offline", updateConnection);
updateConnection();

// ======================================
// 2. NAVIGASI HALAMAN
// ======================================

function showPage(pageId) {
  const dashboard = document.getElementById("dashboardPage");

  if (dashboard) {
    dashboard.style.display =
      pageId === "dashboardPage" ? "block" : "none";
  }

  document.querySelectorAll(".module-section").forEach(section => {
    section.classList.toggle("active", section.id === pageId);
  });

  if (pageId === "classesPage") renderClasses();
  if (pageId === "studentsPage") renderStudents();
}

window.showPage = showPage;

// ======================================
// 3. FUNGSI BANTUAN
// ======================================

function createCell(value) {
  const cell = document.createElement("td");
  cell.textContent = value ?? "-";
  return cell;
}

function createId() {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return "WKD-" + Date.now() + "-" +
    Math.random().toString(16).slice(2);
}

// ======================================
// 4. FORM KELAS: MODE TAMBAH / EDIT
// ======================================

function resetClassForm() {
  const form = document.getElementById("classForm");
  if (!form) return;

  form.reset();

  document.getElementById("classId").value = "";

  document.getElementById("classFormTitle").textContent =
    "Tambah Kelas";

  document.getElementById("classSubmitButton").textContent =
    "Simpan Kelas";
}

document.getElementById("classForm").addEventListener("reset", () => {
  document.getElementById("classId").value = "";

  document.getElementById("classFormTitle").textContent =
    "Tambah Kelas";

  document.getElementById("classSubmitButton").textContent =
    "Simpan Kelas";
});

// ======================================
// 5. DATA KELAS
// ======================================

async function renderClasses() {
  const classes = await WKDDatabase.getAllRecords("classes");
  const tbody = document.getElementById("classTableBody");

  if (!tbody) return;

  tbody.replaceChildren();

  if (classes.length === 0) {
    const row = document.createElement("tr");
    const cell = createCell("Belum ada data kelas.");

    cell.colSpan = 5;
    cell.className = "empty-state";

    row.appendChild(cell);
    tbody.appendChild(row);

  } else {
    classes.forEach((item, index) => {
      const row = document.createElement("tr");

      row.appendChild(createCell(index + 1));
      row.appendChild(createCell(item.name));
      row.appendChild(createCell(item.academicYear));
      row.appendChild(createCell(item.homeroomTeacher));

      const actionCell = document.createElement("td");

      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.textContent = "Edit";
      editButton.className = "btn-edit";

      editButton.addEventListener("click", () => {
        editClass(item.id);
      });

      actionCell.appendChild(editButton);
      row.appendChild(actionCell);

      tbody.appendChild(row);
    });
  }

  await updateDashboard();
  await updateClassOptions();
}

// ======================================
// 6. SIMPAN / PERBARUI KELAS
// ======================================

document.getElementById("classForm").addEventListener("submit", async event => {
  event.preventDefault();

  const idLama = document.getElementById("classId").value.trim();

  let dataLama = null;

  if (idLama) {
    dataLama = await WKDDatabase.getRecord("classes", idLama);

    if (!dataLama) {
      alert("Data kelas yang akan diperbarui tidak ditemukan.");
      resetClassForm();
      return;
    }
  }

  const data = {
    id: idLama || createId(),
    name: document.getElementById("className").value.trim(),
    grade: document.getElementById("classGrade").value,
    major: document.getElementById("classMajor").value.trim(),
    academicYear: document.getElementById("academicYear").value.trim(),
    homeroomTeacher: document.getElementById("homeroomTeacher").value.trim(),
    createdAt: dataLama
      ? dataLama.createdAt
      : new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (!data.name || !data.grade || !data.academicYear) {
    alert("Nama kelas, tingkat, dan tahun ajaran wajib diisi.");
    return;
  }

  try {
    await WKDDatabase.saveRecord("classes", data);

    alert(
      idLama
        ? "Data kelas berhasil diperbarui dan masuk antrean sinkronisasi."
        : "Data kelas berhasil disimpan dan masuk antrean sinkronisasi."
    );

    resetClassForm();

    await renderClasses();
    await perbaruiJumlahDataLokal();

  } catch (error) {
    console.error("Gagal menyimpan kelas:", error);
    alert("Data kelas gagal disimpan: " + error.message);
  }
});

// ======================================
// 7. EDIT KELAS
// ======================================

async function editClass(id) {
  try {
    const item = await WKDDatabase.getRecord("classes", id);

    if (!item) {
      alert("Data kelas tidak ditemukan.");
      return;
    }

    document.getElementById("classId").value = item.id;
    document.getElementById("className").value = item.name || "";
    document.getElementById("classGrade").value = item.grade || "";
    document.getElementById("classMajor").value = item.major || "";
    document.getElementById("academicYear").value =
      item.academicYear || "";

    document.getElementById("homeroomTeacher").value =
      item.homeroomTeacher || "";

    document.getElementById("classFormTitle").textContent =
      "Edit Data Kelas";

    document.getElementById("classSubmitButton").textContent =
      "Perbarui Kelas";

    document.getElementById("classForm").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {
    console.error("Gagal membuka data kelas:", error);
    alert("Data kelas gagal dibuka.");
  }
}

window.editClass = editClass;

// ======================================
// 8. PILIHAN KELAS PADA FORM SISWA
// ======================================

async function updateClassOptions() {
  const classes = await WKDDatabase.getAllRecords("classes");
  const select = document.getElementById("studentClass");

  if (!select) return;

  const previousValue = select.value;

  select.replaceChildren();

  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = "Pilih kelas";

  select.appendChild(defaultOption);

  classes.forEach(item => {
    const option = document.createElement("option");

    option.value = item.id;
    option.textContent = item.name;

    select.appendChild(option);
  });

  if (classes.some(item => item.id === previousValue)) {
    select.value = previousValue;
  }
}

// ======================================
// 9. DATA SISWA
// ======================================

async function renderStudents() {
  const students = await WKDDatabase.getAllRecords("students");
  const classes = await WKDDatabase.getAllRecords("classes");

  const tbody = document.getElementById("studentTableBody");
  const searchInput = document.getElementById("studentSearch");

  if (!tbody) return;

  const keyword = searchInput
    ? searchInput.value.trim().toLowerCase()
    : "";

  tbody.replaceChildren();

  const filteredStudents = students.filter(student => {
    return (
      (student.name || "").toLowerCase().includes(keyword) ||
      (student.nisn || "").toLowerCase().includes(keyword) ||
      (student.nis || "").toLowerCase().includes(keyword)
    );
  });

  if (filteredStudents.length === 0) {
    const row = document.createElement("tr");

    const cell = createCell(
      students.length === 0
        ? "Belum ada data siswa."
        : "Data siswa tidak ditemukan."
    );

    cell.colSpan = 7;
    cell.className = "empty-state";

    row.appendChild(cell);
    tbody.appendChild(row);

  } else {
    filteredStudents.forEach((student, index) => {
      const row = document.createElement("tr");

      const classData = classes.find(
        item => item.id === student.classId
      );

      row.appendChild(createCell(index + 1));
      row.appendChild(createCell(student.nisn));
      row.appendChild(createCell(student.nis));
      row.appendChild(createCell(student.name));
      row.appendChild(createCell(student.gender));

      row.appendChild(
        createCell(classData ? classData.name : "Tidak ditemukan")
      );

      const actionCell = document.createElement("td");

      const editButton = document.createElement("button");
      editButton.textContent = "Edit";
      editButton.className = "btn-edit";
      editButton.type = "button";

      editButton.addEventListener("click", () => {
        editStudent(student.id);
      });

      const deleteButton = document.createElement("button");
      deleteButton.textContent = "Hapus";
      deleteButton.className = "btn-delete";
      deleteButton.type = "button";

      deleteButton.addEventListener("click", () => {
        deleteStudent(student.id);
      });

      actionCell.append(editButton, deleteButton);
      row.appendChild(actionCell);

      tbody.appendChild(row);
    });
  }

  const totalStudents = document.getElementById("totalStudents");

  if (totalStudents) {
    totalStudents.textContent = students.length;
  }

  await updateDashboard();
}

// ======================================
// 10. SIMPAN SISWA
// ======================================

document.getElementById("studentForm").addEventListener("submit", async event => {
  event.preventDefault();

  const id = document.getElementById("studentId").value;
  const nisn = document.getElementById("studentNisn").value.trim();
  const nis = document.getElementById("studentNis").value.trim();

  const students = await WKDDatabase.getAllRecords("students");

  if (!/^\d{10}$/.test(nisn)) {
    alert("NISN harus terdiri dari 10 digit angka.");
    return;
  }

  const duplicate = students.find(student =>
    student.nisn === nisn && student.id !== id
  );

  if (duplicate) {
    alert("NISN tersebut sudah digunakan siswa lain.");
    return;
  }

  const data = {
    id: id || createId(),
    nisn,
    nis,
    name: document.getElementById("studentName").value.trim(),
    gender: document.getElementById("studentGender").value,
    birthDate: document.getElementById("studentBirth").value,
    classId: document.getElementById("studentClass").value,
    updatedAt: new Date().toISOString()
  };

  try {
    await WKDDatabase.saveRecord("students", data);

    alert(
      id
        ? "Data siswa berhasil diperbarui!"
        : "Data siswa berhasil disimpan!"
    );

    event.target.reset();

    document.getElementById("studentId").value = "";
    document.getElementById("studentFormTitle").textContent = "Tambah Siswa";

    await renderStudents();
    await perbaruiJumlahDataLokal();

  } catch (error) {
    console.error("Gagal menyimpan siswa:", error);
    alert("Data siswa gagal disimpan.");
  }
});

// ======================================
// 11. EDIT SISWA
// ======================================

async function editStudent(id) {
  const student = await WKDDatabase.getRecord("students", id);

  if (!student) {
    alert("Data siswa tidak ditemukan.");
    return;
  }

  document.getElementById("studentId").value = student.id;
  document.getElementById("studentNisn").value = student.nisn || "";
  document.getElementById("studentNis").value = student.nis || "";
  document.getElementById("studentName").value = student.name || "";
  document.getElementById("studentGender").value = student.gender || "";
  document.getElementById("studentBirth").value = student.birthDate || "";
  document.getElementById("studentClass").value = student.classId || "";

  document.getElementById("studentFormTitle").textContent = "Edit Data Siswa";

  document.getElementById("studentForm").scrollIntoView({
    behavior: "smooth"
  });
}

// ======================================
// 12. HAPUS SISWA
// ======================================

async function deleteStudent(id) {
  const confirmed = confirm("Yakin ingin menghapus data siswa ini?");

  if (!confirmed) return;

  try {
    await WKDDatabase.deleteRecord("students", id);

    alert("Data siswa berhasil dihapus.");

    await renderStudents();
    await perbaruiJumlahDataLokal();

  } catch (error) {
    console.error("Gagal menghapus siswa:", error);
    alert("Data siswa gagal dihapus.");
  }
}

// ======================================
// 13. PENCARIAN SISWA
// ======================================

document.getElementById("studentSearch").addEventListener(
  "input",
  renderStudents
);

// ======================================
// 14. DASHBOARD
// ======================================

async function updateDashboard() {
  const classes = await WKDDatabase.getAllRecords("classes");
  const students = await WKDDatabase.getAllRecords("students");

  const totalClasses = document.getElementById("totalClasses");
  const totalStudents = document.getElementById("totalStudents");
  const dashboardClass = document.getElementById("dashboardClass");
  const dashboardYear = document.getElementById("dashboardYear");

  if (totalClasses) totalClasses.textContent = classes.length;
  if (totalStudents) totalStudents.textContent = students.length;

  if (classes.length > 0) {
    if (dashboardClass) {
      dashboardClass.textContent = classes[0].name;
    }

    if (dashboardYear) {
      dashboardYear.textContent = classes[0].academicYear;
    }
  } else {
    if (dashboardClass) dashboardClass.textContent = "Belum diatur";
    if (dashboardYear) dashboardYear.textContent = "Belum diatur";
  }
}

// ======================================
// 15. INISIALISASI DATABASE
// ======================================

async function initializeLocalDatabase() {
  try {
    await WKDDatabase.openDatabase();

    console.log("Database lokal berhasil dibuka.");
    console.log("WaliKelasDigitalDB siap digunakan.");

    await renderClasses();
    await renderStudents();

  } catch (error) {
    console.error("Database gagal dibuka:", error);
    alert("Database lokal gagal dibuka. Periksa Console.");
  }
}

// ======================================
// 16. SERVICE WORKER
// ======================================

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("./service-worker.js");
      console.log("Service Worker berhasil didaftarkan.");
    } catch (error) {
      console.error("Service Worker gagal:", error);
    }
  });
}

// ======================================
// 17. SISTEM LOGIN DAN KEAMANAN SESI
// ======================================

const WKD_API_URL =
  "https://wali-kelas-api.cuandigitalmdn2025.workers.dev";

const WKD_TOKEN_KEY = "WKD_TOKEN";
const WKD_EXPIRY_KEY = "WKD_EXPIRES_AT";

let aplikasiSudahDibuka = false;
let sedangMemeriksaSesi = false;
let sedangMengirimAntrean = false;

// ======================================
// 18. TAMPILAN LOGIN DAN APLIKASI
// ======================================

function tampilkanLogin(pesan = "") {
  document.getElementById("loginPage").style.display = "flex";
  document.getElementById("appShell").style.display = "none";
  document.getElementById("loginMessage").textContent = pesan;
}

async function bukaAplikasi(data = {}) {
  document.getElementById("loginPage").style.display = "none";
  document.getElementById("appShell").style.display = "block";

  if (data.nama) {
    document.getElementById("profileName").textContent = data.nama;
  }

  if (!aplikasiSudahDibuka) {
    aplikasiSudahDibuka = true;
    await initializeLocalDatabase();
  }
}

function hapusSesiLokal() {
  sessionStorage.removeItem(WKD_TOKEN_KEY);
  sessionStorage.removeItem(WKD_EXPIRY_KEY);
}

// ======================================
// 19. PEMERIKSAAN SESI
// ======================================

async function periksaSesi() {
  const token = sessionStorage.getItem(WKD_TOKEN_KEY);

  if (!token) {
    tampilkanLogin();
    return false;
  }

  if (!navigator.onLine) {
    const expiry = Number(
      sessionStorage.getItem(WKD_EXPIRY_KEY)
    );

    if (expiry && Date.now() < expiry) {
      await bukaAplikasi();
      return true;
    }

    tampilkanLogin(
      "Hubungkan internet untuk memeriksa sesi login."
    );

    return false;
  }

  try {
    const response = await fetch(WKD_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify({
        aksi: "validasi_sesi",
        token: token
      })
    });

    const hasil = await response.json();

    if (hasil.valid === true) {
      await bukaAplikasi();
      return true;
    }

    hapusSesiLokal();

    tampilkanLogin("Sesi berakhir. Silakan login kembali.");

    return false;

  } catch (error) {
    console.error("Pemeriksaan sesi gagal:", error);

    const expiry = Number(
      sessionStorage.getItem(WKD_EXPIRY_KEY)
    );

    if (!navigator.onLine && expiry && Date.now() < expiry) {
      await bukaAplikasi();
      return true;
    }

    tampilkanLogin(
      "Tidak dapat menghubungi server. Periksa koneksi internet."
    );

    return false;
  }
}

// ======================================
// 20. PROSES LOGIN
// ======================================

document.getElementById("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();
  const passwordInput = document.getElementById("loginPassword");
  const password = passwordInput.value;
  const button = document.getElementById("loginButton");
  const message = document.getElementById("loginMessage");

  button.disabled = true;
  button.textContent = "Memeriksa akun...";
  message.textContent = "";

  try {
    const response = await fetch(WKD_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify({
        aksi: "login",
        email: email,
        password: password,
        perangkat: navigator.userAgent
      })
    });

    const hasil = await response.json();

    if (!hasil.berhasil || !hasil.token) {
      message.textContent =
        hasil.pesan || "Email atau password salah.";

      return;
    }

    sessionStorage.setItem(WKD_TOKEN_KEY, hasil.token);

    if (hasil.waktuKedaluwarsa) {
      const expiry = Date.parse(hasil.waktuKedaluwarsa);

      if (!Number.isNaN(expiry)) {
        sessionStorage.setItem(
          WKD_EXPIRY_KEY,
          String(expiry)
        );
      }
    }

    passwordInput.value = "";

    document.getElementById("profileName").textContent =
      hasil.nama || "Administrator";

    await bukaAplikasi(hasil);

    console.log("Login berhasil.");

  } catch (error) {
    console.error("Login gagal:", error);

    message.textContent =
      "Server tidak dapat dihubungi. Periksa internet.";

  } finally {
    button.disabled = false;
    button.textContent = "Masuk ke Aplikasi";
  }
});

// ======================================
// 21. LIHAT / SEMBUNYIKAN PASSWORD
// ======================================

document.getElementById("togglePassword").addEventListener("click", () => {
  const input = document.getElementById("loginPassword");
  const button = document.getElementById("togglePassword");

  const terlihat = input.type === "password";

  input.type = terlihat ? "text" : "password";
  button.textContent = terlihat ? "🙈" : "👁";

  button.setAttribute(
    "aria-label",
    terlihat ? "Sembunyikan password" : "Lihat password"
  );
});

// ======================================
// 22. LOGOUT
// ======================================

document.getElementById("logoutButton").addEventListener("click", async () => {
  const token = sessionStorage.getItem(WKD_TOKEN_KEY);

  if (!confirm("Apakah Anda yakin ingin keluar dari aplikasi?")) {
    return;
  }

  if (token && navigator.onLine) {
    try {
      await fetch(WKD_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify({
          aksi: "logout",
          token: token
        })
      });
    } catch (error) {
      console.error("Logout server gagal:", error);
    }
  }

  hapusSesiLokal();
  aplikasiSudahDibuka = false;

  document.getElementById("loginForm").reset();

  tampilkanLogin("Anda telah keluar dari aplikasi.");
});

// ======================================
// 23. PEMERIKSAAN SESI SAAT ONLINE
// ======================================

window.addEventListener("online", async () => {
  if (sessionStorage.getItem(WKD_TOKEN_KEY)) {
    await periksaSesi();
  }
});

// ======================================
// 24. INISIALISASI AUTENTIKASI
// ======================================

async function mulaiAutentikasi() {
  if (sedangMemeriksaSesi) return;

  sedangMemeriksaSesi = true;

  try {
    await periksaSesi();
  } finally {
    sedangMemeriksaSesi = false;
  }
}

mulaiAutentikasi();

// ======================================
// 25. KIRIM ANTREAN KE GOOGLE SPREADSHEET
// ======================================

async function kirimAntreanSinkronisasi() {
  if (sedangMengirimAntrean) {
    return {
      berhasil: false,
      pesan: "Proses sinkronisasi sedang berjalan."
    };
  }

  const token = sessionStorage.getItem(WKD_TOKEN_KEY);

  if (!token) {
    return {
      berhasil: false,
      pesan: "Sesi login tidak ditemukan."
    };
  }

  if (!navigator.onLine) {
    return {
      berhasil: false,
      pesan: "Perangkat sedang offline."
    };
  }

  sedangMengirimAntrean = true;

  let jumlahBerhasil = 0;

  try {
    const semuaAntrean =
      await WKDDatabase.getAllRecords("syncQueue");

    const antrean = semuaAntrean.filter(item =>
      item.status === "pending" ||
      item.status === "failed"
    );

    if (antrean.length === 0) {
      console.log("Tidak ada antrean untuk dikirim.");

      return {
        berhasil: true,
        jumlah: 0
      };
    }

    console.log("Jumlah antrean yang akan dikirim:", antrean.length);

    for (const item of antrean) {
      if (!navigator.onLine) {
        throw new Error("Koneksi internet terputus.");
      }

      const jenisData =
        item.entityType === "classes"
          ? "KELAS"
          : item.entityType === "students"
            ? "SISWA"
            : null;

      if (!jenisData) {
        throw new Error(
          "Jenis antrean tidak dikenal: " + item.entityType
        );
      }

      if (!item.payload || !item.recordId) {
        throw new Error(
          "Isi antrean tidak lengkap. ID antrean: " + item.id
        );
      }

      try {
        const response = await fetch(WKD_API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "text/plain;charset=utf-8"
          },
          body: JSON.stringify({
            aksi: "sinkronisasi_data",
            token: token,
            jenis_data: jenisData,
            data: item.payload
          })
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.berhasil) {
          throw new Error(
            hasil.pesan || "Server gagal menyimpan data."
          );
        }

        await WKDDatabase.deleteRecord(
          "syncQueue",
          item.id
        );

        jumlahBerhasil++;

        console.log("Data berhasil dikirim:", {
          jenisData: jenisData,
          id: item.recordId,
          aksi: hasil.aksi
        });

      } catch (errorItem) {
        const antreanGagal = {
          ...item,
          status: "failed",
          attempts: Number(item.attempts || 0) + 1,
          updatedAt: new Date().toISOString(),
          lastError: errorItem.message
        };

        try {
          await WKDDatabase.saveRecord(
            "syncQueue",
            antreanGagal
          );
        } catch (simpanError) {
          console.error(
            "Gagal memperbarui status antrean:",
            simpanError
          );
        }

        throw errorItem;
      }
    }

    console.log(
      "Semua antrean berhasil dikirim:",
      jumlahBerhasil
    );

    await perbaruiJumlahDataLokal();

    return {
      berhasil: true,
      jumlah: jumlahBerhasil
    };

  } catch (error) {
    console.error("Pengiriman antrean gagal:", error);

    return {
      berhasil: false,
      jumlah: jumlahBerhasil,
      pesan: error.message
    };

  } finally {
    sedangMengirimAntrean = false;
  }
}

// ======================================
// 26. SINKRONISASI DATA AWAL DARI SERVER
// ======================================

async function sinkronisasiDataAwal() {
  try {
    const token = sessionStorage.getItem(WKD_TOKEN_KEY);

    if (!token) {
      throw new Error("Sesi login tidak ditemukan.");
    }

    if (!navigator.onLine) {
      throw new Error("Perangkat sedang offline.");
    }

    const hasilAntrean = await kirimAntreanSinkronisasi();

    if (!hasilAntrean.berhasil) {
      throw new Error(
        "Pengiriman data lokal gagal: " + hasilAntrean.pesan
      );
    }

    console.log(
      "Antrean lokal berhasil diproses:",
      hasilAntrean.jumlah
    );

    console.log("Mengambil data dari server...");

    const response = await fetch(WKD_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify({
        aksi: "ambil_data_awal",
        token: token
      })
    });

    const hasil = await response.json();

    if (!response.ok || !hasil.berhasil) {
      throw new Error(
        hasil.pesan || "Gagal mengambil data server."
      );
    }

    const kelasPusat = hasil.data.kelas || [];
    const siswaPusat = hasil.data.siswa || [];

    const jumlahKelas =
      await WKDDatabase.simpanDataKelasPusat(kelasPusat);

    const kelasLokal =
      await WKDDatabase.getAllRecords("classes");

    const daftarIdKelas = new Set(
      kelasLokal.map(item => String(item.id))
    );

    const siswaValid = siswaPusat.filter(item =>
      item.ID &&
      item.Kelas &&
      daftarIdKelas.has(String(item.Kelas))
    );

    const siswaTidakValid =
      siswaPusat.length - siswaValid.length;

    const jumlahSiswa =
      await WKDDatabase.simpanDataSiswaPusat(siswaValid);

    // PERBAIKAN:
    // saveRecord membutuhkan properti id.
    // key tetap dipertahankan karena digunakan
    // sebagai identitas record pada store settings.

    await WKDDatabase.saveRecord("settings", {
      id: "lastSyncAt",
      key: "lastSyncAt",
      value: new Date().toISOString()
    });

    await renderClasses();
    await renderStudents();

    console.log("SINKRONISASI SELESAI", {
      antreanTerkirim: hasilAntrean.jumlah,
      kelasDariServer: kelasPusat.length,
      kelasTersimpan: jumlahKelas,
      siswaDariServer: siswaPusat.length,
      siswaTersimpan: jumlahSiswa,
      siswaTidakValid: siswaTidakValid
    });

    await perbaruiJumlahDataLokal();
    await tampilkanSinkronisasiTerakhir();

    return true;

  } catch (error) {
    console.error("SINKRONISASI GAGAL:", error);

    alert("Sinkronisasi gagal: " + error.message);

    return false;
  }
}

// ======================================
// 27. TOMBOL SINKRONISASI DASHBOARD
// ======================================

async function jalankanSinkronisasi() {
  const tombol = document.getElementById("syncButton");
  const informasi = document.getElementById("syncInfo");

  if (!tombol || tombol.disabled) return;

  tombol.disabled = true;
  tombol.textContent = "⏳ Menyinkronkan...";

  if (informasi) {
    informasi.textContent = "Mengirim dan mengambil data...";
  }

  try {
    const berhasil = await sinkronisasiDataAwal();

    if (berhasil) {
      const waktu = new Date().toLocaleString("id-ID");

      if (informasi) {
        informasi.textContent = "Terakhir sinkron: " + waktu;
      }

      tombol.textContent = "✓ Sinkronisasi Selesai";

    } else {
      if (informasi) {
        informasi.textContent =
          "Sinkronisasi gagal. Silakan coba lagi.";
      }

      tombol.textContent = "🔄 Coba Sinkronisasi Lagi";
    }

  } catch (error) {
    if (informasi) {
      informasi.textContent = "Sinkronisasi gagal.";
    }

    tombol.textContent = "🔄 Coba Sinkronisasi Lagi";

    console.error(error);

  } finally {
    tombol.disabled = false;
  }
}

window.jalankanSinkronisasi = jalankanSinkronisasi;

// ======================================
// 28. PANEL STATUS SINKRONISASI
// ======================================

function perbaruiStatusKoneksi() {
  const indikator = document.getElementById("connectionIndicator");
  const teks = document.getElementById("connectionText");

  if (!indikator || !teks) return;

  const online = navigator.onLine;

  indikator.classList.toggle("online", online);
  indikator.classList.toggle("offline", !online);

  teks.textContent = online ? "Online" : "Offline";
}

async function perbaruiJumlahDataLokal() {
  try {
    const kelas = await WKDDatabase.getAllRecords("classes");
    const siswa = await WKDDatabase.getAllRecords("students");
    const antrean = await WKDDatabase.getAllRecords("syncQueue");

    const totalKelas = document.getElementById("syncTotalClasses");
    const totalSiswa = document.getElementById("syncTotalStudents");

    if (totalKelas) totalKelas.textContent = kelas.length;
    if (totalSiswa) totalSiswa.textContent = siswa.length;

    const jumlahAntrean = document.getElementById("syncPendingCount");

    if (jumlahAntrean) {
      jumlahAntrean.textContent = antrean.length;
    }

  } catch (error) {
    console.error("Gagal membaca jumlah data lokal:", error);
  }
}

async function tampilkanSinkronisasiTerakhir() {
  const informasi = document.getElementById("syncInfo");

  if (!informasi) return;

  try {
    const pengaturan =
      await WKDDatabase.getRecord("settings", "lastSyncAt");

    informasi.textContent = pengaturan?.value
      ? "Terakhir sinkron: " +
        new Date(pengaturan.value).toLocaleString("id-ID")
      : "Sinkronisasi belum dilakukan";

  } catch (error) {
    console.error("Gagal membaca waktu sinkronisasi:", error);
  }
}

async function inisialisasiPanelSinkronisasi() {
  perbaruiStatusKoneksi();

  await perbaruiJumlahDataLokal();
  await tampilkanSinkronisasiTerakhir();

  window.addEventListener("online", perbaruiStatusKoneksi);
  window.addEventListener("offline", perbaruiStatusKoneksi);
}

window.perbaruiStatusKoneksi = perbaruiStatusKoneksi;
window.perbaruiJumlahDataLokal = perbaruiJumlahDataLokal;
window.tampilkanSinkronisasiTerakhir = tampilkanSinkronisasiTerakhir;
window.inisialisasiPanelSinkronisasi = inisialisasiPanelSinkronisasi;

inisialisasiPanelSinkronisasi();

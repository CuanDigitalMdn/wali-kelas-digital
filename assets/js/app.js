
const connectionStatus = document.getElementById("connectionStatus");
const syncIndicator = document.getElementById("syncIndicator");

// ======================================
// 1. STATUS KONEKSI
// ======================================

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

// ======================================
// 2. NAVIGASI HALAMAN
// ======================================

function showPage(pageId) {
  document.getElementById("dashboardPage").style.display =
    pageId === "dashboardPage" ? "block" : "none";

  document.querySelectorAll(".module-section").forEach(section => {
    section.classList.toggle("active", section.id === pageId);
  });

  if (pageId === "classesPage") {
    renderClasses();
  }

  if (pageId === "studentsPage") {
    renderStudents();
  }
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

  return "WKD-" + Date.now() + "-" + Math.random().toString(16).slice(2);
}

// ======================================
// 4. DATA KELAS
// ======================================

async function renderClasses() {
  const classes = await WKDDatabase.getAllRecords("classes");
  const tbody = document.getElementById("classTableBody");

  tbody.replaceChildren();

  if (classes.length === 0) {
    const row = document.createElement("tr");
    const cell = createCell("Belum ada data kelas.");
    cell.colSpan = 4;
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

      tbody.appendChild(row);
    });
  }

  await updateDashboard();
  await updateClassOptions();
}

document.getElementById("classForm").addEventListener("submit", async event => {
  event.preventDefault();

  const data = {
    id: createId(),
    name: document.getElementById("className").value.trim(),
    grade: document.getElementById("classGrade").value,
    major: document.getElementById("classMajor").value.trim(),
    academicYear: document.getElementById("academicYear").value.trim(),
    homeroomTeacher: document.getElementById("homeroomTeacher").value.trim(),
    createdAt: new Date().toISOString()
  };

  try {
    await WKDDatabase.saveRecord("classes", data);

    alert("Data kelas berhasil disimpan!");

    event.target.reset();

    await renderClasses();
  } catch (error) {
    console.error("Gagal menyimpan kelas:", error);
    alert("Data kelas gagal disimpan.");
  }
});

// ======================================
// 5. PILIHAN KELAS PADA FORM SISWA
// ======================================

async function updateClassOptions() {
  const classes = await WKDDatabase.getAllRecords("classes");
  const select = document.getElementById("studentClass");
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
// 6. DATA SISWA
// ======================================

async function renderStudents() {
  const students = await WKDDatabase.getAllRecords("students");
  const classes = await WKDDatabase.getAllRecords("classes");

  const tbody = document.getElementById("studentTableBody");
  const keyword = document.getElementById("studentSearch").value
    .trim()
    .toLowerCase();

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

      const classData = classes.find(item => item.id === student.classId);

      row.appendChild(createCell(index + 1));
      row.appendChild(createCell(student.nisn));
      row.appendChild(createCell(student.nis));
      row.appendChild(createCell(student.name));
      row.appendChild(createCell(student.gender));
      row.appendChild(createCell(classData ? classData.name : "Tidak ditemukan"));

      const actionCell = document.createElement("td");

      const editButton = document.createElement("button");
      editButton.textContent = "Edit";
      editButton.className = "btn-edit";
      editButton.addEventListener("click", () => editStudent(student.id));

      const deleteButton = document.createElement("button");
      deleteButton.textContent = "Hapus";
      deleteButton.className = "btn-delete";
      deleteButton.addEventListener("click", () => deleteStudent(student.id));

      actionCell.append(editButton, deleteButton);
      row.appendChild(actionCell);

      tbody.appendChild(row);
    });
  }

  document.getElementById("totalStudents").textContent = students.length;

  await updateDashboard();
}

// ======================================
// 7. SIMPAN SISWA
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

    alert(id ? "Data siswa berhasil diperbarui!" : "Data siswa berhasil disimpan!");

    event.target.reset();
    document.getElementById("studentId").value = "";
    document.getElementById("studentFormTitle").textContent = "Tambah Siswa";

    await renderStudents();
  } catch (error) {
    console.error("Gagal menyimpan siswa:", error);
    alert("Data siswa gagal disimpan.");
  }
});

// ======================================
// 8. EDIT SISWA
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
// 9. HAPUS SISWA
// ======================================

async function deleteStudent(id) {
  const confirmed = confirm("Yakin ingin menghapus data siswa ini?");

  if (!confirmed) return;

  try {
    await WKDDatabase.deleteRecord("students", id);

    alert("Data siswa berhasil dihapus.");

    await renderStudents();
  } catch (error) {
    console.error("Gagal menghapus siswa:", error);
    alert("Data siswa gagal dihapus.");
  }
}

// ======================================
// 10. PENCARIAN SISWA
// ======================================

document.getElementById("studentSearch").addEventListener("input", renderStudents);

// ======================================
// 11. DASHBOARD
// ======================================

async function updateDashboard() {
  const classes = await WKDDatabase.getAllRecords("classes");
  const students = await WKDDatabase.getAllRecords("students");

  document.getElementById("totalClasses").textContent = classes.length;
  document.getElementById("totalStudents").textContent = students.length;

  if (classes.length > 0) {
    document.getElementById("dashboardClass").textContent = classes[0].name;
    document.getElementById("dashboardYear").textContent = classes[0].academicYear;
  } else {
    document.getElementById("dashboardClass").textContent = "Belum diatur";
    document.getElementById("dashboardYear").textContent = "Belum diatur";
  }
}

// ======================================
// 12. INISIALISASI DATABASE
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

initializeLocalDatabase();

// ======================================
// 13. SERVICE WORKER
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

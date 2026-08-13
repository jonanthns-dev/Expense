import { useEffect, useState } from "react";
import "./App.css";

const CATEGORY_ICONS = {
    Makanan: "🍜",
    Transportasi: "🚗",
    Tagihan: "🧾",
    Hiburan: "🎬",
    Belanja: "🛍️",
    Lainnya: "✳️",
};

const MONTH_NAMES = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function getMonthKey(dateStr) {
    return dateStr ? dateStr.slice(0, 7) : "";
}

function formatMonthLabel(monthKey) {
    const [year, month] = monthKey.split("-");
    const monthName = MONTH_NAMES[parseInt(month, 10) - 1] || "";
    return `${monthName} ${year}`;
}

const CURRENT_MONTH_KEY = new Date().toISOString().slice(0, 7);

function getPreviousMonthKey(monthKey) {
    const [year, month] = monthKey.split("-").map(Number);
    const prevDate = new Date(year, month - 2, 1);
    const prevYear = prevDate.getFullYear();
    const prevMonth = String(prevDate.getMonth() + 1).padStart(2, "0");
    return `${prevYear}-${prevMonth}`;
}

const PREVIOUS_MONTH_KEY = getPreviousMonthKey(CURRENT_MONTH_KEY);
const CURRENT_YEAR = CURRENT_MONTH_KEY.slice(0, 4);

function formatRupiah(amount) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    }).format(amount);
}

function App() {
    const [expenses, setExpenses] = useState([]);

    const [form, setForm] = useState({
        name: "",
        amount: "",
        category: "",
        date: "",
        note: "",
    });

    const [editingId, setEditingId] = useState(null);

    const [searchTerm, setSearchTerm] = useState("");
    const [filterCategory, setFilterCategory] = useState("");
    const [selectedYear, setSelectedYear] = useState(CURRENT_YEAR);
    const [selectedMonth, setSelectedMonth] = useState(CURRENT_MONTH_KEY);

    // =========================
    // AMBIL DATA
    // =========================

    useEffect(() => {
        fetchExpenses();
    }, []);

    function fetchExpenses() {
        fetch("http://127.0.0.1:8000/api/expenses")
            .then((response) => response.json())
            .then((data) => {
                setExpenses(data.data);
            })
            .catch((error) => {
                console.error("Error expenses:", error);
            });
    }

    // =========================
    // FORM
    // =========================

    function handleChange(e) {
        const { name, value } = e.target;

        setForm({
            ...form,
            [name]: value,
        });
    }

    function handleSubmit(e) {
        e.preventDefault();

        const url = editingId
            ? `http://127.0.0.1:8000/api/expenses/${editingId}`
            : "http://127.0.0.1:8000/api/expenses";

        const method = editingId ? "PUT" : "POST";

        fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify({
                ...form,
                amount: Number(form.amount),
            }),
        })
            .then((response) => response.json())
            .then((data) => {
                if (data.success) {
                    if (editingId) {
                        setExpenses((prev) =>
                            prev.map((expense) =>
                                expense.id === editingId
                                    ? data.data
                                    : expense
                            )
                        );
                    } else {
                        setExpenses((prev) => [
                            data.data,
                            ...prev,
                        ]);
                    }

                    resetForm();
                }
            })
            .catch((error) => {
                console.error("Error:", error);
            });
    }

    function resetForm() {
        setForm({
            name: "",
            amount: "",
            category: "",
            date: "",
            note: "",
        });

        setEditingId(null);
    }

    // =========================
    // EDIT
    // =========================

    function handleEdit(expense) {
        setEditingId(expense.id);

        setForm({
            name: expense.name,
            amount: expense.amount,
            category: expense.category,
            date: expense.date,
            note: expense.note || "",
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    }

    // =========================
    // DELETE
    // =========================

    function handleDelete(id) {
        const confirmDelete = window.confirm(
            "Apakah kamu yakin ingin menghapus pengeluaran ini?"
        );

        if (!confirmDelete) {
            return;
        }

        fetch(`http://127.0.0.1:8000/api/expenses/${id}`, {
            method: "DELETE",
            headers: {
                Accept: "application/json",
            },
        })
            .then((response) => response.json())
            .then((data) => {
                if (data.success) {
                    setExpenses((prev) =>
                        prev.filter(
                            (expense) => expense.id !== id
                        )
                    );
                }
            })
            .catch((error) => {
                console.error("Error delete:", error);
            });
    }

    // =========================
    // FILTER & RIWAYAT TAHUNAN / BULANAN
    // =========================

    const yearlyHistory = Object.values(
        expenses.reduce((acc, expense) => {
            const year = getMonthKey(expense.date).slice(0, 4);

            if (!year) {
                return acc;
            }

            if (!acc[year]) {
                acc[year] = { year, total: 0, count: 0 };
            }

            acc[year].total += Number(expense.amount);
            acc[year].count += 1;

            return acc;
        }, {})
    ).sort((a, b) => b.year.localeCompare(a.year));

    const monthlyHistory = Object.values(
        expenses.reduce((acc, expense) => {
            const key = getMonthKey(expense.date);

            if (!key) {
                return acc;
            }

            if (!acc[key]) {
                acc[key] = { key, total: 0, count: 0 };
            }

            acc[key].total += Number(expense.amount);
            acc[key].count += 1;

            return acc;
        }, {})
    ).sort((a, b) => b.key.localeCompare(a.key));

    // Chip bulan yang ditampilkan menyesuaikan tahun yang sedang dipilih
    const monthChipsForYear =
        selectedYear === "all"
            ? monthlyHistory
            : monthlyHistory.filter((month) =>
                  month.key.startsWith(selectedYear)
              );

    const thisMonthTotal =
        monthlyHistory.find((month) => month.key === CURRENT_MONTH_KEY)
            ?.total || 0;

    const previousMonthTotal =
        monthlyHistory.find((month) => month.key === PREVIOUS_MONTH_KEY)
            ?.total || 0;

    function handleSelectYear(year) {
        setSelectedYear(year);
        setSelectedMonth("all");
    }

    function handleSelectMonth(monthKey) {
        setSelectedMonth(monthKey);
    }

    // Label periode aktif, dipakai di beberapa tempat (judul kategori,
    // teks jumlah catatan, pesan kosong) supaya konsisten
    function getPeriodLabel() {
        if (selectedMonth !== "all") {
            return formatMonthLabel(selectedMonth);
        }

        if (selectedYear !== "all") {
            return `Tahun ${selectedYear}`;
        }

        return null;
    }

    const periodLabel = getPeriodLabel();

    // Pengeluaran yang sudah difilter berdasarkan tahun & bulan yang dipilih
    // (dipakai bersama untuk daftar riwayat & breakdown kategori)
    const expensesInSelectedMonth = expenses.filter((expense) => {
        const monthKey = getMonthKey(expense.date);

        if (!monthKey) {
            return false;
        }

        if (selectedMonth !== "all") {
            return monthKey === selectedMonth;
        }

        if (selectedYear !== "all") {
            return monthKey.startsWith(selectedYear);
        }

        return true;
    });

    // Breakdown kategori dihitung ulang tiap kali tahun/bulan yang dipilih
    // berubah, jadi selalu sesuai dengan periode yang sedang aktif.
    const categoryBreakdown = Object.values(
        expensesInSelectedMonth.reduce((acc, expense) => {
            const key = expense.category || "Lainnya";

            if (!acc[key]) {
                acc[key] = { category: key, total: 0, count: 0 };
            }

            acc[key].total += Number(expense.amount);
            acc[key].count += 1;

            return acc;
        }, {})
    ).sort((a, b) => b.total - a.total);

    const filteredExpenses = expensesInSelectedMonth.filter((expense) => {
        const matchesCategory = filterCategory
            ? expense.category === filterCategory
            : true;

        const matchesSearch = searchTerm
            ? expense.name
                  .toLowerCase()
                  .includes(searchTerm.toLowerCase()) ||
              (expense.note || "")
                  .toLowerCase()
                  .includes(searchTerm.toLowerCase())
            : true;

        return matchesCategory && matchesSearch;
    });

    return (
        <div className="app">
            {/* HEADER */}

            <header className="header">
                <div className="header-inner">
                    <div className="header-text">
                        <p className="eyebrow">Catatan Keuangan Bulanan</p>
                        <h1>Buku Kas Pribadi</h1>
                      
                    </div>
                    
                </div>
            </header>

            <main className="container">

                {/* SUMMARY */}

                <section className="summary-grid">

                    <div className="summary-card">
                        <span>Total Pengeluaran Bulan Ini</span>
                        <h2>
                            {formatRupiah(thisMonthTotal)}
                        </h2>
                    </div>

                    <div className="summary-card">
                        <span>Bulan Kemarin</span>
                        <h2>
                            {formatRupiah(previousMonthTotal)}
                        </h2>
                    </div>

                </section>

                {/* FORM */}

                <section className="card">

                    <div className="card-header">
                        <h2>
                            {editingId
                                ? "Edit Pengeluaran"
                                : "Tambah Pengeluaran"}
                        </h2>
                    </div>

                    <form
                        className="expense-form"
                        onSubmit={handleSubmit}
                    >

                        <div className="form-group">
                            <label>
                                Nama Pengeluaran
                            </label>

                            <input
                                type="text"
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                placeholder="Contoh: Makan Siang"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Nominal</label>

                            <input
                                type="number"
                                name="amount"
                                value={form.amount}
                                onChange={handleChange}
                                placeholder="Contoh: 25000"
                                min="0"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Kategori</label>

                            <select
                                name="category"
                                value={form.category}
                                onChange={handleChange}
                                required
                            >
                                <option value="">
                                    Pilih kategori
                                </option>

                                <option value="Makanan">
                                    🍜 Makanan
                                </option>

                                <option value="Transportasi">
                                    🚗 Transportasi
                                </option>

                                <option value="Tagihan">
                                    🧾 Tagihan
                                </option>

                                <option value="Hiburan">
                                    🎬 Hiburan
                                </option>

                                <option value="Belanja">
                                    🛍️ Belanja
                                </option>

                                <option value="Lainnya">
                                    ✳️ Lainnya
                                </option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Tanggal</label>

                            <input
                                type="date"
                                name="date"
                                value={form.date}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group full">
                            <label>Catatan</label>

                            <textarea
                                name="note"
                                value={form.note}
                                onChange={handleChange}
                                placeholder="Catatan tambahan..."
                            />
                        </div>

                        <div className="form-actions">

                            <button
                                className="btn-primary"
                                type="submit"
                            >
                                {editingId
                                    ? "Simpan Perubahan"
                                    : "Tambah Pengeluaran"}
                            </button>

                            {editingId && (
                                <button
                                    className="btn-secondary"
                                    type="button"
                                    onClick={resetForm}
                                >
                                    Batal
                                </button>
                            )}

                        </div>

                    </form>

                </section>

                {/* CATEGORY */}

                <section className="card">

                    <div className="card-header">
                        <h2>
                            Pengeluaran Berdasarkan Kategori
                        </h2>
                        <span className="filter-count" style={{ margin: 0 }}>
                            {periodLabel || "Semua waktu"}
                        </span>
                    </div>

                    <div className="category-grid">

                        {categoryBreakdown.length === 0 ? (
                            <p className="empty">
                                Belum ada pengeluaran
                                {periodLabel && ` di ${periodLabel}`}
                                .
                            </p>
                        ) : (
                            categoryBreakdown.map((category) => (
                                <div
                                    className="category-card"
                                    data-category={category.category}
                                    key={category.category}
                                >
                                    <span className="cat-icon">
                                        {CATEGORY_ICONS[category.category] || "•"}
                                    </span>

                                    <span>
                                        {category.category}
                                    </span>

                                    <strong>
                                        {formatRupiah(
                                            category.total
                                        )}
                                    </strong>
                                </div>
                            ))
                        )}

                    </div>

                </section>

                {/* EXPENSE LIST */}

                <section className="card">

                    <div className="card-header">
                        <h2>Riwayat Pengeluaran</h2>

                        <select
                            className="year-select"
                            value={selectedYear}
                            onChange={(e) =>
                                handleSelectYear(e.target.value)
                            }
                        >
                          

                            {yearlyHistory.map((year) => (
                                <option
                                    key={year.year}
                                    value={year.year}
                                >
                                    {year.year}
                                    {year.year === CURRENT_YEAR &&
                                        " (Tahun Ini)"}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="month-chips">

                        <button
                            className={
                                "month-chip" +
                                (selectedMonth === "all"
                                    ? " active"
                                    : "")
                            }
                            onClick={() =>
                                handleSelectMonth("all")
                            }
                        >
                            <span className="month-chip-label">
                                Semua Bulan
                            </span>
                        </button>

                        {monthChipsForYear.map((month) => (
                            <button
                                key={month.key}
                                className={
                                    "month-chip" +
                                    (selectedMonth === month.key
                                        ? " active"
                                        : "") +
                                    (month.key === CURRENT_MONTH_KEY
                                        ? " is-current"
                                        : "")
                                }
                                onClick={() =>
                                    handleSelectMonth(month.key)
                                }
                            >
                                <span className="month-chip-label">
                                    {formatMonthLabel(month.key)}
                                    {month.key ===
                                        CURRENT_MONTH_KEY &&
                                        " • Bulan Ini"}
                                </span>
                                <span className="month-chip-total">
                                    {formatRupiah(month.total)}
                                </span>
                            </button>
                        ))}

                    </div>

                    <div className="filter-bar">

                        <input
                            type="text"
                            placeholder="Cari nama atau catatan..."
                            value={searchTerm}
                            onChange={(e) =>
                                setSearchTerm(e.target.value)
                            }
                        />

                        <select
                            value={filterCategory}
                            onChange={(e) =>
                                setFilterCategory(e.target.value)
                            }
                        >
                            <option value="">Semua kategori</option>
                            <option value="Makanan">🍜 Makanan</option>
                            <option value="Transportasi">🚗 Transportasi</option>
                            <option value="Tagihan">🧾 Tagihan</option>
                            <option value="Hiburan">🎬 Hiburan</option>
                            <option value="Belanja">🛍️ Belanja</option>
                            <option value="Lainnya">✳️ Lainnya</option>
                        </select>

                    </div>

                    {(searchTerm ||
                        filterCategory ||
                        selectedMonth !== "all" ||
                        selectedYear !== "all") && (
                        <p className="filter-count">
                            Menampilkan {filteredExpenses.length} dari{" "}
                            {expensesInSelectedMonth.length} catatan
                        </p>
                    )}

                    <div className="expense-list">

                        {filteredExpenses.length === 0 ? (
                            <p className="empty">
                                {expenses.length === 0
                                    ? "Belum ada catatan. Tambahkan pengeluaran pertamamu lewat form di atas."
                                    : periodLabel &&
                                      !searchTerm &&
                                      !filterCategory
                                    ? `Belum ada pengeluaran tercatat untuk ${periodLabel}.`
                                    : "Tidak ada catatan yang cocok dengan pencarian ini."}
                            </p>
                        ) : (
                            filteredExpenses.map((expense) => (
                                <div
                                    className="expense-item"
                                    key={expense.id}
                                >
                                    <div className="expense-top">

                                        <div className="expense-info">
                                            <h3>
                                                {expense.name}
                                            </h3>
                                        </div>

                                        <div className="expense-right">
                                            <strong>
                                                {formatRupiah(
                                                    expense.amount
                                                )}
                                            </strong>
                                        </div>

                                    </div>

                                    <div className="expense-meta">

                                        <span
                                            data-category={expense.category}
                                        >
                                            {CATEGORY_ICONS[expense.category] || ""}{" "}
                                            {expense.category}
                                        </span>

                                        <small>
                                            {expense.date}
                                        </small>

                                    </div>

                                    {expense.note && (
                                        <div className="expense-info">
                                            <p>
                                                {expense.note}
                                            </p>
                                        </div>
                                    )}

                                    <div className="actions">

                                        <button
                                            className="btn-edit"
                                            onClick={() =>
                                                handleEdit(
                                                    expense
                                                )
                                            }
                                        >
                                            Edit
                                        </button>

                                        <button
                                            className="btn-delete"
                                            onClick={() =>
                                                handleDelete(
                                                    expense.id
                                                )
                                            }
                                        >
                                            Hapus
                                        </button>

                                    </div>

                                </div>
                            ))
                        )}

                    </div>

                </section>

            </main>
        </div>
    );
}

export default App;
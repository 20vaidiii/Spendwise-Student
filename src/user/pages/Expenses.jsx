
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

import {
  FaPlus,
  FaReceipt,
  FaMoneyBillWave,
  FaChartLine,
  FaWallet,
  FaTrash,
  FaSearch,
  FaUtensils,
  FaBus,
  FaShoppingBag,
  FaGamepad,
  FaGraduationCap,
  FaHome,
  FaBolt,
  FaMobileAlt,
  FaBook,
  FaEllipsisH,
  FaTimes,
  FaCalendarAlt,
  FaCoins,
  FaImage,
  FaEye,
  FaFolderOpen,
  FaCloudUploadAlt,
  FaEdit,
  FaSave,
} from "react-icons/fa";

import { useExpenses } from "../../context/ExpenseContext";
import { useAuth } from "../../context/AuthContext";
import VoiceExpenseInput from "../../components/voice/VoiceExpenseInput";

const ReceiptScanner = lazy(() =>
  import("../../components/receipt/ReceiptScanner")
);

import {
  saveReceipt,
  getUserReceipts,
  deleteUserReceipt,
} from "../../utils/receiptDB";

// Expense categories
const categories = [
  { name: "Food", icon: FaUtensils, color: "#F59E0B" },
  { name: "Transport", icon: FaBus, color: "#3B82F6" },
  { name: "Shopping", icon: FaShoppingBag, color: "#EC4899" },
  { name: "Entertainment", icon: FaGamepad, color: "#8B5CF6" },
  { name: "Education", icon: FaGraduationCap, color: "#10B981" },
  { name: "Hostel/Rent", icon: FaHome, color: "#F97316" },
  { name: "Electricity", icon: FaBolt, color: "#EAB308" },
  { name: "Mobile Recharge", icon: FaMobileAlt, color: "#06B6D4" },
  { name: "Stationery", icon: FaBook, color: "#6366F1" },
  { name: "Other", icon: FaEllipsisH, color: "#64748B" },
];

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const getUserIdentifier = (user) =>
  user?.uuid || user?.id || user?.uid || user?._id || user?.email || null;

const getExpenseId = (expense) =>
  expense?._id || expense?.id || null;

// MongoDB receipt ID
const getReceiptId = (receipt) =>
  receipt?._id || receipt?.id || null;

// Cloudinary image URL
const getReceiptImage = (receipt) =>
  receipt?.imageUrl || receipt?.imageURL || null;

const getLocalDate = (daysAgo = 0) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getExpenseDateValue = (date) => {
  if (!date) return getLocalDate();

  const value = String(date);

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return getLocalDate();
  }

  return [
    parsed.getFullYear(),
    String(parsed.getMonth() + 1).padStart(2, "0"),
    String(parsed.getDate()).padStart(2, "0"),
  ].join("-");
};

// Convert voice transcript into expense details
const parseVoiceExpense = (transcript) => {
  const text = transcript.toLowerCase();

  const amountMatch = text.match(
    /(?:₹\s*)?(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rupees?|rs\.?|inr|रुपये?|रुपया)?/i
  );

  const amount = amountMatch
    ? Number(amountMatch[1].replace(/,/g, ""))
    : "";

  const categoryKeywords = {
    Food: [
      "food", "meal", "lunch", "dinner", "snacks",
      "mess", "khana", "खाना", "भोजन", "नाश्ता",
    ],
    Transport: [
      "bus", "auto", "cab", "taxi", "petrol",
      "fuel", "transport", "travel", "यात्रा", "बस",
    ],
    Shopping: [
      "shopping", "clothes", "dress", "shoes",
      "कपड़े", "खरीदारी",
    ],
    Entertainment: [
      "movie", "game", "entertainment", "cinema",
      "फिल्म", "मनोरंजन",
    ],
    Education: [
      "education", "college fee", "course", "tuition",
      "शिक्षा", "कॉलेज फीस",
    ],
    "Hostel/Rent": [
      "hostel", "rent", "room", "किराया", "हॉस्टल",
    ],
    Electricity: [
      "electricity", "electric bill", "light bill",
      "बिजली", "बिजली बिल",
    ],
    "Mobile Recharge": [
      "mobile recharge", "recharge", "phone recharge",
      "मोबाइल रिचार्ज", "रिचार्ज",
    ],
    Stationery: [
      "stationery", "books", "book", "pen", "notebook",
      "किताब", "पेन", "कॉपी",
    ],
  };

  let category = "";

  for (const [categoryName, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some((keyword) => text.includes(keyword))) {
      category = categoryName;
      break;
    }
  }

  let date = getLocalDate();

  if (/\byesterday\b/.test(text)) {
    date = getLocalDate(1);
  }

  return {
    amount,
    category,
    date,
    description: transcript.trim(),
  };
};

const getMonthKey = (dateString) => {
  if (!dateString) return "Unknown";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;
};

const formatMonth = (monthKey) => {
  if (monthKey === "Unknown") return "Other Dates";

  const [year, month] = monthKey.split("-");

  return new Date(
    Number(year),
    Number(month) - 1,
    1
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
};

const Expenses = () => {
  const { user } = useAuth();
  const userId = getUserIdentifier(user);
  const expenseFormRef = useRef(null);
  const receiptScannerRef = useRef(null);

  const {
    expenses = [],
    totalExpenses = 0,
    averageExpense = 0,
    monthlyIncome = 0,
    currentSavings = 0,
    addExpense,
    updateExpense,
    deleteExpense,
  } = useExpenses();

  const [showForm, setShowForm] = useState(false);
  useEffect(() => {
    if (showForm) {
      const timer = setTimeout(() => {
        expenseFormRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 400);
  
      return () => clearTimeout(timer);
    }
  }, [showForm]);
  const [showScanner, setShowScanner] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [pendingReceipt, setPendingReceipt] = useState(null);

  const [receipts, setReceipts] = useState([]);
  const [receiptsLoading, setReceiptsLoading] = useState(true);
  const [receiptError, setReceiptError] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const [editingExpenseId, setEditingExpenseId] = useState(null);

  const [formData, setFormData] = useState({
    category: "",
    amount: "",
    description: "",
    date: getLocalDate(),
  });

  // Load receipts from MongoDB.
  // The backend returns imageUrl, not a local File object.
  const loadReceipts = async () => {
    if (!userId) {
      setReceipts([]);
      setReceiptsLoading(false);
      return;
    }

    try {
      setReceiptsLoading(true);
      setReceiptError("");

      const savedReceipts = await getUserReceipts();

      setReceipts(
        Array.isArray(savedReceipts) ? savedReceipts : []
      );
    } catch (error) {
      console.error("Receipt loading error:", error);
      setReceiptError("Unable to load your saved receipts.");
    } finally {
      setReceiptsLoading(false);
    }
  };

  useEffect(() => {
    loadReceipts();
  }, [userId]);

  // Fill form using receipt scanner results.
  const handleReceiptExtract = ({
    amount,
    date,
    description,
    image,
  }) => {
    setEditingExpenseId(null);
    setPendingReceipt(image || null);

    setFormData({
      category: "",
      amount: amount ? String(amount) : "",
      date: date || getLocalDate(),
      description: description || "Scanned payment",
    });

    setFormError("");
    setSuccessMessage("");
    setShowForm(true);
    setShowScanner(false);
  };

  // Fill form using voice recognition.
  const handleVoiceTranscript = (transcript) => {
    const parsed = parseVoiceExpense(transcript);

    setFormData((previous) => ({
      ...previous,
      amount: parsed.amount
        ? String(parsed.amount)
        : previous.amount,
      category: parsed.category || previous.category,
      date: parsed.date,
      description: parsed.description,
    }));

    setFormError("");
    setSuccessMessage("");
    setShowForm(true);
    setShowScanner(false);
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError("");
    setSuccessMessage("");
  };

  const resetForm = () => {
    setFormData({
      category: "",
      amount: "",
      description: "",
      date: getLocalDate(),
    });

    setFormError("");
    setPendingReceipt(null);
    setEditingExpenseId(null);
  };

  // Edit an existing expense.
  const handleEditExpense = (expense) => {
    const expenseId = getExpenseId(expense);

    if (!expenseId) {
      alert("Expense ID is missing. Please refresh and try again.");
      return;
    }

    setEditingExpenseId(expenseId);

    setFormData({
      category: expense.category || "",
      amount: String(expense.amount || ""),
      description: expense.description || "",
      date: getExpenseDateValue(expense.date || expense.createdAt),
    });

    setPendingReceipt(null);
    setFormError("");
    setSuccessMessage("");
    setShowForm(true);
    setShowScanner(false);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const validateForm = () => {
    if (!formData.category) {
      setFormError("Please select an expense category.");
      return false;
    }

    if (
      !formData.amount ||
      !Number.isFinite(Number(formData.amount)) ||
      Number(formData.amount) <= 0
    ) {
      setFormError("Please enter a valid amount.");
      return false;
    }

    if (!formData.description.trim()) {
      setFormError("Please enter a description.");
      return false;
    }

    if (!formData.date) {
      setFormError("Please select an expense date.");
      return false;
    }

    return true;
  };

  // Add or update expense.
  const handleSubmitExpense = async (event) => {
    event.preventDefault();

    if (isSaving || !validateForm()) return;

    try {
      setIsSaving(true);
      setFormError("");
      setSuccessMessage("");

      const expenseData = {
        category: formData.category,
        amount: Number(formData.amount),
        description: formData.description.trim(),
        date: formData.date,
      };

      // UPDATE EXISTING EXPENSE
      if (editingExpenseId) {
        const result = await updateExpense(
          editingExpenseId,
          expenseData
        );

        if (!result || result.success === false) {
          setFormError(
            result?.message || "Unable to update expense."
          );
          return;
        }

        setSuccessMessage("Expense updated successfully!");

        resetForm();
        setShowForm(false);
        return;
      }

      // ADD NEW EXPENSE
      const result = await addExpense(expenseData);

      if (!result || result.success === false) {
        setFormError(
          result?.message || "Unable to add expense."
        );
        return;
      }

      // Save receipt only after expense is successfully added.
      if (pendingReceipt) {
        try {
          if (
            !(pendingReceipt instanceof File) &&
            !(pendingReceipt instanceof Blob)
          ) {
            throw new Error("The selected receipt image is invalid. Please scan it again.");
          }

          await saveReceipt({
            image: pendingReceipt,
            amount: Number(formData.amount),
            date: formData.date,
            description: formData.description.trim(),
            category: formData.category,
          });

          await loadReceipts();

          setSuccessMessage(
            "Expense added and payment receipt saved successfully!"
          );
        } catch (receiptError) {
          console.error("Receipt saving error:", receiptError);

          setSuccessMessage(
            "Expense added successfully, but receipt saving failed. Please try uploading the receipt again."
          );
        }
      } else {
        setSuccessMessage("Expense added successfully!");
      }

      resetForm();
      setShowForm(false);
    } catch (error) {
      console.error("Expense saving error:", error);

      setFormError(
        error?.message || "Something went wrong. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Delete expense from MongoDB.
  const handleDeleteExpense = async (id) => {
    if (!id) {
      alert("Expense ID is missing. Please refresh the page and try again.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this expense?"
    );

    if (!confirmed) return;

    try {
      const result = await deleteExpense(id);

      if (!result || result.success === false) {
        alert(result?.message || "Unable to delete expense.");
        return;
      }

      setSuccessMessage("Expense deleted successfully!");
    } catch (error) {
      console.error("Expense deletion error:", error);
      alert(error?.message || "Unable to delete expense.");
    }
  };

  // Delete saved receipt using its MongoDB ID.
  const handleDeleteReceipt = async (receipt) => {
    const receiptId = getReceiptId(receipt);

    if (!receiptId) {
      setReceiptError("Receipt ID is missing. Please refresh and try again.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this saved receipt?"
    );

    if (!confirmed) return;

    try {
      setReceiptError("");

      await deleteUserReceipt(receiptId);

      setSelectedReceipt(null);
      await loadReceipts();
    } catch (error) {
      console.error("Receipt deletion error:", error);
      setReceiptError(
        error?.message || "Unable to delete this receipt."
      );
    }
  };

  // Filter expenses.
  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((expense) => {
        const search = searchTerm.toLowerCase();

        const matchesSearch =
          (expense.description || "").toLowerCase().includes(search) ||
          (expense.category || "").toLowerCase().includes(search) ||
          String(expense.amount || "").includes(search);

        const matchesCategory =
          selectedCategory === "All" ||
          expense.category === selectedCategory;

        return matchesSearch && matchesCategory;
      })
      .sort(
        (a, b) =>
          new Date(b.date || b.createdAt) -
          new Date(a.date || a.createdAt)
      );
  }, [expenses, searchTerm, selectedCategory]);

  const getCategoryDetails = (categoryName) => {
    return (
      categories.find((category) => category.name === categoryName) ||
      categories[categories.length - 1]
    );
  };

  // Current month's expenses.
  const currentMonthExpenses = useMemo(() => {
    const now = new Date();

    return expenses.filter((expense) => {
      const expenseDate = new Date(
        `${expense.date || expense.createdAt}`.slice(0, 10) +
          "T00:00:00"
      );

      return (
        expenseDate.getMonth() === now.getMonth() &&
        expenseDate.getFullYear() === now.getFullYear()
      );
    });
  }, [expenses]);

  const monthlyTotal = currentMonthExpenses.reduce(
    (total, expense) => total + Number(expense.amount || 0),
    0
  );

  const expenseCount = expenses.length;

  const stats = [
    {
      title: "Total Expenses",
      value: formatCurrency(totalExpenses),
      icon: FaMoneyBillWave,
      color: "#3B82F6",
      bg: "#DBEAFE",
    },
    {
      title: "This Month",
      value: formatCurrency(monthlyTotal),
      icon: FaCalendarAlt,
      color: "#EC4899",
      bg: "#FCE7F3",
    },
    {
      title: "Average Expense",
      value: formatCurrency(averageExpense),
      icon: FaChartLine,
      color: "#10B981",
      bg: "#D1FAE5",
    },
    {
      title: "Current Savings",
      value: formatCurrency(currentSavings),
      icon: FaWallet,
      color: "#F59E0B",
      bg: "#FEF3C7",
    },
  ];

  // Group receipts month-wise.
  const groupedReceipts = useMemo(() => {
    const groups = {};

    receipts.forEach((receipt) => {
      const monthKey = getMonthKey(receipt.date);

      if (!groups[monthKey]) {
        groups[monthKey] = [];
      }

      groups[monthKey].push(receipt);
    });

    return Object.entries(groups).sort(([a], [b]) =>
      b.localeCompare(a)
    );
  }, [receipts]);

  return (
    <div className="min-h-screen bg-[#F7FAFF] px-4 py-6 md:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center"
        >
          <div>
            <p className="mb-2 text-sm font-semibold text-[#7AACEB]">
              SPENDWISE STUDENT / TRACKER
            </p>

            <h1 className="text-3xl font-bold text-gray-800 md:text-4xl">
              My Expenses
            </h1>

            <p className="mt-2 text-gray-500">
              Track your spending and stay in control of your money.
            </p>

            {user?.name && (
              <p className="mt-1 text-sm text-gray-400">
                Welcome, {user.name}
              </p>
            )}
          </div>

          <button
            onClick={() => {
              if (showForm) {
                resetForm();
                setShowForm(false);
              } else {
                resetForm();
                setShowForm(true);
              }

              setFormError("");
              setSuccessMessage("");
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7AACEB] px-6 py-3 font-semibold text-white shadow-md transition hover:bg-[#6399E0] md:w-auto"
          >
            {showForm ? <FaTimes /> : <FaPlus />}
            {showForm ? "Close Form" : "Add Expense"}
          </button>
        </motion.div>

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon;

            return (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">
                      {stat.title}
                    </p>

                    <h2 className="mt-2 text-2xl font-bold text-gray-800">
                      {stat.value}
                    </h2>
                  </div>

                  <div
                    className="rounded-xl p-4"
                    style={{
                      backgroundColor: stat.bg,
                      color: stat.color,
                    }}
                  >
                    <Icon size={22} />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Receipt Scanner */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              Payment Receipt Scanner
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Scan your payment screenshot to add an expense.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowScanner(!showScanner)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7AACEB] px-5 py-3 font-semibold text-white transition hover:bg-[#6399E0] sm:w-auto"
          >
            {showScanner ? <FaTimes /> : <FaCloudUploadAlt />}
            {showScanner ? "Close Scanner" : "Scan Receipt"}
          </button>
        </div>

        <AnimatePresence>
          {showScanner && (
            <motion.div
            ref={receiptScannerRef}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-8"
            >
              <Suspense
                fallback={
                  <div className="rounded-2xl border border-[#DCEBFF] bg-white p-6 text-center text-sm font-medium text-gray-500">
                    Loading receipt scanner...
                  </div>
                }
              >
                <ReceiptScanner
                  onExtract={handleReceiptExtract}
                  onClose={() => setShowScanner(false)}
                />
              </Suspense>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Success Message */}
        <AnimatePresence>
          {successMessage && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700"
            >
              {successMessage}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Add / Edit Expense Form */}
        <AnimatePresence>
          {showForm && (
            <motion.div
            ref={expenseFormRef}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-8 overflow-hidden"
            >
              <div className="rounded-2xl border border-[#DCEBFF] bg-white p-6 shadow-sm md:p-8">
                <div className="mb-6">
                  <h2 className="text-xl font-bold text-gray-800">
                    {editingExpenseId ? "Edit Expense" : "Add New Expense"}
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    {editingExpenseId
                      ? "Update the expense details and save your changes."
                      : "Check the scanned details or enter your expense manually."}
                  </p>

                  {pendingReceipt && (
                    <p className="mt-3 flex items-center gap-2 text-sm font-medium text-green-600">
                      <FaImage />
                      Receipt attached. It will be saved after your expense.
                    </p>
                  )}
                </div>

                {!editingExpenseId && (
                  <VoiceExpenseInput
                    onTranscript={handleVoiceTranscript}
                  />
                )}

                <form onSubmit={handleSubmitExpense}>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                    {/* Category */}
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-gray-700">
                        Category
                      </label>

                      <select
                        name="category"
                        value={formData.category}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#7AACEB] focus:ring-2 focus:ring-[#7AACEB]/20"
                      >
                        <option value="">Select category</option>

                        {categories.map((category) => (
                          <option
                            key={category.name}
                            value={category.name}
                          >
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Amount */}
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-gray-700">
                        Amount (₹)
                      </label>

                      <input
                        type="number"
                        name="amount"
                        value={formData.amount}
                        onChange={handleInputChange}
                        placeholder="Enter amount"
                        min="0.01"
                        step="0.01"
                        className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#7AACEB] focus:ring-2 focus:ring-[#7AACEB]/20"
                      />
                    </div>

                    {/* Description */}
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-gray-700">
                        Description
                      </label>

                      <input
                        type="text"
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        placeholder="e.g. Paid to Rahul"
                        className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#7AACEB] focus:ring-2 focus:ring-[#7AACEB]/20"
                      />
                    </div>

                    {/* Date */}
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-gray-700">
                        Date
                      </label>

                      <input
                        type="date"
                        name="date"
                        value={formData.date}
                        onChange={handleInputChange}
                        max={getLocalDate()}
                        className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#7AACEB] focus:ring-2 focus:ring-[#7AACEB]/20"
                      />
                    </div>
                  </div>

                  {formError && (
                    <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                      {formError}
                    </p>
                  )}

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#7AACEB] px-6 py-3 font-semibold text-white transition hover:bg-[#6399E0] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
                    >
                      {editingExpenseId ? <FaSave /> : <FaPlus />}
                      {isSaving
                        ? "Saving..."
                        : editingExpenseId
                          ? "Save Changes"
                          : "Save Expense"}
                    </button>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => {
                        resetForm();
                        setShowForm(false);
                      }}
                      className="flex-1 rounded-xl border border-gray-200 px-6 py-3 font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-60 sm:flex-none"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Expense List */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                Expense History
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                {expenseCount} expenses recorded
              </p>
            </div>

            <div className="relative w-full md:max-w-xs">
              <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search expenses..."
                className="w-full rounded-xl border border-gray-200 py-3 pl-11 pr-4 outline-none focus:border-[#7AACEB]"
              />
            </div>
          </div>

          {/* Category Filters */}
          <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
            {["All", ...categories.map((category) => category.name)].map(
              (category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
                    selectedCategory === category
                      ? "bg-[#7AACEB] text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-[#E0FFFA]"
                  }`}
                >
                  {category}
                </button>
              )
            )}
          </div>

          {/* Expenses */}
          <div className="space-y-3">
            {filteredExpenses.length === 0 ? (
              <div className="py-14 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#E0FFFA] text-[#4CAFA5]">
                  <FaReceipt size={26} />
                </div>

                <h3 className="text-lg font-semibold text-gray-700">
                  No expenses found
                </h3>

                <p className="mt-2 text-sm text-gray-400">
                  Add an expense or try changing your search.
                </p>

                {!searchTerm && selectedCategory === "All" && (
                  <button
                    onClick={() => {
                      resetForm();
                      setShowForm(true);
                    }}
                    className="mt-5 rounded-xl bg-[#7AACEB] px-5 py-2.5 font-semibold text-white hover:bg-[#6399E0]"
                  >
                    Add Your First Expense
                  </button>
                )}
              </div>
            ) : (
              filteredExpenses.map((expense, index) => {
                const category = getCategoryDetails(expense.category);
                const Icon = category.icon;
                const expenseId = getExpenseId(expense);

                return (
                  <motion.div
                    key={expenseId || `${expense.category}-${index}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: Math.min(index * 0.03, 0.3),
                    }}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-gray-100 p-4 transition hover:border-[#C6EBFD] hover:bg-[#F9FCFF] sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: `${category.color}20`,
                          color: category.color,
                        }}
                      >
                        <Icon size={20} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-gray-800">
                          {expense.description || expense.category}
                        </h3>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-400">
                          <span>{expense.category}</span>
                          <span>•</span>
                          <span>
                            {expense.date
                              ? new Date(
                                  `${String(expense.date).slice(0, 10)}T00:00:00`
                                ).toLocaleDateString("en-IN", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "Date unavailable"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <p className="text-lg font-bold text-gray-800">
                        -{formatCurrency(expense.amount)}
                      </p>

                      <button
                        type="button"
                        onClick={() => handleEditExpense(expense)}
                        disabled={!expenseId || isSaving}
                        title="Edit expense"
                        className="rounded-lg p-2 text-[#6399E0] transition hover:bg-blue-50 hover:text-blue-700 disabled:opacity-40"
                      >
                        <FaEdit />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(expenseId)}
                        disabled={!expenseId || isSaving}
                        title="Delete expense"
                        className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-40"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>

        {/* Receipt History */}
        <div className="mt-8 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-[#E0FFFA] p-3 text-[#4CAFA5]">
                <FaFolderOpen size={23} />
              </div>

              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  My Receipt History
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Your saved payment screenshots, organized by month.
                </p>
              </div>
            </div>

            <span className="rounded-full bg-[#E0FFFA] px-4 py-2 text-sm font-semibold text-[#4CAFA5]">
              {receipts.length} Receipts
            </span>
          </div>

          {receiptError && (
            <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {receiptError}
            </p>
          )}

          {receiptsLoading ? (
            <div className="py-10 text-center text-gray-400">
              Loading your receipts...
            </div>
          ) : receipts.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-[#C6EBFD] bg-[#F8FCFF] py-12 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#E0FFFA] text-[#7AACEB]">
                <FaImage size={27} />
              </div>

              <h3 className="text-lg font-semibold text-gray-700">
                No saved receipts yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-gray-400">
                Your payment screenshots will appear here after you scan
                a receipt and successfully save its expense.
              </p>

              <button
                type="button"
                onClick={() => {
                  setShowScanner(true);
                
                  setTimeout(() => {
                    receiptScannerRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }, 400);
                }}
                className="mt-5 rounded-xl bg-[#7AACEB] px-5 py-3 font-semibold text-white transition hover:bg-[#6399E0]"
              >
                Scan Your First Receipt
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {groupedReceipts.map(([monthKey, monthReceipts]) => (
                <div key={monthKey}>
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-800">
                      {formatMonth(monthKey)}
                    </h3>

                    <span className="text-sm text-gray-400">
                      {monthReceipts.length} receipts
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {monthReceipts.map((receipt) => {
                      const receiptId = getReceiptId(receipt);
                      const receiptImage = getReceiptImage(receipt);

                      return (
                        <motion.div
                          key={receiptId}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="overflow-hidden rounded-2xl border border-[#DCEBFF] bg-[#F8FCFF]"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedReceipt(receipt)}
                            className="block h-44 w-full overflow-hidden bg-[#E0FFFA] p-2"
                          >
                            {receiptImage ? (
                              <img
                                src={receiptImage}
                                alt="Saved payment receipt"
                                loading="lazy"
                                className="h-full w-full rounded-lg object-contain"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-sm text-gray-400">
                                Receipt image unavailable
                              </div>
                            )}
                          </button>

                          <div className="p-4">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h4 className="truncate font-semibold text-gray-800">
                                  {receipt.description || "Payment receipt"}
                                </h4>

                                <p className="mt-1 text-xs text-gray-400">
                                  {receipt.date
                                    ? new Date(
                                        receipt.date
                                      ).toLocaleDateString("en-IN", {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                      })
                                    : "Date unavailable"}
                                </p>
                              </div>

                              <p className="shrink-0 font-bold text-[#6399E0]">
                                {formatCurrency(receipt.amount)}
                              </p>
                            </div>

                            <div className="mt-3 flex items-center justify-between">
                              <span className="rounded-full bg-[#E0FFFA] px-3 py-1 text-xs font-medium text-[#4CAFA5]">
                                {receipt.category || "Other"}
                              </span>

                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedReceipt(receipt)}
                                  title="View receipt"
                                  className="rounded-lg bg-white p-2 text-[#7AACEB] shadow-sm hover:bg-[#C6EBFD]"
                                >
                                  <FaEye />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDeleteReceipt(receipt)}
                                  title="Delete receipt"
                                  className="rounded-lg bg-white p-2 text-gray-400 shadow-sm hover:bg-red-50 hover:text-red-500"
                                >
                                  <FaTrash />
                                </button>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Full Receipt Preview */}
        <AnimatePresence>
          {selectedReceipt && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
              onClick={() => setSelectedReceipt(null)}
            >
              <motion.div
                initial={{ scale: 0.95, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 15 }}
                onClick={(event) => event.stopPropagation()}
                className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">
                      Payment Receipt
                    </h2>

                    <p className="mt-1 text-sm text-gray-400">
                      {selectedReceipt.description || "Payment receipt"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedReceipt(null)}
                    className="rounded-xl bg-gray-100 p-3 text-gray-500 hover:bg-gray-200"
                  >
                    <FaTimes />
                  </button>
                </div>

                <div className="rounded-xl bg-[#F8FCFF] p-3">
                  {getReceiptImage(selectedReceipt) ? (
                    <img
                      src={getReceiptImage(selectedReceipt)}
                      alt="Full payment receipt"
                      className="mx-auto max-h-[60vh] max-w-full rounded-lg object-contain"
                    />
                  ) : (
                    <div className="py-12 text-center text-gray-400">
                      Receipt image unavailable.
                    </div>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#F8FCFF] p-3">
                    <p className="text-xs text-gray-400">Amount</p>
                    <p className="mt-1 font-bold text-gray-800">
                      {formatCurrency(selectedReceipt.amount)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F8FCFF] p-3">
                    <p className="text-xs text-gray-400">Category</p>
                    <p className="mt-1 font-bold text-gray-800">
                      {selectedReceipt.category || "Other"}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-sm text-gray-500">
                  Date:{" "}
                  {selectedReceipt.date
                    ? new Date(selectedReceipt.date).toLocaleDateString("en-IN")
                    : "Date unavailable"}
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Motivation Section */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#C6EBFD] to-[#E0FFFA] p-6 md:flex-row md:p-8"
        >
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-white/70 p-4 text-[#6399E0]">
              <FaCoins size={28} />
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-800">
                Small savings make a big difference!
              </h3>

              <p className="mt-1 text-sm text-gray-600">
                Keep tracking your expenses and build better money habits.
              </p>
            </div>
          </div>

          <div className="text-center md:text-right">
            <p className="text-sm text-gray-600">Monthly income</p>

            <p className="text-2xl font-bold text-gray-800">
              {formatCurrency(monthlyIncome)}
            </p>
          </div>
        </motion.div>

      </div>
    </div>
  );
};

export default Expenses;

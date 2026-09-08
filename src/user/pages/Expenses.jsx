import { useMemo, useState } from "react";
import { motion } from "framer-motion";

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
  FaCalendarAlt,
  FaTimes,
} from "react-icons/fa";

import { useExpenses } from "../../context/ExpenseContext";
import { useAuth } from "../../context/AuthContext";

const Expenses = () => {
  const { user } = useAuth();

  const {
    expenses,
    totalExpenses,
    averageExpense,
    monthlyIncome,
    currentSavings,
    addExpense,
    deleteExpense,
  } = useExpenses();

  const [showForm, setShowForm] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");

  const [formData, setFormData] = useState({
    category: "",
    amount: "",
    description: "",
    date: new Date().toISOString().split("T")[0],
  });

  const [formError, setFormError] = useState("");

  const categories = [
    {
      name: "Food",
      icon: FaUtensils,
      color: "#EF99B4",
      background: "#FCE2DA",
    },
    {
      name: "Transport",
      icon: FaBus,
      color: "#7AACEB",
      background: "#C6EBFD",
    },
    {
      name: "Shopping",
      icon: FaShoppingBag,
      color: "#9D8FE8",
      background: "#EDE9FE",
    },
    {
      name: "Entertainment",
      icon: FaGamepad,
      color: "#EF99B4",
      background: "#FCE2DA",
    },
    {
      name: "Education",
      icon: FaGraduationCap,
      color: "#4F8FD8",
      background: "#C6EBFD",
    },
    {
      name: "Hostel/Rent",
      icon: FaHome,
      color: "#6FCF97",
      background: "#E0FFFA",
    },
    {
      name: "Electricity",
      icon: FaBolt,
      color: "#F2C94C",
      background: "#FFF8D9",
    },
    {
      name: "Mobile Recharge",
      icon: FaMobileAlt,
      color: "#7AACEB",
      background: "#C6EBFD",
    },
    {
      name: "Stationery",
      icon: FaBook,
      color: "#9D8FE8",
      background: "#EDE9FE",
    },
    {
      name: "Other",
      icon: FaEllipsisH,
      color: "#6B7280",
      background: "#F3F4F6",
    },
  ];

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(amount) || 0);
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError("");
  };

  const handleAddExpense = (event) => {
    event.preventDefault();

    if (!formData.category) {
      setFormError("Please select a category.");
      return;
    }

    if (!formData.amount || Number(formData.amount) <= 0) {
      setFormError("Please enter a valid amount.");
      return;
    }

    if (!formData.description.trim()) {
      setFormError("Please enter a description.");
      return;
    }

    if (!formData.date) {
      setFormError("Please select a date.");
      return;
    }

    addExpense({
      category: formData.category,
      amount: Number(formData.amount),
      description: formData.description.trim(),
      date: formData.date,
    });

    setFormData({
      category: "",
      amount: "",
      description: "",
      date: new Date().toISOString().split("T")[0],
    });

    setFormError("");
    setShowForm(false);
  };

  const handleDeleteExpense = (id) => {
    const shouldDelete = window.confirm(
      "Are you sure you want to delete this expense?"
    );

    if (shouldDelete) {
      deleteExpense(id);
    }
  };

  const filteredExpenses = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    if (!search) {
      return expenses;
    }

    return expenses.filter((expense) => {
      return (
        expense.category?.toLowerCase().includes(search) ||
        expense.description?.toLowerCase().includes(search) ||
        expense.date?.toLowerCase().includes(search)
      );
    });
  }, [expenses, searchTerm]);

  const expensePercentage = useMemo(() => {
    if (!monthlyIncome || monthlyIncome <= 0) {
      return 0;
    }

    return Math.min(
      (totalExpenses / monthlyIncome) * 100,
      100
    );
  }, [monthlyIncome, totalExpenses]);

  const getCategoryDetails = (categoryName) => {
    return (
      categories.find(
        (category) => category.name === categoryName
      ) || categories[categories.length - 1]
    );
  };

  const formatDate = (date) => {
    if (!date) {
      return "No date";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="mx-auto w-full max-w-7xl py-6">

      {/* =========================================
          HERO SECTION
      ========================================== */}

      <motion.section
        initial={{
          opacity: 0,
          y: 25,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: 0.6,
        }}
        className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#7AACEB] via-[#9D8FE8] to-[#EF99B4] p-6 text-white shadow-xl sm:p-8"
      >

        <motion.div
          animate={{
            scale: [1, 1.15, 1],
            rotate: [0, 15, 0],
          }}
          transition={{
            duration: 7,
            repeat: Infinity,
          }}
          className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10"
        />

        <motion.div
          animate={{
            x: [0, 25, 0],
            y: [0, -15, 0],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
          }}
          className="absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-white/10"
        />

        <div className="relative z-10">

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">

            <div>

              <div className="mb-3 flex items-center gap-2">

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
                  <FaReceipt />
                </div>

                <span className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">
                  Expense Tracker
                </span>

              </div>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Your Spending 💸
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-white/75">
                Hey {user?.name || "there"}! Keep track of every
                rupee and make smarter financial decisions.
              </p>

            </div>

            <motion.button
              whileHover={{
                scale: 1.05,
                y: -2,
              }}
              whileTap={{
                scale: 0.96,
              }}
              onClick={() => {
                setShowForm((previous) => !previous);
                setFormError("");
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-[#7AACEB] shadow-lg md:w-auto"
            >
              {showForm ? <FaTimes /> : <FaPlus />}

              {showForm ? "Close Form" : "Add Expense"}
            </motion.button>

          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 md:max-w-xl">

            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">

              <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                Total Spent
              </p>

              <p className="mt-1 text-xl font-extrabold">
                {formatCurrency(totalExpenses)}
              </p>

            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">

              <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                Remaining
              </p>

              <p className="mt-1 text-xl font-extrabold">
                {formatCurrency(currentSavings)}
              </p>

            </div>

          </div>

        </div>
      </motion.section>


      {/* =========================================
          STATISTICS
      ========================================== */}

      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

        <motion.div
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.1,
          }}
          whileHover={{
            y: -5,
          }}
          className="rounded-[26px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl"
        >

          <div className="flex items-center justify-between">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
              <FaMoneyBillWave />
            </div>

            <span className="rounded-full bg-[#FCE2DA] px-2 py-1 text-[10px] font-bold text-[#D96F8D]">
              Spending
            </span>

          </div>

          <p className="mt-5 text-xs font-medium text-[#9CA3AF]">
            Total Expenses
          </p>

          <p className="mt-1 text-2xl font-extrabold text-[#374151]">
            {formatCurrency(totalExpenses)}
          </p>

        </motion.div>


        <motion.div
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.2,
          }}
          whileHover={{
            y: -5,
          }}
          className="rounded-[26px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl"
        >

          <div className="flex items-center justify-between">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C6EBFD] text-[#4F8FD8]">
              <FaReceipt />
            </div>

            <span className="rounded-full bg-[#E0FFFA] px-2 py-1 text-[10px] font-bold text-[#4CAF91]">
              Records
            </span>

          </div>

          <p className="mt-5 text-xs font-medium text-[#9CA3AF]">
            Transactions
          </p>

          <p className="mt-1 text-2xl font-extrabold text-[#374151]">
            {expenses.length}
          </p>

        </motion.div>


        <motion.div
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.3,
          }}
          whileHover={{
            y: -5,
          }}
          className="rounded-[26px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl"
        >

          <div className="flex items-center justify-between">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E0FFFA] text-[#4CAF91]">
              <FaChartLine />
            </div>

          </div>

          <p className="mt-5 text-xs font-medium text-[#9CA3AF]">
            Average Expense
          </p>

          <p className="mt-1 text-2xl font-extrabold text-[#374151]">
            {formatCurrency(averageExpense)}
          </p>

        </motion.div>


        <motion.div
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.4,
          }}
          whileHover={{
            y: -5,
          }}
          className="rounded-[26px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl"
        >

          <div className="flex items-center justify-between">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
              <FaWallet />
            </div>

          </div>

          <p className="mt-5 text-xs font-medium text-[#9CA3AF]">
            Monthly Income
          </p>

          <p className="mt-1 text-2xl font-extrabold text-[#374151]">
            {formatCurrency(monthlyIncome)}
          </p>

        </motion.div>

      </section>


      {/* =========================================
          ADD EXPENSE FORM
      ========================================== */}

      {showForm && (
        <motion.section
          initial={{
            opacity: 0,
            y: -20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.4,
          }}
          className="mt-6 rounded-[28px] border border-white/80 bg-white/75 p-5 shadow-lg backdrop-blur-xl sm:p-7"
        >

          <div className="mb-6 flex items-center gap-3">

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#EF99B4]">
              <FaPlus />
            </div>

            <div>

              <h2 className="text-xl font-extrabold text-[#374151]">
                Add New Expense
              </h2>

              <p className="text-xs text-[#9CA3AF]">
                Record where your money went.
              </p>

            </div>

          </div>


          <form
            onSubmit={handleAddExpense}
            className="grid grid-cols-1 gap-5 md:grid-cols-2"
          >

            <div>

              <label className="mb-2 block text-xs font-bold text-[#6B7280]">
                Category
              </label>

              <select
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                className="w-full rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#374151] outline-none focus:border-[#7AACEB] focus:ring-4 focus:ring-[#7AACEB]/10"
              >

                <option value="">
                  Select category
                </option>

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


            <div>

              <label className="mb-2 block text-xs font-bold text-[#6B7280]">
                Amount
              </label>

              <div className="relative">

                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-[#7AACEB]">
                  ₹
                </span>

                <input
                  type="number"
                  name="amount"
                  value={formData.amount}
                  onChange={handleInputChange}
                  placeholder="Enter amount"
                  min="1"
                  step="1"
                  className="w-full rounded-2xl border border-[#E5E7EB] bg-white py-3 pl-9 pr-4 text-sm text-[#374151] outline-none focus:border-[#7AACEB] focus:ring-4 focus:ring-[#7AACEB]/10"
                />

              </div>

            </div>


            <div className="md:col-span-2">

              <label className="mb-2 block text-xs font-bold text-[#6B7280]">
                Description
              </label>

              <input
                type="text"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Example: Lunch with friends"
                maxLength="100"
                className="w-full rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#374151] outline-none focus:border-[#7AACEB] focus:ring-4 focus:ring-[#7AACEB]/10"
              />

            </div>


            <div>

              <label className="mb-2 flex items-center gap-2 text-xs font-bold text-[#6B7280]">
                <FaCalendarAlt />
                Date
              </label>

              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleInputChange}
                className="w-full rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#374151] outline-none focus:border-[#7AACEB] focus:ring-4 focus:ring-[#7AACEB]/10"
              />

            </div>


            <div className="flex items-end">

              <motion.button
                whileHover={{
                  scale: 1.02,
                }}
                whileTap={{
                  scale: 0.97,
                }}
                type="submit"
                className="w-full rounded-2xl bg-gradient-to-r from-[#7AACEB] to-[#9D8FE8] px-5 py-3 font-bold text-white shadow-lg"
              >

                <span className="flex items-center justify-center gap-2">
                  <FaPlus />
                  Save Expense
                </span>

              </motion.button>

            </div>

          </form>


          {formError && (
            <motion.div
              initial={{
                opacity: 0,
                y: -5,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="mt-4 rounded-2xl border border-[#EF99B4]/30 bg-[#FCE2DA] px-4 py-3 text-xs font-semibold text-[#C85D7B]"
            >
              {formError}
            </motion.div>
          )}

        </motion.section>
      )}


      {/* =========================================
          SEARCH + PROGRESS
      ========================================== */}

      <motion.section
        initial={{
          opacity: 0,
          y: 20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          delay: 0.5,
        }}
        className="mt-6 rounded-[28px] border border-white/80 bg-white/70 p-5 shadow-lg backdrop-blur-xl sm:p-6"
      >

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

          <div>

            <h2 className="text-xl font-extrabold text-[#374151]">
              Expense History
            </h2>

            <p className="mt-1 text-xs text-[#9CA3AF]">
              Search and manage your spending history.
            </p>

          </div>


          <div className="relative w-full lg:max-w-sm">

            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-[#9CA3AF]" />

            <input
              type="text"
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
              placeholder="Search expenses..."
              className="w-full rounded-2xl border border-white bg-white/80 py-3 pl-10 pr-4 text-sm text-[#374151] outline-none placeholder:text-[#B0B5BE] focus:border-[#7AACEB] focus:ring-4 focus:ring-[#7AACEB]/10"
            />

          </div>

        </div>


        <div className="mt-6">

          <div className="mb-2 flex items-center justify-between">

            <span className="text-xs font-semibold text-[#6B7280]">
              Monthly income used
            </span>

            <span className="text-xs font-bold text-[#374151]">
              {Math.round(expensePercentage)}%
            </span>

          </div>

          <div className="h-3 overflow-hidden rounded-full bg-[#F1F5F9]">

            <motion.div
              initial={{
                width: 0,
              }}
              animate={{
                width: `${expensePercentage}%`,
              }}
              transition={{
                duration: 1.2,
                ease: "easeOut",
              }}
              className={`h-full rounded-full bg-gradient-to-r ${
                expensePercentage >= 90
                  ? "from-[#EB5757] to-[#EF99B4]"
                  : expensePercentage >= 70
                  ? "from-[#F2C94C] to-[#EF99B4]"
                  : "from-[#7AACEB] to-[#9D8FE8]"
              }`}
            />

          </div>

          <div className="mt-2 flex items-center justify-between">

            <span className="text-[10px] text-[#9CA3AF]">
              Income: {formatCurrency(monthlyIncome)}
            </span>

            <span className="text-[10px] text-[#9CA3AF]">
              {formatCurrency(totalExpenses)} spent
            </span>

          </div>

        </div>

      </motion.section>


      {/* =========================================
          EXPENSE LIST
      ========================================== */}

      <section className="mt-6">

        <div className="mb-4 flex items-center justify-between">

          <div>

            <h2 className="text-xl font-extrabold text-[#374151]">
              Your Expenses
            </h2>

            <p className="mt-1 text-xs text-[#9CA3AF]">
              {filteredExpenses.length} expense
              {filteredExpenses.length !== 1 ? "s" : ""} found
            </p>

          </div>

        </div>


        {filteredExpenses.length === 0 ? (

          <motion.div
            initial={{
              opacity: 0,
              scale: 0.96,
            }}
            animate={{
              opacity: 1,
              scale: 1,
            }}
            className="rounded-[28px] border border-white/80 bg-white/70 px-6 py-14 text-center shadow-lg backdrop-blur-xl"
          >

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E0FFFA] text-2xl text-[#7AACEB]">
              <FaReceipt />
            </div>

            <h3 className="mt-5 text-lg font-extrabold text-[#374151]">
              No expenses found
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm text-[#9CA3AF]">
              {searchTerm
                ? "Try searching for another category or description."
                : "Start tracking your spending by adding your first expense."}
            </p>

            {!searchTerm && (
              <motion.button
                whileHover={{
                  scale: 1.04,
                }}
                whileTap={{
                  scale: 0.96,
                }}
                onClick={() => setShowForm(true)}
                className="mt-5 rounded-2xl bg-gradient-to-r from-[#7AACEB] to-[#9D8FE8] px-5 py-3 text-sm font-bold text-white shadow-lg"
              >
                <span className="flex items-center gap-2">
                  <FaPlus />
                  Add Your First Expense
                </span>
              </motion.button>
            )}

          </motion.div>

        ) : (

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

            {filteredExpenses.map((expense, index) => {

              const category = getCategoryDetails(
                expense.category
              );

              const CategoryIcon = category.icon;

              return (
                <motion.div
                  key={expense.id}
                  initial={{
                    opacity: 0,
                    y: 20,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  transition={{
                    delay: index * 0.05,
                  }}
                  whileHover={{
                    y: -4,
                  }}
                  className="group rounded-[26px] border border-white/80 bg-white/75 p-5 shadow-lg backdrop-blur-xl"
                >

                  <div className="flex items-start justify-between gap-4">

                    <div className="flex min-w-0 items-center gap-3">

                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                        style={{
                          backgroundColor: category.background,
                          color: category.color,
                        }}
                      >
                        <CategoryIcon />
                      </div>

                      <div className="min-w-0">

                        <h3 className="truncate text-sm font-extrabold text-[#374151]">
                          {expense.category}
                        </h3>

                        <p className="mt-1 truncate text-xs text-[#9CA3AF]">
                          {expense.description}
                        </p>

                      </div>

                    </div>


                    <motion.button
                      whileHover={{
                        scale: 1.08,
                      }}
                      whileTap={{
                        scale: 0.9,
                      }}
                      onClick={() =>
                        handleDeleteExpense(expense.id)
                      }
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FCE2DA] text-[#EB5757] opacity-100 transition-all sm:opacity-0 sm:group-hover:opacity-100"
                      aria-label="Delete expense"
                    >
                      <FaTrash className="text-xs" />
                    </motion.button>

                  </div>


                  <div className="mt-5 flex items-end justify-between">

                    <div className="flex items-center gap-2 text-[11px] text-[#9CA3AF]">

                      <FaCalendarAlt />

                      <span>
                        {formatDate(expense.date)}
                      </span>

                    </div>

                    <p className="text-lg font-extrabold text-[#374151]">
                      {formatCurrency(expense.amount)}
                    </p>

                  </div>

                </motion.div>
              );
            })}

          </div>

        )}

      </section>


      {/* =========================================
          BOTTOM MOTIVATION
      ========================================== */}

      <motion.section
        initial={{
          opacity: 0,
          y: 20,
        }}
        whileInView={{
          opacity: 1,
          y: 0,
        }}
        viewport={{
          once: true,
        }}
        className="mt-6 overflow-hidden rounded-[28px] border border-white/80 bg-gradient-to-r from-[#E0FFFA] via-[#C6EBFD] to-[#FCE2DA] p-6 shadow-lg"
      >

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div>

            <p className="text-xs font-bold uppercase tracking-wider text-[#7AACEB]">
              Smart Money Habit ✨
            </p>

            <h3 className="mt-1 text-lg font-extrabold text-[#374151]">
              Every expense you track is a step toward your goal.
            </h3>

            <p className="mt-1 text-xs text-[#6B7280]">
              Stay consistent and let SpendWise help you build better
              financial habits.
            </p>

          </div>

          <div className="shrink-0 text-4xl">
            💰
          </div>

        </div>

      </motion.section>

    </div>
  );
};

export default Expenses;
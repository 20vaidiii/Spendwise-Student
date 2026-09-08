import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaBullhorn,
  FaPlus,
  FaEdit,
  FaTrash,
  FaSearch,
  FaTimes,
  FaCheck,
  FaStar,
  FaInfoCircle,
  FaCheckCircle,
  FaExclamationTriangle,
  FaGift,
} from "react-icons/fa";

import { useAdminAuth } from "../context/AdminAuthContext";

const ANNOUNCEMENTS_KEY = "spendwise_announcements";

const DEFAULT_ANNOUNCEMENTS = [
  {
    id: "welcome-announcement",
    title: "Welcome to SpendWise Student",
    message:
      "Welcome to SpendWise! Start tracking your expenses, managing your budget and building better financial habits.",
    type: "info",
    important: true,
    createdAt: new Date().toISOString(),
    createdBy: "SpendWise Admin",
  },
];

const TYPE_CONFIG = {
  info: {
    label: "Information",
    icon: FaInfoCircle,
    bg: "bg-[#E8F5FF]",
    text: "text-[#4773A9]",
    badge: "bg-[#E8F5FF] text-[#4773A9]",
  },

  success: {
    label: "Success",
    icon: FaCheckCircle,
    bg: "bg-[#E0FFFA]",
    text: "text-[#398C82]",
    badge: "bg-[#E0FFFA] text-[#398C82]",
  },

  warning: {
    label: "Warning",
    icon: FaExclamationTriangle,
    bg: "bg-[#FFF4D9]",
    text: "text-[#B88324]",
    badge: "bg-[#FFF4D9] text-[#B88324]",
  },

  celebration: {
    label: "Celebration",
    icon: FaGift,
    bg: "bg-[#FCE2DA]",
    text: "text-[#C66C75]",
    badge: "bg-[#FCE2DA] text-[#C66C75]",
  },
};

const Announcements = () => {
  const { admin } = useAdminAuth();

  const [announcements, setAnnouncements] = useState([]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);

  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    title: "",
    message: "",
    type: "info",
    important: false,
  });

  /* ===============================
      LOAD ANNOUNCEMENTS
  =============================== */

  const loadAnnouncements = () => {
    try {
      const saved = localStorage.getItem(
        ANNOUNCEMENTS_KEY
      );

      if (saved) {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          setAnnouncements(parsed);
          return;
        }
      }

      localStorage.setItem(
        ANNOUNCEMENTS_KEY,
        JSON.stringify(DEFAULT_ANNOUNCEMENTS)
      );

      setAnnouncements(DEFAULT_ANNOUNCEMENTS);
    } catch (error) {
      console.error(
        "Failed to load announcements:",
        error
      );

      setAnnouncements(DEFAULT_ANNOUNCEMENTS);
    }
  };

  useEffect(() => {
    loadAnnouncements();

    const handleUpdate = () => {
      loadAnnouncements();
    };

    const handleStorage = () => {
      loadAnnouncements();
    };

    window.addEventListener(
      "spendwise-announcements-updated",
      handleUpdate
    );

    window.addEventListener(
      "storage",
      handleStorage
    );

    return () => {
      window.removeEventListener(
        "spendwise-announcements-updated",
        handleUpdate
      );

      window.removeEventListener(
        "storage",
        handleStorage
      );
    };
  }, []);

  /* ===============================
      SAVE ANNOUNCEMENTS
  =============================== */

  const saveAnnouncements = (updatedAnnouncements) => {
    setAnnouncements(updatedAnnouncements);

    localStorage.setItem(
      ANNOUNCEMENTS_KEY,
      JSON.stringify(updatedAnnouncements)
    );

    window.dispatchEvent(
      new CustomEvent(
        "spendwise-announcements-updated"
      )
    );
  };

  /* ===============================
      FILTER
  =============================== */

  const filteredAnnouncements = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return announcements.filter((announcement) => {
      const matchesSearch =
        !searchText ||
        announcement.title
          ?.toLowerCase()
          .includes(searchText) ||
        announcement.message
          ?.toLowerCase()
          .includes(searchText);

      const matchesFilter =
        filter === "all" ||
        (filter === "important" &&
          announcement.important) ||
        announcement.type === filter;

      return matchesSearch && matchesFilter;
    });
  }, [announcements, search, filter]);

  /* ===============================
      STATISTICS
  =============================== */

  const totalAnnouncements = announcements.length;

  const importantCount = announcements.filter(
    (announcement) => announcement.important
  ).length;

  const celebrationCount = announcements.filter(
    (announcement) =>
      announcement.type === "celebration"
  ).length;

  /* ===============================
      OPEN CREATE MODAL
  =============================== */

  const openCreateModal = () => {
    setEditingId(null);

    setForm({
      title: "",
      message: "",
      type: "info",
      important: false,
    });

    setShowModal(true);
  };

  /* ===============================
      OPEN EDIT MODAL
  =============================== */

  const openEditModal = (announcement) => {
    setEditingId(announcement.id);

    setForm({
      title: announcement.title || "",
      message: announcement.message || "",
      type: announcement.type || "info",
      important: Boolean(announcement.important),
    });

    setShowModal(true);
  };

  /* ===============================
      CLOSE MODAL
  =============================== */

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);

    setForm({
      title: "",
      message: "",
      type: "info",
      important: false,
    });
  };

  /* ===============================
      FORM CHANGE
  =============================== */

  const handleChange = (event) => {
    const { name, value, type, checked } =
      event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  /* ===============================
      CREATE / UPDATE
  =============================== */

  const handleSubmit = (event) => {
    event.preventDefault();

    const title = form.title.trim();
    const message = form.message.trim();

    if (!title || !message) {
      window.alert(
        "Please enter both announcement title and message."
      );
      return;
    }

    if (editingId) {
      const updatedAnnouncements =
        announcements.map((announcement) =>
          announcement.id === editingId
            ? {
                ...announcement,
                title,
                message,
                type: form.type,
                important: form.important,
                updatedAt: new Date().toISOString(),
              }
            : announcement
        );

      saveAnnouncements(updatedAnnouncements);
    } else {
      const newAnnouncement = {
        id:
          typeof crypto !== "undefined" &&
          crypto.randomUUID
            ? crypto.randomUUID()
            : `announcement_${Date.now()}`,

        title,
        message,
        type: form.type,
        important: form.important,

        createdAt: new Date().toISOString(),

        createdBy:
          admin?.name || "SpendWise Admin",
      };

      saveAnnouncements([
        newAnnouncement,
        ...announcements,
      ]);
    }

    closeModal();
  };

  /* ===============================
      DELETE
  =============================== */

  const handleDelete = (id) => {
    const announcement = announcements.find(
      (item) => item.id === id
    );

    if (!announcement) return;

    const confirmed = window.confirm(
      `Delete "${announcement.title}"?`
    );

    if (!confirmed) return;

    const updatedAnnouncements =
      announcements.filter(
        (item) => item.id !== id
      );

    saveAnnouncements(updatedAnnouncements);

    /*
      Remove deleted announcement from
      admin read-notification list as well.
    */

    try {
      const readIds = JSON.parse(
        localStorage.getItem(
          "spendwise_admin_read_notifications"
        ) || "[]"
      );

      const notificationId = `announcement-${id}`;

      const updatedReadIds = readIds.filter(
        (readId) => readId !== notificationId
      );

      localStorage.setItem(
        "spendwise_admin_read_notifications",
        JSON.stringify(updatedReadIds)
      );
    } catch (error) {
      console.error(
        "Failed to update notification state:",
        error
      );
    }
  };

  /* ===============================
      TOGGLE IMPORTANT
  =============================== */

  const toggleImportant = (id) => {
    const updatedAnnouncements =
      announcements.map((announcement) =>
        announcement.id === id
          ? {
              ...announcement,
              important: !announcement.important,
              updatedAt: new Date().toISOString(),
            }
          : announcement
      );

    saveAnnouncements(updatedAnnouncements);
  };

  /* ===============================
      FORMAT DATE
  =============================== */

  const formatDate = (dateValue) => {
    try {
      const date = new Date(dateValue);

      if (Number.isNaN(date.getTime())) {
        return "Recently";
      }

      return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Recently";
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      {/* ===============================
          HEADER
      =============================== */}

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#182B49] via-[#203A60] to-[#315782] p-6 shadow-xl sm:p-8"
      >
        <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-white/10 blur-2xl" />

        <div className="absolute -bottom-20 left-1/3 h-52 w-52 rounded-full bg-[#C6EBFD]/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

          <div>
            <div className="mb-3 flex items-center gap-3">

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#C6EBFD]">
                <FaBullhorn className="text-xl" />
              </div>

              <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-bold text-emerald-300">
                Student Communication
              </span>

            </div>

            <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
              Announcements
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/60">
              Create announcements and share important
              updates with SpendWise students.
            </p>
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-sm font-extrabold text-[#4773A9] shadow-lg"
          >
            <FaPlus />
            New Announcement
          </motion.button>

        </div>
      </motion.div>

      {/* ===============================
          STATS
      =============================== */}

      <div className="grid gap-4 sm:grid-cols-3">

        <StatCard
          icon={FaBullhorn}
          title="Total Announcements"
          value={totalAnnouncements}
          description="All published announcements"
        />

        <StatCard
          icon={FaStar}
          title="Important"
          value={importantCount}
          description="Marked as important"
        />

        <StatCard
          icon={FaGift}
          title="Celebrations"
          value={celebrationCount}
          description="Celebration announcements"
        />

      </div>

      {/* ===============================
          SEARCH + FILTER
      =============================== */}

      <div className="rounded-3xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

          <div className="relative flex-1">

            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-300" />

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search announcements..."
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-11 py-3.5 text-sm text-slate-700 outline-none transition focus:border-[#7AACEB] focus:bg-white focus:ring-4 focus:ring-[#7AACEB]/10"
            />

          </div>

          <div className="flex flex-wrap gap-2">

            {[
              ["all", "All"],
              ["important", "Important"],
              ["info", "Information"],
              ["success", "Success"],
              ["warning", "Warning"],
              ["celebration", "Celebration"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                  filter === value
                    ? "bg-[#4773A9] text-white shadow-md"
                    : "bg-slate-100 text-slate-500 hover:bg-[#E8F5FF] hover:text-[#4773A9]"
                }`}
              >
                {label}
              </button>
            ))}

          </div>

        </div>
      </div>

      {/* ===============================
          ANNOUNCEMENT LIST
      =============================== */}

      <div className="space-y-4">

        {filteredAnnouncements.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center shadow-sm">

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#E8F5FF] text-[#4773A9]">
              <FaBullhorn className="text-xl" />
            </div>

            <h3 className="mt-5 text-lg font-extrabold text-slate-700">
              No announcements found
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
              Try changing your search or filter, or
              create a new announcement.
            </p>

            <button
              type="button"
              onClick={openCreateModal}
              className="mt-5 rounded-2xl bg-[#4773A9] px-5 py-3 text-sm font-bold text-white"
            >
              Create Announcement
            </button>

          </div>
        ) : (
          <AnimatePresence mode="popLayout">

            {filteredAnnouncements.map(
              (announcement) => {
                const config =
                  TYPE_CONFIG[
                    announcement.type
                  ] || TYPE_CONFIG.info;

                const Icon = config.icon;

                return (
                  <motion.article
                    key={announcement.id}
                    layout
                    initial={{
                      opacity: 0,
                      y: 15,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    exit={{
                      opacity: 0,
                      scale: 0.98,
                    }}
                    className={`overflow-hidden rounded-3xl border bg-white shadow-sm transition hover:shadow-md ${
                      announcement.important
                        ? "border-[#7AACEB]/40"
                        : "border-slate-100"
                    }`}
                  >

                    <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start">

                      {/* ICON */}

                      <div
                        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${config.bg} ${config.text}`}
                      >
                        <Icon className="text-xl" />
                      </div>

                      {/* CONTENT */}

                      <div className="min-w-0 flex-1">

                        <div className="flex flex-wrap items-center gap-2">

                          <span
                            className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide ${config.badge}`}
                          >
                            {config.label}
                          </span>

                          {announcement.important && (
                            <span className="flex items-center gap-1 rounded-full bg-[#FFF4D9] px-3 py-1 text-[10px] font-extrabold text-[#B88324]">
                              <FaStar />
                              Important
                            </span>
                          )}

                        </div>

                        <h2 className="mt-3 text-lg font-extrabold text-slate-800">
                          {announcement.title}
                        </h2>

                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-500">
                          {announcement.message}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-400">
                          <span>
                            Created by{" "}
                            <span className="font-bold text-slate-500">
                              {announcement.createdBy ||
                                "SpendWise Admin"}
                            </span>
                          </span>

                          <span>
                            {formatDate(
                              announcement.createdAt
                            )}
                          </span>

                          {announcement.updatedAt && (
                            <span>
                              Edited{" "}
                              {formatDate(
                                announcement.updatedAt
                              )}
                            </span>
                          )}
                        </div>

                      </div>

                      {/* ACTIONS */}

                      <div className="flex shrink-0 items-center gap-2 lg:flex-col">

                        <button
                          type="button"
                          onClick={() =>
                            toggleImportant(
                              announcement.id
                            )
                          }
                          className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                            announcement.important
                              ? "bg-[#FFF4D9] text-[#B88324]"
                              : "bg-slate-100 text-slate-400 hover:bg-[#FFF4D9] hover:text-[#B88324]"
                          }`}
                          title={
                            announcement.important
                              ? "Remove important"
                              : "Mark important"
                          }
                        >
                          <FaStar />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            openEditModal(
                              announcement
                            )
                          }
                          className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5FF] text-[#4773A9] transition hover:bg-[#DCEEFF]"
                          title="Edit announcement"
                        >
                          <FaEdit />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleDelete(
                              announcement.id
                            )
                          }
                          className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-500 transition hover:bg-red-100"
                          title="Delete announcement"
                        >
                          <FaTrash />
                        </button>

                      </div>

                    </div>

                  </motion.article>
                );
              }
            )}

          </AnimatePresence>
        )}

      </div>

      {/* ===============================
          CREATE / EDIT MODAL
      =============================== */}

      <AnimatePresence>
        {showModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="fixed inset-0 z-[80] bg-slate-900/50 backdrop-blur-sm"
            />

            <div className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto p-4">

              <motion.div
                initial={{
                  opacity: 0,
                  y: 20,
                  scale: 0.97,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                }}
                exit={{
                  opacity: 0,
                  y: 20,
                  scale: 0.97,
                }}
                className="w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl"
              >

                {/* MODAL HEADER */}

                <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-[#F8FBFF] to-[#FFF9FC] p-5 sm:p-6">

                  <div>
                    <h2 className="text-lg font-extrabold text-slate-800">
                      {editingId
                        ? "Edit Announcement"
                        : "Create Announcement"}
                    </h2>

                    <p className="mt-1 text-xs text-slate-400">
                      This announcement will appear in the
                      admin notification center.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeModal}
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm transition hover:text-slate-700"
                  >
                    <FaTimes />
                  </button>

                </div>

                {/* FORM */}

                <form
                  onSubmit={handleSubmit}
                  className="space-y-5 p-5 sm:p-6"
                >

                  {/* TITLE */}

                  <div>
                    <label className="mb-2 block text-xs font-bold text-slate-600">
                      Announcement Title
                    </label>

                    <input
                      type="text"
                      name="title"
                      value={form.title}
                      onChange={handleChange}
                      placeholder="Enter announcement title"
                      maxLength={100}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-700 outline-none transition focus:border-[#7AACEB] focus:bg-white focus:ring-4 focus:ring-[#7AACEB]/10"
                    />
                  </div>

                  {/* MESSAGE */}

                  <div>
                    <label className="mb-2 block text-xs font-bold text-slate-600">
                      Message
                    </label>

                    <textarea
                      name="message"
                      value={form.message}
                      onChange={handleChange}
                      placeholder="Write your announcement..."
                      rows={5}
                      maxLength={1000}
                      className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm leading-6 text-slate-700 outline-none transition focus:border-[#7AACEB] focus:bg-white focus:ring-4 focus:ring-[#7AACEB]/10"
                    />
                  </div>

                  {/* TYPE */}

                  <div>
                    <label className="mb-2 block text-xs font-bold text-slate-600">
                      Announcement Type
                    </label>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

                      {Object.entries(
                        TYPE_CONFIG
                      ).map(
                        ([
                          value,
                          config,
                        ]) => {
                          const Icon =
                            config.icon;

                          return (
                            <button
                              key={value}
                              type="button"
                              onClick={() =>
                                setForm(
                                  (previous) => ({
                                    ...previous,
                                    type: value,
                                  })
                                )
                              }
                              className={`flex flex-col items-center gap-2 rounded-2xl border p-3 transition ${
                                form.type === value
                                  ? `border-[#7AACEB] ${config.bg} ${config.text}`
                                  : "border-slate-200 bg-slate-50 text-slate-400 hover:bg-white"
                              }`}
                            >
                              <Icon />

                              <span className="text-[10px] font-bold">
                                {config.label}
                              </span>
                            </button>
                          );
                        }
                      )}

                    </div>
                  </div>

                  {/* IMPORTANT */}

                  <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:bg-[#F8FBFF]">

                    <input
                      type="checkbox"
                      name="important"
                      checked={form.important}
                      onChange={handleChange}
                      className="h-4 w-4 accent-[#4773A9]"
                    />

                    <div>
                      <p className="text-sm font-bold text-slate-700">
                        Mark as important
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Highlight this announcement for
                        students and administrators.
                      </p>
                    </div>

                  </label>

                  {/* ACTIONS */}

                  <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">

                    <button
                      type="button"
                      onClick={closeModal}
                      className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-500 transition hover:bg-slate-50"
                    >
                      Cancel
                    </button>

                    <motion.button
                      type="submit"
                      whileHover={{
                        scale: 1.01,
                      }}
                      whileTap={{
                        scale: 0.98,
                      }}
                      className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#4773A9] to-[#7AACEB] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#7AACEB]/20"
                    >
                      <FaCheck />

                      {editingId
                        ? "Update Announcement"
                        : "Publish Announcement"}
                    </motion.button>

                  </div>

                </form>

              </motion.div>

            </div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ===============================
    STAT CARD
=============================== */

const StatCard = ({
  icon: Icon,
  title,
  value,
  description,
}) => {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm"
    >
      <div className="flex items-center gap-4">

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F5FF] text-[#4773A9]">
          <Icon />
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-400">
            {title}
          </p>

          <p className="mt-1 text-2xl font-extrabold text-slate-800">
            {value}
          </p>
        </div>

      </div>

      <p className="mt-4 text-xs text-slate-400">
        {description}
      </p>
    </motion.div>
  );
};

export default Announcements;
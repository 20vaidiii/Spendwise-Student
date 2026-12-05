
import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

import {
  FaEnvelope,
  FaEnvelopeOpen,
  FaSearch,
  FaSyncAlt,
  FaUser,
  FaCalendarAlt,
  FaEye,
  FaInbox,
  FaTrashAlt,
  FaExclamationTriangle,
} from "react-icons/fa";

const AdminContactMessages = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedMessage, setSelectedMessage] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [success, setSuccess] = useState("");

  // FETCH CONTACT MESSAGES

  const fetchMessages = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const token = sessionStorage.getItem("spendwise_admin_token");

      if (!token) {
        throw new Error("Admin session not found. Please login again.");
      }

      const response = await fetch("/api/admin/contact-messages", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch messages.");
      }

      setMessages(data.messages || []);
    } catch (err) {
      console.error("Contact Messages Error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // DELETE INDIVIDUAL MESSAGE

  const handleDeleteMessage = async () => {
    if (!deleteTarget) return;

    const messageId = deleteTarget._id || deleteTarget.id;

    if (!messageId) {
      setError("Message ID not found. Unable to delete.");
      return;
    }

    try {
      setDeletingId(messageId);
      setError("");
      setSuccess("");

      const token = sessionStorage.getItem("spendwise_admin_token");

      if (!token) {
        throw new Error("Admin session not found. Please login again.");
      }

      const response = await fetch(
        `/api/admin/contact-messages/${encodeURIComponent(messageId)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete message.");
      }

      setMessages((prev) =>
        prev.filter(
          (item) => (item._id || item.id) !== messageId
        )
      );

      if (
        selectedMessage &&
        (selectedMessage._id || selectedMessage.id) === messageId
      ) {
        setSelectedMessage(null);
      }

      setDeleteTarget(null);
      setSuccess("Contact message deleted successfully.");

    } catch (err) {
      console.error("Delete Contact Message Error:", err);
      setError(err.message || "Unable to delete message.");
    } finally {
      setDeletingId(null);
    }
  };

  // MESSAGE STATISTICS

  const totalMessages = messages.length;

  const unreadMessages = messages.filter(
    (item) => item.status === "unread"
  ).length;

  const readMessages = messages.filter(
    (item) => item.status === "read"
  ).length;

  // SEARCH AND FILTER

  const filteredMessages = messages.filter((item) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      item.name?.toLowerCase().includes(searchText) ||
      item.email?.toLowerCase().includes(searchText) ||
      item.message?.toLowerCase().includes(searchText);

    const matchesFilter =
      filter === "all" || item.status === filter;

    return matchesSearch && matchesFilter;
  });

  // DATE FORMAT

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const openMessage = (message) => {
    setSelectedMessage(message);
  };

  return (
    <div className="min-h-screen bg-[#F5F8FE] p-5 md:p-8">

      {/* HEADER */}

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-bold uppercase tracking-[2px] text-[#7AACEB]">
            Communication Center
          </p>

          <h1 className="text-3xl font-extrabold text-[#193A68] md:text-4xl">
            Contact Messages
          </h1>

          <p className="mt-2 text-sm text-[#71829C]">
            Manage messages received from SpendWise visitors.
          </p>
        </div>

        <button
          onClick={fetchMessages}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl bg-[#7AACEB] px-5 py-3 font-bold text-white shadow-md transition hover:bg-[#6499D8] disabled:opacity-60"
        >
          <FaSyncAlt className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* SUCCESS / ERROR */}

      {success && (
        <div className="mb-5 rounded-xl border border-[#BCE9DD] bg-[#E0FFFA] px-5 py-3 text-sm font-semibold text-[#397C70]">
          {success}
        </div>
      )}

      {error && !loading && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-semibold text-red-600">
          {error}
        </div>
      )}

      {/* STAT CARDS */}

      <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {[
          {
            title: "Total Messages",
            value: totalMessages,
            icon: <FaInbox />,
            color: "#7AACEB",
            bg: "#EAF3FF",
          },
          {
            title: "Unread Messages",
            value: unreadMessages,
            icon: <FaEnvelope />,
            color: "#D77D9B",
            bg: "#FCE2DA",
          },
          {
            title: "Read Messages",
            value: readMessages,
            icon: <FaEnvelopeOpen />,
            color: "#568F91",
            bg: "#E0FFFA",
          },
        ].map((item, index) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="rounded-2xl border border-white bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-[#71829C]">
                  {item.title}
                </p>

                <h2 className="mt-3 text-3xl font-extrabold text-[#193A68]">
                  {item.value}
                </h2>
              </div>

              <div
                style={{
                  color: item.color,
                  backgroundColor: item.bg,
                }}
                className="flex h-14 w-14 items-center justify-center rounded-2xl text-2xl"
              >
                {item.icon}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* MESSAGES SECTION */}

      <div className="overflow-hidden rounded-2xl border border-[#E6EDF8] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAF0F8] p-5">
          <div>
            <h2 className="text-xl font-extrabold text-[#193A68]">
              Visitor Inbox
            </h2>

            <p className="mt-1 text-sm text-[#8999B1]">
              All messages submitted through the Contact page.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8999B1]" />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search messages..."
              className="w-full rounded-xl border border-[#DCE5F4] bg-[#FAFCFF] py-3 pl-11 pr-4 text-sm outline-none focus:border-[#7AACEB]"
            />
          </div>
        </div>

        {/* FILTERS */}

        <div className="flex flex-wrap gap-2 border-b border-[#EAF0F8] px-5 py-4">
          {[
            { label: "All Messages", value: "all" },
            { label: "Unread", value: "unread" },
            { label: "Read", value: "read" },
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setFilter(item.value)}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
                filter === item.value
                  ? "bg-[#7AACEB] text-white"
                  : "bg-[#F1F5FC] text-[#61738E] hover:bg-[#E6EFFC]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* LOADING / ERROR / EMPTY / MESSAGES */}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#C6EBFD] border-t-[#7AACEB]" />

            <p className="mt-4 text-sm font-semibold text-[#71829C]">
              Loading messages...
            </p>
          </div>
        ) : error && messages.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-red-500">{error}</p>

            <button
              onClick={fetchMessages}
              className="mt-4 rounded-lg bg-[#7AACEB] px-5 py-2 font-bold text-white"
            >
              Try Again
            </button>
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#EAF3FF] text-3xl text-[#7AACEB]">
              <FaInbox />
            </div>

            <h3 className="mt-5 text-xl font-extrabold text-[#193A68]">
              No Messages Found
            </h3>

            <p className="mt-2 text-sm text-[#8999B1]">
              No messages match your current search or filter.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EDF1F8]">
            {filteredMessages.map((message, index) => {
              const messageId = message._id || message.id;

              return (
                <motion.div
                  key={messageId}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className={`flex flex-col gap-4 p-5 transition hover:bg-[#F8FAFF] md:flex-row md:items-center md:justify-between ${
                    message.status === "unread" ? "bg-[#F5F9FF]" : ""
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#C6EBFD]/60 text-lg text-[#568FD2]">
                      <FaUser />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-extrabold text-[#193A68]">
                          {message.name}
                        </h3>

                        {message.status === "unread" && (
                          <span className="rounded-full bg-[#FCE2DA] px-3 py-1 text-[10px] font-extrabold uppercase text-[#C36D88]">
                            New
                          </span>
                        )}

                        {message.status === "read" && (
                          <span className="rounded-full bg-[#E0FFFA] px-3 py-1 text-[10px] font-extrabold uppercase text-[#568F91]">
                            Read
                          </span>
                        )}
                      </div>

                      <p className="mt-1 break-all text-sm text-[#71829C]">
                        {message.email}
                      </p>

                      <p className="mt-2 line-clamp-2 text-sm text-[#526B8C]">
                        {message.message}
                      </p>

                      <p className="mt-2 flex items-center gap-2 text-xs text-[#8999B1]">
                        <FaCalendarAlt />
                        {formatDate(message.createdAt)}
                      </p>
                    </div>
                  </div>

                  {/* ACTION BUTTONS */}

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      onClick={() => openMessage(message)}
                      className="flex items-center justify-center gap-2 rounded-xl border border-[#C6EBFD] bg-[#EAF3FF] px-4 py-3 text-sm font-bold text-[#416B9B] transition hover:bg-[#C6EBFD]"
                    >
                      <FaEye />
                      View
                    </button>

                    <button
                      onClick={() => setDeleteTarget(message)}
                      disabled={deletingId === messageId}
                      className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                    >
                      <FaTrashAlt />
                      Delete
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* MESSAGE DETAIL MODAL */}

      <AnimatePresence>
        {selectedMessage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#142B4B]/50 p-4 backdrop-blur-sm"
            onClick={() => setSelectedMessage(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl md:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[2px] text-[#7AACEB]">
                    Visitor Message
                  </p>

                  <h2 className="mt-2 text-2xl font-extrabold text-[#193A68]">
                    Message Details
                  </h2>
                </div>

                <button
                  onClick={() => setSelectedMessage(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F1F5FC] text-lg text-[#61738E] hover:bg-[#FCE2DA]"
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              <div className="mt-7 space-y-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#8999B1]">
                    Name
                  </p>

                  <p className="mt-1 font-bold text-[#193A68]">
                    {selectedMessage.name}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#8999B1]">
                    Email Address
                  </p>

                  <p className="mt-1 break-all font-semibold text-[#416B9B]">
                    {selectedMessage.email}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#8999B1]">
                    Submitted On
                  </p>

                  <p className="mt-1 font-semibold text-[#416B9B]">
                    {formatDate(selectedMessage.createdAt)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#8999B1]">
                    Complete Message
                  </p>

                  <div className="mt-2 whitespace-pre-wrap break-words rounded-2xl border border-[#DCEAFB] bg-[#F5F9FF] p-5 text-sm leading-7 text-[#365780]">
                    {selectedMessage.message}
                  </div>
                </div>
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={() => setSelectedMessage(null)}
                  className="flex-1 rounded-xl bg-gradient-to-r from-[#7AACEB] to-[#6499D8] py-3.5 font-bold text-white shadow-md transition hover:opacity-90"
                >
                  Close Message
                </button>

                <button
                  onClick={() => {
                    setDeleteTarget(selectedMessage);
                    setSelectedMessage(null);
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-3.5 font-bold text-red-600 transition hover:bg-red-100"
                >
                  <FaTrashAlt />
                  Delete Message
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION MODAL */}

      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-[#142B4B]/60 p-4 backdrop-blur-sm"
            onClick={() => {
              if (!deletingId) setDeleteTarget(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-white p-7 text-center shadow-2xl"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-2xl text-red-500">
                <FaExclamationTriangle />
              </div>

              <h2 className="mt-5 text-2xl font-extrabold text-[#193A68]">
                Delete Contact Message?
              </h2>

              <p className="mt-3 text-sm leading-6 text-[#71829C]">
                Are you sure you want to delete the message from{" "}
                <span className="font-bold text-[#193A68]">
                  {deleteTarget.name}
                </span>
                ? This action cannot be undone.
              </p>

              <div className="mt-7 flex gap-3">
                <button
                  onClick={() => setDeleteTarget(null)}
                  disabled={!!deletingId}
                  className="flex-1 rounded-xl border border-[#DCE5F4] bg-[#F5F8FE] py-3 font-bold text-[#61738E] transition hover:bg-[#EAF0F8] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  onClick={handleDeleteMessage}
                  disabled={!!deletingId}
                  className="flex-1 rounded-xl bg-red-500 py-3 font-bold text-white shadow-md transition hover:bg-red-600 disabled:opacity-60"
                >
                  {deletingId ? "Deleting..." : "Yes, Delete"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminContactMessages;

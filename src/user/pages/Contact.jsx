
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  FaEnvelope,
  FaLightbulb,
  FaStar,
  FaTools,
  FaUser,
  FaComments,
  FaPaperPlane,
  FaShieldAlt,
  FaGraduationCap,
  FaArrowRight,
  FaArrowLeft,
} from "react-icons/fa";

import Navbar from "../components/Navbar";

const Contact = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });

  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form visibility for both desktop and mobile
  const [showContactForm, setShowContactForm] = useState(false);

  // Handle input changes
  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));

    setNotice("");
    setNoticeType("");
  };

  // Open contact form
  const openContactForm = () => {
    setShowContactForm(true);
    setNotice("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Back to contact information
  const backToContactInformation = () => {
    setShowContactForm(false);
    setNotice("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Go back to previous page
  const handlePageBack = () => {
    navigate(-1);
  };

  // Submit contact message to MongoDB
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      setNotice("");
      setNoticeType("");

      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to send your message."
        );
      }

      setNotice(
        data.message ||
          "Your message has been sent successfully!"
      );

      setNoticeType("success");

      setFormData({
        name: "",
        email: "",
        message: "",
      });
    } catch (error) {
      setNotice(
        error.message ||
          "Something went wrong. Please try again."
      );

      setNoticeType("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Contact reasons
  const reasons = [
    {
      icon: <FaLightbulb />,
      title: "Suggestions",
      description:
        "Share your ideas for improving SpendWise.",
      color: "#C6EBFD",
      iconColor: "#568FD2",
    },
    {
      icon: <FaStar />,
      title: "Feedback",
      description:
        "Tell us about your application experience.",
      color: "#FCE2DA",
      iconColor: "#D77D9B",
    },
    {
      icon: <FaTools />,
      title: "Issues",
      description:
        "Let us know if you encounter any problems.",
      color: "#E0FFFA",
      iconColor: "#568F91",
    },
  ];

  const inputStyle =
    "block w-full rounded-xl border border-[#DCE5F4] bg-[#FAFCFF] px-4 py-3.5 text-sm text-[#29466B] outline-none transition placeholder:text-[#8999B1] focus:border-[#7AACEB] focus:bg-white focus:ring-4 focus:ring-[#C6EBFD]/50";

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-[#E0FFFA] via-[#F8FAFF] to-[#FCE2DA]">
      <Navbar />

      <main className="mx-auto w-full max-w-[1600px] px-4 pb-8 pt-7 sm:px-5 md:px-8 lg:px-10">

        <AnimatePresence mode="wait">
          {!showContactForm ? (
            // CONTACT INFORMATION SECTION
            <motion.section
              key="information-card"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -15 }}
              transition={{ duration: 0.3 }}
              className="relative mx-auto flex w-full max-w-5xl flex-col overflow-hidden rounded-[28px] border border-white bg-white/95 p-6 shadow-[0_15px_45px_rgba(75,115,165,0.12)] sm:p-8 lg:p-10"
            >
              <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#C6EBFD]/50" />

              <div className="relative z-10">

                {/* Back Button */}
                <button
                  type="button"
                  onClick={handlePageBack}
                  className="mb-7 inline-flex items-center gap-2 rounded-xl border border-[#C6EBFD] bg-[#EAF4FF] px-4 py-2.5 text-sm font-bold text-[#416B9B] transition hover:bg-[#C6EBFD] active:scale-95"
                >
                  <FaArrowLeft />
                  Back
                </button>

                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#C6EBFD]/70 text-2xl text-[#568FD2]">
                  <FaEnvelope />
                </div>

                <p className="mt-7 text-[11px] font-extrabold uppercase tracking-[3px] text-[#527FAF]">
                  About The Project
                </p>

                <h1 className="mt-3 text-2xl font-extrabold leading-tight text-[#193A68] sm:text-3xl">
                  Contact Information
                </h1>

                <div className="mt-3 h-1 w-32 rounded-full bg-gradient-to-r from-[#7AACEB] to-[#EF99B4]" />

                <p className="mt-4 max-w-3xl text-sm leading-7 text-[#526B8C] sm:text-base">
                  SpendWise Student is designed to make
                  student expense management easier. Have a
                  question, suggestion, or need help? We'd
                  love to hear from you.
                </p>

                <div className="my-7 h-px w-full bg-gradient-to-r from-[#7AACEB]/40 via-[#EF99B4]/40 to-transparent" />

                <h2 className="mb-6 text-lg font-extrabold text-[#193A68] lg:text-xl">
                  Why Contact Us?
                </h2>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {reasons.map((item, index) => (
                    <motion.div
                      key={item.title}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        delay: 0.2 + index * 0.12,
                      }}
                      className="flex items-center gap-4 rounded-2xl border border-[#E8EFF8] bg-[#FAFCFF] p-4"
                    >
                      <div
                        style={{
                          backgroundColor: item.color,
                          color: item.iconColor,
                        }}
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl"
                      >
                        {item.icon}
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold text-[#193A68]">
                          {item.title}
                        </h3>

                        <p className="mt-1 text-sm leading-5 text-[#61738E]">
                          {item.description}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Bottom Decoration */}
              <div className="relative mt-10 flex items-end justify-between gap-2">
                <div>
                  <p className="text-xl font-bold italic leading-tight text-[#416B9B]">
                    Together for a
                    <br />
                    Smarter Tomorrow ♡
                  </p>

                  <div className="ml-6 mt-2 h-1 w-32 rotate-[-4deg] rounded-full bg-[#EF99B4]" />
                </div>

                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#C6EBFD] to-[#E0FFFA] text-4xl text-[#568FD2] shadow-lg sm:h-24 sm:w-24 sm:text-5xl">
                  <FaGraduationCap />
                </div>
              </div>

              {/* Open Contact Form Button */}
              <button
                type="button"
                onClick={openContactForm}
                className="mt-9 flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#7AACEB] via-[#6499D8] to-[#EF99B4] px-5 py-4 font-bold text-white shadow-lg shadow-[#7AACEB]/25 transition hover:-translate-y-1 active:scale-[0.98]"
              >
                <FaEnvelope />
                Open Contact Form
                <FaArrowRight />
              </button>

            </motion.section>
          ) : (
            // CONTACT FORM SECTION
            <motion.section
              key="contact-form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 15 }}
              transition={{ duration: 0.3 }}
              className="mx-auto w-full max-w-5xl rounded-[28px] border border-white bg-white/95 p-5 shadow-[0_15px_45px_rgba(75,115,165,0.12)] sm:p-8 lg:p-10"
            >
              <ContactFormContent
                formData={formData}
                handleChange={handleChange}
                handleSubmit={handleSubmit}
                inputStyle={inputStyle}
                notice={notice}
                noticeType={noticeType}
                isSubmitting={isSubmitting}
                onBack={backToContactInformation}
              />
            </motion.section>
          )}
        </AnimatePresence>

        {/* Footer */}
        <footer className="mt-8 flex flex-wrap items-center justify-center gap-3 text-center text-xs text-[#61738E] sm:gap-4 sm:text-sm">
          <div className="hidden h-px w-14 bg-[#7AACEB]/50 sm:block" />

          © {new Date().getFullYear()} SpendWise Student.
          All rights reserved.

          <div className="hidden h-px w-14 bg-[#7AACEB]/50 sm:block" />
        </footer>

      </main>
    </div>
  );
};


// CONTACT FORM CONTENT COMPONENT
const ContactFormContent = ({
  formData,
  handleChange,
  handleSubmit,
  inputStyle,
  notice,
  noticeType,
  isSubmitting,
  onBack,
}) => {
  return (
    <>
      {/* Back Button */}
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-2 rounded-xl border border-[#C6EBFD] bg-[#EAF4FF] px-4 py-2.5 text-sm font-bold text-[#416B9B] transition hover:bg-[#C6EBFD] active:scale-95"
      >
        <FaArrowLeft />
        Back to Contact Information
      </button>

      <div className="mb-7">

        <div className="inline-flex items-center gap-2 rounded-full bg-[#C6EBFD]/60 px-4 py-2 text-xs font-bold text-[#416B9B]">
          ✨ WE ARE LISTENING
        </div>

        <h2 className="mt-5 text-3xl font-extrabold text-[#193A68] lg:text-4xl">
          Send Us a{" "}
          <span className="text-[#7AACEB]">Message</span>
        </h2>

        <p className="mt-3 text-sm leading-6 text-[#61738E]">
          Fill out the form below and share your thoughts.
        </p>

        <div className="mt-4 h-1 w-24 rounded-full bg-gradient-to-r from-[#7AACEB] to-[#EF99B4]" />

      </div>

      {/* CONTACT FORM */}
      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Name and Email */}
        <div className="flex flex-col gap-4 sm:flex-row">

          <div className="min-w-0 flex-1">
            <label className="mb-2 flex items-center gap-2 text-sm font-bold text-[#193A68]">
              <FaUser className="text-[#7AACEB]" />
              Your Name <span className="text-[#EF99B4]">*</span>
            </label>

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your name"
              required
              maxLength={80}
              autoComplete="name"
              className={inputStyle}
            />
          </div>

          <div className="min-w-0 flex-1">
            <label className="mb-2 flex items-center gap-2 text-sm font-bold text-[#193A68]">
              <FaEnvelope className="text-[#7AACEB]" />
              Email Address{" "}
              <span className="text-[#EF99B4]">*</span>
            </label>

            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
              maxLength={120}
              autoComplete="email"
              className={inputStyle}
            />
          </div>

        </div>

        {/* Message */}
        <div>
          <label className="mb-2 flex items-center gap-2 text-sm font-bold text-[#193A68]">
            <FaComments className="text-[#7AACEB]" />
            Your Message{" "}
            <span className="text-[#EF99B4]">*</span>
          </label>

          <textarea
            name="message"
            value={formData.message}
            onChange={handleChange}
            placeholder="Write your message here..."
            rows={6}
            maxLength={2000}
            required
            className={`${inputStyle} resize-y`}
          />

          <p className="mt-2 text-right text-xs text-[#8999B1]">
            {formData.message.length} / 2000
          </p>
        </div>

        {/* Success / Error Notice */}
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-xl border p-3 text-sm ${
              noticeType === "success"
                ? "border-[#8ACDBA] bg-[#E0FFFA] text-[#287D69]"
                : "border-[#EF99B4]/50 bg-[#FCE2DA] text-[#A34765]"
            }`}
          >
            {notice}
          </motion.div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="group flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#7AACEB] via-[#6499D8] to-[#EF99B4] px-5 py-4 font-bold text-white shadow-lg shadow-[#7AACEB]/25 transition duration-300 hover:-translate-y-1 hover:shadow-xl active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
        >
          <FaPaperPlane />

          {isSubmitting ? "Sending..." : "Submit Message"}

          {!isSubmitting && (
            <FaArrowRight className="transition group-hover:translate-x-2" />
          )}
        </button>

        <p className="flex items-center justify-center gap-2 text-center text-xs text-[#61738E]">
          <FaShieldAlt className="text-[#568FD2]" />
          Your message will be kept safe and confidential.
        </p>

      </form>
    </>
  );
};

export default Contact;

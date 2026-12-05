
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

import {
  FaCloudUploadAlt,
  FaReceipt,
  FaSpinner,
  FaCheckCircle,
  FaExclamationCircle,
  FaImage,
} from "react-icons/fa";

// Extract payment amount from OCR text
const extractAmount = (text) => {
  const cleaned = text
    .replace(/[₹]/g, " Rs ")
    .replace(/,/g, "")
    .replace(/\s+/g, " ");

  const patterns = [
    /(?:paid|sent|transferred|amount|total|payment of)\s*(?:of|is|:)?\s*(?:rs\.?|inr)?\s*([0-9]+(?:\.[0-9]{1,2})?)/i,
    /(?:rs\.?|inr)\s*([0-9]+(?:\.[0-9]{1,2})?)/i,
    /([0-9]+(?:\.[0-9]{1,2})?)\s*(?:rs\.?|inr)/i,
    /(?:paid to|sent to|payment to|transferred to)[\s\S]{0,100}?([0-9]+\.[0-9]{2})/i,
  ];

  for (const pattern of patterns) {
    const match = cleaned.match(pattern);

    if (match) {
      const amount = Number(match[1]);

      if (
        Number.isFinite(amount) &&
        amount > 0 &&
        amount < 10000000
      ) {
        return amount;
      }
    }
  }

  const decimalAmounts = cleaned.match(/\b\d+\.\d{2}\b/g);

  if (decimalAmounts?.length) {
    const amount = Number(decimalAmounts[0]);

    if (
      Number.isFinite(amount) &&
      amount > 0 &&
      amount < 10000000
    ) {
      return amount;
    }
  }

  return null;
};

// Extract date from OCR text
const extractDate = (text) => {
  const months = {
    jan: "01",
    feb: "02",
    mar: "03",
    apr: "04",
    may: "05",
    jun: "06",
    jul: "07",
    aug: "08",
    sep: "09",
    oct: "10",
    nov: "11",
    dec: "12",
  };

  let day;
  let month;
  let year;

  const textDate = text.match(
    /\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})\b/i
  );

  if (textDate) {
    day = Number(textDate[1]);
    month = months[textDate[2].slice(0, 3).toLowerCase()];
    year = Number(textDate[3]);
  } else {
    const numericDate = text.match(
      /\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b/
    );

    if (!numericDate) return "";

    day = Number(numericDate[1]);
    month = String(Number(numericDate[2])).padStart(2, "0");
    year = Number(numericDate[3]);

    if (year < 100) year += 2000;
  }

  const monthNumber = Number(month);
  const date = new Date(year, monthNumber - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== monthNumber - 1 ||
    date.getDate() !== day
  ) {
    return "";
  }

  return `${year}-${String(monthNumber).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

// Extract recipient/payment description
const extractDescription = (text) => {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const patterns = [
    /^(?:paid to|sent to|payment to|transferred to|to)\s*[:\-]?\s*(.+)$/i,
    /^(?:receiver|recipient)\s*[:\-]?\s*(.+)$/i,
  ];

  for (let i = 0; i < lines.length; i++) {
    for (const pattern of patterns) {
      const match = lines[i].match(pattern);

      if (match?.[1]) {
        return match[1].trim();
      }

      // Handle screenshots where recipient is on the next line
      if (
        /^(?:paid to|sent to|payment to|transferred to|to)$/i.test(lines[i])
      ) {
        let recipient = lines[i + 1] || "";

        recipient = recipient.replace(
          /\s+\d+(?:\.\d{1,2})?\s*$/,
          ""
        );

        const nextLine = lines[i + 2] || "";

        if (
          nextLine &&
          !nextLine.includes("@") &&
          !/transfer details|message|upi id|transaction id/i.test(nextLine)
        ) {
          recipient += ` ${nextLine}`;
        }

        return recipient.trim() || "Scanned payment";
      }
    }
  }

  const recipientLine = lines.find((line) =>
    /private|limited|zomato|swiggy|amazon|flipkart/i.test(line)
  );

  if (recipientLine) {
    return recipientLine
      .replace(/\s+\d+(?:\.\d{1,2})?\s*$/, "")
      .trim();
  }

  return "Scanned payment";
};

const ReceiptScanner = ({ onExtract, onClose }) => {
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [preview, setPreview] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [extractedData, setExtractedData] = useState(null);
  const [ocrText, setOcrText] = useState("");

  // Clean up temporary preview URL
  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  // Upload and read screenshot
  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    setError("");
    setSuccess("");
    setExtractedData(null);
    setOcrText("");
    setProgress(0);

    if (!file.type.startsWith("image/")) {
      setError("Please upload a valid image file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image size should be less than 10 MB.");
      return;
    }

    const imageUrl = URL.createObjectURL(file);

    setPreview(imageUrl);
    setSelectedFile(file);
    setLoading(true);

    try {
      const { recognize } = await import("tesseract.js");
      const result = await recognize(file, "eng", {
        logger: (message) => {
          if (message.status === "recognizing text") {
            setProgress(
              Math.round((message.progress || 0) * 100)
            );
          }
        },
      });

      const text = result.data.text || "";

      setOcrText(text);

      const amount = extractAmount(text);
      const date = extractDate(text);
      const description = extractDescription(text);

      const data = {
        amount: amount || "",
        date: date || "",
        description: description || "Scanned payment",
      };

      setExtractedData(data);

      if (!amount) {
        setError(
          "Amount could not be detected. You can enter it manually in the expense form."
        );
      } else {
        setSuccess("Payment details detected successfully!");
      }
    } catch (err) {
      console.error("Receipt OCR error:", err);

      setError(
        "Unable to read this image. Please try a clearer screenshot."
      );
    } finally {
      setLoading(false);
    }
  };

  // Send details AND original image to Expenses.jsx
  const handleUseDetails = () => {
    if (!extractedData || !selectedFile) {
      setError("Please upload a receipt first.");
      return;
    }

    onExtract?.({
      ...extractedData,
      image: selectedFile,
    });

    setSuccess("Details added to your expense form!");
    setError("");
    setExtractedData(null);
    setOcrText("");

    // Close scanner through the parent component
    onClose?.();
  };

  // Clear scanner
  const clearScanner = () => {
    setPreview("");
    setSelectedFile(null);
    setExtractedData(null);
    setOcrText("");
    setError("");
    setSuccess("");
    setProgress(0);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-[#C6EBFD] bg-white p-6 shadow-sm"
    >
      {/* Header */}
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-[#E0FFFA] p-3 text-[#7AACEB]">
          <FaReceipt size={22} />
        </div>

        <div>
          <h2 className="text-lg font-bold text-gray-800">
            Scan Payment Receipt
          </h2>

          <p className="text-sm text-gray-500">
            Upload your PhonePe, Google Pay or Paytm screenshot.
          </p>
        </div>
      </div>

      {/* Upload Area */}
      <div
        onClick={() => !loading && fileInputRef.current?.click()}
        className={`cursor-pointer rounded-2xl border-2 border-dashed border-[#7AACEB]/50 bg-[#F8FCFF] p-7 text-center transition hover:border-[#7AACEB] hover:bg-[#C6EBFD]/20 ${
          loading ? "cursor-not-allowed opacity-60" : ""
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          disabled={loading}
          className="hidden"
        />

        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#C6EBFD] text-[#7AACEB]">
          <FaCloudUploadAlt size={28} />
        </div>

        <h3 className="font-semibold text-gray-700">
          Upload payment screenshot
        </h3>

        <p className="mt-1 text-sm text-gray-400">
          Click here to browse your image
        </p>

        <p className="mt-2 text-xs text-gray-400">
          JPG, PNG · Maximum 10 MB
        </p>
      </div>

      {/* OCR Progress */}
      {loading && (
        <div className="mt-5 rounded-xl bg-[#F8FCFF] p-4">
          <div className="mb-2 flex justify-between text-sm">
            <span className="flex items-center gap-2 text-gray-600">
              <FaSpinner className="animate-spin text-[#7AACEB]" />
              Reading receipt...
            </span>

            <span className="font-semibold text-[#7AACEB]">
              {progress}%
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-[#C6EBFD]">
            <div
              className="h-full rounded-full bg-[#7AACEB] transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Image Preview */}
      {preview && (
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-700">
              Selected screenshot
            </p>

            <button
              type="button"
              onClick={clearScanner}
              disabled={loading}
              className="text-sm font-medium text-[#EF99B4] hover:text-red-500"
            >
              Remove
            </button>
          </div>

          <div className="rounded-xl border border-[#C6EBFD] bg-[#F8FCFF] p-2">
            <img
              src={preview}
              alt="Payment receipt preview"
              className="mx-auto max-h-72 max-w-full rounded-lg object-contain"
            />
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#EF99B4]/40 bg-[#FCE2DA]/50 p-3 text-sm text-red-600">
          <FaExclamationCircle className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Success */}
      {success && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E0FFFA] bg-[#E0FFFA] p-3 text-sm text-green-700">
          <FaCheckCircle className="mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Extracted Details */}
      {extractedData && (
        <div className="mt-5 rounded-xl border border-[#C6EBFD] bg-[#F8FCFF] p-5">
          <h3 className="mb-4 font-bold text-gray-800">
            Detected Payment Details
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-white p-3">
              <p className="text-xs text-gray-400">Amount</p>

              <p className="mt-1 text-lg font-bold text-gray-800">
                {extractedData.amount
                  ? `₹${extractedData.amount}`
                  : "Not detected"}
              </p>
            </div>

            <div className="rounded-xl bg-white p-3">
              <p className="text-xs text-gray-400">Date</p>

              <p className="mt-1 font-semibold text-gray-800">
                {extractedData.date || "Not detected"}
              </p>
            </div>

            <div className="rounded-xl bg-white p-3">
              <p className="text-xs text-gray-400">Description</p>

              <p className="mt-1 break-words font-semibold text-gray-800">
                {extractedData.description}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleUseDetails}
            className="mt-5 w-full rounded-xl bg-[#7AACEB] px-5 py-3 font-semibold text-white transition hover:bg-[#6399E0]"
          >
            Use These Details
          </button>

          <p className="mt-3 text-center text-xs text-gray-400">
            Review the details before saving your expense.
          </p>
        </div>
      )}

      {/* OCR Debug Text */}
      {ocrText && (!extractedData || !extractedData.amount) && (
        <details className="mt-4 rounded-xl border border-[#C6EBFD] p-3">
          <summary className="cursor-pointer text-sm font-medium text-gray-600">
            View detected text
          </summary>

          <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap break-words text-xs text-gray-500">
            {ocrText}
          </pre>
        </details>
      )}

      {/* Privacy Note */}
      <div className="mt-5 flex items-start gap-2 text-xs text-gray-400">
        <FaImage className="mt-0.5 shrink-0" />

        <p>
          Screenshot processing happens in your browser. OCR does not
          verify whether a payment was successful. Please verify the
          amount yourself.
        </p>
      </div>
    </motion.div>
  );
};

export default ReceiptScanner;

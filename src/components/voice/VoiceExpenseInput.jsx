
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  FaMicrophone,
  FaStop,
  FaMicrophoneSlash,
} from "react-icons/fa";

const VoiceExpenseInput = ({ onTranscript }) => {
  const [language, setLanguage] = useState("en-IN");
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState("");
  const [transcript, setTranscript] = useState("");

  const recognitionRef = useRef(null);

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setMessage(
        "Speech recognition is not supported. Please use Google Chrome."
      );
      return;
    }

    if (listening) return;

    const recognition = new SpeechRecognition();

    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognitionRef.current = recognition;

    recognition.onstart = () => {
      setListening(true);
      setTranscript("");
      setMessage("Listening... Speak your expense.");
    };

    recognition.onresult = (event) => {
      const spokenText = event.results[0][0].transcript;

      setTranscript(spokenText);
      setMessage("Voice recognized successfully!");

      onTranscript(spokenText);
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed") {
        setMessage(
          "Microphone permission denied. Please allow microphone access."
        );
      } else if (event.error === "no-speech") {
        setMessage("No speech detected. Please try again.");
      } else {
        setMessage(`Voice recognition error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };

    try {
      recognition.start();
    } catch (error) {
      setListening(false);
      setMessage("Unable to start microphone. Please try again.");
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-6 rounded-2xl border border-[#C6EBFD] bg-[#F8FCFF] p-5"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-bold text-gray-800">
            🎤 Add Expense with Voice
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Speak naturally and we'll fill your expense details.
          </p>
        </div>

        <select
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
          disabled={listening}
          className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#7AACEB]"
        >
          <option value="en-IN">English (India)</option>
          <option value="hi-IN">Hindi</option>
        </select>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={listening ? stopListening : startListening}
          className={`flex items-center gap-2 rounded-xl px-5 py-3 font-semibold text-white transition ${
            listening
              ? "bg-[#EF99B4] hover:opacity-90"
              : "bg-[#7AACEB] hover:bg-[#6399E0]"
          }`}
        >
          {listening ? <FaStop /> : <FaMicrophone />}

          {listening ? "Stop Listening" : "Start Speaking"}
        </button>

        {listening && (
          <span className="flex items-center gap-2 text-sm font-medium text-[#EF99B4]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#EF99B4]" />
            Listening...
          </span>
        )}
      </div>

      {message && (
        <p className="mt-3 text-sm text-gray-600">
          {message}
        </p>
      )}

      {transcript && (
        <div className="mt-3 rounded-xl border border-[#C6EBFD] bg-white p-3">
          <p className="text-xs font-semibold uppercase text-gray-400">
            Recognized Speech
          </p>

          <p className="mt-1 break-words text-sm font-medium text-gray-700">
            "{transcript}"
          </p>
        </div>
      )}

      <div className="mt-4 text-xs leading-5 text-gray-400">
        Example: "I spent 150 rupees on food today."
        <br />
        Hindi: "आज मैंने खाने पर 150 रुपये खर्च किए।"
      </div>
    </motion.div>
  );
};

export default VoiceExpenseInput;


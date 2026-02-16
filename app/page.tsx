"use client";

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function Home() {
  const [form, setForm] = useState({
    team: "",
    q1: "",
    q2: "",
    q3: "",
    q4: "",
    q5: "",
    q6: "",
  });

  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  /* ----------------------------------
     GLOBAL TIMER (ACTIVE + PAUSED)
  ----------------------------------- */

  useEffect(() => {
  const fetchTimer = async () => {
    const { data, error } = await supabase
      .from("competition_timer")
      .select("end_time, remaining_seconds")
      .eq("id", 1)
      .single();

    if (error || !data) return;

    // 🟢 ACTIVE TIMER
    if (data.end_time) {
      const end = new Date(data.end_time).getTime();
      const now = Date.now();
      const diff = Math.floor((end - now) / 1000);
      setTimeLeft(diff > 0 ? diff : 0);
      return;
    }

    // 🟡 PAUSED TIMER
    if (data.remaining_seconds !== null) {
      setTimeLeft(data.remaining_seconds);
      return;
    }

    // ⚫ IDLE
    setTimeLeft(null);
  };

  fetchTimer();
  const interval = setInterval(fetchTimer, 1000);
  return () => clearInterval(interval);
}, []);


  const formatTime = (seconds: number) => {
    const safe = Math.max(seconds, 0);
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  /* ----------------------------------
     AUTOSAVE FORM
  ----------------------------------- */

  useEffect(() => {
    const saved = localStorage.getItem("yic_form");
    if (saved) setForm(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem("yic_form", JSON.stringify(form));
  }, [form]);

  const handleChange = (field: string, value: string) => {
    setForm({ ...form, [field]: value });
  };

  /* ----------------------------------
     SECURE SUBMISSION LOGIC
  ----------------------------------- */

  const submitToDatabase = async () => {
    const { data: timerData, error } = await supabase
      .from("competition_timer")
      .select("*")
      .eq("id", 1)
      .single();

    if (error || !timerData) {
      alert("Timer not initialized.");
      return;
    }

    // 🔒 Block if paused
    if (timerData.remaining_seconds && !timerData.end_time) {
      alert("Competition is paused. Submission temporarily disabled.");
      return;
    }

    // 🔒 Block if ended
    if (timerData.end_time) {
      const end = new Date(timerData.end_time).getTime();
      if (Date.now() > end) {
        alert("You’ve run out of time. Submission is locked.");
        setTimeLeft(0);
        return;
      }
    } else {
      alert("Competition not started.");
      return;
    }

    const { error: insertError } = await supabase.from("submissions").insert([
      {
        team_name: form.team,
        q1: form.q1,
        q2: form.q2,
        q3: form.q3,
        q4: form.q4,
        q5: form.q5,
        q6: form.q6,
      },
    ]);

    if (insertError) {
      console.error(insertError);
      alert("Submission failed.");
      return;
    }

    localStorage.removeItem("yic_form");

    setForm({
      team: "",
      q1: "",
      q2: "",
      q3: "",
      q4: "",
      q5: "",
      q6: "",
    });

    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 4000);
  };

  const handleSubmit = async () => {
    const answered = [
      form.q1,
      form.q2,
      form.q3,
      form.q4,
      form.q5,
      form.q6,
    ].filter((q) => q.trim() !== "");

    if (!form.team.trim()) {
      alert("Please enter your team ID.");
      return;
    }

    if (answered.length < 4) {
      setShowModal(true);
      return;
    }

    await submitToDatabase();
  };

  /* ----------------------------------
     UI
  ----------------------------------- */

  return (
    <main className="min-h-screen bg-gradient-to-br from-black via-neutral-950 to-black text-white py-16 px-4">

      {/* TIMER BAR */}
      <div className="fixed top-0 left-0 w-full bg-black border-b border-neutral-800 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center">
          <span className="font-semibold">
            YIC Education Technology Round – Time Limit: 35 Minutes
          </span>

          <span
            className={`font-mono text-lg ${
              timeLeft !== null && timeLeft <= 60 ? "text-red-500" : ""
            }`}
          >
            {timeLeft === null
              ? "Waiting for admin..."
              : isPaused
              ? `Paused – ${formatTime(timeLeft)}`
              : formatTime(timeLeft)}
          </span>
        </div>
      </div>

      {/* MAIN CARD */}
      <div className="max-w-4xl mx-auto bg-neutral-900/60 backdrop-blur-md p-8 rounded-2xl shadow-2xl border border-neutral-800 mt-20">

        <h1 className="text-4xl font-bold text-center mb-2">
          YIC Python Submission Portal
        </h1>

        <p className="text-center text-neutral-400 mb-8">
          Paste your solutions as per the question number mentioned in the question sheet.
          You must attempt any 4 questions.
        </p>

        <div className="mb-10">
          <input
            className="w-full p-3 bg-neutral-800 border border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-white transition"
            placeholder="Enter your team ID"
            value={form.team}
            onChange={(e) => handleChange("team", e.target.value)}
            disabled={timeLeft === 0 || isPaused}
          />
        </div>

        {[1, 2, 3, 4, 5, 6].map((q) => (
          <div key={q} className="mb-10">
            <h2 className="text-lg font-semibold mb-3">Question {q}</h2>
            <textarea
              className="w-full h-48 p-4 bg-neutral-950 border border-neutral-800 rounded-lg font-mono text-sm focus:outline-none focus:ring-2 focus:ring-white transition"
              placeholder={`Paste your Python code for Q${q} here...`}
              value={form[`q${q}` as keyof typeof form]}
              onChange={(e) => handleChange(`q${q}`, e.target.value)}
              disabled={timeLeft === 0 || isPaused}
            />
          </div>
        ))}

        <div className="text-center mt-6">
          <button
            onClick={handleSubmit}
            disabled={timeLeft === 0 || isPaused}
            className="px-8 py-3 bg-white text-black font-semibold rounded-lg hover:bg-neutral-200 transition disabled:opacity-40"
          >
            Submit Solutions
          </button>
        </div>
      </div>

      {/* MINIMUM 4 MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-neutral-900 p-8 rounded-xl border border-neutral-700 max-w-md text-center">
            <h2 className="text-xl font-semibold mb-4">
              Oops 😅 Minimum 4 Required
            </h2>

            <p className="text-neutral-400 mb-6">
              You’ve attempted fewer than 4 questions.
              <br />
              Go back and complete the rest,
              or submit anyway?
            </p>

            <div className="flex gap-4 justify-center">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 border border-neutral-600 rounded-lg hover:bg-neutral-800 transition"
              >
                Go Back
              </button>

              <button
                onClick={async () => {
                  setShowModal(false);
                  await submitToDatabase();
                }}
                className="px-4 py-2 bg-white text-black rounded-lg font-semibold hover:bg-neutral-200 transition"
              >
                Submit Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUCCESS MODAL */}
      {showSuccess && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-neutral-900 p-10 rounded-xl border border-neutral-700 max-w-md text-center">
            <h2 className="text-2xl font-bold mb-4 text-green-400">
              🎉 Submission Received!
            </h2>

            <p className="text-neutral-300 mb-6">
              Your solutions have been securely recorded.
            </p>

            <button
              onClick={() => setShowSuccess(false)}
              className="px-6 py-2 bg-white text-black rounded-lg font-semibold hover:bg-neutral-200 transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

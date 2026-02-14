"use client";

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("Initializing...");
  const [endTime, setEndTime] = useState<Date | null>(null);

  /* ------------------------
     AUTH
  ------------------------ */

  const handleLogin = () => {
    if (password === process.env.NEXT_PUBLIC_ADMIN_PASSWORD) {
      setAuthenticated(true);
      setError("");
    } else {
      setError("Invalid credentials.");
    }
  };

  /* ------------------------
     TIMER STATUS
  ------------------------ */

  const fetchTimer = async () => {
    const { data } = await supabase
      .from("competition_timer")
      .select("end_time")
      .eq("id", 1)
      .single();

    if (data?.end_time) {
      const end = new Date(data.end_time);
      setEndTime(end);

      if (end.getTime() > Date.now()) {
        setStatus("ACTIVE");
      } else {
        setStatus("ENDED");
      }
    } else {
      setStatus("IDLE");
    }
  };

  useEffect(() => {
    if (authenticated) {
      fetchTimer();
      const interval = setInterval(fetchTimer, 3000);
      return () => clearInterval(interval);
    }
  }, [authenticated]);

  /* ------------------------
     CONTROLS
  ------------------------ */

  const startTimer = async () => {
    const end = new Date(Date.now() + 35 * 60 * 1000);

    await supabase
      .from("competition_timer")
      .update({ end_time: end })
      .eq("id", 1);

    fetchTimer();
  };

  const extendFive = async () => {
    if (!endTime) return;

    const newEnd = new Date(endTime.getTime() + 5 * 60 * 1000);

    await supabase
      .from("competition_timer")
      .update({ end_time: newEnd })
      .eq("id", 1);

    fetchTimer();
  };

  const stopTimer = async () => {
    await supabase
      .from("competition_timer")
      .update({ end_time: new Date() })
      .eq("id", 1);

    fetchTimer();
  };

  /* ========================
     LOGIN SCREEN
  ======================== */

  if (!authenticated) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 p-10 rounded-xl">

          <h1 className="text-2xl font-light tracking-widest text-center mb-8">
            YIC ADMIN ACCESS
          </h1>

          <input
            type="password"
            placeholder="Access key"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-3 bg-black border border-neutral-700 rounded-md focus:outline-none focus:border-white transition"
          />

          {error && (
            <p className="text-red-500 text-sm mt-3">{error}</p>
          )}

          <button
            onClick={handleLogin}
            className="w-full mt-6 py-3 bg-white text-black font-medium rounded-md hover:opacity-90 transition"
          >
            Enter
          </button>

        </div>
      </main>
    );
  }

  /* ========================
     CONTROL PANEL
  ======================== */

  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center px-4">
      <div className="w-full max-w-xl bg-neutral-900 border border-neutral-800 p-12 rounded-xl">

        <div className="flex justify-between items-center mb-10">
          <h1 className="text-xl font-light tracking-widest">
            YIC CONTROL PANEL
          </h1>

          <div
            className={`px-3 py-1 text-xs tracking-widest border ${
              status === "ACTIVE"
                ? "border-green-500 text-green-500"
                : status === "ENDED"
                ? "border-red-500 text-red-500"
                : "border-neutral-500 text-neutral-400"
            }`}
          >
            {status}
          </div>
        </div>

        <div className="space-y-5">

          <button
            onClick={startTimer}
            className="w-full py-3 border border-neutral-700 hover:border-white transition"
          >
            Start 35 Minutes
          </button>

          <button
            onClick={extendFive}
            className="w-full py-3 border border-neutral-700 hover:border-white transition"
          >
            Extend +5 Minutes
          </button>

          <button
            onClick={stopTimer}
            className="w-full py-3 border border-neutral-700 hover:border-red-500 hover:text-red-500 transition"
          >
            Stop Timer
          </button>

        </div>

      </div>
    </main>
  );
}

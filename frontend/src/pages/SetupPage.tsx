import { useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

import {
  Navigation,
  Server,
  ShieldCheck,
  Map,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import { apiClient } from "../api/api-client";
import { appConfig } from "../config/app.config";
import {
  getAccessToken,
  setAccessToken,
} from "../utils/auth-token";

type ConnectionStatus =
  | "IDLE"
  | "LOADING"
  | "CONNECTED"
  | "FAILED";

export default function SetupPage() {
  const [token, setToken] = useState(
    getAccessToken() || ""
  );

  const [status, setStatus] =
    useState<ConnectionStatus>("IDLE");

  const [message, setMessage] = useState("");

  async function testConnection() {
    if (!token.trim()) {
      setStatus("FAILED");
      setMessage("Please provide a development JWT.");
      return;
    }

    setAccessToken(token.trim());
    setStatus("LOADING");
    setMessage("");

    try {
      const response = await apiClient.get("/trips");

      setStatus("CONNECTED");

      setMessage(
        `Backend connection successful. HTTP ${response.status}.`
      );
    } catch (error) {
      setStatus("FAILED");

      if (axios.isAxiosError(error)) {
        const statusCode = error.response?.status;

        setMessage(
          statusCode
            ? `Request failed with HTTP ${statusCode}.`
            : "Unable to connect to the backend."
        );
      } else {
        setMessage("An unexpected error occurred.");
      }
    }
  }

  return (
    <main className="min-h-screen bg-slate-950
                     text-white flex items-center
                     justify-center p-6">

      <section className="w-full max-w-xl">
        <Link
            to="/"
            className="mb-6 inline-flex items-center
                      gap-2 text-sm text-blue-400
                      hover:text-blue-300"
          >
            ← Back to navigation
        </Link>
        <div className="flex items-center gap-3 mb-8">
          <div className="rounded-xl bg-blue-600 p-3">
            <Navigation size={28} />
          </div>

          <div>
            <h1 className="text-2xl font-bold">
              AI Navigation
            </h1>

            <p className="text-sm text-slate-400">
              Frontend development setup
            </p>
          </div>
        </div>

        <div className="rounded-2xl border
                        border-slate-800 bg-slate-900 p-6">

          <h2 className="text-lg font-semibold mb-6">
            Application configuration
          </h2>

          <div className="space-y-4 mb-6">

            <div className="flex items-center gap-3">
              <Server className="text-blue-400" />

              <div className="flex-1">
                <p>Backend API</p>
                <p className="text-sm text-slate-400">
                  {appConfig.apiBaseUrl}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Map className="text-blue-400" />

              <div className="flex-1">
                <p>Google Maps</p>

                <p className="text-sm text-slate-400">
                  {appConfig.googleMapsApiKey
                    ? "API key configured"
                    : "API key not configured"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <ShieldCheck className="text-blue-400" />

              <div>
                <p>Authentication</p>
                <p className="text-sm text-slate-400">
                  JWT Bearer Token
                </p>
              </div>
            </div>

          </div>

          <label
            htmlFor="development-token"
            className="block text-sm mb-2"
          >
            Development access token
          </label>

          <input
            id="development-token"
            type="password"
            autoComplete="off"
            value={token}
            onChange={(event) =>
              setToken(event.target.value)
            }
            placeholder="Paste your JWT access token"
            className="w-full rounded-lg border
                       border-slate-700 bg-slate-950
                       px-4 py-3 outline-none
                       focus:border-blue-500"
          />

          <button
            onClick={testConnection}
            disabled={status === "LOADING"}
            className="mt-4 w-full rounded-lg
                       bg-blue-600 py-3 font-medium
                       hover:bg-blue-500
                       disabled:opacity-50
                       flex items-center justify-center gap-2"
          >
            {status === "LOADING" && (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            )}

            {status === "LOADING"
              ? "Connecting..."
              : "Test backend connection"}
          </button>

          {message && (
            <div
              role="status"
              className={`mt-4 flex items-center gap-2
                rounded-lg p-3 text-sm ${
                  status === "CONNECTED"
                    ? "bg-green-950 text-green-300"
                    : "bg-red-950 text-red-300"
                }`}
            >
              {status === "CONNECTED" ? (
                <CheckCircle2 size={18} />
              ) : (
                <AlertCircle size={18} />
              )}

              {message}
            </div>
          )}

        </div>

        <p className="mt-5 text-center text-xs
                      text-slate-500">
          Hariat Associate AI Engineer Technical Assessment
        </p>

      </section>
    </main>
  );
}
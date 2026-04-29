// app/login/page.js
"use client";
import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      // NextAuth ka signIn function call kar rahe hain
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      console.log("SignIn Response:", res);

      if (res.error) {
        setError("Invalid credentials. Please try again.");
        setIsLoading(false);
        return;
      }

      // Session check karne ke liye
      const sessionRes = await fetch("/api/auth/session");
      const session = await sessionRes.json();
      console.log("Session Data:", session);
      console.log("Access Token:", session?.accessToken);
      console.log("User:", session?.user);

      // Agar login success ho gaya, toh dashboard bhej do
      router.push("/");
      router.refresh();

    } catch (err) {
      console.error("Login Error:", err);
      setError("Something went wrong. Please check your internet.");
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Page load par existing session check karo
    const checkSession = async () => {
      const sessionRes = await fetch("/api/auth/session");
      const session = await sessionRes.json();
      console.log("Current Session:", session);
    };
    checkSession();
  }, []);
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-lg border border-gray-100">

        {/* Branding & Header */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            School Portal
          </h2>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Error Banner */}
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm font-medium border border-red-100 text-center">
              {error}
            </div>
          )}

          {/* User ID Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email or SR Number
            </label>
            <input
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. principal@school.com"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            />
          </div>

          {/* Password Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-2.5 px-4 rounded-lg text-white font-medium transition-all ${isLoading
                ? "bg-blue-400 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700 active:bg-blue-800"
              }`}
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </button>

        </form>

      </div>
    </div>
  );
}
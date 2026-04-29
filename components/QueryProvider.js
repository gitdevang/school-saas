"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// 1. Ek factory function jo naya client banayega
function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000, // 1 minute tak data fresh manega
        refetchOnWindowFocus: false, // Tab change karne par API hit nahi hogi
      },
    },
  });
}

// 2. Browser mein Global variable banayenge taaki client reset na ho
let browserQueryClient = undefined;

function getQueryClient() {
  if (typeof window === "undefined") {
    // Server-side rendering ke time hamesha naya client
    return makeQueryClient();
  } else {
    // Client-side par agar pehle se bana hai toh wahi use karo (Preserve Cache)
    if (!browserQueryClient) browserQueryClient = makeQueryClient();
    return browserQueryClient;
  }
}

export default function QueryProvider({ children }) {
  // Ab cache life-time ke liye safe hai!
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
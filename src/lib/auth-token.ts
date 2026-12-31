export async function getAuthToken(): Promise<string> {
  const res = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("সেশন টোকেন পাওয়া যায়নি। আবার সাইন ইন করুন।");
  }

  const data = (await res.json()) as { token?: string };
  if (!data?.token) {
    throw new Error("JWT টোকেন পাওয়া যায়নি।");
  }

  return data.token;
}

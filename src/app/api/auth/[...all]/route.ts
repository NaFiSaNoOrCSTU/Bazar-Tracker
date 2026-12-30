import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

const handler = toNextJsHandler(auth);

export const POST = async (req: Request) => {
  try {
    const res = await handler.POST(req);
    return res;
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error("Auth POST error:", error);
    } else {
      console.error(
        "Auth POST error:",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
    throw error;
  }
};

export const GET = handler.GET;
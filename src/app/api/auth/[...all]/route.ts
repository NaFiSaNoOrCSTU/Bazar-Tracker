import { getAuth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

let cachedHandler: ReturnType<typeof toNextJsHandler> | null = null;

function getHandler() {
  if (!cachedHandler) {
    cachedHandler = toNextJsHandler(getAuth());
  }
  return cachedHandler;
}

export const POST = async (req: Request) => {
  try {
    return await getHandler().POST(req);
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

export const GET = async (req: Request) => {
  try {
    return await getHandler().GET(req);
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error("Auth GET error:", error);
    } else {
      console.error(
        "Auth GET error:",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
    throw error;
  }
};

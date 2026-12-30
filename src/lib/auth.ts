import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { admin } from "better-auth/plugins/admin";
import { jwt } from "better-auth/plugins/jwt";

function createAuth() {
  const mongoUrl = process.env.MONGODB_URL;
  if (!mongoUrl) {
    throw new Error("MONGODB_URL is not configured in environment");
  }

  const globalForMongo = globalThis as typeof globalThis & {
    __btMongoClient?: MongoClient;
  };

  const client = globalForMongo.__btMongoClient ?? new MongoClient(mongoUrl);
  globalForMongo.__btMongoClient = client;

  const db = client.db(process.env.DB_NAME || "bazar-tracker");

  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

  return betterAuth({
    database: mongodbAdapter(db),
    emailAndPassword: {
      enabled: true,
    },
    ...(googleClientId && googleClientSecret
      ? {
          socialProviders: {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
              scope: ["openid", "profile", "email"],
            },
          },
        }
      : {}),
    plugins: [
      admin(),
      jwt({
        jwt: {
          definePayload: ({ user }) => ({
            id: user.id,
            email: user.email,
            name: user.name,
            role: (user as { role?: string }).role || "user",
          }),
        },
      }),
    ],
    logger: {
      level: process.env.NODE_ENV === "production" ? "error" : "debug",
    },
  });
}

type AuthInstance = ReturnType<typeof createAuth>;

const globalForAuth = globalThis as typeof globalThis & {
  __btAuth?: AuthInstance;
};

export function getAuth(): AuthInstance {
  if (!globalForAuth.__btAuth) {
    globalForAuth.__btAuth = createAuth();
  }
  return globalForAuth.__btAuth;
}

import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { admin } from "better-auth/plugins/admin";
import { jwt } from "better-auth/plugins/jwt";

const globalForMongo = globalThis as typeof globalThis & {
  __btMongoClientPromise?: Promise<MongoClient>;
  __btAuth?: AuthInstance;
};

function buildAuth(client: MongoClient) {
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

type AuthInstance = ReturnType<typeof buildAuth>;

export function resetAuthCache() {
  const existingPromise = globalForMongo.__btMongoClientPromise;
  globalForMongo.__btMongoClientPromise = undefined;
  globalForMongo.__btAuth = undefined;

  if (existingPromise) {
    existingPromise.then((client) => client.close().catch(() => {})).catch(() => {});
  }
}

async function getConnectedClient(): Promise<MongoClient> {
  const mongoUrl = process.env.MONGODB_URL;
  if (!mongoUrl) {
    throw new Error("MONGODB_URL is not configured in environment");
  }

  if (!globalForMongo.__btMongoClientPromise) {
    const client = new MongoClient(mongoUrl, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      maxPoolSize: 5,
      minPoolSize: 0,
    });

    globalForMongo.__btMongoClientPromise = client.connect().catch((err) => {
      globalForMongo.__btMongoClientPromise = undefined;
      globalForMongo.__btAuth = undefined;
      client.close().catch(() => {});
      throw err;
    });
  }

  return globalForMongo.__btMongoClientPromise;
}

export async function getAuth(): Promise<AuthInstance> {
  const client = await getConnectedClient();

  if (!globalForMongo.__btAuth) {
    globalForMongo.__btAuth = buildAuth(client);
  }

  return globalForMongo.__btAuth;
}

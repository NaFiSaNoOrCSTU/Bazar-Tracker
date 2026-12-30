import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { admin } from "better-auth/plugins/admin";
import { jwt } from "better-auth/plugins/jwt";

const globalForMongo = globalThis as typeof globalThis & {
  __btMongoClient?: MongoClient;
};

const client =
  globalForMongo.__btMongoClient ??
  new MongoClient(process.env.MONGODB_URL as string);

if (process.env.NODE_ENV !== "production") {
  globalForMongo.__btMongoClient = client;
}

const db = client.db(process.env.DB_NAME || "bazar-tracker");

export const auth = betterAuth({
  database: mongodbAdapter(db),
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      scope: ["openid", "profile", "email"],
    },
  },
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

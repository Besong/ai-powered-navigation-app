import "dotenv/config";
import { SignJWT } from "jose";

const userId = process.argv[2];

if (!userId) {
  console.error("Usage: node scripts/generate-dev-token.mjs <USER_UUID>");
  process.exit(1);
}

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

if (!uuidRegex.test(userId)) {
  console.error("Invalid user UUID.");
  process.exit(1);
}

const secret = process.env.JWT_SECRET;
const issuer = process.env.JWT_ISSUER;
const audience = process.env.JWT_AUDIENCE;

if (!secret || !issuer || !audience) {
  throw new Error("Missing JWT environment variables.");
}

const secretKey = new TextEncoder().encode(secret);

const token = await new SignJWT({})
  .setProtectedHeader({ alg: "HS256" })
  .setSubject(userId)
  .setIssuer(issuer)
  .setAudience(audience)
  .setIssuedAt()
  .setExpirationTime("1h")
  .sign(secretKey);

console.log("\nDevelopment JWT:\n");
console.log(token);
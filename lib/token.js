import { SignJWT, jwtVerify } from "jose";
import { SESSION_SECONDS } from "@/lib/constants";

/*
 * JWT helpers, kept in their own small file so that proxy.js can import them
 * without also pulling in Mongoose and bcrypt. lib/auth.js re-exports them.
 *
 * We use `jose` because it is built on the standard Web Crypto API. It works
 * in every runtime Next.js can use (Node.js, Edge, the proxy), has no
 * dependencies, and is the library the Next.js auth guide uses.
 */

const MIN_SECRET_LENGTH = 32;

function getSecretKey() {
  const secret = process.env.JWT_SECRET;
  // A short secret can be guessed by brute force, so refuse to start with one.
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET is missing or shorter than ${MIN_SECRET_LENGTH} characters. Set it in .env.local.`
    );
  }
  return new TextEncoder().encode(secret);
}

/**
 * Create a signed token for a user. The token holds only the user id and
 * role, never the password hash or other personal data, because anyone who
 * has the token can decode (but not change) its contents.
 * @param {{_id?: *, id?: *, role: string}} user a User document or public user
 * @returns {Promise<string>} the signed JWT, valid for SESSION_SECONDS (FR-AUTH-05)
 */
export async function signToken(user) {
  return new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user._id ?? user.id))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(getSecretKey());
}

/**
 * Check a token's signature and expiry.
 * @param {string|undefined} token the cookie value
 * @returns {Promise<object|null>} the payload ({ sub, role, iat, exp }), or
 *   null if the token is missing, changed, signed with another secret or expired
 */
export async function verifyToken(token) {
  if (!token || typeof token !== "string") return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"], // reject tokens that claim another algorithm
    });
    return payload;
  } catch {
    return null;
  }
}

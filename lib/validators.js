// Input validation helpers (NFR-SEC-04).
//
// Every validator first checks that the value is a *string*. This blocks
// NoSQL injection: an attacker could otherwise send JSON like
//   { "email": { "$ne": null } }
// and Mongoose would treat it as a query operator and match any user.
//
// These functions return an error message (string) or null if the value is OK.
// The same rules can run in the browser for quick feedback, but the server
// always runs them again because browser checks can be bypassed.

// Simple, practical email pattern: something@something.tld, no spaces.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

export function validateEmail(email) {
  if (typeof email !== "string" || email.trim() === "") {
    return "Email is required.";
  }
  const value = email.trim();
  if (value.length > 254 || !EMAIL_PATTERN.test(value)) {
    return "Enter a valid email address.";
  }
  return null;
}

// FR-AUTH-02: at least 8 characters, at least one letter and one digit.
export function validatePassword(password) {
  if (typeof password !== "string" || password === "") {
    return "Password is required.";
  }
  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }
  // bcrypt only uses the first 72 bytes, so longer passwords give a false
  // sense of security. 72 is also a sensible upper limit for a form.
  if (password.length > 72) {
    return "Password must be at most 72 characters.";
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "Password must contain at least one letter and one digit.";
  }
  return null;
}

export function validateName(name) {
  if (typeof name !== "string" || name.trim() === "") {
    return "Name is required.";
  }
  if (name.trim().length > 100) {
    return "Name must be at most 100 characters.";
  }
  return null;
}

/**
 * Validate the register form (FR-AUTH-01, FR-AUTH-02).
 * Returns { errors, data }. `errors` is empty when everything is valid and
 * `data` then holds the cleaned values (trimmed name, lower-case email).
 */
export function validateRegisterInput(body) {
  const errors = {};
  const nameError = validateName(body?.name);
  const emailError = validateEmail(body?.email);
  const passwordError = validatePassword(body?.password);
  if (nameError) errors.name = nameError;
  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;

  return {
    errors,
    data: {
      name: typeof body?.name === "string" ? body.name.trim() : "",
      email: normalizeEmail(body?.email),
      password: typeof body?.password === "string" ? body.password : "",
    },
  };
}

/**
 * Validate the login form. Only checks that both fields are present strings;
 * we do NOT run the password strength rule here, otherwise the error message
 * would reveal information about the password rules for that account.
 */
export function validateLoginInput(body) {
  const errors = {};
  if (typeof body?.email !== "string" || body.email.trim() === "") {
    errors.email = "Email is required.";
  }
  if (typeof body?.password !== "string" || body.password === "") {
    errors.password = "Password is required.";
  }
  return {
    errors,
    data: {
      email: normalizeEmail(body?.email),
      password: typeof body?.password === "string" ? body.password : "",
    },
  };
}

/**
 * Only allow redirects to paths inside our own site after login.
 * "/account/bookings" is OK; "https://evil.com" or "//evil.com" is not
 * (that would be an "open redirect" an attacker could use for phishing).
 */
export function safeNextPath(next) {
  if (typeof next !== "string") return "/";
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return "/";
  }
  return next;
}

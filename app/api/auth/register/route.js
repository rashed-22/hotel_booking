import { errorResponse, readValidatedBody } from "@/lib/api";
import { apiRoute } from "@/lib/routes";
import { registerUser, startSession, toPublicUser } from "@/lib/auth";
import { validateRegisterInput } from "@/lib/validators";

const EMAIL_TAKEN_MESSAGE = "An account with this email already exists.";

// POST /api/auth/register – create an account (FR-AUTH-01, FR-AUTH-02, FR-AUTH-06)
export const POST = apiRoute(async (request) => {
  const { data, response } = await readValidatedBody(request, validateRegisterInput);
  if (response) return response;

  const result = await registerUser(data);
  if (result.emailTaken) {
    return errorResponse(409, "EMAIL_TAKEN", EMAIL_TAKEN_MESSAGE, { email: EMAIL_TAKEN_MESSAGE });
  }

  // Log the new user in straight away so they can continue booking.
  await startSession(result.user);
  return Response.json({ user: toPublicUser(result.user) }, { status: 201 });
});

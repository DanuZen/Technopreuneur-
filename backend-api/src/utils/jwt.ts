/** Returns the shared JWT secret across token signing and verification. */
export function getJwtSecret(): string {
  return process.env.JWT_SECRET || "super_secret_jwt_key_careermatch_2026";
}

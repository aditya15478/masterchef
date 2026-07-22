import { prisma } from '@config/database';
import { hashPassword } from '@utils/password.util';
import { Role } from '@prisma/client';

/**
 * Create a throwaway user for a single test run, with a real bcrypt hash so
 * the normal /auth/login flow works against it. Returns the plaintext
 * password alongside the created row so tests can log in normally.
 */
export async function createTestUser(overrides: {
  name: string;
  email: string;
  role: Role;
  password?: string;
}) {
  const password = overrides.password ?? 'TestPass1!';
  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      name: overrides.name,
      email: overrides.email,
      role: overrides.role,
      passwordHash,
      isVerified: true,
    },
  });

  return { user, password };
}

export async function deleteTestUser(userId: string): Promise<void> {
  await prisma.user.delete({ where: { id: userId } }).catch(() => undefined);
}

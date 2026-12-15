import 'server-only';

import type { Role } from '@prisma/client';
import { prisma } from '@/server/db/prisma';

/**
 * Strict Staff projection DTO.
 * Never includes credentials, password hashes, accounts, or session tokens.
 */
export interface StaffDTO {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StaffListSnapshot {
  users: StaffDTO[];
  activeAdminCount: number;
}

const STAFF_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

type StaffRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export function toStaffDTO(row: StaffRow): StaffDTO {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    isActive: row.isActive,
    lastLoginAt: row.lastLoginAt ? row.lastLoginAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listStaffUsers(): Promise<StaffListSnapshot> {
  const rows = await prisma.user.findMany({
    select: STAFF_SELECT,
    orderBy: [{ role: 'asc' }, { isActive: 'desc' }, { createdAt: 'asc' }],
  });

  const users = rows.map(toStaffDTO);
  const activeAdminCount = rows.filter((u) => u.role === 'ADMIN' && u.isActive).length;

  return { users, activeAdminCount };
}

export async function getStaffUserById(id: string): Promise<StaffDTO | null> {
  const row = await prisma.user.findUnique({
    where: { id },
    select: STAFF_SELECT,
  });
  return row ? toStaffDTO(row) : null;
}

"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAuthStore } from "@/store/auth.store";
import { useToast } from "@/hooks/useToast";
import apiClient from "@/lib/axios";
import { Role, User, PaginatedResponse } from "@/types";
import { Pagination } from "@/components/common/Pagination";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { EmptyState } from "@/components/common/EmptyState";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Users, Search, ShieldOff, ShieldCheck } from "lucide-react";

const ROLE_BADGE_VARIANT: Record<Role, "default" | "secondary" | "destructive" | "outline"> = {
  ADMIN: "destructive",
  CHEF: "secondary",
  USER: "outline",
};

function getRoleLabel(role: Role): string {
  return role.charAt(0) + role.slice(1).toLowerCase();
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function AdminUsersPage() {
  const router = useRouter();
  const { user: currentUser } = useAuthStore();
  const { toast } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState<string>("");

  // Admin guard
  useEffect(() => {
    if (currentUser && currentUser.role !== Role.ADMIN) {
      router.replace("/admin");
    }
  }, [currentUser, router]);

  const fetchUsers = useCallback(async (currentPage: number, search: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: "20",
      });
      if (search.trim()) {
        params.set("search", search.trim());
      }
      const { data: response } = await apiClient.get<PaginatedResponse<User>>(
        `/api/v1/users?${params.toString()}`
      );
      setUsers(response.data ?? []);
      setTotalPages(response.totalPages ?? 1);
    } catch {
      toast({
        title: "Error",
        description: "Failed to load users. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchUsers(page, searchQuery);
  }, [page, searchQuery, fetchUsers]);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setPage(1);
      setSearchQuery(inputValue);
    }, 400);
    return () => clearTimeout(handler);
  }, [inputValue]);

  const handleSuspend = async (userId: string) => {
    setActioningId(userId);
    try {
      await apiClient.post(`/api/v1/users/${userId}/suspend`);
      toast({
        title: "User suspended",
        description: "The user has been suspended successfully.",
      });
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId ? ({ ...u, isSuspended: true } as any) : u
        )
      );
    } catch {
      toast({
        title: "Error",
        description: "Failed to suspend user. Please try again.",
        variant: "destructive",
      });
    } finally {
      setActioningId(null);
    }
  };

  const handleUnsuspend = async (userId: string) => {
    setActioningId(userId);
    try {
      await apiClient.post(`/api/v1/users/${userId}/unsuspend`);
      toast({
        title: "User unsuspended",
        description: "The user has been unsuspended successfully.",
      });
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId ? ({ ...u, isSuspended: false } as any) : u
        )
      );
    } catch {
      toast({
        title: "Error",
        description: "Failed to unsuspend user. Please try again.",
        variant: "destructive",
      });
    } finally {
      setActioningId(null);
    }
  };

  const isSuspended = (user: User): boolean => {
    return Boolean((user as any).isSuspended);
  };

  // Don't render content for non-admins (redirect handled in effect)
  if (!currentUser || currentUser.role !== Role.ADMIN) {
    return null;
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page header */}
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground text-sm">
            View, search, and manage all registered users.
          </p>
        </div>

        {/* Search bar */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            type="search"
            placeholder="Search by name or email..."
            className="pl-9"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            aria-label="Search users"
          />
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <LoadingSpinner />
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={<Users className="h-10 w-10 text-muted-foreground" />}
            title="No users found"
            description={
              searchQuery
                ? `No users match "${searchQuery}". Try a different search term.`
                : "There are no registered users yet."
            }
          />
        ) : (
          <>
            <Card className="overflow-hidden">
              {/* Responsive scrollable table — hidden on mobile */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/40">
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                        User
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                        Role
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                        Joined
                      </th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground whitespace-nowrap">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {users.map((user) => {
                      const suspended = isSuspended(user);
                      const isActioning = actioningId === user.id;

                      return (
                        <tr
                          key={user.id}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          {/* User column */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3 min-w-[180px]">
                              <Avatar className="h-8 w-8 shrink-0">
                                <AvatarImage
                                  src={user.profileImage ?? undefined}
                                  alt={user.name}
                                />
                                <AvatarFallback className="text-xs font-medium">
                                  {getInitials(user.name)}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <p className="font-medium truncate leading-tight">
                                  {user.name}
                                </p>
                                <p className="text-muted-foreground text-xs truncate leading-tight">
                                  {user.email}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Role column */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            <Badge variant={ROLE_BADGE_VARIANT[user.role]}>
                              {getRoleLabel(user.role)}
                            </Badge>
                          </td>

                          {/* Status column */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            {suspended ? (
                              <Badge variant="destructive">Suspended</Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="border-green-500 text-green-600"
                              >
                                Active
                              </Badge>
                            )}
                          </td>

                          {/* Joined column */}
                          <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                            {formatDate(user.createdAt)}
                          </td>

                          {/* Actions column */}
                          <td className="px-4 py-3 whitespace-nowrap text-right">
                            {user.role !== Role.ADMIN && (
                              suspended ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={isActioning}
                                  onClick={() => handleUnsuspend(user.id)}
                                  className="gap-1.5"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  {isActioning ? "Working..." : "Unsuspend"}
                                </Button>
                              ) : (
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  disabled={isActioning}
                                  onClick={() => handleSuspend(user.id)}
                                  className="gap-1.5"
                                >
                                  <ShieldOff className="h-3.5 w-3.5" />
                                  {isActioning ? "Working..." : "Suspend"}
                                </Button>
                              )
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile card list — visible only below sm */}
              <div className="sm:hidden divide-y divide-border">
                {users.map((user) => {
                  const suspended = isSuspended(user);
                  const isActioning = actioningId === user.id;
                  return (
                    <div key={user.id} className="flex flex-col gap-3 p-4">
                      {/* Avatar + name/email */}
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 shrink-0">
                          <AvatarImage
                            src={user.profileImage ?? undefined}
                            alt={user.name}
                          />
                          <AvatarFallback className="text-xs font-medium">
                            {getInitials(user.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-medium truncate leading-tight">
                            {user.name}
                          </p>
                          <p className="text-muted-foreground text-xs truncate leading-tight">
                            {user.email}
                          </p>
                        </div>
                      </div>

                      {/* Role + Status row */}
                      <div className="flex items-center gap-2">
                        <Badge variant={ROLE_BADGE_VARIANT[user.role]}>
                          {getRoleLabel(user.role)}
                        </Badge>
                        {suspended ? (
                          <Badge variant="destructive">Suspended</Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-green-500 text-green-600"
                          >
                            Active
                          </Badge>
                        )}
                        <span className="ml-auto text-xs text-muted-foreground">
                          Joined {formatDate(user.createdAt)}
                        </span>
                      </div>

                      {/* Action button */}
                      {user.role !== Role.ADMIN && (
                        <div>
                          {suspended ? (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isActioning}
                              onClick={() => handleUnsuspend(user.id)}
                              className="gap-1.5"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              {isActioning ? "Working..." : "Unsuspend"}
                            </Button>
                          ) : (
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={isActioning}
                              onClick={() => handleSuspend(user.id)}
                              className="gap-1.5"
                            >
                              <ShieldOff className="h-3.5 w-3.5" />
                              {isActioning ? "Working..." : "Suspend"}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Pagination */}
            {totalPages > 1 && (
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={(newPage) => {
                  setPage(newPage);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

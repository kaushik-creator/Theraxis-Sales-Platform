import { useQuery } from "@tanstack/react-query";
import { fetchUsers } from "@/lib/api";
import type { InternalUser } from "@/lib/api";

const CURRENT_USER_KEY = "theraxis_current_user_id";

export function useCurrentUser() {
  const { data: users = [] } = useQuery<InternalUser[]>({
    queryKey: ["/api/internal/users"],
    queryFn: fetchUsers,
  });

  const storedId = localStorage.getItem(CURRENT_USER_KEY);
  const user = storedId ? users.find((u) => u.id === storedId) : users[0];

  function setCurrentUser(id: string) {
    localStorage.setItem(CURRENT_USER_KEY, id);
    window.dispatchEvent(new Event("storage"));
  }

  return { user, users, setCurrentUser };
}

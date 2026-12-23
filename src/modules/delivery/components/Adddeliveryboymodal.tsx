import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import CreateUserModal from "../../uam/components/Createusermodal";
import { createUserApi, getUsersApi } from "../../uam/api/uam.api";
import type { CreateUserPayload, UamUser } from "../../uam/types/Uam";
import { useAuthStore } from "../../../store/auth.store";
import {
  errorNotification,
  successNotification,
} from "../../../components/common/Notification";
import { DELIVERY_KEYS, apiErrorMessage } from "../api/Delivery.api";

interface Props {
  open: boolean;
  onClose: () => void;
  /** Called with the new account's id, e.g. to pick them on an order. */
  onCreated?: (userId: string | null) => void;
}

/**
 * Adds a delivery boy without leaving Delivery: the same Add User form as
 * User Access Management, with the role fixed to Delivery Boy and the
 * current company already picked. The new account shows up in every
 * delivery boy dropdown straight away.
 */
const Adddeliveryboymodal = ({ open, onClose, onCreated }: Props) => {
  const queryClient = useQueryClient();
  const activeCompanyId = useAuthStore((s) => s.activeCompanyId);

  // Existing accounts, so the form can catch a repeated email or phone early.
  const { data: users = [] } = useQuery<UamUser[]>({
    queryKey: ["users"],
    queryFn: () => getUsersApi().then((r) => r.data),
    enabled: open,
    staleTime: 1000 * 60,
  });

  const create = useMutation({
    mutationFn: (payload: CreateUserPayload) =>
      createUserApi(payload).then((r) => r.data),
    onSuccess: (created) => {
      successNotification(
        "Delivery Boy Added",
        `${created?.firstName ?? "They"} can now sign in and be assigned orders.`
      );
      queryClient.invalidateQueries({ queryKey: DELIVERY_KEYS.options });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      onCreated?.(created?.id ?? null);
      onClose();
    },
    onError: (err: unknown) =>
      errorNotification(
        "Couldn't Add Delivery Boy",
        apiErrorMessage(err, "Please check the details and try again.")
      ),
  });

  return (
    <CreateUserModal
      open={open}
      onClose={onClose}
      onCreated={(payload) => create.mutate(payload)}
      existingUsers={users}
      isSubmitting={create.isPending}
      presetRole="DELIVERY_BOY"
      defaultCompanyIds={activeCompanyId ? [activeCompanyId] : []}
      title="Add Delivery Boy"
      subtitle="They sign in with this email and password to see their deliveries"
      submitLabel="Add Delivery Boy"
    />
  );
};

export default Adddeliveryboymodal;

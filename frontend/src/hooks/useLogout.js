import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { logoutUser } from "../api/auth";
import { toast } from "../lib/toast";

export const useLogout = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: logoutUser,
    onSuccess: () => {
      navigate("/");
      // Nothing of theirs stays behind for the next person on this computer.
      queryClient.clear();
      queryClient.setQueryData(["currentUser"], null);
      toast.good("Logged out");
    },
    onError: toast.bad,
  });
};

import { queryKeys } from "@/constants/QueryKeys";
import { getUserProfile, getUserSettings } from "@/lib/firebase/user";
import { queryOptions } from "@tanstack/react-query";

export const userProfileQuery = () =>
  queryOptions({
    queryKey: ["userProfile"],
    queryFn: () => getUserProfile(),
  });

export const userSettingsQuery = () =>
  queryOptions({
    queryKey: queryKeys.userSettings.all,
    queryFn: () => getUserSettings(),
  });

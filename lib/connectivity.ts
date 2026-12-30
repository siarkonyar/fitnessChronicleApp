import type { NetInfoState } from "@react-native-community/netinfo";

/** Unknown reachability counts as online: NetInfo reports it a moment later. */
export const isConnectionUsable = (
  state: Pick<NetInfoState, "isConnected" | "isInternetReachable">,
): boolean => Boolean(state.isConnected) && state.isInternetReachable !== false;

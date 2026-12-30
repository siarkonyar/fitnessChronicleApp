import { isConnectionUsable } from "../connectivity";

test.each([
  [true, true, true],
  [true, null, true],
  [true, false, false],
  [false, false, false],
  [null, null, false],
])("connected %s and reachable %s counts as online: %s", (isConnected, isInternetReachable, expected) => {
  expect(isConnectionUsable({ isConnected, isInternetReachable })).toBe(expected);
});

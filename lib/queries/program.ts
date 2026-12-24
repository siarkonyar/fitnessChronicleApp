import { queryKeys } from "@/constants/QueryKeys";
import { getPrograms } from "@/lib/firebase/program";
import { queryOptions } from "@tanstack/react-query";

export const programsQuery = () =>
  queryOptions({
    queryKey: queryKeys.programs.all,
    queryFn: () => getPrograms(),
  });

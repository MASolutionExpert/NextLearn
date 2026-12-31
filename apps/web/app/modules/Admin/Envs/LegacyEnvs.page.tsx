import { Navigate, useLocation } from "react-router";
export default function LegacyEnvs() {
  const { search, hash } = useLocation();
  const params = new URLSearchParams(search);
  params.set("tab", "environments");
  return <Navigate replace to={{ pathname: "/settings", search: params.toString(), hash }} />;
}

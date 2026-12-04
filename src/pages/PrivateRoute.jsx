import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getCurrentUser, hasStoredSession } from "../api/auth";

const PrivateRoute = () => {
  const location = useLocation();
  const [status, setStatus] = useState(() => (hasStoredSession() ? "checking" : "unauthenticated"));

  useEffect(() => {
    if (status !== "checking") {
      return undefined;
    }

    let cancelled = false;

    getCurrentUser()
      .then((user) => {
        if (!cancelled) {
          setStatus(user ? "authenticated" : "unauthenticated");
        }
      })
      .catch(() => {
        // Если сервис авторизации недоступен, не выкидываем пользователя из приложения.
        if (!cancelled) {
          setStatus("authenticated");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [status]);

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7fbf2] font-inter text-[#424940]">
        Проверка авторизации...
      </div>
    );
  }

  return <Outlet />;
};

export default PrivateRoute;

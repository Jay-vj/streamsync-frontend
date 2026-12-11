import React, { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "../supabaseClient";

const VALID_ROLES = ["client", "staff", "admin"];

// app_metadata can only be written by the server (unlike user_metadata)
const getRole = (session) => {
  const role = (session?.user?.app_metadata?.role || "client").toLowerCase();
  return VALID_ROLES.includes(role) ? role : "client";
};

const ADMIN_MFA_KEY = "streamsync_admin_mfa";

const ProtectedRoute = ({ children, allowedRole }) => {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [userRole, setUserRole] = useState("client");
  const location = useLocation();

  useEffect(() => {
    const syncSession = () => {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (!session) sessionStorage.removeItem(ADMIN_MFA_KEY);
        setSession(session);
        setUserRole(getRole(session));
        setLoading(false);
      });
    };

    syncSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        sessionStorage.removeItem(ADMIN_MFA_KEY);
      }
      setSession(session);
      setUserRole(getRole(session));
    });

    // Re-check session if restored from browser back/forward cache (bfcache) after logout
    const handlePageShow = (e) => {
      if (e.persisted) syncSession();
    };
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  if (loading)
    return (
      <div className="h-screen w-full bg-black text-white flex items-center justify-center">
        Loading...
      </div>
    );

  if (!session) return <Navigate to="/login" replace />;

  if (
    allowedRole === "admin" &&
    userRole === "admin" &&
    sessionStorage.getItem(ADMIN_MFA_KEY) !== session.user?.id
  ) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && userRole !== allowedRole) {
    // Exception: clients may view the client pages
    if (
      userRole === "client" &&
      (location.pathname === "/client-main" ||
        location.pathname === "/client/dashboard")
    ) {
      return children;
    }
    return <Navigate to={`/${userRole}/dashboard`} replace />;
  }

  return children;
};

export default ProtectedRoute;
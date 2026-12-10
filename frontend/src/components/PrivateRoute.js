function PrivateRoute({ children, allowedRoles = [] }) {
  const { isAuthenticated, isLoading, role } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        Chargement de votre session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Éviter les redirections infinies si le rôle est inconnu.
  if (!role) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p>Rôle utilisateur non reconnu. Contactez l'administration.</p>
      </div>
    );
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return role === "teacher" ? (
      <Navigate to="/teacher/dashboard" replace />
    ) : (
      <Navigate to="/dashboard" replace />
    );
  }

  return children;
}

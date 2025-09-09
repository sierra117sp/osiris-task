export async function setupAuth(app: Express) {
  // Configurar sesiones con PostgreSQL
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  // Rutas de autenticación
  app.get("/api/login", passport.authenticate("replit"));
  app.get("/api/logout", (req, res) => {
    req.logout(() => res.redirect("/"));
  });
}
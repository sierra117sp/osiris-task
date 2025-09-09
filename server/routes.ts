app.post('/api/projects', isAuthenticated, async (req, res) => {
  const userId = req.user.claims.sub;
  const projectData = insertProjectSchema.parse({...req.body, ownerId: userId});
  const project = await storage.createProject(projectData);
  res.json(project);
});

app.get('/api/projects/:id/tasks', isAuthenticated, async (req, res) => {
  const projectId = parseInt(req.params.id);
  const userId = req.user.claims.sub;
  
  const role = await storage.getUserProjectRole(projectId, userId);
  if (!role) return res.status(403).json({ message: "Access denied" });

  const tasks = await storage.getTasksByProject(projectId);
  res.json(tasks);
});
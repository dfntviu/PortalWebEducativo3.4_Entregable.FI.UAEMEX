async function bootstrapApp(): Promise<void> {
	// Fase 0 ── Orden garantizado de inicializacion
	const app = crateApp()


  const pinia = createPinia()
  app.use(pinia)

  // Stores instanciados explícitamente ANTES del router
  const authStore  = useAuthStore();
  const userStore  = useAuthStore();
  const notifyStore = useNotificationStore();

  const router = createRouter(routerConfig);
  app.use(router);
  app.use(il8n)

  // Mostrar la carga antes de resolver auth
  app.mount('#app');
  authStore.setLoading(true);

  // FASE 1  ─ Escucha la sesion de Firebase
   await resolveFirebaseSession(authStore, userStore, router);


   authStore.setLoading(false);

 }
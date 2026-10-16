/* // 1.
		  if (isAuth.isAuthenticated && to.name === 'viewLoginMultUser') {
				return next ({
					name: role === 'teacher'
					 ? 'viewWelcomeTeachers'
					 : 'viewBienvenidaStudents'
				});
			}*/
		
		// deberia de desplazarse a LayoutNavBar, porque esta libre
						 // ─── 3. Sin autenticación ───[funcionales acceso por role]──────────────────────────────────────
					/*if (!authStore3.isAuthenticated) {
					    if (to.meta.requiresAuth) {  // ← quitar la 'e'
					        return next({ name: ROUTE_LOGIN });
					    }
					    return next();
					}
					*/
		
		// 3. Ruta protegida con el rol incorre|cto → redirigir al home del rol activo
			/**
			 * No impota en que ubicacion este si no ha iniciado sesion debera de
			if(to.meta.requiredRole && to.meta.requiredRole !== authStore3.role){
				return next({
					name: authStore3.role === 'teacher'
					  ? 'viewWelcomeTeachers'
					  : 'viewBienvenidaStudents'
				});
			}*/
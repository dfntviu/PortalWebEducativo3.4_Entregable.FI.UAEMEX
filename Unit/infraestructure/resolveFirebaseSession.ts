
	export async function resolveFirebaseSession(authStore: AuthStore,
		userStore: UserStore,
		router: Router): Promise<void> {

		return new Promise((resolve ) => {
			const unsuscribe = onAuthStateChange(firebaseAuth, async (firebaseUser) => {
				unsuscribe()

				if (!firebaseUser) {
					router.replace('/entry');
					resolve(); 
					 return;
				}

				/* FASE 1.1 Verificar el Token */

				try{
					const tokenResult = await  firebaseUser.getIdTokenResult();
					const isExperied = isTokenExpired(tokenResult);

						if (isExperied) {
							const refreshed = attempTokenRrefresh(firebaseUser);
							 if (!refreshed) {
							 	await signOut(firebaseAuth);
							 	  router.replace('/entry');
							 	 resolve();
							 	 return;
							 }
						}
				}catch(nertworkError){
					router.replace('/errror?reason=network');
						resolve();
					 return;
				}
				//  Fase 2_Hidratar al usuario
				const hydrated = await hydrateUser(firebaseUser, userStore);

				if (!hydrated.success) {
					router.replace('errror?reason=hydration')
					 resolve();
					return;
				}

				// Fase 3_Primer Acceso
				if (userStore.isFirstAccess) {
					router.replace('/onboarding')
					 resolve();
					return;
				}

				// Fase 4_Resolucion  del rol
				resolveRoleRedirect(userStore.role, router);
				 resolve();
			});
		});
		// body...
	}
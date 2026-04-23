

	async function hydrateUser(
		firebaseUser: FirebaseUser,
		userStore: UserStore,
		attempt = 1): Promise <{success:boolean} > {

		const MAX_ATTEMPTS = 2;

		try {
			const docRef = doc(db, 'users', firebaseUser.uid)
			const docSnap = await getDoc(docRef);


			if (docSnap.exists()) {
				userStore.setUser(docSnap.data());
			} else {
				// Usuario nuevo (0Auth / provider externo)
				const baseUser = buildBaseUser(firebaseUser);
				 await setDoc(docRef, baseUser)
				 userStore.setUser(baseUser)
			}
				return { success: true};
		} catch(error){
			if(attempt < MAX_ATTEMPTS){
				await delay(800);
				 return hydrateUser(firebaseUser,userStore,attempt+1)
			}
				console.error('[Usuario Hidratado] Falla definitiva: ', error);
					return {success:false};
		}
	}
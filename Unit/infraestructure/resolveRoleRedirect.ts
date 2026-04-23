export async function resolveRoleRedirect(role:UserRole, router: Router): void {
	const roleRouteMap: Record<UserRole, string> = {
		student: '/register-estudiante',
		teacher: '/registro-teachers',
	}

	const target = rouleRouteMap[role]

	if (!target) {
		console.error(`[RoleRedirect] Rol inválido o indefinido: ${role}`)
		router.replace('/entry?error=indalid_role');
		 return;
	}

	router.replace(target);
}
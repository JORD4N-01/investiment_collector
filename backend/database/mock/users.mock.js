// users.mock.js
// Mock simples para testes de UI/integração (sem autenticação real no MVP).
// Formato pensado para ser fácil de adaptar para o frontend.

export const users = [
	{
		id: 1,
		username: 'demo',
		email: 'demo@example.com',
		perfilInvestidor: {
			tipo: 'moderado',
			score: 45,
		},
	},
	{
		id: 2,
		username: 'maria',
		email: 'maria@example.com',
		perfilInvestidor: {
			tipo: 'conservador',
			score: 20,
		},
	},
];

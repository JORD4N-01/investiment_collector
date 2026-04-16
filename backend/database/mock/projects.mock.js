// projects.mock.js
// No contexto deste projeto, "projects" pode ser usado como mock genérico de
// "entidades exibidas no dashboard" (ex.: fundos CVM-like ou simulações).

export const projects = [
	{
		id: 'fundo-1',
		type: 'fundo',
		cnpj: '00.000.000/0001-00',
		nome: 'FUNDO EXEMPLO A',
		classe: 'Renda Fixa',
		subclasse: 'Referenciado DI',
	},
	{
		id: 'fundo-2',
		type: 'fundo',
		cnpj: '11.111.111/0001-11',
		nome: 'FUNDO EXEMPLO B',
		classe: 'Ações',
		subclasse: 'Ações Livre',
	},
	{
		id: 'sim-1',
		type: 'simulacao',
		tipo: 'cdi',
		valor_inicial: 1000,
		aporte_mensal: 200,
		prazo_meses: 24,
		valor_final: 1587.23,
	},
];

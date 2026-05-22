from __future__ import annotations

from datetime import date

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from fundos.models import Fundo, FundoCarteira, FundoInformeDiario


class FundosAPITests(TestCase):
    def setUp(self) -> None:
        User = get_user_model()
        self.user = User.objects.create_user(username='u', password='p')

        self.cnpj = '00.000.000/0001-00'
        self.fundo = Fundo.objects.create(
            cnpj=self.cnpj,
            nome='FUNDO EXEMPLO A',
            classe='Renda Fixa',
            subclasse='Referenciado DI',
            administrador='ADMIN EXEMPLO',
            gestor='GESTOR EXEMPLO',
        )

        FundoInformeDiario.objects.create(
            fundo=self.fundo,
            data=date(2026, 1, 1),
            valor_cota='1.23450000',
            patrimonio_liquido='1234567.89',
            nr_cotistas=10,
        )

        FundoCarteira.objects.create(
            fundo=self.fundo,
            competencia='2026-03',
            itens=[{'categoria': 'Caixa', 'percentual': 100.0, 'valor_mercado': 123.0}],
        )

        self.client = APIClient()

    def test_requires_auth(self) -> None:
        resp = self.client.get('/api/fundos/')
        self.assertEqual(resp.status_code, 401)
        self.assertEqual(resp.json()['error']['code'], 'unauthorized')

    def test_list_filters_and_shape(self) -> None:
        self.client.login(username='u', password='p')
        resp = self.client.get('/api/fundos/', {'classe': 'Renda Fixa'})
        self.assertEqual(resp.status_code, 200)
        payload = resp.json()
        self.assertIn('count', payload)
        self.assertIn('results', payload)
        self.assertEqual(payload['count'], 1)
        self.assertEqual(payload['results'][0]['cnpj'], self.cnpj)
        self.assertEqual(
            set(payload['results'][0].keys()),
            {'cnpj', 'nome', 'classe', 'subclasse', 'rentabilidade_12m', 'volatilidade', 'tem_carteira'},
        )
        self.assertIsNone(payload['results'][0]['rentabilidade_12m'])
        self.assertEqual(payload['results'][0]['volatilidade'], 'Indisponível')
        self.assertTrue(payload['results'][0]['tem_carteira'])

    def test_detail(self) -> None:
        self.client.login(username='u', password='p')
        resp = self.client.get(f'/api/fundos/{self.cnpj}/')
        self.assertEqual(resp.status_code, 200)
        payload = resp.json()
        self.assertEqual(payload['cnpj'], self.cnpj)
        self.assertEqual(payload['administrador'], 'ADMIN EXEMPLO')
        self.assertEqual(payload['gestor'], 'GESTOR EXEMPLO')

    def test_historico_wrapper_and_date_validation(self) -> None:
        self.client.login(username='u', password='p')

        resp = self.client.get(f'/api/fundos/{self.cnpj}/historico/', {'inicio': 'bad-date'})
        self.assertEqual(resp.status_code, 400)
        self.assertEqual(resp.json()['error']['code'], 'validation_error')

        resp = self.client.get(
            f'/api/fundos/{self.cnpj}/historico/',
            {'inicio': '2026-01-01', 'fim': '2026-01-02'},
        )
        self.assertEqual(resp.status_code, 200)
        payload = resp.json()
        self.assertEqual(payload['cnpj'], self.cnpj)
        self.assertIn('variacao_total', payload)
        self.assertIn('periodo', payload)
        self.assertIn('series', payload)
        self.assertEqual(payload['series'][0]['data'], '2026-01-01')
        self.assertIn('normalizado', payload['series'][0])

    def test_carteira_wrapper(self) -> None:
        self.client.login(username='u', password='p')
        resp = self.client.get(f'/api/fundos/{self.cnpj}/carteira/', {'competencia': '2026-03'})
        self.assertEqual(resp.status_code, 200)
        payload = resp.json()
        self.assertEqual(payload['cnpj'], self.cnpj)
        self.assertEqual(payload['competencia'], '2026-03')
        self.assertEqual(payload['itens'][0]['categoria'], 'Caixa')

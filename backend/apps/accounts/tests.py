from decimal import Decimal
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from apps.transactions.models import Transaction
from .models import Account

User = get_user_model()


class AccountAPITest(APITestCase):
    url = '/api/accounts/'

    def setUp(self):
        self.user = User.objects.create_user(
            username='accuser', email='acc@example.com', password='pass1234'
        )
        refresh = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {refresh.access_token}')

    def _create_account(self, name='Wallet', initial_balance='1000.00', currency='USD'):
        return Account.objects.create(
            user=self.user, name=name, currency=currency,
            initial_balance=Decimal(initial_balance),
        )

    def test_create_account_returns_201(self):
        response = self.client.post(self.url, {
            'name': 'Tinkoff', 'currency': 'USD', 'initial_balance': '5000.00',
        })
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['name'], 'Tinkoff')

    def test_list_returns_only_own_accounts(self):
        other = User.objects.create_user(username='other', email='other@example.com', password='pass')
        Account.objects.create(user=other, name='Other', currency='USD', initial_balance=0)
        self._create_account('Mine')

        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        names = [a['name'] for a in response.data['results']]
        self.assertIn('Mine', names)
        self.assertNotIn('Other', names)

    def _first_account(self, response):
        return response.data['results'][0]

    def test_balance_equals_initial_when_no_transactions(self):
        self._create_account(initial_balance='2500.00')
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self._first_account(response)['balance'], '2500.00')

    def test_balance_increases_with_income(self):
        account = self._create_account(initial_balance='1000.00')
        Transaction.objects.create(
            user=self.user, account=account, type='income',
            amount=Decimal('500.00'), date='2024-01-15',
        )
        response = self.client.get(self.url)
        self.assertEqual(self._first_account(response)['balance'], '1500.00')

    def test_balance_decreases_with_expense(self):
        account = self._create_account(initial_balance='1000.00')
        Transaction.objects.create(
            user=self.user, account=account, type='expense',
            amount=Decimal('300.00'), date='2024-01-15',
        )
        response = self.client.get(self.url)
        self.assertEqual(self._first_account(response)['balance'], '700.00')

    def test_balance_with_multiple_transactions(self):
        account = self._create_account(initial_balance='0.00')
        Transaction.objects.create(user=self.user, account=account, type='income',
                                   amount=Decimal('5000.00'), date='2024-01-01')
        Transaction.objects.create(user=self.user, account=account, type='expense',
                                   amount=Decimal('1200.00'), date='2024-01-10')
        Transaction.objects.create(user=self.user, account=account, type='expense',
                                   amount=Decimal('300.00'), date='2024-01-15')
        response = self.client.get(self.url)
        self.assertEqual(self._first_account(response)['balance'], '3500.00')

    def test_delete_account(self):
        account = self._create_account()
        response = self.client.delete(f'{self.url}{account.id}/')
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Account.objects.filter(id=account.id).exists())

    def test_cannot_access_other_users_account(self):
        other = User.objects.create_user(username='other2', email='other2@example.com', password='pass')
        account = Account.objects.create(user=other, name='Theirs', currency='USD', initial_balance=0)
        response = self.client.get(f'{self.url}{account.id}/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

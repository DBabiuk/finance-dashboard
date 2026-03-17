from decimal import Decimal
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import Account
from apps.categories.models import Category
from .models import Transaction

User = get_user_model()


class TransactionAPITest(APITestCase):
    url = '/api/transactions/'

    def setUp(self):
        self.user = User.objects.create_user(
            username='txuser', email='tx@example.com', password='pass1234',
        )
        refresh = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {refresh.access_token}')

        self.account = Account.objects.create(
            user=self.user, name='Bank', currency='USD', initial_balance=Decimal('1000.00'),
        )
        self.account2 = Account.objects.create(
            user=self.user, name='Cash', currency='USD', initial_balance=Decimal('500.00'),
        )
        self.cat_food = Category.objects.create(
            name='Food', type='expense', user=self.user, is_default=False,
        )
        self.cat_salary = Category.objects.create(
            name='Salary', type='income', user=self.user, is_default=False,
        )

    def _tx_data(self, **kwargs):
        return {
            'account': self.account.id,
            'category': self.cat_food.id,
            'amount': '100.00',
            'type': 'expense',
            'date': '2024-01-15',
            'note': '',
            'is_recurring': False,
            **kwargs,
        }

    # ── CRUD ─────────────────────────────────────────────────────────────────

    def test_create_expense_returns_201(self):
        response = self.client.post(self.url, self._tx_data())
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['type'], 'expense')

    def test_create_income_returns_201(self):
        response = self.client.post(self.url, self._tx_data(
            type='income', category=self.cat_salary.id, amount='3000.00',
        ))
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['type'], 'income')

    def test_create_requires_positive_amount(self):
        response = self.client.post(self.url, self._tx_data(amount='-100.00'))
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_delete_transaction(self):
        tx = Transaction.objects.create(
            user=self.user, account=self.account, type='expense',
            amount=Decimal('50.00'), date='2024-01-15',
        )
        response = self.client.delete(f'{self.url}{tx.id}/')
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

    # ── Transfers ─────────────────────────────────────────────────────────────

    def test_create_transfer_produces_two_transactions(self):
        count_before = Transaction.objects.count()
        response = self.client.post(self.url, {
            'account': self.account.id,
            'transfer_to_account': self.account2.id,
            'amount': '200.00',
            'type': 'transfer',
            'date': '2024-01-15',
            'note': 'Moving funds',
            'is_recurring': False,
        })
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Transaction.objects.count(), count_before + 2)

    def test_transfer_creates_opposite_signed_amounts(self):
        self.client.post(self.url, {
            'account': self.account.id,
            'transfer_to_account': self.account2.id,
            'amount': '300.00',
            'type': 'transfer',
            'date': '2024-01-15',
            'note': '',
            'is_recurring': False,
        })
        txs = Transaction.objects.filter(type='transfer').order_by('amount')
        self.assertEqual(txs[0].amount, Decimal('-300.00'))  # source: negative
        self.assertEqual(txs[1].amount, Decimal('300.00'))   # dest: positive

    def test_transfer_same_pair_uuid(self):
        self.client.post(self.url, {
            'account': self.account.id,
            'transfer_to_account': self.account2.id,
            'amount': '100.00',
            'type': 'transfer',
            'date': '2024-01-15',
            'note': '',
            'is_recurring': False,
        })
        txs = list(Transaction.objects.filter(type='transfer'))
        self.assertEqual(txs[0].transfer_pair, txs[1].transfer_pair)
        self.assertIsNotNone(txs[0].transfer_pair)

    def test_transfer_to_same_account_rejected(self):
        response = self.client.post(self.url, {
            'account': self.account.id,
            'transfer_to_account': self.account.id,
            'amount': '100.00',
            'type': 'transfer',
            'date': '2024-01-15',
            'note': '',
            'is_recurring': False,
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # ── Filtering ─────────────────────────────────────────────────────────────

    def test_filter_by_type_returns_only_that_type(self):
        Transaction.objects.create(user=self.user, account=self.account, type='income',
                                   amount=Decimal('500.00'), date='2024-01-10')
        Transaction.objects.create(user=self.user, account=self.account, type='expense',
                                   amount=Decimal('200.00'), date='2024-01-15')
        response = self.client.get(self.url, {'type': 'income'})
        self.assertTrue(all(t['type'] == 'income' for t in response.data['results']))

    def test_filter_by_date_range(self):
        Transaction.objects.create(user=self.user, account=self.account, type='expense',
                                   amount=Decimal('100.00'), date='2024-01-05')
        Transaction.objects.create(user=self.user, account=self.account, type='expense',
                                   amount=Decimal('200.00'), date='2024-02-10')
        response = self.client.get(self.url, {'date_from': '2024-01-01', 'date_to': '2024-01-31'})
        dates = [t['date'] for t in response.data['results']]
        self.assertTrue(all(d.startswith('2024-01') for d in dates))

    def test_filter_by_account(self):
        Transaction.objects.create(user=self.user, account=self.account, type='expense',
                                   amount=Decimal('50.00'), date='2024-01-10')
        Transaction.objects.create(user=self.user, account=self.account2, type='expense',
                                   amount=Decimal('75.00'), date='2024-01-10')
        response = self.client.get(self.url, {'account': self.account.id})
        account_ids = [t['account'] for t in response.data['results']]
        self.assertTrue(all(a == self.account.id for a in account_ids))

    def test_cannot_see_other_user_transactions(self):
        other = User.objects.create_user(username='other', email='other@ex.com', password='pass')
        other_acc = Account.objects.create(user=other, name='OtherAcc', currency='USD', initial_balance=0)
        Transaction.objects.create(user=other, account=other_acc, type='income',
                                   amount=Decimal('9999.00'), date='2024-01-10')
        response = self.client.get(self.url)
        self.assertEqual(response.data['count'], 0)

    def test_pagination_returns_count_and_results(self):
        for i in range(5):
            Transaction.objects.create(user=self.user, account=self.account, type='expense',
                                       amount=Decimal('10.00'), date=f'2024-01-{i+1:02d}')
        response = self.client.get(self.url)
        self.assertIn('count', response.data)
        self.assertIn('results', response.data)
        self.assertEqual(response.data['count'], 5)

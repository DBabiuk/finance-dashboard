"""
Unit tests for analytics aggregation logic.
These tests verify the correctness of complex ORM queries.
"""
from decimal import Decimal
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import Account
from apps.categories.models import Category
from apps.transactions.models import Transaction

User = get_user_model()


class AnalyticsTestBase(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='analyst', email='analyst@example.com', password='pass1234'
        )
        refresh = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {refresh.access_token}')

        self.account = Account.objects.create(
            user=self.user, name='Main', currency='USD',
            initial_balance=Decimal('10000.00'),
        )
        self.cat_food = Category.objects.create(
            name='Food', type='expense', is_default=False, user=self.user,
        )
        self.cat_salary = Category.objects.create(
            name='Salary', type='income', is_default=False, user=self.user,
        )

    def _tx(self, type_, amount, category=None, date='2024-01-15'):
        return Transaction.objects.create(
            user=self.user, account=self.account,
            type=type_, amount=Decimal(str(amount)),
            date=date, category=category,
        )


class SummaryAnalyticsTest(AnalyticsTestBase):
    url = '/api/analytics/summary/?date_from=2024-01-01&date_to=2024-01-31'

    def test_empty_period_returns_zeros(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['income'], '0')
        self.assertEqual(response.data['expense'], '0')
        self.assertEqual(response.data['net'], '0')

    def test_income_is_summed_correctly(self):
        self._tx('income', '3000.00', self.cat_salary)
        self._tx('income', '2000.00', self.cat_salary)
        response = self.client.get(self.url)
        self.assertEqual(Decimal(response.data['income']), Decimal('5000.00'))

    def test_expense_is_summed_correctly(self):
        self._tx('expense', '500.00', self.cat_food)
        self._tx('expense', '200.00', self.cat_food)
        response = self.client.get(self.url)
        self.assertEqual(Decimal(response.data['expense']), Decimal('700.00'))

    def test_net_equals_income_minus_expense(self):
        self._tx('income', '5000.00', self.cat_salary)
        self._tx('expense', '1500.00', self.cat_food)
        response = self.client.get(self.url)
        self.assertEqual(Decimal(response.data['net']), Decimal('3500.00'))

    def test_total_balance_includes_initial_balance(self):
        # initial_balance = 10000, no transactions → total_balance = 10000
        response = self.client.get(self.url)
        self.assertEqual(Decimal(response.data['total_balance']), Decimal('10000.00'))

    def test_total_balance_reflects_all_transactions(self):
        # initial=10000, +5000 income, -2000 expense → 13000
        self._tx('income', '5000.00', self.cat_salary)
        self._tx('expense', '2000.00', self.cat_food)
        response = self.client.get(self.url)
        self.assertEqual(Decimal(response.data['total_balance']), Decimal('13000.00'))

    def test_transactions_outside_period_excluded_from_net(self):
        self._tx('income', '999.00', self.cat_salary, date='2023-12-31')  # outside range
        self._tx('income', '100.00', self.cat_salary, date='2024-01-15')  # inside
        response = self.client.get(self.url)
        self.assertEqual(Decimal(response.data['income']), Decimal('100.00'))

    def test_other_user_transactions_not_included(self):
        other = User.objects.create_user(username='other', email='other@example.com', password='pass')
        other_acc = Account.objects.create(user=other, name='OtherAcc', currency='USD', initial_balance=0)
        Transaction.objects.create(user=other, account=other_acc, type='income',
                                   amount=Decimal('9999.00'), date='2024-01-10')
        response = self.client.get(self.url)
        self.assertEqual(Decimal(response.data['income']), Decimal('0'))


class ByCategoryAnalyticsTest(AnalyticsTestBase):
    url = '/api/analytics/by-category/?date_from=2024-01-01&date_to=2024-01-31'

    def test_returns_expenses_grouped_by_category(self):
        cat_transport = Category.objects.create(
            name='Transport', type='expense', user=self.user, is_default=False,
        )
        self._tx('expense', '500.00', self.cat_food)
        self._tx('expense', '200.00', self.cat_food)
        self._tx('expense', '300.00', cat_transport)

        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        data = {item['category_name']: item for item in response.data}
        self.assertIn('Food', data)
        self.assertIn('Transport', data)
        self.assertEqual(Decimal(data['Food']['amount']), Decimal('700.00'))
        self.assertEqual(Decimal(data['Transport']['amount']), Decimal('300.00'))

    def test_percentages_sum_to_100(self):
        self._tx('expense', '300.00', self.cat_food)
        self._tx('expense', '700.00', self.cat_food)
        response = self.client.get(self.url)
        total_pct = sum(item['percentage'] for item in response.data)
        self.assertAlmostEqual(total_pct, 100.0, places=0)

    def test_income_transactions_not_included(self):
        self._tx('income', '5000.00', self.cat_salary)
        response = self.client.get(self.url)
        names = [item['category_name'] for item in response.data]
        self.assertNotIn('Salary', names)

    def test_ordered_by_amount_descending(self):
        cat2 = Category.objects.create(name='Travel', type='expense', user=self.user, is_default=False)
        self._tx('expense', '100.00', self.cat_food)
        self._tx('expense', '500.00', cat2)
        response = self.client.get(self.url)
        amounts = [float(item['amount']) for item in response.data]
        self.assertEqual(amounts, sorted(amounts, reverse=True))


class MonthlyAnalyticsTest(AnalyticsTestBase):
    url = '/api/analytics/monthly/?date_from=2024-01-01&date_to=2024-03-31'

    def test_monthly_pivot_has_income_and_expense_keys(self):
        self._tx('income', '3000.00', self.cat_salary, date='2024-01-10')
        self._tx('expense', '800.00', self.cat_food, date='2024-01-15')
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        jan = next((m for m in response.data if m['month'] == '2024-01'), None)
        self.assertIsNotNone(jan)
        self.assertEqual(jan['income'], 3000.0)
        self.assertEqual(jan['expense'], 800.0)

    def test_months_without_transactions_excluded(self):
        self._tx('income', '1000.00', self.cat_salary, date='2024-01-10')
        response = self.client.get(self.url)
        months = [m['month'] for m in response.data]
        self.assertIn('2024-01', months)
        self.assertNotIn('2024-02', months)
        self.assertNotIn('2024-03', months)

    def test_months_ordered_chronologically(self):
        self._tx('income', '1000.00', self.cat_salary, date='2024-03-01')
        self._tx('income', '1000.00', self.cat_salary, date='2024-01-01')
        response = self.client.get(self.url)
        months = [m['month'] for m in response.data]
        self.assertEqual(months, sorted(months))


class NetWorthAnalyticsTest(AnalyticsTestBase):
    url = '/api/analytics/net-worth/'

    def test_empty_returns_empty_list(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])

    def test_net_worth_cumulative_sum(self):
        # Month 1: +5000 income, -1000 expense → net +4000, running = initial(10000) + 4000 = 14000
        self._tx('income', '5000.00', self.cat_salary, date='2024-01-10')
        self._tx('expense', '1000.00', self.cat_food, date='2024-01-20')
        # Month 2: +2000 income → running = 14000 + 2000 = 16000
        self._tx('income', '2000.00', self.cat_salary, date='2024-02-05')

        response = self.client.get(self.url)
        data = {row['month']: row['balance'] for row in response.data}

        self.assertAlmostEqual(data['2024-01'], 14000.0, places=1)
        self.assertAlmostEqual(data['2024-02'], 16000.0, places=1)

    def test_net_worth_ordered_chronologically(self):
        self._tx('income', '1000.00', date='2024-03-01')
        self._tx('income', '1000.00', date='2024-01-01')
        response = self.client.get(self.url)
        months = [row['month'] for row in response.data]
        self.assertEqual(months, sorted(months))

from datetime import date
from decimal import Decimal

from django.db.models import Case, DecimalField, F, Sum, Value, When
from django.db.models.functions import Coalesce, TruncMonth
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import Account
from apps.transactions.models import Transaction

_ZERO = Value(Decimal('0'), output_field=DecimalField(max_digits=14, decimal_places=2))

NET_CASE = Case(
    When(type='income', then=F('amount')),
    When(type='expense', then=-F('amount')),
    When(type='transfer', then=F('amount')),  # already signed
    default=_ZERO,
    output_field=DecimalField(max_digits=14, decimal_places=2),
)


def _parse_dates(request) -> tuple[str, str]:
    today = date.today()
    default_from = date(today.year, today.month, 1).isoformat()
    return (
        request.query_params.get('date_from', default_from),
        request.query_params.get('date_to', today.isoformat()),
    )


class SummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        date_from, date_to = _parse_dates(request)
        user = request.user

        qs = Transaction.objects.filter(user=user, date__gte=date_from, date__lte=date_to)

        income = qs.filter(type='income').aggregate(
            t=Coalesce(Sum('amount'), _ZERO)
        )['t']
        expense = qs.filter(type='expense').aggregate(
            t=Coalesce(Sum('amount'), _ZERO)
        )['t']

        # Total balance = sum(initial_balances) + net effect of ALL transactions
        initial = Account.objects.filter(user=user).aggregate(
            t=Coalesce(Sum('initial_balance'), _ZERO)
        )['t']
        tx_effect = Transaction.objects.filter(user=user).aggregate(
            t=Coalesce(Sum(NET_CASE), _ZERO)
        )['t']

        return Response({
            'income': str(income),
            'expense': str(expense),
            'net': str(income - expense),
            'total_balance': str(initial + tx_effect),
            'period_start': date_from,
            'period_end': date_to,
        })


class ByCategoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        date_from, date_to = _parse_dates(request)

        rows = (
            Transaction.objects.filter(
                user=request.user,
                type='expense',
                date__gte=date_from,
                date__lte=date_to,
                category__isnull=False,
            )
            .values(
                'category__id',
                'category__name',
                'category__color',
                'category__icon',
            )
            .annotate(amount=Sum('amount'))
            .order_by('-amount')
        )

        total = sum(r['amount'] for r in rows) or Decimal('1')

        return Response([
            {
                'category_id': r['category__id'],
                'category_name': r['category__name'],
                'category_color': r['category__color'],
                'category_icon': r['category__icon'],
                'amount': str(r['amount']),
                'percentage': round(float(r['amount'] / total * 100), 1),
            }
            for r in rows
        ])


class MonthlyView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        date_from, date_to = _parse_dates(request)

        rows = (
            Transaction.objects.filter(
                user=request.user,
                type__in=['income', 'expense'],
                date__gte=date_from,
                date__lte=date_to,
            )
            .annotate(month=TruncMonth('date'))
            .values('month', 'type')
            .annotate(total=Sum('amount'))
            .order_by('month')
        )

        # Pivot into {month, income, expense}
        pivot: dict[str, dict] = {}
        for row in rows:
            key = row['month'].strftime('%Y-%m')
            if key not in pivot:
                pivot[key] = {'month': key, 'income': 0, 'expense': 0}
            pivot[key][row['type']] = float(row['total'])

        return Response(sorted(pivot.values(), key=lambda x: x['month']))


class NetWorthView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user

        # Starting balance = sum of all account initial balances
        initial = Account.objects.filter(user=user).aggregate(
            t=Coalesce(Sum('initial_balance'), _ZERO)
        )['t']

        # Monthly net change across all time
        monthly_net = (
            Transaction.objects.filter(user=user)
            .annotate(month=TruncMonth('date'))
            .values('month')
            .annotate(net=Coalesce(Sum(NET_CASE), _ZERO))
            .order_by('month')
        )

        running = initial
        result = []
        for row in monthly_net:
            running += row['net']
            result.append({
                'month': row['month'].strftime('%Y-%m'),
                'balance': float(running),
            })

        return Response(result)

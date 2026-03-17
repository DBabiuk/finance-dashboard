import calendar
from datetime import date
from decimal import Decimal

from django.db.models import Sum
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.transactions.models import Transaction
from .models import Budget
from .serializers import BudgetSerializer


def _period_range(period: str, anchor: date) -> tuple[date, date]:
    """Return (start, end) dates for the current period relative to anchor."""
    if period == 'monthly':
        start = date(anchor.year, anchor.month, 1)
        last_day = calendar.monthrange(anchor.year, anchor.month)[1]
        end = date(anchor.year, anchor.month, last_day)
    elif period == 'quarterly':
        q = (anchor.month - 1) // 3
        start_month = q * 3 + 1
        end_month = start_month + 2
        last_day = calendar.monthrange(anchor.year, end_month)[1]
        start = date(anchor.year, start_month, 1)
        end = date(anchor.year, end_month, last_day)
    else:  # yearly
        start = date(anchor.year, 1, 1)
        end = date(anchor.year, 12, 31)
    return start, end


class BudgetViewSet(viewsets.ModelViewSet):
    serializer_class = BudgetSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            Budget.objects.filter(user=self.request.user)
            .select_related('category')
            .order_by('category__name')
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=False, methods=['get'])
    def progress(self, request):
        today = date.today()
        budgets = self.get_queryset()
        result = []

        for budget in budgets:
            start, end = _period_range(budget.period, today)

            spent = (
                Transaction.objects.filter(
                    user=request.user,
                    category=budget.category,
                    type='expense',
                    date__gte=start,
                    date__lte=end,
                ).aggregate(total=Sum('amount'))['total']
                or Decimal('0')
            )

            limit = budget.amount_limit
            percentage = float(spent / limit * 100) if limit else 0

            result.append({
                'id': budget.id,
                'category': budget.category.id,
                'category_name': budget.category.name,
                'category_icon': budget.category.icon,
                'category_color': budget.category.color,
                'amount_limit': str(limit),
                'period': budget.period,
                'period_start': start.isoformat(),
                'period_end': end.isoformat(),
                'spent': str(spent),
                'remaining': str(max(limit - spent, Decimal('0'))),
                'percentage': round(min(percentage, 100), 1),
                'is_over': spent > limit,
            })

        return Response(result)

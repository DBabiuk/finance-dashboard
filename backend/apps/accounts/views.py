from decimal import Decimal

from django.db.models import Case, DecimalField, F, Sum, Value, When
from django.db.models.functions import Coalesce
from rest_framework import permissions, status, viewsets
from rest_framework.response import Response

from .models import Account
from .serializers import AccountSerializer

_ZERO = Value(Decimal('0'), output_field=DecimalField(max_digits=14, decimal_places=2))


def _balance_annotation():
    return F('initial_balance') + Coalesce(
        Sum(
            Case(
                When(transactions__type='income', then=F('transactions__amount')),
                When(transactions__type='expense', then=-F('transactions__amount')),
                # transfer: positive amount = inflow, negative = outflow (signed)
                When(transactions__type='transfer', then=F('transactions__amount')),
                default=_ZERO,
                output_field=DecimalField(max_digits=14, decimal_places=2),
            )
        ),
        _ZERO,
    )


class AccountViewSet(viewsets.ModelViewSet):
    serializer_class = AccountSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            Account.objects.filter(user=self.request.user)
            .annotate(balance=_balance_annotation())
            .order_by('name')
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        annotated = self.get_queryset().get(pk=serializer.instance.pk)
        headers = self.get_success_headers(serializer.data)
        return Response(self.get_serializer(annotated).data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        annotated = self.get_queryset().get(pk=instance.pk)
        return Response(self.get_serializer(annotated).data)

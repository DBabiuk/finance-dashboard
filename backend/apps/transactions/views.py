import uuid

from rest_framework import permissions, viewsets
from rest_framework.response import Response

from .models import Transaction
from .serializers import TransactionSerializer


class TransactionViewSet(viewsets.ModelViewSet):
    serializer_class = TransactionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = (
            Transaction.objects.filter(user=self.request.user)
            .select_related('account', 'category')
            .order_by('-date', '-created_at')
        )

        p = self.request.query_params

        if t := p.get('type'):
            qs = qs.filter(type=t)
        if account_id := p.get('account'):
            qs = qs.filter(account_id=account_id)
        if category_id := p.get('category'):
            qs = qs.filter(category_id=category_id)
        if date_from := p.get('date_from'):
            qs = qs.filter(date__gte=date_from)
        if date_to := p.get('date_to'):
            qs = qs.filter(date__lte=date_to)

        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if data.get('type') == 'transfer':
            transactions = self._create_transfer(data)
            # Return the source transaction as the response
            out = TransactionSerializer(transactions[0], context=self.get_serializer_context())
            return Response(out.data, status=201)

        serializer.save(user=request.user, transfer_to_account=None)
        return Response(serializer.data, status=201)

    def _create_transfer(self, data):
        pair_id = uuid.uuid4()
        to_account = data['transfer_to_account']
        amount = abs(data['amount'])

        common = dict(
            user=self.request.user,
            type='transfer',
            date=data['date'],
            note=data.get('note', ''),
            is_recurring=data.get('is_recurring', False),
            transfer_pair=pair_id,
            category=None,
        )

        source = Transaction.objects.create(
            account=data['account'],
            amount=-amount,   # outflow from source
            **common,
        )
        Transaction.objects.create(
            account=to_account,
            amount=amount,    # inflow to destination
            **common,
        )
        return [source]

    def perform_update(self, serializer):
        serializer.save(user=self.request.user)

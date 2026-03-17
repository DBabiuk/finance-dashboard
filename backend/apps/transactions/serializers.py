from rest_framework import serializers

from apps.accounts.models import Account
from .models import Transaction


class TransactionSerializer(serializers.ModelSerializer):
    # Nested read-only display fields
    account_name = serializers.CharField(source='account.name', read_only=True)
    account_currency = serializers.CharField(source='account.currency', read_only=True)
    category_name = serializers.CharField(source='category.name', read_only=True)
    category_color = serializers.CharField(source='category.color', read_only=True)
    category_icon = serializers.CharField(source='category.icon', read_only=True)

    # Write-only field for transfer destination
    transfer_to_account = serializers.PrimaryKeyRelatedField(
        queryset=Account.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
        default=None,
    )

    class Meta:
        model = Transaction
        fields = (
            'id',
            'account', 'account_name', 'account_currency',
            'category', 'category_name', 'category_color', 'category_icon',
            'amount', 'type', 'date', 'note', 'is_recurring',
            'transfer_pair', 'transfer_to_account',
            'created_at', 'updated_at',
        )
        read_only_fields = ('id', 'transfer_pair', 'created_at', 'updated_at')

    def validate_account(self, account):
        request = self.context['request']
        if account.user != request.user:
            raise serializers.ValidationError('Invalid account.')
        return account

    def validate_transfer_to_account(self, account):
        if account is None:
            return account
        request = self.context['request']
        if account.user != request.user:
            raise serializers.ValidationError('Invalid destination account.')
        return account

    def create(self, validated_data):
        validated_data.pop('transfer_to_account', None)
        return super().create(validated_data)

    def validate(self, data):
        t = data.get('type', getattr(self.instance, 'type', None))

        if t == 'transfer':
            to = data.get('transfer_to_account')
            if not to:
                raise serializers.ValidationError(
                    {'transfer_to_account': 'Required for transfer transactions.'}
                )
            if data.get('account') == to:
                raise serializers.ValidationError(
                    {'transfer_to_account': 'Source and destination accounts must differ.'}
                )
        elif data.get('transfer_to_account'):
            raise serializers.ValidationError(
                {'transfer_to_account': 'Only allowed for transfer type.'}
            )

        amount = data.get('amount', getattr(self.instance, 'amount', None))
        if amount is not None and amount <= 0:
            raise serializers.ValidationError({'amount': 'Amount must be positive.'})

        return data

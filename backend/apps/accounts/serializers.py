from rest_framework import serializers
from .models import Account


class AccountSerializer(serializers.ModelSerializer):
    balance = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)

    class Meta:
        model = Account
        fields = ('id', 'name', 'currency', 'initial_balance', 'balance', 'created_at', 'updated_at')
        read_only_fields = ('id', 'created_at', 'updated_at')

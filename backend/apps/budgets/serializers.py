from rest_framework import serializers
from .models import Budget


class BudgetSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    category_icon = serializers.CharField(source='category.icon', read_only=True)
    category_color = serializers.CharField(source='category.color', read_only=True)

    class Meta:
        model = Budget
        fields = (
            'id',
            'category', 'category_name', 'category_icon', 'category_color',
            'amount_limit', 'period', 'start_date',
        )
        read_only_fields = ('id',)

    def validate_category(self, category):
        from django.db.models import Q
        request = self.context['request']
        from apps.categories.models import Category
        visible = Category.objects.filter(Q(user=request.user) | Q(is_default=True))
        if not visible.filter(pk=category.pk).exists():
            raise serializers.ValidationError('Invalid category.')
        if category.type != 'expense':
            raise serializers.ValidationError('Budgets can only be set for expense categories.')
        return category

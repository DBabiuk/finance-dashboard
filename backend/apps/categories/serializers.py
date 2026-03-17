import re

from django.db.models import Q
from rest_framework import serializers

from .models import Category


class CategorySerializer(serializers.ModelSerializer):
    parent_name = serializers.CharField(source='parent.name', read_only=True)
    children_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Category
        fields = (
            'id', 'name', 'type', 'parent', 'parent_name',
            'icon', 'color', 'is_default', 'children_count',
        )
        read_only_fields = ('id', 'is_default')

    def _visible_qs(self):
        request = self.context['request']
        return Category.objects.filter(Q(user=request.user) | Q(is_default=True))

    def validate_icon(self, value):
        if value and len(value) > 10:
            raise serializers.ValidationError(
                'Icon must be a single emoji (max 10 characters).'
            )
        return value

    def validate_color(self, value):
        if value and not re.match(r'^#[0-9A-Fa-f]{6}$', value):
            raise serializers.ValidationError(
                'Color must be a valid hex code (e.g. #f59e0b).'
            )
        return value

    def validate_parent(self, parent):
        if parent is None:
            return parent
        if not self._visible_qs().filter(pk=parent.pk).exists():
            raise serializers.ValidationError('Invalid parent category.')
        return parent

    def validate(self, data):
        parent = data.get('parent')
        cat_type = data.get('type', getattr(self.instance, 'type', None))
        if parent and parent.type != cat_type:
            raise serializers.ValidationError(
                {'parent': 'Parent category must have the same type.'}
            )
        return data

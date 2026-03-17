from django.db.models import Count, Q
from rest_framework import permissions, status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .models import Category
from .serializers import CategorySerializer


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return (
            Category.objects.filter(
                Q(user=self.request.user) | Q(is_default=True)
            )
            .annotate(children_count=Count('children'))
            .select_related('parent')
            .order_by('type', 'name')
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user, is_default=False)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        annotated = self.get_queryset().get(pk=serializer.instance.pk)
        headers = self.get_success_headers(serializer.data)
        return Response(self.get_serializer(annotated).data, status=status.HTTP_201_CREATED, headers=headers)

    def perform_update(self, serializer):
        if serializer.instance.is_default:
            raise PermissionDenied('Cannot modify default categories.')
        serializer.save()

    def perform_destroy(self, instance):
        if instance.is_default:
            raise PermissionDenied('Cannot delete default categories.')
        instance.delete()

from django.urls import path
from .views import SummaryView, ByCategoryView, MonthlyView, NetWorthView

urlpatterns = [
    path('summary/', SummaryView.as_view(), name='analytics-summary'),
    path('by-category/', ByCategoryView.as_view(), name='analytics-by-category'),
    path('monthly/', MonthlyView.as_view(), name='analytics-monthly'),
    path('net-worth/', NetWorthView.as_view(), name='analytics-net-worth'),
]
